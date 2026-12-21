// The change archive-keeps-main-green (#618): the archive commits are tested by a job without the
// push credential, and the job that pushes starts no test.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from '../archive-after-merge/fixture.js';

interface Step {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, unknown>;
}
interface Job {
  needs?: string | string[];
  if?: string;
  permissions?: Record<string, string>;
  strategy?: { matrix?: Record<string, unknown>; 'fail-fast'?: boolean };
  outputs?: Record<string, string>;
  steps: Step[];
}

const workflow = () => parse(readFileSync(join(REPO, '.github/workflows/archive.yml'), 'utf8')) as { jobs: Record<string, Job> };
const runsOf = (job: Job) => job.steps.flatMap((step) => (step.run === undefined ? [] : [step.run]));
const needsOf = (job: Job) => [job.needs ?? []].flat();

test('the archive commits are tested without the credential', () => {
  const { jobs } = workflow();
  const { prepare, retest, archive } = jobs;
  expect(prepare, 'a job "prepare" makes the archive commits').toBeDefined();
  expect(retest, 'a job "retest" tests them').toBeDefined();

  // Only the job that pushes names a secret; every other job may only read.
  for (const [name, job] of Object.entries(jobs)) {
    if (name === 'archive') continue;
    expect(JSON.stringify(job), name).not.toContain('secrets.');
    expect(job.permissions ?? { contents: 'read' }, name).toEqual({ contents: 'read' });
    for (const step of job.steps) {
      if (step.uses?.startsWith('actions/checkout')) expect(step.with?.['persist-credentials'], name).toBe(false);
    }
  }

  // prepare makes the commits with the job script and hands on the plan's hash and the tip as job outputs.
  const prepareRun = runsOf(prepare).find((run) => run.includes('node scripts/archive-job.mjs prepare'));
  expect(prepareRun).toBeDefined();
  expect(prepare.outputs).toMatchObject({ commits: expect.stringContaining('steps.'), tip: expect.stringContaining('steps.'), plan_sha256: expect.stringContaining('steps.') });
  for (const run of runsOf(prepare)) expect(run).not.toMatch(/\bnpm (test|run test)\b|vitest/);

  // retest runs the tests of each archive commit, one matrix entry per commit prepare made.
  expect(needsOf(retest)).toContain('prepare');
  expect(JSON.stringify(retest.strategy?.matrix)).toContain('needs.prepare.outputs.commits');
  const retestRun = runsOf(retest).find((run) => run.includes('node scripts/archive-job.mjs retest'));
  expect(retestRun).toBeDefined();
  expect(retestRun).toContain('${{ matrix.commit }}');
  expect(retestRun).toContain('npm test');

  // The job that pushes waits for the tests, checks the plan against prepare's outputs and starts no test.
  expect(needsOf(archive)).toEqual(expect.arrayContaining(['prepare', 'retest']));
  const runs = runsOf(archive);
  for (const run of runs) expect(run).not.toMatch(/\bnpm\b|\bnpx\b|bin\/ivk\.js|vitest/);
  const push = runs.find((run) => run.includes('node scripts/archive-job.mjs push'));
  expect(push).toBeDefined();
  expect(push).toContain('${{ needs.prepare.outputs.plan_sha256 }}');
  expect(push).toContain('${{ needs.prepare.outputs.tip }}');
  expect(push).toContain('--push');
});

// Run 50781991441: the job's test runners checked out one commit, while CI fetches the whole
// history ("a test reads the commit that moved the project folder"), so a canonical check that
// passed in CI failed in the job and main was judged not sound. The job tests as CI does.
const runsTests = (job: Job) => runsOf(job).some((run) => /\bnpm (test|run test)\b|vitest|archive-job\.mjs retest/.test(run));
const checkoutsOf = (job: Job) => job.steps.filter((step) => step.uses?.startsWith('actions/checkout'));
const workflowAt = (path: string) => parse(readFileSync(join(REPO, path), 'utf8')) as { jobs: Record<string, Job> };

test('every job of the archive workflow that runs the tests checks out the whole history, as CI does', () => {
  // CI, the reference: its job that runs the tests fetches the whole history.
  const ci = Object.entries(workflowAt('.github/workflows/ci.yml').jobs).filter(([, job]) => runsTests(job));
  expect(ci.map(([name]) => name)).toContain('verify');
  for (const [name, job] of ci) {
    for (const step of checkoutsOf(job)) expect(step.with?.['fetch-depth'], `ci.yml ${name}`).toBe(0);
  }

  const testers = Object.entries(workflow().jobs).filter(([, job]) => runsTests(job));
  expect(testers.map(([name]) => name).sort()).toEqual(['results', 'retest']);
  for (const [name, job] of testers) {
    expect(checkoutsOf(job).length, name).toBeGreaterThan(0);
    for (const step of checkoutsOf(job)) expect(step.with?.['fetch-depth'], `archive.yml ${name}: a test reads the history`).toBe(0);
  }
});
