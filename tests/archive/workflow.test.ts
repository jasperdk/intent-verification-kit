// The change archive-keeps-main-green (#618): the archive commits are tested by a job without the
// push credential, and the job that pushes starts no test.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from '../archive-after-merge/fixture.js';
import { compareWorkflows, runsTests, workflowAt } from './test-conditions.js';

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

// The change archive-job-environment (#666): every test-running job of the archive workflow runs
// the tests as CI's `verify` job does in a run of code (`test-conditions.ts`). It replaces the
// history-depth test of #663, which it covers.
const ciWorkflow = () => workflowAt('.github/workflows/ci.yml');
const archiveWorkflow = () => workflowAt('.github/workflows/archive.yml');
const copy = <T>(value: T): T => structuredClone(value);
const stepOf = (job: { steps: Array<{ run?: string; env?: Record<string, unknown>; uses?: string; with?: Record<string, unknown> }> }, pattern: RegExp) => {
  const step = job.steps.find((s) => (s.run !== undefined && pattern.test(s.run)) || (s.uses !== undefined && pattern.test(s.uses)));
  if (step === undefined) throw new Error(`no step matches ${pattern}`);
  return step;
};

test('every test-running job of the archive workflow tests as CI does', () => {
  expect(compareWorkflows(ciWorkflow(), archiveWorkflow())).toEqual([]);
  const archive = archiveWorkflow();
  expect(Object.keys(archive.jobs).filter((name) => runsTests(archive.jobs[name])).sort()).toEqual(['results', 'retest']);
});

test('a test condition on only one side of the comparison fails it', () => {
  const ci = ciWorkflow();
  const archive = archiveWorkflow();
  expect(compareWorkflows(ci, archive)).toEqual([]);

  // A variable only on the archive side, on its test step or its job.
  const onStep = copy(archive);
  stepOf(onStep.jobs.retest, /retest/).env = { ...stepOf(onStep.jobs.retest, /retest/).env, VITEST_EXTRA: '1' };
  expect(compareWorkflows(ci, onStep).join('\n')).toMatch(/retest: env: VITEST_EXTRA/);
  const onJob = copy(archive);
  onJob.jobs.results.env = { VITEST_EXTRA: '1' };
  expect(compareWorkflows(ci, onJob).join('\n')).toMatch(/results: env: VITEST_EXTRA/);

  // A variable only on CI's side.
  const ciExtra = copy(ci);
  stepOf(ciExtra.jobs.verify, /npm test/).env = { ...stepOf(ciExtra.jobs.verify, /npm test/).env, VITEST_EXTRA: '1' };
  expect(compareWorkflows(ciExtra, archive).join('\n')).toMatch(/env: VITEST_EXTRA/);

  // Less history, another Node version, other test arguments on one side.
  const shallow = copy(archive);
  delete stepOf(shallow.jobs.retest, /actions\/checkout/).with?.['fetch-depth'];
  expect(compareWorkflows(ci, shallow).join('\n')).toMatch(/retest: history/);
  const node = copy(ci);
  stepOf(node.jobs.verify, /actions\/setup-node/).with = { ...stepOf(node.jobs.verify, /actions\/setup-node/).with, 'node-version': 25 };
  expect(compareWorkflows(node, archive).join('\n')).toMatch(/node/);
  const command = copy(archive);
  const retestStep = stepOf(command.jobs.results, /retest/);
  retestStep.run = retestStep.run?.replace(/--test "[^"]*"/, '--test "npm test"');
  expect(compareWorkflows(ci, command).join('\n')).toMatch(/results: command/);
  // Without --test, the script's own default is what runs.
  const byDefault = copy(archive);
  const defaultStep = stepOf(byDefault.jobs.results, /retest/);
  defaultStep.run = defaultStep.run?.replace(/--test "[^"]*" /, '');
  expect(compareWorkflows(ci, byDefault).join('\n')).toMatch(/results: command/);

  // The results path is set on both sides and may differ in value.
  const elsewhere = copy(archive);
  stepOf(elsewhere.jobs.retest, /retest/).env = { ...stepOf(elsewhere.jobs.retest, /retest/).env, IVK_TEST_RESULTS: '${{ runner.temp }}/elsewhere' };
  expect(compareWorkflows(ci, elsewhere)).toEqual([]);
  const noResults = copy(ci);
  delete stepOf(noResults.jobs.verify, /npm test/).env?.IVK_TEST_RESULTS;
  expect(compareWorkflows(noResults, archive).join('\n')).toMatch(/IVK_TEST_RESULTS/);
});

test('a job the rule does not place as test-running or named fails the comparison', () => {
  const ci = ciWorkflow();
  const archive = archiveWorkflow();
  expect(compareWorkflows(ci, archive)).toEqual([]);

  // A job that runs no tests and is not named.
  const unnamed = copy(archive);
  unnamed.jobs.notify = { steps: [{ run: 'echo done' }] };
  expect(compareWorkflows(ci, unnamed).join('\n')).toMatch(/notify: runs no tests and is not named/);
  const ciUnnamed = copy(ci);
  ciUnnamed.jobs.lint = { steps: [{ run: 'npm run lint' }] };
  expect(compareWorkflows(ciUnnamed, archive).join('\n')).toMatch(/lint: runs no tests and is not named/);

  // A job that runs the tests under another name and spelling is compared, not left out.
  const another = copy(archive);
  another.jobs.again = { steps: [{ uses: 'actions/checkout@v7', with: { 'fetch-depth': 0 } }, { run: 'npx vitest run', env: { IVK_TEST_RESULTS: '/tmp/r' } }] };
  expect(compareWorkflows(ci, another).join('\n')).toMatch(/again: (node|command)/);

  // A named job that runs tests is no exemption.
  const named = copy(archive);
  named.jobs.prepare.steps.push({ run: 'npm test' });
  expect(compareWorkflows(ci, named).join('\n')).toMatch(/prepare runs tests and is also named/);
});
