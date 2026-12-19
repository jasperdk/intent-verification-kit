import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from './build.js';
import { PID_FILE, RUN_PREFIX, STALE_MS, sweep } from './temp-root.js';

const VITEST = join(REPO, 'node_modules', 'vitest', 'vitest.mjs');

/** A new empty folder to serve as the temporary folder of a run. */
const fresh = (name: string) => realpathSync(mkdtempSync(join(tmpdir(), `${name}-`)));

/**
 * A project with one test file, `body`, run by vitest with this repository's global setup.
 * The test file gets the folder `out` (outside the temporary folder) in `OUT`.
 */
function fixture(body: string): { dir: string; out: string } {
  const dir = fresh('ivk-fixture');
  const out = fresh('ivk-fixture-out');
  const config = join(REPO, 'vitest.config.ts');
  writeFileSync(
    join(dir, 'vitest.config.mts'),
    `import base from ${JSON.stringify(config)};\n` +
      `const setup = base.test.globalSetup.map((p) => ${JSON.stringify(`${REPO}/`)} + p);\n` +
      `export default { test: { ...base.test, globalSetup: setup, include: ['*.test.mjs'], globals: true, reporters: ['default'] } };\n`,
  );
  writeFileSync(join(dir, 'small.test.mjs'), body);
  return { dir, out };
}

const args = (dir: string) => [VITEST, 'run', '--root', dir, '--config', join(dir, 'vitest.config.mts')];

/** What a test of the fixture makes: folders of its own, one in a child process, and the run's temporary folder in `OUT/tmp`. */
const MAKES = `
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const make = () => {
  writeFileSync(join(process.env.OUT, 'tmp'), tmpdir());
  mkdtempSync(join(tmpdir(), 'ivk-made-'));
  writeFileSync(join(mkdtempSync(join(tmpdir(), 'ivk-made-')), 'f'), 'x');
  execFileSync(process.execPath, ['-e', "require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'ivk-child-'))"]);
};
`;

test('the tests run with their temporary folder inside a run root', () => {
  expect(basename(tmpdir()).startsWith(RUN_PREFIX)).toBe(true);
  expect(existsSync(join(tmpdir(), PID_FILE))).toBe(true);
});

test('a run of a small test file leaves no folder behind, also when a test fails', () => {
  const { dir, out } = fixture(`${MAKES}
test('makes folders', () => { make(); });
test('fails', () => { make(); expect(1).toBe(2); });
`);
  const temp = fresh('ivk-temp');
  const r = spawnSync(process.execPath, args(dir), { cwd: dir, encoding: 'utf8', env: { ...process.env, TMPDIR: temp, TMP: temp, TEMP: temp, OUT: out } });
  expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(1);
  expect(r.stdout).toMatch(/1 failed/);
  // The tests made their folders in the run's root, inside the temporary folder.
  const used = readFileSync(join(out, 'tmp'), 'utf8');
  expect(dirname(used)).toBe(temp);
  expect(basename(used).startsWith(RUN_PREFIX)).toBe(true);
  expect(readdirSync(temp)).toEqual([]);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  test(`a run interrupted with ${signal} leaves no folder behind`, async () => {
    const { dir, out } = fixture(`${MAKES}
import { existsSync } from 'node:fs';
test('hangs', async () => {
  make();
  writeFileSync(join(process.env.OUT, 'started'), '');
  await new Promise((resolve) => setTimeout(resolve, 600_000));
});
`);
    const temp = fresh('ivk-temp');
    const child = spawn(process.execPath, args(dir), { cwd: dir, stdio: 'ignore', env: { ...process.env, TMPDIR: temp, TMP: temp, TEMP: temp, OUT: out } });
    const ended = new Promise<void>((resolve) => child.on('exit', () => resolve()));
    try {
      const deadline = Date.now() + 50_000;
      while (!existsSync(join(out, 'started')) && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 100));
      expect(existsSync(join(out, 'started'))).toBe(true);
      expect(readdirSync(temp)).toHaveLength(1);
      child.kill(signal);
      await ended;
      expect(readdirSync(temp)).toEqual([]);
    } finally {
      // A run that failed above is not left waiting for its test.
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
  });
}

/** A run root in `parent` named `name`, last touched `ageMs` ago, of process `pid` (none written when null). */
function root(parent: string, name: string, ageMs: number, pid: number | null): string {
  const path = join(parent, name);
  mkdirSync(join(path, 'ivk-x'), { recursive: true });
  if (pid !== null) writeFileSync(join(path, PID_FILE), `${pid}\n`);
  const when = (Date.now() - ageMs) / 1000;
  utimesSync(path, when, when);
  return path;
}

test('the sweep removes only stale roots of runs that ended, and nothing else', () => {
  const parent = fresh('ivk-sweep');
  const gone = 2 ** 22 + 12_345; // above any pid macOS or Linux hands out by default
  const crashed = root(parent, `${RUN_PREFIX}crashed`, STALE_MS + 60_000, gone);
  const noPid = root(parent, `${RUN_PREFIX}nopid`, STALE_MS + 60_000, null);
  const young = root(parent, `${RUN_PREFIX}young`, 60_000, gone);
  const live = root(parent, `${RUN_PREFIX}live`, STALE_MS + 60_000, process.pid);
  const foreign = root(parent, 'openintend-old', STALE_MS + 60_000, gone);
  const other = root(parent, 'something-else', STALE_MS + 60_000, null);
  writeFileSync(join(parent, `${RUN_PREFIX}file`), 'x');
  const target = root(parent, 'target', STALE_MS + 60_000, null);
  symlinkSync(target, join(parent, `${RUN_PREFIX}link`));

  expect(sweep(parent).sort()).toEqual([crashed, noPid].sort());
  for (const kept of [young, live, foreign, other, target, join(parent, `${RUN_PREFIX}file`), join(parent, `${RUN_PREFIX}link`)]) {
    expect(existsSync(kept), kept).toBe(true);
  }
  expect(existsSync(join(target, 'ivk-x'))).toBe(true);
});

test('the sweep keeps a stale root whose pid file cannot be read or names no process, and removes one without a pid file', () => {
  const parent = fresh('ivk-sweep');
  const stale = STALE_MS + 60_000;
  // A folder in the pid file's place: reading it fails (EISDIR), not with "no such file".
  const folderInPlace = root(parent, `${RUN_PREFIX}pid-folder`, stale, null);
  mkdirSync(join(folderInPlace, PID_FILE));
  const noPid = root(parent, `${RUN_PREFIX}nopid`, stale, null);
  // A pid file that names no process: the run may still be writing it.
  const garbled = root(parent, `${RUN_PREFIX}pid-garbled`, stale, null);
  writeFileSync(join(garbled, PID_FILE), '');
  const unreadable: string[] = [garbled];
  // Mode 000 stops only a user who is not root.
  if (process.getuid?.() !== 0) {
    const locked = root(parent, `${RUN_PREFIX}pid-locked`, stale, 2 ** 22 + 12_345);
    chmodSync(join(locked, PID_FILE), 0o000);
    unreadable.push(locked);
  }
  // Writing into a root touches it: make them stale again.
  const when = (Date.now() - stale) / 1000;
  for (const path of [folderInPlace, ...unreadable]) utimesSync(path, when, when);

  expect(sweep(parent)).toEqual([noPid]);
  for (const kept of [folderInPlace, ...unreadable]) expect(existsSync(join(kept, 'ivk-x')), kept).toBe(true);
  expect(existsSync(noPid)).toBe(false);
});

test('the sweep of a folder that is not there removes nothing', () => {
  expect(sweep(join(tmpdir(), 'ivk-no-such-folder'))).toEqual([]);
});
