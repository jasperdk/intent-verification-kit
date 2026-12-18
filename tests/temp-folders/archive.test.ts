// #616: `ivk archive` and `ivk archive --queue` remove the folders their check runs make,
// whether the archive is made, refused, or ended while a check runs.
import { execFileSync } from 'node:child_process';
import { expect, test, vi } from 'vitest';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { emptyTemp, ivk, killedWhileHolding, left, leftAfter, RUNNER_CONFIG, specWith, writeRunner } from './fixture.js';

vi.setConfig({ testTimeout: 120_000 });

/** An approved change whose checks run the fake runner in `mode`, committed in a git repository when `committed`. */
function change(mode: 'pass' | 'fail' | 'hang', committed = false): string {
  const root = project(flow2Files('demo', { spec: specWith(mode) }), RUNNER_CONFIG);
  writeRunner(root);
  approveIntentAs(root, 'demo');
  if (committed) {
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'ignore' });
    git('init', '-q', '-b', 'main');
    git('add', '-A');
    git('commit', '-q', '-m', 'approved');
  }
  return root;
}

for (const queue of [false, true]) {
  const args = queue ? ['archive', 'demo', '--queue'] : ['archive', 'demo'];
  const name = args.join(' ');

  test(`${name} that runs its checks and succeeds leaves no temporary folder`, () => {
    const root = change('pass', queue);
    const temp = emptyTemp();
    const r = ivk(root, temp, ...args);
    expect(r.exitCode, r.out).toBe(0);
    expect(left(temp)).toEqual([]);
  });

  test(`${name} refused because a check fails leaves no temporary folder`, () => {
    const root = change('fail', queue);
    const temp = emptyTemp();
    const r = ivk(root, temp, ...args);
    expect(r.exitCode, r.out).toBe(1);
    expect(left(temp)).toEqual([]);
  });

  test(`${name} ended with SIGTERM while a check runs leaves no temporary folder`, async () => {
    const root = change('hang', queue);
    const temp = emptyTemp();
    await killedWhileHolding(process.execPath, [BIN, ...args], root, temp, 'SIGTERM');
    expect(await leftAfter(temp)).toEqual([]);
  });
}

test('archive of a change that does not exist leaves no temporary folder', () => {
  const root = change('pass');
  const temp = emptyTemp();
  expect(ivk(root, temp, 'archive', 'no-such-change').exitCode).toBe(2);
  expect(left(temp)).toEqual([]);
});
