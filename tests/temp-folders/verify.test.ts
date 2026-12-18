// #616: `ivk verify` removes the folder it writes each selection's report in, whether the
// checks pass or fail, on a usage error, and when it is ended while a check runs.
import { expect, test, vi } from 'vitest';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { emptyTemp, ivk, killedWhileHolding, left, leftAfter, RUNNER_CONFIG, specWith, writeRunner } from './fixture.js';

vi.setConfig({ testTimeout: 120_000 });

function change(mode: 'pass' | 'fail' | 'hang'): string {
  const root = project(flow2Files('demo', { spec: specWith(mode) }), RUNNER_CONFIG);
  writeRunner(root);
  approveIntentAs(root, 'demo');
  return root;
}

test('verify leaves no temporary folder when its checks pass', () => {
  const root = change('pass');
  const temp = emptyTemp();
  const r = ivk(root, temp, 'verify', 'demo');
  expect(r.exitCode, r.out).toBe(0);
  expect(left(temp)).toEqual([]);
});

test('verify leaves no temporary folder when a check fails', () => {
  const root = change('fail');
  const temp = emptyTemp();
  const r = ivk(root, temp, 'verify', 'demo');
  expect(r.exitCode, r.out).toBe(1);
  expect(left(temp)).toEqual([]);
});

test('verify leaves no temporary folder on a usage error', () => {
  const root = change('pass');
  const temp = emptyTemp();
  expect(ivk(root, temp, 'verify', 'no-such-change').exitCode).toBe(2);
  expect(left(temp)).toEqual([]);
});

for (const signal of ['SIGTERM', 'SIGINT', 'SIGKILL'] as const) {
  test(`verify ended with ${signal} while a check runs leaves no temporary folder`, async () => {
    const root = change('hang');
    const temp = emptyTemp();
    await killedWhileHolding(process.execPath, [BIN, 'verify', 'demo'], root, temp, signal);
    expect(await leftAfter(temp)).toEqual([]);
  });
}
