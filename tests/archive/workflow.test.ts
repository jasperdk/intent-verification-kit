// The change archive-keeps-main-green (#618): the archive commits are tested by a job without the
// push credential, and the job that pushes starts no test.
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { guard } from '../../src/guard/guard.js';
import { approveAndVerify, CANONICAL_CAP, changeFiles, commitAll, git, land, mainRepo, queue, REPO, testsOf } from '../archive-after-merge/fixture.js';
import { project, write } from '../helpers/project.js';
import { ghFile, job, runFollowing } from './follow-flow.js';
import { runner } from './main-green.js';
import { compareWorkflows, runsTests, workflowAt } from './test-conditions.js';

vi.setConfig({ testTimeout: 240_000 });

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

  // Only the jobs that push (one per attempt) name a secret; every other job may only read.
  for (const [name, job] of Object.entries(jobs)) {
    if (/^archive(_\d+)?$/.test(name)) continue;
    expect(JSON.stringify(job), name).not.toContain('secrets.');
    // No job here may write; a job that makes the archive commits may also read pull requests (ai-approver).
    const readOnly = /^prepare(_\d+)?$/.test(name) ? [{ contents: 'read' }, { contents: 'read', 'pull-requests': 'read' }] : [{ contents: 'read' }];
    expect(readOnly, name).toContainEqual(job.permissions ?? { contents: 'read' });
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
  // prepare's outputs reach the push through the job's matrix (archive-follows-main).
  expect(push).toContain('${{ matrix.plan_sha256 }}');
  expect(push).toContain('${{ matrix.plan_tip }}');
  expect(archive.strategy?.matrix).toMatchObject({ plan_sha256: ['${{ needs.prepare.outputs.plan_sha256 }}'], plan_tip: ['${{ needs.prepare.outputs.tip }}'] });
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
  // The first attempt and each follow (archive-follows-main).
  const attempts = ['', '_2', '_3', '_4'];
  expect(Object.keys(archive.jobs).filter((name) => runsTests(archive.jobs[name])).sort()).toEqual(attempts.flatMap((s) => [`results${s}`, `retest${s}`]).sort());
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

// The change archive-follows-main (#710): one run holds its first attempt and three follows as
// fixed jobs, each attempt on the default branch's tip at its start, then a job that names what
// failed.
interface FollowJob extends Job {
  outputs?: Record<string, string>;
}
interface Layout {
  on: { push: { branches: string[] } };
  concurrency: { group: string; 'cancel-in-progress': boolean };
  jobs: Record<string, FollowJob>;
}
const layout = () => parse(readFileSync(join(REPO, '.github/workflows/archive.yml'), 'utf8')) as Layout;
const scriptText = () => readFileSync(join(REPO, 'scripts/archive-job.mjs'), 'utf8');
/** The follows the script allows after the first attempt. */
const maxFollows = () => Number(/const MAX_FOLLOWS = (\d+);/.exec(scriptText())?.[1] ?? 'NaN');
/** The job-name suffix of each attempt: '' for the first, `_<n>` for a follow. */
const suffixes = () => Array.from({ length: maxFollows() + 1 }, (_, i) => (i === 0 ? '' : `_${i + 1}`));
const STAGES = ['queued', 'results', 'prepare', 'retest', 'archive'] as const;
const checkoutsOf = (job: Job) => job.steps.filter((step) => step.uses?.startsWith('actions/checkout'));
const matrixOf = (job: Job) => (job.strategy?.matrix ?? {}) as Record<string, unknown>;

test("each attempt starts on the default branch's tip at that moment", () => {
  const { jobs } = layout();
  expect(maxFollows()).toBe(3);
  expect(Object.keys(jobs)).not.toContain(`queued_${maxFollows() + 2}`);
  // No job checks out or names the commit that started the run.
  expect(JSON.stringify(jobs)).not.toContain('github.sha');
  for (const [i, s] of suffixes().entries()) {
    const queued = jobs[`queued${s}`];
    expect(queued, `queued${s}`).toBeDefined();
    // queued checks out main as it is when the job starts and hands on that commit.
    expect(checkoutsOf(queued).map((c) => c.with?.ref)).toEqual(['main']);
    expect(queued.outputs?.tip).toMatch(/steps\.\w+\.outputs\.tip/);
    expect(runsOf(queued).join('\n')).toMatch(/tip=\$\(git rev-parse HEAD\)/);
    if (i === 0) {
      expect(queued.needs).toBeUndefined();
      expect(queued.if).toBeUndefined();
    } else {
      const previous = `archive${suffixes()[i - 1]}`;
      expect(needsOf(queued)).toContain(previous);
      expect(queued.if?.replace(/\s+/g, ' ')).toContain(`needs.${previous}.outputs.moved == 'true'`);
    }
    // Every other job of the attempt checks out that tip, with the attempt's number.
    for (const stage of STAGES.slice(1)) {
      const name = `${stage}${s}`;
      const job = jobs[name];
      expect(job, name).toBeDefined();
      expect(needsOf(job), name).toContain(`queued${s}`);
      expect(matrixOf(job).tip, name).toEqual([`\${{ needs.queued${s}.outputs.tip }}`]);
      expect(matrixOf(job).attempt, name).toEqual([i + 1]);
      for (const checkout of checkoutsOf(job)) expect(checkout.with?.ref, name).toBe('${{ matrix.tip }}');
    }
  }
});

test('every follow tests and archives without the credential', () => {
  const { jobs } = layout();
  expect(suffixes()).toHaveLength(4);
  for (const s of suffixes()) {
    for (const stage of ['queued', 'results', 'prepare', 'retest']) {
      const name = `${stage}${s}`;
      const job = jobs[name];
      expect(JSON.stringify(job), name).not.toContain('secrets.');
      // No job here may write. The job that makes the archive commits may also read pull requests: it
      // checks the review an approver record names (ai-approver); every other job reads contents only.
      const readOnly = stage === 'prepare' ? [{ contents: 'read' }, { contents: 'read', 'pull-requests': 'read' }] : [{ contents: 'read' }];
      expect(readOnly, name).toContainEqual(job.permissions ?? { contents: 'read' });
      for (const checkout of checkoutsOf(job)) expect(checkout.with?.['persist-credentials'], name).toBe(false);
    }
    // The tests of the tip and of each archive commit run here, the archive commits are made by the pinned tools.
    expect(runsOf(jobs[`results${s}`]).join('\n')).toMatch(/archive-job\.mjs retest .*npm test/);
    const prepare = jobs[`prepare${s}`];
    expect(runsOf(prepare).join('\n')).toMatch(/archive-job\.mjs prepare .*--tools "\$RUNNER_TEMP\//);
    for (const run of runsOf(prepare)) expect(run).not.toMatch(/\bnpm (test|run test)\b|vitest/);
    expect(prepare.outputs).toMatchObject({ commits: expect.stringContaining('steps.'), tip: expect.stringContaining('steps.'), plan_sha256: expect.stringContaining('steps.') });
    const retest = jobs[`retest${s}`];
    expect(JSON.stringify(matrixOf(retest).commit)).toContain(`needs.prepare${s}.outputs.commits`);
    expect(runsOf(retest).join('\n')).toMatch(/archive-job\.mjs retest --plan .*\$\{\{ matrix\.commit \}\}.*npm test/);
    // Artifacts are the attempt's own.
    for (const name of [`results${s}`, `prepare${s}`, `retest${s}`, `archive${s}`]) {
      for (const step of jobs[name].steps.filter((st) => st.uses?.startsWith('actions/upload-artifact') || st.uses?.startsWith('actions/download-artifact'))) {
        expect(String(step.with?.name ?? step.with?.pattern), name).toContain('${{ matrix.attempt }}');
      }
    }

    // The job with the credential starts no test, pushes only what prepare made and builds the pins itself.
    const archive = jobs[`archive${s}`];
    expect(JSON.stringify(archive).match(/secrets\.\w+/g)?.every((m) => m === 'secrets.ARCHIVE_DEPLOY_KEY')).toBe(true);
    expect(needsOf(archive)).toEqual(expect.arrayContaining([`queued${s}`, `results${s}`, `prepare${s}`, `retest${s}`]));
    const runs = runsOf(archive);
    for (const run of runs) expect(run).not.toMatch(/\bnpm\b|\bnpx\b|bin\/ivk\.js|vitest/);
    const nodeRuns = runs.filter((run) => run.includes('node '));
    expect(nodeRuns).toHaveLength(1);
    const push = nodeRuns[0];
    expect(push).toContain('node scripts/archive-job.mjs push');
    for (const part of ['--plan-sha256 "${{ matrix.plan_sha256 }}"', '--tip "${{ matrix.plan_tip }}"', '--attempt "${{ matrix.attempt }}"', '--tested "${{ matrix.tested }}"', '--tools "$RUNNER_TEMP/', '--branch main', '--push']) {
      expect(push, `archive${s}`).toContain(part);
    }
    expect(matrixOf(archive).plan_sha256).toEqual([`\${{ needs.prepare${s}.outputs.plan_sha256 }}`]);
    expect(matrixOf(archive).plan_tip).toEqual([`\${{ needs.prepare${s}.outputs.tip }}`]);
    const checkout = checkoutsOf(archive);
    expect(checkout).toHaveLength(1);
    expect(checkout[0].with).toMatchObject({ 'ssh-key': '${{ secrets.ARCHIVE_DEPLOY_KEY }}', 'fetch-depth': 0, ref: '${{ matrix.tip }}' });
  }
});

test('a newer run cancels no run under way and a replaced run loses no change', () => {
  const workflow = layout();
  expect(workflow.on.push.branches).toEqual(['main']);
  expect(workflow.concurrency).toEqual({ group: 'archive', 'cancel-in-progress': false });
  // The run that replaces a pending one starts on the tip of its own start, which holds every queue record the replaced run would have read.
  expect(checkoutsOf(workflow.jobs.queued).map((c) => c.with?.ref)).toEqual(['main']);

  const repo = mainRepo({ ...CANONICAL_CAP, ...changeFiles('a'), ...changeFiles('b'), 'tests/run.mjs': runner(['cap works', 'cap holds', ...testsOf('cap-a'), ...testsOf('cap-b')]) }, []);
  for (const id of ['a', 'b']) approveAndVerify(repo.dir, id);
  commitAll(repo.dir, 'approved and verified');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  // The run of queue-a's push was pending and replaced by the run of queue-b's push.
  land(repo, 'queue-a', [(dir) => queue(dir, 'a')]);
  land(repo, 'queue-b', [(dir) => queue(dir, 'b')]);
  const run = runFollowing(repo);
  expect(run.exitCode, run.output).toBe(0);
  expect(git(repo.origin, 'log', '--format=%s', 'main').split('\n').slice(0, 2)).toEqual(['archive: b', 'archive: a']);
});

test('every failed run of the archive job names a cause', () => {
  // The last job runs whatever happened before and names what did not succeed.
  const { jobs } = layout();
  const names = Object.keys(jobs);
  expect(names[names.length - 1]).toBe('report');
  const report = jobs.report;
  expect(report.if).toContain('always()');
  expect(needsOf(report).sort()).toEqual(names.filter((n) => n !== 'report').sort());
  expect(JSON.stringify(report)).not.toContain('secrets.');
  expect(report.permissions ?? { contents: 'read' }).toEqual({ contents: 'read' });
  const reportRun = runsOf(report).find((run) => run.includes('node scripts/archive-job.mjs report'));
  expect(reportRun).toBeDefined();
  expect(JSON.stringify(report.steps)).toContain('toJSON(needs)');

  // Each job failing, timing out (a failure to GitHub) or cancelled in turn: report names it, and each job skipped by it.
  const graph = new Map(names.filter((n) => n !== 'report').map((n) => [n, needsOf(jobs[n])]));
  const downstream = (from: string) => {
    const found = new Set<string>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const [n, needs] of graph) {
        if (found.has(n) || !needs.some((x) => x === from || found.has(x))) continue;
        found.add(n);
        grew = true;
      }
    }
    return found;
  };
  const sandbox = mainRepo({}, []);
  const reportOf = (results: Record<string, string>) => {
    const summary = ghFile('summary');
    const needs = Object.fromEntries([...graph.keys()].map((n) => [n, { result: results[n] ?? 'success', outputs: {} }]));
    return { ...job(['report', '--needs', JSON.stringify(needs)], sandbox.dir, { GITHUB_STEP_SUMMARY: summary }), summary: readFileSync(summary, 'utf8') };
  };
  for (const [failed, result] of [...[...graph.keys()].map((n): [string, string] => [n, 'failure']), ['retest_3', 'cancelled'] as [string, string]]) {
    const skipped = downstream(failed);
    const r = reportOf({ [failed]: result, ...Object.fromEntries([...skipped].map((n) => [n, 'skipped'])) });
    expect(r.exitCode, `${failed}: ${r.output}`).toBe(1);
    for (const text of [r.output, r.summary]) {
      expect(text, failed).toMatch(new RegExp(`\\b${failed}\\b[^\\n]*${result}`));
      for (const n of skipped) expect(text, `${failed} skips ${n}`).toMatch(new RegExp(`\\b${n}\\b`));
    }
  }
  // Skipped by their own condition (no move, nothing queued): no cause to name.
  const quiet = reportOf(Object.fromEntries([...graph.keys()].filter((n) => /_\d$/.test(n)).map((n) => [n, 'skipped'])));
  expect(quiet.exitCode, quiet.output).toBe(0);

  // Every non-zero exit of the script prints a cause and writes it to the step summary.
  const plan = ghFile('plan.json');
  const planDir = join(plan, '..');
  const exits: Array<[string, string[], () => void]> = [
    ['wrong usage', ['nope'], () => {}],
    ['a missing option', ['push', '--plan', planDir], () => {}],
    ['a plan that does not read', ['push', '--plan', planDir, '--plan-sha256', '', '--verdicts', planDir, '--tools', planDir, '--branch', 'main'], () => writeFileSync(plan, 'not json')],
    ['a red default branch with no reason', ['push', '--plan', planDir, '--plan-sha256', '', '--verdicts', planDir, '--tools', planDir, '--branch', 'main'], () =>
      writeFileSync(plan, JSON.stringify({ sha: git(sandbox.dir, 'rev-parse', 'HEAD'), base_red: [], entries: [], refusals: [], failures: [], lines: [] }))],
  ];
  for (const [what, args, setUp] of exits) {
    setUp();
    const withHash = args.map((a, i) => (args[i - 1] === '--plan-sha256' ? createHash('sha256').update(readFileSync(plan)).digest('hex') : a));
    const summary = ghFile('summary');
    const r = job(withHash, sandbox.dir, { GITHUB_STEP_SUMMARY: summary });
    expect(r.exitCode, what).not.toBe(0);
    const cause = r.stderr.trim();
    expect(cause, what).not.toBe('');
    expect(cause, what).not.toMatch(/:\s*$/);
    expect(readFileSync(summary, 'utf8').trim(), what).not.toBe('');
  }
});

test('the guard still fails a pull request that changes the archive job', () => {
  const { jobs } = layout();
  // The job as this change lays it out, the report job and the deploy key of every attempt included.
  expect(Object.keys(jobs)).toEqual(expect.arrayContaining([...suffixes().flatMap((s) => STAGES.map((stage) => `${stage}${s}`)), 'report']));
  for (const s of suffixes()) {
    const first = jobs[`archive${s}`].steps[0];
    expect(first.run).toContain('ARCHIVE_DEPLOY_KEY');
    expect(first.run).toContain('docs/ci.md');
    expect(first.run).toContain('exit 1');
  }
  const text = (path: string) => readFileSync(join(REPO, path), 'utf8');
  for (const path of ['.github/workflows/archive.yml', 'scripts/archive-job.mjs']) {
    const base = project({ [path]: text(path) });
    const changed = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
    cpSync(base, changed, { recursive: true });
    write(changed, { [path]: text(path).replace('MAX_FOLLOWS = 3', 'MAX_FOLLOWS = 30').replace('archive_4:', 'archive_4x:') });
    expect(text(path) === readFileSync(join(changed, path), 'utf8'), path).toBe(false);
    expect(guard({ base, head: changed }).violations.join('\n'), path).toContain(path);
    const removed = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
    cpSync(base, removed, { recursive: true, filter: (from) => !from.endsWith(path.split('/').pop()!) });
    expect(guard({ base, head: removed }).violations.join('\n'), path).toContain(path);
  }
});
