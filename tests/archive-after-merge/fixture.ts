// The change archive-after-merge (#533): the closing pull request queues the archive and a
// job on the default branch archives it after the merge. Approvals and acceptances here are
// made by the test helpers, in temporary projects.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { write } from '../helpers/project.js';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
export const JOB = join(REPO, 'scripts/archive-job.mjs');
export const CHANGES = 'ivk/changes';
export const LEDGER = 'ivk/ledger.jsonl';

/** The test file every check of these changes selects from. */
export const TEST_FILE = 'tests/t.test.ts';
/** A check that is a test selection: `npx vitest run tests/t.test.ts -t "<name>"`. */
export const sel = (name: string) => `npx vitest run ${TEST_FILE} -t "${name}"`;

const INTENT = (cap: string) =>
  `# ${cap}\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n## Constraints\n### Constraint: A\nx\n`;
const HIGH_INTENT = (cap: string) => `${INTENT(cap)}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A spec of capability `cap` whose checks are test selections named after the capability; `unchecked` leaves constraint A unchecked. */
export function specOf(cap: string, options: { unchecked?: boolean; extraCheck?: string } = {}): string {
  return (
    `# Spec: ${cap}\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n` +
    `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${sel(`${cap} works`)}\`\n` +
    (options.extraCheck === undefined ? '' : `- CHECK: \`${options.extraCheck}\`\n`) +
    `## Constraint Checks\n### Constraint: A\n- CHECK: ${options.unchecked ? 'none (by hand)' : `\`${sel(`${cap} holds`)}\``}\n`
  );
}

/** The test names the checks of a capability select. */
export const testsOf = (cap: string) => [`${cap} works`, `${cap} holds`];

/** An open `flow: 2` change `id` that adds capability `cap` (by default `cap-<id>`). */
export function changeFiles(id: string, options: { cap?: string; risk?: 'standard' | 'high'; unchecked?: boolean } = {}): Record<string, string> {
  const { cap = `cap-${id}`, risk = 'standard' } = options;
  const dir = `${CHANGES}/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\n` +
      'performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n',
    [`${dir}/intents/${cap}/intent.md`]: risk === 'high' ? HIGH_INTENT(cap) : INTENT(cap),
    [`${dir}/specs/${cap}/spec.md`]: specOf(cap, { unchecked: options.unchecked }),
  };
}

/** The canonical capability `cap` and a delta change `id` that modifies its outcome `O` to `text`. */
export const CANONICAL_CAP = {
  'ivk/intents/cap/intent.md': INTENT('cap'),
  'ivk/intents/cap/spec.md': specOf('cap'),
  'ivk/intents/cap/capability.yaml': 'risk: standard\n',
};
export function deltaFiles(id: string, text: string): Record<string, string> {
  const dir = `${CHANGES}/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\n` +
      'performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n',
    [`${dir}/intents/cap/delta.md`]: `# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\n${text}\n`,
    [`${dir}/specs/cap/delta.md`]:
      `# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work: ${text}\n` +
      `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${sel('cap works')}\`\n`,
  };
}

/**
 * A runner for selections of `tests/t.test.ts`: it writes the JSON report the selection asks
 * for, with the selected test passed (or failed), and runs nothing.
 */
export function reportingRunner(status: 'passed' | 'failed' = 'passed'): Runner {
  return (command, cwd) => {
    const name = /-t "([^"]+)"/.exec(command)?.[1];
    const file = /--outputFile\.json="?([^"\s]+)"?/.exec(command)?.[1];
    if (name !== undefined && file !== undefined) writeFileSync(file, reportJson(cwd, [[name, status]]));
    return { command, status, exitCode: status === 'passed' ? 0 : 1, durationMs: 1, tail: '' };
  };
}

/** A Vitest JSON report of `tests/t.test.ts` in the project at `root`. */
export function reportJson(root: string, tests: Array<[string, 'passed' | 'failed']>): string {
  const assertionResults = tests.map(([title, status]) => ({ ancestorTitles: [], title, fullName: title, status, failureMessages: [] }));
  const failed = tests.some(([, s]) => s === 'failed');
  return JSON.stringify({
    numTotalTests: tests.length,
    success: !failed,
    testResults: [{ name: join(root, TEST_FILE), status: failed ? 'failed' : 'passed', message: '', assertionResults, startTime: 0, endTime: 0 }],
  });
}

/** Approve the intent of a change and verify it with passing reports. */
export function approveAndVerify(root: string, id: string): void {
  approveIntentAs(root, id);
  verifyPassing(root, id);
}

export function verifyPassing(root: string, id: string): void {
  const v = runVerify({ cwd: root, change: id, runner: reportingRunner() });
  if (v.exitCode !== 0) throw new Error(`verify ${id} failed: ${v.stdout}${v.stderr}`);
}

/** Run git in a folder as a test user. */
export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function commitAll(cwd: string, message: string): string {
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '--allow-empty', '-m', message);
  return git(cwd, 'rev-parse', 'HEAD');
}

/** Run the built CLI in a folder. */
export function ivk(cwd: string, ...args: string[]) {
  const r = spawnSync('node', [BIN, ...args], { cwd, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/**
 * The tool shim a test repository holds at `bin/ivk.js`: it logs its label to
 * `$IVK_TOOL_LOG` (`<label> <args>`) and runs the built CLI of this repository. A label
 * other than `trusted` stands for code a pull request brought in. With `guardFails`, its
 * `guard` prints a finding and exits 1.
 */
export function shim(label: string, options: { guardFails?: string } = {}): string {
  return (
    "import { appendFileSync } from 'node:fs';\n" +
    `appendFileSync(process.env.IVK_TOOL_LOG, ${JSON.stringify(label)} + ' ' + process.argv.slice(2).join(' ') + '\\n');\n` +
    (options.guardFails === undefined
      ? ''
      : `if (process.argv[2] === 'guard') { console.log(${JSON.stringify(options.guardFails)}); process.exit(1); }\n`) +
    `await import(${JSON.stringify(BIN)});\n`
  );
}

export interface MainRepo {
  /** The checkout of the default branch the job runs in. */
  dir: string;
  /** A bare repository the checkout pushes to. */
  origin: string;
  /** The test reports the job reads (`--results`). */
  results: string;
  /** The file the tool shims log to. */
  log: string;
}

/** A project on `main` in git, with the trusted tool shim, a bare `origin` and passing test reports for every capability given. */
export function mainRepo(files: Record<string, string>, caps: string[]): MainRepo {
  const dir = tmp('ivk-main-');
  write(dir, { 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\n', [LEDGER]: '', 'bin/ivk.js': shim('trusted'), ...files });
  git(dir, 'init', '-q', '-b', 'main');
  commitAll(dir, 'start');
  const origin = tmp('ivk-origin-');
  git(origin, 'init', '-q', '--bare', '-b', 'main');
  git(dir, 'remote', 'add', 'origin', origin);
  git(dir, 'push', '-q', 'origin', 'main');
  const results = tmp('ivk-results-');
  writeResults({ dir, origin, results, log: '' }, caps);
  const log = join(tmp('ivk-log-'), 'tools.log');
  writeFileSync(log, '');
  return { dir, origin, results, log };
}

/** Passing test reports for the checks of these capabilities. */
export function writeResults(repo: MainRepo, caps: string[]): void {
  const tests = caps.flatMap(testsOf).map((name): [string, 'passed'] => [name, 'passed']);
  mkdirSync(repo.results, { recursive: true });
  writeFileSync(join(repo.results, 'report.json'), reportJson(repo.dir, tests));
}

/** How a pull request lands on `main`. */
export type Landing = 'merge' | 'rebase' | 'squash';

/**
 * A pull request: a branch from `main`, each step one commit, landed on `main` as GitHub
 * would: a merge commit, its commits rebased onto `main`, or one squashed commit. Gives the
 * commit `main` is at afterwards.
 */
export function land(repo: MainRepo, name: string, steps: Array<(dir: string) => void>, how: Landing = 'merge'): string {
  const { dir } = repo;
  git(dir, 'checkout', '-q', '-b', name, 'main');
  for (const [i, step] of steps.entries()) {
    step(dir);
    commitAll(dir, `${name} ${i + 1}`);
  }
  git(dir, 'checkout', '-q', 'main');
  if (how === 'merge') git(dir, 'merge', '-q', '--no-ff', name, '-m', `Merge pull request ${name}`);
  else if (how === 'squash') {
    git(dir, 'merge', '-q', '--squash', name);
    git(dir, 'commit', '-q', '-m', `${name} (squashed)`);
  } else {
    git(dir, 'rebase', '-q', 'main', name);
    git(dir, 'checkout', '-q', 'main');
    git(dir, 'merge', '-q', '--ff-only', name);
  }
  git(dir, 'push', '-q', 'origin', 'main');
  return git(dir, 'rev-parse', 'HEAD');
}

/**
 * Queue a change, failing the test when it refuses. In-process, with checks answered by
 * `reportingRunner`: a run goes stale when another change's records change.
 */
export function queue(dir: string, id: string): void {
  const r = runArchive({ cwd: dir, change: id, queue: true, runner: reportingRunner() });
  if (r.exitCode !== 0) throw new Error(`archive ${id} --queue: ${r.stdout}${r.stderr}`);
}

/** A verdict of a commit under which validate and every canonical check pass, as the read-only jobs write it. */
const greenVerdict = (commit: string) =>
  JSON.stringify({ commit, tests: 0, validate: { exit: 0, errors: 0, issues: [] }, verify: { exit: 0, ok: true, failures: [] } });

/** Whether the job script has the subcommands of archive-keeps-main-green (prepare, retest, push). */
const jobHasSubcommands = () => readFileSync(JOB, 'utf8').includes("prepare: {");

/**
 * Run the archive job in the checkout, as the workflow does, with the tool built by doing nothing
 * (the shim is the tool). With the job of archive-keeps-main-green the run is prepare, then push,
 * with the reports in `repo.results` and a verdict for each commit under which everything passes:
 * these tests are about what is archived and in which order, not about the tests of the commits.
 */
export function runJob(repo: MainRepo, options: { push?: boolean; env?: NodeJS.ProcessEnv } = {}) {
  if (jobHasSubcommands()) return runJobInParts(repo, options);
  const tools = tmp('ivk-tools-');
  const r = spawnSync(
    'node',
    [JOB, '--results', repo.results, '--tools', tools, '--build', 'true', '--branch', 'main', ...(options.push ? ['--push'] : [])],
    { cwd: repo.dir, encoding: 'utf8', env: { ...process.env, ...options.env, IVK_TOOL_LOG: repo.log } },
  );
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr, output: `${r.stdout}${r.stderr}` };
}

function runJobInParts(repo: MainRepo, options: { push?: boolean; env?: NodeJS.ProcessEnv }) {
  const tools = tmp('ivk-tools-');
  const env = { ...process.env, ...options.env, IVK_TOOL_LOG: repo.log };
  const sha = git(repo.dir, 'rev-parse', 'HEAD');
  const results = tmp('ivk-results-');
  cpSync(repo.results, join(results, 'reports'), { recursive: true });
  writeFileSync(join(results, 'verdict.json'), greenVerdict(sha));
  const plan = tmp('ivk-plan-');
  const outputs = join(tmp('ivk-gh-'), 'output');
  writeFileSync(outputs, '');
  const prepare = spawnSync('node', [JOB, 'prepare', '--results', results, '--tools', tools, '--build', 'true', '--out', plan], {
    cwd: repo.dir,
    encoding: 'utf8',
    env: { ...env, GITHUB_OUTPUT: outputs },
  });
  if (prepare.status !== 0) return { exitCode: prepare.status, stdout: prepare.stdout, stderr: prepare.stderr, output: `${prepare.stdout}${prepare.stderr}` };
  const out = Object.fromEntries(
    readFileSync(outputs, 'utf8')
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  );
  const verdicts = tmp('ivk-verdicts-');
  for (const commit of JSON.parse(out.commits ?? '[]') as string[]) {
    mkdirSync(join(verdicts, commit), { recursive: true });
    writeFileSync(join(verdicts, commit, 'verdict.json'), greenVerdict(commit));
  }
  const push = spawnSync(
    'node',
    [JOB, 'push', '--plan', plan, '--plan-sha256', out.plan_sha256 ?? '', '--tip', out.tip ?? '', '--verdicts', verdicts, '--tools', tools, '--build', 'true', '--branch', 'main', ...(options.push ? ['--push'] : [])],
    { cwd: repo.dir, encoding: 'utf8', env },
  );
  const stdout = `${prepare.stdout}${push.stdout}`;
  const stderr = `${prepare.stderr}${push.stderr}`;
  return { exitCode: push.status, stdout, stderr, output: `${stdout}${stderr}` };
}

/** The labels of the tool shims that ran, with what they were asked. */
export const toolRuns = (repo: MainRepo) => readFileSync(repo.log, 'utf8').split('\n').filter(Boolean);

export const read = (root: string, path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null);
export const writeFile = (root: string, path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

/** Archive ids in the order of the ledger's lines. */
export const ledgerIds = (root: string) =>
  (read(root, LEDGER) ?? '')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { id: string }).id);
