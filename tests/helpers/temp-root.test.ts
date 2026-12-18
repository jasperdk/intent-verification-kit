import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from './build.js';
import { PID_FILE, RUN_PREFIX } from './temp-root.js';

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
