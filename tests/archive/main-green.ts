// The change archive-keeps-main-green (#618): the archive job tests each archive commit before
// it pushes. These helpers run the job as the workflow does, job by job: `retest` of the
// commit the run is for, `prepare` (the archive commits), `retest` of each archive commit in
// a checkout of its own (a runner of its own), and `push`. Approvals and acceptances here are
// made by the test helpers, in temporary projects.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CANONICAL_CAP, CHANGES, git, JOB, type MainRepo, sel, TEST_FILE } from '../archive-after-merge/fixture.js';
import { BIN } from '../helpers/build.js';

/** The command the test projects' `retest` runs: their own test runner, `tests/run.mjs`. */
export const TEST_COMMAND = 'node tests/run.mjs';

/**
 * A test runner for a test project: it writes a Vitest JSON report of `tests/t.test.ts` to
 * `$IVK_TEST_RESULTS/report.json` with every test in `names` passed, except a test of `fails`,
 * which fails while its file exists (or always, for `always`). A test that reads what an
 * archive made canonical fails once the archive wrote that file.
 */
export function runner(names: string[], fails: Array<{ test: string; whenExists: string | 'always' }> = []): string {
  return (
    "import { existsSync, mkdirSync, writeFileSync } from 'node:fs';\n" +
    "import { join } from 'node:path';\n" +
    `const names = ${JSON.stringify(names)};\n` +
    `const fails = ${JSON.stringify(fails)};\n` +
    'const failed = (name) => fails.some((f) => f.test === name && (f.whenExists === "always" || existsSync(f.whenExists)));\n' +
    'const assertionResults = names.map((title) => ({ ancestorTitles: [], title, fullName: title, status: failed(title) ? "failed" : "passed", failureMessages: [] }));\n' +
    'const bad = assertionResults.some((a) => a.status === "failed");\n' +
    'const dir = process.env.IVK_TEST_RESULTS;\n' +
    'mkdirSync(dir, { recursive: true });\n' +
    `writeFileSync(join(dir, 'report.json'), JSON.stringify({ numTotalTests: names.length, success: !bad, testResults: [{ name: join(process.cwd(), ${JSON.stringify(TEST_FILE)}), status: bad ? 'failed' : 'passed', message: '', assertionResults, startTime: 0, endTime: 0 }] }));\n` +
    'process.exit(bad ? 1 : 0);\n'
  );
}

/**
 * A tool shim for `bin/ivk.js` whose `validate` reports an error at `path` once that file
 * exists, as an archive that leaves the project invalid would; it logs and runs the built CLI
 * otherwise.
 */
export function validateFailsShim(path: string): string {
  const report = { errors: 1, files: [{ path, issues: [{ level: 'error', line: 1, code: 'test-invalid', message: 'made invalid by the archive' }] }] };
  return (
    "import { appendFileSync, existsSync } from 'node:fs';\n" +
    "appendFileSync(process.env.IVK_TOOL_LOG, 'trusted ' + process.argv.slice(2).join(' ') + '\\n');\n" +
    `if (process.argv[2] === 'validate' && existsSync(${JSON.stringify(path)})) { console.log(${JSON.stringify(JSON.stringify(report))}); process.exit(1); }\n` +
    `await import(${JSON.stringify(BIN)});\n`
  );
}

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/**
 * Run the job script as a step of the workflow. The workflow sets IVK_TEST_RESULTS only for a
 * retest, to `<out>/reports`; the one of the test run that starts this test is never passed on.
 */
function node(args: string[], cwd: string, env: Record<string, string> = {}) {
  const full: NodeJS.ProcessEnv = { ...process.env, ...env };
  if (env.IVK_TEST_RESULTS === undefined) delete full.IVK_TEST_RESULTS;
  const r = spawnSync('node', [JOB, ...args], { cwd, encoding: 'utf8', env: full, maxBuffer: 64 * 1024 * 1024 });
  return { exitCode: r.status, signal: r.signal, stdout: r.stdout ?? '', stderr: r.stderr ?? '', output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** A checkout of its own of `commit`, as a runner of the read-only jobs has. */
function checkoutOf(repo: MainRepo, commit: string): string {
  const dir = join(tmp('ivk-runner-'), 'checkout');
  git(repo.dir, 'clone', '-q', '--no-checkout', repo.origin, dir);
  git(dir, 'fetch', '-q', repo.dir, commit);
  git(dir, 'checkout', '-q', '--detach', commit);
  return dir;
}

/** The `GITHUB_OUTPUT` lines a job wrote, as a record. */
function outputsOf(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  );
}

export interface FlowRun {
  exitCode: number | null;
  /** The signal that ended the last job that ran, if one did. */
  signal: NodeJS.Signals | null;
  /** The plan folder `prepare` wrote and the folder of the archive commits' verdicts. */
  dirs: { plan: string; verdicts: string };
  output: string;
  /** What each job printed, by job. */
  jobs: Record<string, string>;
}

export interface FlowOptions {
  push?: boolean;
  /**
   * How `push` builds the pinned tools: with this command, in a tools folder of its own, as the
   * job that pushes does on a runner of its own. Without it, `push` reuses what `prepare` built.
   */
  pushBuild?: string;
  /** More environment for one job: `retest` is each archive commit's. */
  env?: Partial<Record<'results' | 'prepare' | 'retest' | 'push', Record<string, string>>>;
}

/**
 * One run of the archive workflow on the commit the checkout is at: `results` (a `retest` of
 * that commit), `prepare`, a `retest` of each archive commit, `push`. Gives the exit code of
 * the last job that ran and what every job printed.
 */
export function runFlow(repo: MainRepo, options: FlowOptions = {}): FlowRun {
  const jobs: Record<string, string> = {};
  const envOf = (job: keyof NonNullable<FlowOptions['env']>) => options.env?.[job] ?? {};
  const sha = git(repo.dir, 'rev-parse', 'HEAD');
  const tools = tmp('ivk-tools-');

  const base = tmp('ivk-results-');
  const results = node(['retest', '--commit', sha, '--test', TEST_COMMAND, '--out', base], checkoutOf(repo, sha), {
    IVK_TOOL_LOG: repo.log,
    IVK_TEST_RESULTS: join(base, 'reports'),
    ...envOf('results'),
  });
  jobs.results = results.output;
  const out = tmp('ivk-plan-');
  const verdicts = tmp('ivk-verdicts-');
  const dirs = { plan: out, verdicts };
  if (results.exitCode !== 0) return { exitCode: results.exitCode, signal: results.signal, output: results.output, jobs, dirs };

  const prepareOutputs = join(tmp('ivk-gh-'), 'output');
  writeFileSync(prepareOutputs, '');
  const prepare = node(['prepare', '--results', base, '--tools', tools, '--build', 'true', '--out', out], repo.dir, {
    GITHUB_OUTPUT: prepareOutputs,
    IVK_TOOL_LOG: repo.log,
    ...envOf('prepare'),
  });
  jobs.prepare = prepare.output;
  if (prepare.exitCode !== 0 && prepare.exitCode !== 1) return { exitCode: prepare.exitCode, signal: prepare.signal, output: `${results.output}${prepare.output}`, jobs, dirs };
  const outputs = outputsOf(prepareOutputs);

  const commits = JSON.parse(outputs.commits ?? '[]') as string[];
  for (const commit of commits) {
    const dir = checkoutOf(repo, sha);
    const r = node(['retest', '--plan', out, '--commit', commit, '--test', TEST_COMMAND, '--out', join(verdicts, commit)], dir, {
      IVK_TOOL_LOG: repo.log,
      IVK_TEST_RESULTS: join(verdicts, commit, 'reports'),
      ...envOf('retest'),
    });
    jobs[`retest ${commit.slice(0, 12)}`] = r.output;
  }

  const push = node(
    [
      'push',
      '--plan', out,
      '--plan-sha256', outputs.plan_sha256 ?? '',
      '--tip', outputs.tip ?? '',
      '--verdicts', verdicts,
      '--tools', options.pushBuild === undefined ? tools : tmp('ivk-tools-'),
      '--build', options.pushBuild ?? 'true',
      '--branch', 'main',
      ...(options.push ? ['--push'] : []),
    ],
    repo.dir,
    { IVK_TOOL_LOG: repo.log, ...envOf('push') },
  );
  jobs.push = push.output;
  return { exitCode: push.exitCode, signal: push.signal, output: Object.values(jobs).join('\n'), jobs, dirs };
}

/** Run the workflow until a run pushes nothing new, as each push starts the next run; at most `max` runs. */
export function runUntilSettled(repo: MainRepo, max = 4): FlowRun[] {
  const runs: FlowRun[] = [];
  for (let i = 0; i < max; i++) {
    const before = git(repo.origin, 'rev-parse', 'main');
    runs.push(runFlow(repo, { push: true }));
    const after = git(repo.origin, 'rev-parse', 'main');
    if (after === before) break;
    git(repo.dir, 'fetch', '-q', 'origin', 'main');
    git(repo.dir, 'reset', '-q', '--hard', 'origin/main');
  }
  return runs;
}

/** The `change.yaml` of an open change, with a `created` date when given. */
export const changeYaml = (id: string, created?: string) =>
  `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\n${created === undefined ? '' : `created: "${created}"\n`}` +
  'performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n';

// The draft's spec modifies scenario S as the queued change does, with a BASELINE line: once the
// queued change is archived, S is as in the canonical spec, and the BASELINE line is an error.
const S_AS_MODIFIED = `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c and d\n- CHECK: \`${sel('cap works')}\`\n`;
export const waitingFiles = (baseline: boolean) => ({
  [`${CHANGES}/d/change.yaml`]: changeYaml('d', '2026-01-01'),
  [`${CHANGES}/d/intents/cap/delta.md`]: '# Delta: cap\n## ADDED Outcomes\n### Outcome: R\nA third thing is true.\n',
  [`${CHANGES}/d/specs/cap/delta.md`]:
    `# Spec delta: cap\n## ADDED Criteria\n### Criterion: CR\nServes: R\nIt SHALL hold.\n#### Scenario: SR\n- GIVEN a\n- WHEN b\n- THEN r\n- CHECK: \`${sel('cap r works')}\`\n` +
    `## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n${S_AS_MODIFIED}${baseline ? '- BASELINE: c and d already hold\n' : ''}`,
});
export const WAITING = {
  ...CANONICAL_CAP,
  [`${CHANGES}/q/change.yaml`]: changeYaml('q'),
  [`${CHANGES}/q/intents/cap/delta.md`]: '# Delta: cap\n## ADDED Outcomes\n### Outcome: P\nAnother thing is true.\n',
  [`${CHANGES}/q/specs/cap/delta.md`]:
    `# Spec delta: cap\n## ADDED Criteria\n### Criterion: CP\nServes: P\nIt SHALL hold.\n#### Scenario: SP\n- GIVEN a\n- WHEN b\n- THEN p\n- CHECK: \`${sel('cap p works')}\`\n` +
    `## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n${S_AS_MODIFIED}`,
  ...waitingFiles(true),
};

