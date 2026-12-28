// The change archive-job-environment (#666): every job of the archive workflow that runs the
// project's tests runs them under the conditions of CI's `verify` job in a run of code, and the
// comparison goes both ways. The conditions:
//
// - history: the options of each checkout that decide what history is fetched;
// - node: the options of setup-node, the cache option left out (it does not reach the tests);
// - command: the test command as it is started, with its arguments;
// - env: the environment the test command starts with, beyond the runner's own.
//
// The command and environment are found by running the test step as it is written, in a sandbox
// where `npm`, `npx` and `vitest` only record how they were started. On the archive side that step
// runs `scripts/archive-job.mjs retest`, so what the script adds, its defaults included, is part of
// what is recorded. The results path (IVK_TEST_RESULTS) must be set on both sides and may differ
// in value; the commit checked out is no condition.
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';
import { REPO } from '../archive-after-merge/fixture.js';

export interface Step {
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, unknown>;
}
export interface Job {
  env?: Record<string, unknown>;
  steps: Step[];
  [key: string]: unknown;
}
export interface Workflow {
  jobs: Record<string, Job>;
}

export const workflowAt = (path: string): Workflow => parse(readFileSync(join(REPO, path), 'utf8')) as Workflow;

/** A step that runs the project's tests: by what it runs, never by a name. */
export const TEST_RUN = /\bnpm (test|run test)\b|\bvitest\b|archive-job\.mjs retest\b/;
const testSteps = (job: Job) => job.steps.filter((step) => step.run !== undefined && TEST_RUN.test(step.run));
export const runsTests = (job: Job) => testSteps(job).length > 0;

/**
 * Every job of both workflows that runs no tests, named, with why it is not compared. A job that
 * runs tests is compared whatever its name; a job neither compared nor named here fails.
 */
export const NOT_COMPARED: Record<'ci' | 'archive', Record<string, string>> = {
  ci: {
    replay: 'replays the red runs a pull request adds on the code at each red commit; no run of the code under test',
  },
  archive: {
    ...Object.fromEntries(
      ['', '_2', '_3', '_4'].flatMap((s) => [
        [`queued${s}`, 'lists the queued changes with the shell'],
        [`prepare${s}`, 'makes the archive commits with the pinned tools; runs no test'],
        [`archive${s}`, 'checks and pushes; starts no test'],
      ]),
    ),
    report: 'names each job that did not succeed; runs no test',
  },
};

/** The results path: set on both sides, its value may differ. */
const RESULTS = 'IVK_TEST_RESULTS';
const HISTORY = { 'fetch-depth': 1, 'fetch-tags': false, filter: '', 'sparse-checkout': '' } as Record<string, unknown>;
const NOT_REACHING = ['cache', 'cache-dependency-path'];
/** What a shell sets for itself, which differs with how many shells are nested. */
const SHELL_OWN = new Set(['PWD', 'OLDPWD', 'SHLVL', '_']);

export interface Conditions {
  history: Array<Record<string, unknown>>;
  node: Array<Record<string, unknown>>;
  command: string[];
  env: Record<string, string>;
}

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));
const sh = (cwd: string, ...args: string[]) => {
  const r = spawnSync(args[0], args.slice(1), { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};

let shared: ReturnType<typeof makeSandbox> | undefined;
/** The one sandbox of this test file, removed when the process ends. */
function sandbox() {
  if (shared === undefined) {
    const made = makeSandbox();
    process.once('exit', () => rmSync(made.root, { recursive: true, force: true }));
    shared = made;
  }
  return shared;
}

/** A git project the test step runs in: the job script of this repository and a tool that only answers. */
function makeSandbox() {
  const root = tmp('ivk-conditions-');
  const dir = join(root, 'checkout');
  const fakes = join(root, 'fakes');
  const runnerTemp = join(root, 'runner-temp');
  const record = join(root, 'record.json');
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  mkdirSync(join(dir, 'bin'), { recursive: true });
  mkdirSync(fakes);
  mkdirSync(join(runnerTemp, 'archive-plan'), { recursive: true });
  copyFileSync(join(REPO, 'scripts/archive-job.mjs'), join(dir, 'scripts/archive-job.mjs'));
  writeFileSync(
    join(dir, 'bin/ivk.js'),
    "console.log(process.argv[2] === 'validate' ? JSON.stringify({ errors: 0, files: [] }) : JSON.stringify({ ok: true, failures: [] }));\n",
  );
  const git = (...args: string[]) => sh(dir, 'git', '-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args);
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'start');
  git('bundle', 'create', '-q', join(runnerTemp, 'archive-plan', 'archive.bundle'), 'HEAD', 'main');
  const recorder = join(root, 'recorder.cjs');
  writeFileSync(
    recorder,
    `require('node:fs').writeFileSync(${JSON.stringify(record)}, JSON.stringify({ argv: process.argv.slice(2), env: process.env }));\n`,
  );
  for (const name of ['npm', 'npx', 'vitest']) {
    writeFileSync(join(fakes, name), `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(recorder)} ${name} "$@"\n`);
    chmodSync(join(fakes, name), 0o755);
  }
  const base = { PATH: [fakes, dirname(process.execPath), '/usr/bin', '/bin'].join(':'), HOME: root, RUNNER_TEMP: runnerTemp };
  const sha = git('rev-parse', 'HEAD');
  const run = (text: string, env: Record<string, string>) => {
    rmSync(record, { force: true });
    const r = spawnSync('sh', ['-c', text], { cwd: dir, env: { ...base, ...env }, encoding: 'utf8' });
    if (!existsSync(record)) throw new Error(`no test command started by: ${text}\n${r.stdout}${r.stderr}`);
    git('checkout', '-q', '--detach', sha);
    return JSON.parse(readFileSync(record, 'utf8')) as { argv: string[]; env: Record<string, string> };
  };
  // What the runner's own shell gives a command, without any variable of a step or job.
  const ambient = run('npm', {}).env;
  return { root, sha, runnerTemp, run, ambient };
}

/** A workflow expression as it reads on the runner; an expression the comparison does not know fails it. */
function expand(text: string, values: Record<string, string>): string {
  return text.replace(/\$\{\{\s*([^}]+?)\s*\}\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`the comparison does not know the expression \${{ ${name} }}`);
    return values[name];
  });
}

const known = new Map<string, Conditions>();

/** The conditions a test-running job runs its tests under; a job read before is not run again. */
export function conditionsOf(job: Job): Conditions {
  const key = JSON.stringify(job);
  const before = known.get(key);
  if (before !== undefined) return before;
  const conditions = conditionsRun(job);
  known.set(key, conditions);
  return conditions;
}

function conditionsRun(job: Job): Conditions {
  const steps = testSteps(job);
  if (steps.length !== 1) throw new Error(`a test-running job has one test step, not ${steps.length}`);
  const box = sandbox();
  {
    const values = { 'github.sha': box.sha, 'matrix.commit': box.sha, 'matrix.tip': box.sha, 'runner.temp': box.runnerTemp };
    const env = (record?: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(record ?? {}).map(([k, v]) => [k, expand(String(v), values)]));
    const given = { ...env(job.env), ...env(steps[0].env) };
    const started = box.run(expand(steps[0].run ?? '', values), given);
    const effective = Object.fromEntries(Object.entries(started.env).filter(([k, v]) => box.ambient[k] !== v && !SHELL_OWN.has(k)));
    const withOf = (prefix: string, defaults: Record<string, unknown> = {}, drop: string[] = []) =>
      job.steps
        .filter((step) => step.uses?.startsWith(prefix))
        .map((step) => Object.fromEntries(Object.entries({ ...defaults, ...(step.with ?? {}) }).filter(([k]) => !drop.includes(k) && (prefix !== 'actions/checkout@' || k in HISTORY))));
    return {
      history: withOf('actions/checkout@', HISTORY),
      node: withOf('actions/setup-node@', {}, NOT_REACHING),
      command: started.argv,
      env: effective,
    };
  }
}

/** How two jobs' conditions differ, in both directions: empty when they are the same. */
export function differences(ci: Conditions, archive: Conditions): string[] {
  const out: string[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(ci.history, archive.history)) out.push(`history: CI ${JSON.stringify(ci.history)}, archive ${JSON.stringify(archive.history)}`);
  if (!same(ci.node, archive.node)) out.push(`node: CI ${JSON.stringify(ci.node)}, archive ${JSON.stringify(archive.node)}`);
  if (!same(ci.command, archive.command)) out.push(`command: CI ${JSON.stringify(ci.command)}, archive ${JSON.stringify(archive.command)}`);
  for (const [side, env] of [['CI', ci.env], ['archive', archive.env]] as const) {
    if (env[RESULTS] === undefined) out.push(`env: ${RESULTS} (the results path) is not set on the ${side} side`);
  }
  const keys = new Set([...Object.keys(ci.env), ...Object.keys(archive.env)].filter((k) => k !== RESULTS));
  for (const key of [...keys].sort()) {
    if (ci.env[key] !== archive.env[key]) out.push(`env: ${key} is ${JSON.stringify(ci.env[key] ?? null)} in CI, ${JSON.stringify(archive.env[key] ?? null)} in the archive job`);
  }
  return out;
}

/** The jobs of a workflow by place: compared (they run tests), named as not compared, or unplaced. */
export function placed(workflow: Workflow, named: Record<string, string>) {
  const compared: string[] = [];
  const problems: string[] = [];
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (runsTests(job)) {
      compared.push(name);
      if (name in named) problems.push(`${name} runs tests and is also named as not compared`);
    } else if (!(name in named)) problems.push(`${name}: runs no tests and is not named as not compared, so the rule does not place it`);
  }
  for (const name of Object.keys(named)) if (!(name in workflow.jobs)) problems.push(`${name} is named as not compared but is no job`);
  return { compared, problems };
}

/** Every problem of the comparison of CI's workflow with the archive workflow: empty when the archive job tests as CI does. */
export function compareWorkflows(ci: Workflow, archive: Workflow, named = NOT_COMPARED): string[] {
  const ciPlace = placed(ci, named.ci);
  const archivePlace = placed(archive, named.archive);
  const problems = [...ciPlace.problems.map((p) => `ci.yml ${p}`), ...archivePlace.problems.map((p) => `archive.yml ${p}`)];
  if (!ciPlace.compared.includes('verify')) problems.push('ci.yml: the job "verify", the reference, runs no tests');
  if (archivePlace.compared.length === 0) problems.push('archive.yml: no job runs the tests');
  if (problems.length > 0) return problems;
  const reference = conditionsOf(ci.jobs.verify);
  for (const name of ciPlace.compared.filter((n) => n !== 'verify')) {
    for (const d of differences(reference, conditionsOf(ci.jobs[name]))) problems.push(`ci.yml ${name}: ${d}`);
  }
  for (const name of archivePlace.compared) {
    for (const d of differences(reference, conditionsOf(archive.jobs[name]))) problems.push(`archive.yml ${name}: ${d}`);
  }
  return problems;
}
