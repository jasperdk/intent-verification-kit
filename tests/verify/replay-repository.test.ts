import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { runInstructions } from '../../src/commands/instructions.js';
import { REPO } from '../helpers/build.js';

const read = (path: string) => readFileSync(join(REPO, path), 'utf8');
const flat = (path: string) => read(path).replace(/\s+/g, ' ');

interface Job {
  if?: string;
  steps: Array<{ uses?: string; run?: string; with?: Record<string, unknown>; env?: Record<string, string> }>;
}

test('this repository replays in CI', () => {
  const workflow = parse(read('.github/workflows/ci.yml'));
  const jobs = Object.values(workflow.jobs as Record<string, Job>).filter((job) => job.steps.some((s) => s.run?.includes('--replay')));
  expect(jobs).toHaveLength(1);
  const [job] = jobs;
  // Only a pull request has a base branch to compare with.
  expect(job.if).toBe("github.event_name == 'pull_request'");
  // The red commits are in the history, which a shallow checkout leaves out.
  expect(job.steps.find((s) => s.uses?.startsWith('actions/checkout@'))?.with?.['fetch-depth']).toBe(0);
  const step = job.steps.find((s) => s.run?.includes('--replay'))!;
  expect(step.run).toBe('node bin/openintend.js verify --replay --since "origin/$BASE_REF"');
  expect(step.env?.BASE_REF).toBe('${{ github.base_ref }}');
  // It runs the pull request's code, which the workflow that runs from the base branch never does.
  expect(workflow.on).not.toHaveProperty('pull_request_target');
  expect(read('.github/workflows/openintend-guard.yml')).not.toContain('--replay');

  const { verify } = parse(read('openintend/config.yaml'));
  expect(verify.test_paths).toContain('tests/**');
  // The packages are linked one by one: the build stamps of the tests live in node_modules/.cache.
  expect(verify.replay_setup).toContain('"$OPENINTEND_CHECKOUT"/node_modules/*');
  expect(verify.replay_required ?? false).toBe(false);
});

test('the documents say how to replay and its limits', () => {
  const page = flat('docs/commands/verify.md');
  expect(page).toContain('## Replay a red run: `--replay`');
  for (const phrase of ['verify.test_paths', 'verify.replay_setup', 'OPENINTEND_CHECKOUT', '--since', 'REPLAY: none (<reason>)', 'cannot replay', 'merge the default branch, do not rebase']) {
    expect(page, phrase).toContain(phrase);
  }
  // A squash merge loses the red commit as a rebase does.
  expect(page).toContain('A squash merge drops the red commit too');
  expect(page).toContain('use a merge commit');
  // What a replay does not show.
  expect(page).toContain('replayed with the present dependencies');
  expect(page).toContain('with your permissions');
  expect(page).toContain("that today's tests fail on the code at red");
  expect(flat('docs/ci.md')).toContain('verify --replay --since');
  for (const key of ['verify.test_paths', 'verify.replay_setup', 'verify.replay_required']) expect(flat('docs/file-formats.md'), key).toContain(`\`${key}\``);
  expect(flat('docs/file-formats.md')).toContain('kind: replay');
  const readme = flat('README.md');
  expect(readme).toContain('docs/commands/verify.md#replay-a-red-run---replay');
  expect(readme).not.toContain('a red run written by hand is not detected');
  const loop = runInstructions({ cwd: REPO, artefact: 'loop' }).stdout.replace(/\s+/g, ' ');
  expect(loop).toContain('Commit the spec and the tests before the red run');
  expect(loop).toContain('do not rebase');
});
