// #616: src/temp.ts, the CLI's own temporary folders: removed when their user is done, at
// the process's exit (also after a thrown error or process.exit), and by the watcher when
// the process is ended by a signal, SIGKILL included.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { emptyTemp, killedWhileHolding, left, leftAfter, withTemp } from './fixture.js';

const TEMP_MODULE = join(REPO, 'src', 'temp.ts');

/** A script that imports src/temp.ts and then runs `body`. */
function script(body: string): string {
  const file = join(mkdtempSync(join(tmpdir(), 'ivk-temp-script-')), 'run.mjs');
  writeFileSync(file, `const temp = await import(${JSON.stringify(TEMP_MODULE)});\n${body}\n`);
  return file;
}

const run = (file: string, temp: string) => spawnSync(process.execPath, [file], { encoding: 'utf8', env: withTemp(temp) });

test('a folder is removed when its user is done, and its root folder with it', () => {
  const temp = emptyTemp();
  const r = run(
    script(
      "const fs = await import('node:fs');\n" +
        "temp.withTemporaryFolder('ivk-x-', (dir) => { if (!dir.includes('/ivk-run-')) process.exit(3); });\n" +
        `if (fs.readdirSync(${JSON.stringify(temp)}).length !== 0) process.exit(4);\n` +
        'setTimeout(() => {}, 200);',
    ),
    temp,
  );
  expect(r.status, r.stderr).toBe(0);
  expect(left(temp)).toEqual([]);
});

test('folders made one after another share one root path and one watcher', () => {
  const temp = emptyTemp();
  const r = run(
    script(
      "const fs = await import('node:fs');\n" +
        'const roots = new Set();\n' +
        'for (let i = 0; i < 25; i++) {\n' +
        "  temp.withTemporaryFolder('ivk-report-', (dir) => { roots.add(dir.slice(0, dir.lastIndexOf('/'))); });\n" +
        `  if (fs.readdirSync(${JSON.stringify(temp)}).length !== 0) process.exit(4);\n` +
        '}\n' +
        'process.stdout.write(JSON.stringify({ roots: roots.size, ...temp.temporaryRoots() }));',
    ),
    temp,
  );
  expect(r.status, r.stderr).toBe(0);
  const seen = JSON.parse(r.stdout) as { roots: number; paths: string[]; watchersStarted: number };
  expect(seen.roots).toBe(1);
  expect(seen.paths).toHaveLength(1);
  expect(seen.watchersStarted).toBe(1);
  expect(left(temp)).toEqual([]);
});

test('an error thrown while a folder is held leaves nothing', () => {
  const temp = emptyTemp();
  const r = run(script("temp.makeTemporaryFolder('ivk-x-');\nthrow new Error('broken');"), temp);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('broken');
  expect(left(temp)).toEqual([]);
});

test('process.exit while a folder is held leaves nothing', () => {
  const temp = emptyTemp();
  const r = run(script("temp.makeTemporaryFolder('ivk-x-');\nprocess.exit(2);"), temp);
  expect(r.status).toBe(2);
  expect(left(temp)).toEqual([]);
});

for (const signal of ['SIGINT', 'SIGTERM', 'SIGKILL'] as const) {
  test(`a process ended with ${signal} while it holds a folder leaves nothing, and still ends by the signal`, async () => {
    const temp = emptyTemp();
    const file = script("temp.makeTemporaryFolder('ivk-x-');\nsetTimeout(() => {}, 600_000);");
    await killedWhileHolding(process.execPath, [file], tmpdir(), temp, signal);
    expect(await leftAfter(temp)).toEqual([]);
    // The signal still ends it, as before: no listener keeps it running.
    const child = spawn(process.execPath, [file], { env: withTemp(emptyTemp()), stdio: 'ignore' });
    await new Promise((resolve) => setTimeout(resolve, 500));
    child.kill(signal);
    const how = await new Promise<string | null>((resolve) => child.on('exit', (_code, by) => resolve(by)));
    expect(how).toBe(signal);
  });
}
