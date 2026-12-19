// #616: the eval runner's check-tasks removes its check folders and the shared tools, also
// when a task has problems and when the runner is ended while it checks.
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { checkTask, loadTask } from '../../evals/src/task.js';
import { REPO } from '../helpers/build.js';
import { emptyTemp, killedWhileHolding, left, leftAfter, leftInProcess, withTemp } from './fixture.js';
import { spawnSync } from 'node:child_process';

vi.setConfig({ testTimeout: 180_000 });

const EVAL_CLI = join(REPO, 'evals', '.build', 'evals', 'src', 'cli.js');
const NAMES = ['TMPDIR', 'TMP', 'TEMP'] as const;

function inTemp<T>(temp: string, body: () => T): T {
  const saved = NAMES.map((name) => process.env[name]);
  for (const name of NAMES) process.env[name] = temp;
  try {
    return body();
  } finally {
    NAMES.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  }
}

test('check-tasks on every task leaves no temporary folder', () => {
  const temp = emptyTemp();
  const r = spawnSync(process.execPath, [EVAL_CLI, 'check-tasks'], { cwd: REPO, encoding: 'utf8', env: withTemp(temp) });
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  expect(left(temp)).toEqual([]);
});

test('a task with problems is checked and leaves no temporary folder', () => {
  const task = join(emptyTemp(), 'conflict-hours');
  cpSync(join(REPO, 'evals', 'tasks', 'conflict-hours'), task, { recursive: true });
  // A reference that fails its acceptance tests.
  writeFileSync(join(task, 'reference', 'hours.js'), 'throw new Error("broken reference");\n');
  const temp = emptyTemp();
  const problems = inTemp(temp, () => checkTask(loadTask(task)));
  expect(problems.length).toBeGreaterThan(0);
  expect(leftInProcess(temp)).toEqual([]);
});

for (const signal of ['SIGTERM', 'SIGKILL'] as const) {
  test(`check-tasks ended with ${signal} leaves no temporary folder`, async () => {
    const temp = emptyTemp();
    await killedWhileHolding(process.execPath, [EVAL_CLI, 'check-tasks'], REPO, temp, signal);
    expect(await leftAfter(temp)).toEqual([]);
  });
}
