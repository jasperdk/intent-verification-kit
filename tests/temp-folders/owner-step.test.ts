// #616: an owner step (here `approve`, through its function with a labelled test reviewer)
// removes the index folder it builds its commit in. The one folder it leaves on purpose is
// `ivk-before-`, the copy of a file it could not put back, whose path it prints.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runApprove } from '../../src/commands/approve.js';
import { fakeTerminal } from '../helpers/cli.js';
import { flow2Files } from '../helpers/project.js';
import { repo, type Repo } from '../helpers/remote.js';
import { emptyTemp, leftInProcess } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const NAMES = ['TMPDIR', 'TMP', 'TEMP'] as const;

/** Approve c1 as a labelled test reviewer, with this process's and git's temporary folder in `temp`. */
async function approveIn(r: Repo, temp: string, env: NodeJS.ProcessEnv = {}) {
  const saved = NAMES.map((name) => process.env[name]);
  for (const name of NAMES) process.env[name] = temp;
  try {
    return await runApprove({
      cwd: r.root,
      change: 'c1',
      terminal: fakeTerminal(['', '1']),
      defaultName: () => 'Test Reviewer',
      publish: { env: { ...r.env, ...env, TMPDIR: temp, TMP: temp, TEMP: temp } },
    });
  } finally {
    NAMES.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  }
}

test('an owner step that publishes leaves no temporary folder', async () => {
  const r = repo(flow2Files('c1'));
  const temp = emptyTemp();
  const result = await approveIn(r, temp);
  expect(result.exitCode, result.stderr).toBe(0);
  expect(result.stdout).toContain('Opened the pull request');
  expect(leftInProcess(temp)).toEqual([]);
});

test('an owner step that is refused leaves no temporary folder', async () => {
  const r = repo(flow2Files('c1'));
  const temp = emptyTemp();
  const result = await approveIn(r, temp, { GH_AUTH_EXIT: '1' });
  expect(result.exitCode).toBe(1);
  expect(leftInProcess(temp)).toEqual([]);
});

test('an owner step that cannot put a file back leaves only the ivk-before- copy it prints', async () => {
  const r = repo(flow2Files('c1'));
  const file = join(r.root, 'ivk/changes/c1/change.yaml');
  writeFileSync(join(r.base, 'on-create.sh'), `printf '# edited after the step\\n' >> '${file}'\n`);
  const temp = emptyTemp();
  const result = await approveIn(r, temp);
  expect(result.exitCode, result.stderr).toBe(0);
  const entries = leftInProcess(temp);
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatch(/^ivk-before-/);
  expect(result.stdout).toContain(join(temp, entries[0]));
});
