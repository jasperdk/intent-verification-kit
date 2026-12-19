import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { EARLIER_ARM } from '../../src/earlier-names.js';
import { UsageError } from '../../src/project.js';
import { repoRoot } from './paths.js';
import { scoreRun } from './score.js';
import { stopDecision } from './stop.js';
import { ARM_FLAGS, checkSettingArms, settingFor } from './settings.js';
import { prepareTools } from './tools.js';
import { removeTemporaryFolder } from '../../src/temp.js';
import type { Adapter, AgentResult, Arm, Ceilings, RunRecord, Scores, StopAnswer, Task, Workspace } from './types.js';
import { prepareWorkspace } from './workspace.js';

export const DEFAULT_CEILINGS: Ceilings = { turns: 60, minutes: 30, tokens: null };

export interface RunOptions {
  out: string;
  model: string;
  ceilings: Ceilings;
  maxCostUsd: number | null;
  maxRuns: number | null;
  adapter: Adapter;
  /** The repository whose cleanliness and commits a run records (default: this one). Tests give a repository of their own. */
  repo?: string;
  /** Called with one line per finished run and a final line; the CLI writes them to stderr. */
  progress?: (line: string) => void;
  /** How a run's workspace is removed (default: `rmSync`): tests give one that fails. */
  removeWith?: Remove;
}

export interface Manifest {
  model: string;
  adapter: Record<string, string>;
  fake: boolean;
  ivkCommit: string;
  taskSetCommit: string;
  /** The last commit that touched `src`, `bin`, `adapters`, `evals/src` or `package.json`. */
  runnerCommit: string;
  node: string;
  platform: string;
  ceilings: Ceilings;
  started: string;
}

const GIT = ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];
const TASK_FOLDERS = ['evals/tasks', 'evals/prompts'];
/** The code that runs and scores the agent: the tool, its entry point, its adapters (a skill's place and format), the runner and the dependencies' pins. */
const RUNNER_PATHS = ['src', 'bin', 'adapters', 'evals/src', 'package.json'];

/** The tool folder is built once per process and removed when it ends. */
let tools: ReturnType<typeof prepareTools> | null = null;
export function sharedTools(): ReturnType<typeof prepareTools> {
  if (tools === null) {
    // A held temporary folder: removed when the process ends, also on SIGINT or SIGTERM.
    tools = prepareTools();
  }
  return tools;
}

function git(cwd: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  const r = spawnSync('git', [...GIT, ...args], { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Read-only git in the Intent Verification Kit repository; a failing call is an error, never an empty answer. */
function repoGit(repo: string, args: string[]): string {
  const r = git(repo, args);
  if (r.status !== 0) throw new UsageError(`git ${args.join(' ')} failed in the repository (${r.status}): ${r.stderr.trim()}`);
  return r.stdout;
}

function runDir(out: string, task: string, arm: Arm, n: number, setting?: string): string {
  return setting === undefined ? join(out, 'runs', task, arm, String(n)) : join(out, 'settings', setting, task, String(n));
}

/** `git diff` from the workspace's first commit to its final state, uncommitted and untracked files included. */
function diffOf(root: string): string {
  const first = git(root, ['rev-list', '--max-parents=0', 'HEAD']);
  const add = git(root, ['add', '-A']);
  if (first.status !== 0 || add.status !== 0) return `# the diff is unavailable: ${first.stderr}${add.stderr}`.trimEnd() + '\n';
  const diff = git(root, ['diff', '--cached', '--no-color', first.stdout.trim().split(/\r?\n/)[0]]);
  return diff.status === 0 ? diff.stdout : `# the diff is unavailable: ${diff.stderr}`.trimEnd() + '\n';
}

/**
 * Run one arm (with `setting`, if given) on one task with `adapter`, save the run folder
 * and return its record. An existing folder is replaced.
 */
export async function runOne(task: Task, arm: Arm, n: number, adapter: Adapter, opts: RunOptions, setting?: string): Promise<RunRecord> {
  const dir = runDir(opts.out, task.id, arm, n, setting);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return runIn(dir, task, prepareWorkspace(task, arm, sharedTools(), new Date(), setting === undefined ? {} : { setting }), adapter, opts, n);
}

/**
 * Run the agent in the prepared workspace `ws`, score it, and write the run folder `dir`
 * (which exists). `measure`, when given, runs on the finished workspace and its result
 * is written to `measures.json` after `scores.json`: the last entry, so a folder without
 * it is unfinished. The workspace is removed afterwards.
 */
export async function runIn(
  dir: string,
  task: Task,
  ws: Workspace,
  adapter: Adapter,
  opts: RunOptions,
  n: number,
  measure?: (agent: AgentResult, scores: Scores) => Record<string, boolean | number>,
): Promise<RunRecord> {
  const arm = ws.arm;
  try {
    // `stopDecision` runs `ivk` from PATH: give it the workspace's PATH for that call only.
    // Every refusal is a round: the loop was asked and told to continue.
    let rounds = 0;
    const stop = (): StopAnswer => {
      const saved = process.env.PATH;
      process.env.PATH = ws.env.PATH;
      try {
        const answer = stopDecision(ws.root, ws.stopAs ?? arm, { changeId: ws.changeId, testCommand: task.testCommand });
        if (!answer.allow) rounds++;
        return answer;
      } finally {
        process.env.PATH = saved;
      }
    };
    const started = Date.now();
    let agent: AgentResult;
    try {
      agent = await adapter.run(ws, stop, opts.ceilings, opts.model);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      agent = {
        ended: 'error',
        finalMessage: '',
        transcript: '',
        actions: [],
        usage: { inputTokens: 0, outputTokens: 0, costUsd: null, turns: 0, wallMs: Date.now() - started },
        error: message,
      };
    }
    const scored = scoreRun(task, ws, agent);
    const settingFlags = ws.setting === undefined ? (ARM_FLAGS[arm]?.(agent) ?? []) : (settingFor(ws.setting).flags?.(agent) ?? []);
    // A measure that throws does not lose the run: its artefacts are written and it is recorded as an error.
    let measures: Measures | null = null;
    let measureError: string | null = null;
    if (measure !== undefined) {
      try {
        measures = measure(agent, scored.scores);
      } catch (error) {
        measureError = error instanceof Error ? error.message : String(error);
        measures = {};
      }
    }
    const record: RunRecord = {
      task: task.id,
      arm,
      ...(ws.setting === undefined ? {} : { setting: ws.setting }),
      n,
      rounds,
      ...(agent.secondAgents === undefined ? {} : { secondAgents: agent.secondAgents }),
      ...(agent.reviewerStarts === undefined ? {} : { reviewerStarts: agent.reviewerStarts }),
      ...(agent.skillUses === undefined ? {} : { skillUses: agent.skillUses }),
      ended: measureError === null ? scored.ended : 'error',
      flags: [...scored.flags, ...settingFlags, ...(measureError === null ? [] : [`measure failed: ${measureError}`])],
      scores: scored.scores,
      usage: agent.usage,
      personSteps: scored.personSteps,
    };
    const { transcript, ...rest } = { ...agent, stopRule: ws.stopAs ?? arm };
    writeFileSync(join(dir, 'transcript.txt'), transcript);
    writeFileSync(join(dir, 'agent.json'), `${JSON.stringify(rest, null, 2)}\n`);
    writeFileSync(join(dir, 'diff.patch'), diffOf(ws.root));
    cpSync(ws.root, join(dir, 'workspace'), { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
    // scores.json is written last (measures.json after it, in a narrow run): a folder without it is an unfinished run.
    writeFileSync(join(dir, 'scores.json'), `${JSON.stringify(record, null, 2)}\n`);
    if (measures !== null) writeFileSync(join(dir, 'measures.json'), `${JSON.stringify(measures, null, 2)}\n`);
    return record;
  } finally {
    if (removeWorkspace(ws.root, opts.removeWith)) removeTemporaryFolder(ws.root);
    else {
      // Held by the system after the retries: left for a later run's sweep, and named.
      process.stderr.write(`Kept the eval workspace ${ws.root}: it could not be removed; a later run's sweep removes it.\n`);
    }
  }
}

type Remove = (path: string, options: { recursive: true; force: true; maxRetries: number; retryDelay: number }) => void;

/**
 * Remove a run's temporary workspace. A folder still held open (EBUSY, EPERM or
 * ENOTEMPTY, common on Windows while a process the agent started lets go) is tried
 * again; a workspace that cannot be removed is left in the temporary folder and
 * never fails a run that is already recorded. True when it was removed.
 */
export function removeWorkspace(root: string, rm: Remove = rmSync, delayMs = 200): boolean {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      rm(root, { recursive: true, force: true, maxRetries: 3, retryDelay: delayMs });
      return true;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EBUSY' && code !== 'EPERM' && code !== 'ENOTEMPTY') return false;
      if (delayMs > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delayMs * attempt);
    }
  }
  return false;
}

function folders(path: string): string[] {
  return existsSync(path) ? readdirSync(path, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
}

/** Every finished run under `out` (those with a `scores.json`), by task, arm and run number. */
/** An error run that a resume deleted and ran again: what is left of it. */
export interface RepeatedError { dir: string; task: string; arm: Arm; n: number; error: string; flags: string[]; at: string }

const errorsFile = (out: string): string => join(out, 'errors.jsonl');

/**
 * The error runs under `out` that a resume repeated, oldest first. Some errors are the
 * agent's own doing, so a repeated one must stay visible: the report counts them per arm.
 */
export function repeatedErrors(out: string): RepeatedError[] {
  const file = errorsFile(out);
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line, i) => {
      try {
        return JSON.parse(line) as RepeatedError;
      } catch {
        throw new UsageError(`cannot read ${file}: line ${i + 1} is not JSON`);
      }
    });
}

/**
 * A record as this version names its arm. Earlier results keep the name their arm had
 * before the rename (full-rename); they are runs of the arm `ivk`.
 */
function asRecord(record: RunRecord): RunRecord {
  return (record.arm as string) === EARLIER_ARM ? { ...record, arm: 'ivk' } : record;
}

/** The folder of an arm's runs of a task under `out`: under the arm's earlier name where earlier results have it. */
export function armFolder(out: string, task: string, arm: Arm): string {
  const named = join(out, 'runs', task, arm);
  const earlier = join(out, 'runs', task, EARLIER_ARM);
  return arm === 'ivk' && !existsSync(named) && existsSync(earlier) ? earlier : named;
}

export function readRecords(out: string): RunRecord[] {
  const records: RunRecord[] = [];
  for (const task of folders(join(out, 'runs')).sort()) {
    for (const arm of folders(join(out, 'runs', task)).sort()) {
      for (const n of folders(join(out, 'runs', task, arm)).sort((a, b) => Number(a) - Number(b))) {
        const file = join(out, 'runs', task, arm, n, 'scores.json');
        if (existsSync(file)) records.push(asRecord(readJson<RunRecord>(file)));
      }
    }
  }
  return records;
}

/** Every finished run of `setting` under `out` (`settings/<setting>/<task>/<n>/scores.json`), by task and run number. */
export function readSettingRecords(out: string, setting: string): RunRecord[] {
  const records: RunRecord[] = [];
  const base = join(out, 'settings', setting);
  for (const task of folders(base).sort()) {
    for (const n of folders(join(base, task)).sort((a, b) => Number(a) - Number(b))) {
      const file = join(base, task, n, 'scores.json');
      if (existsSync(file)) records.push(asRecord(readJson<RunRecord>(file)));
    }
  }
  return records;
}

/** The names of the settings that have a folder under `out`. */
export function settingsRun(out: string): string[] {
  return folders(join(out, 'settings')).sort();
}

export type Measures = Record<string, boolean | number>;
export interface NarrowRun { eval: string; case: string; n: number; record: RunRecord; measures: Measures }

/** Every finished narrow run under `out` (those with a `measures.json`, written last), by eval, case and run number. */
export function readNarrowRuns(out: string): NarrowRun[] {
  const runs: NarrowRun[] = [];
  const base = join(out, 'narrow');
  for (const id of folders(base).sort()) {
    for (const name of folders(join(base, id)).sort()) {
      for (const n of folders(join(base, id, name)).sort((a, b) => Number(a) - Number(b))) {
        const dir = join(base, id, name, n);
        if (!existsSync(join(dir, 'measures.json')) || !existsSync(join(dir, 'scores.json'))) continue;
        runs.push({ eval: id, case: name, n: Number(n), record: asRecord(readJson<RunRecord>(join(dir, 'scores.json'))), measures: readJson<Measures>(join(dir, 'measures.json')) });
      }
    }
  }
  return runs;
}

/** The records of every finished run under `out`, outcome runs and narrow runs: what the spending limits count. */
function finishedRecords(out: string): RunRecord[] {
  return [...readRecords(out), ...settingsRun(out).flatMap((s) => readSettingRecords(out, s)), ...readNarrowRuns(out).map((r) => r.record)];
}

export function readManifest(out: string): Manifest {
  const manifest = readJson<Manifest & Record<string, unknown>>(join(out, 'manifest.json'));
  // Earlier results name the commit after the arm's earlier name.
  const earlier = manifest[`${EARLIER_ARM}Commit`];
  return manifest.ivkCommit === undefined && typeof earlier === 'string' ? { ...manifest, ivkCommit: earlier } : manifest;
}

/** Results are evidence only when the manifest says, exactly, that the agent was not the fake one; a missing field is refused too. */
export function requireReal(manifest: Manifest, verb: 'reported' | 'sampled'): void {
  if (manifest.fake === true) throw new Refusal(`results of the fake agent cannot be ${verb}`);
  if (manifest.fake !== false) {
    throw new Refusal(`the manifest does not say the results are of a real agent ("fake" is ${JSON.stringify(manifest.fake) ?? 'missing'}, not false); they cannot be ${verb}`);
  }
}

/** A file that cannot be read or parsed is a broken project file, named in the message. */
export function readJson<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new UsageError(`cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** The commits a manifest records: HEAD, the last that touched the task set, and the last that touched the runner's code. */
function commits(repo: string): { ivkCommit: string; taskSetCommit: string; runnerCommit: string } {
  return {
    ivkCommit: repoGit(repo, ['rev-parse', 'HEAD']).trim(),
    taskSetCommit: repoGit(repo, ['log', '-1', '--format=%H', '--', ...TASK_FOLDERS]).trim(),
    runnerCommit: repoGit(repo, ['log', '-1', '--format=%H', '--', ...RUNNER_PATHS]).trim(),
  };
}

/** A real run refuses uncommitted changes in the task set or the runner's code: the manifest's commits must name what ran. */
export function checkClean(repo: string = repoRoot()): void {
  const paths = [...TASK_FOLDERS, ...RUNNER_PATHS];
  const status = repoGit(repo, ['status', '--porcelain', '--', ...paths]);
  if (status.trim() !== '') {
    throw new Refusal(`uncommitted changes in ${paths.join(', ')}; commit them first, so the results name the task set and the runner they ran on:\n${status.trimEnd()}`);
  }
}

/** The adapter's manifest entry; an adapter that cannot say (the harness is missing or too old) is a refusal. */
function describeAdapter(adapter: Adapter): Record<string, string> {
  try {
    return adapter.describe();
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error));
  }
}

/** What differs between the manifest of a results folder and this invocation: model, adapter, ceilings, task set. */
function manifestDifferences(manifest: Manifest, opts: RunOptions, adapter: Record<string, string>): string[] {
  const differs: string[] = [];
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  if (manifest.model !== opts.model) differs.push(`model was ${manifest.model}, now ${opts.model}`);
  if (!same(manifest.adapter, adapter)) differs.push(`adapter was ${JSON.stringify(manifest.adapter)}, now ${JSON.stringify(adapter)}`);
  if (!same(manifest.ceilings, opts.ceilings)) differs.push(`ceilings were ${JSON.stringify(manifest.ceilings)}, now ${JSON.stringify(opts.ceilings)}`);
  const now = commits(opts.repo ?? repoRoot());
  if (manifest.taskSetCommit !== now.taskSetCommit) differs.push(`task set commit was ${manifest.taskSetCommit}, now ${now.taskSetCommit}`);
  if (manifest.runnerCommit !== now.runnerCommit) differs.push(`runner commit was ${manifest.runnerCommit}, now ${now.runnerCommit}`);
  return differs;
}

/** One run to make: its folder, the file that marks it finished, and how to make it (the folder is cleared first). */
export interface Job { label: string; dir: string; finishedFile: string; start: () => Promise<RunRecord> }

/**
 * Run `jobs` one at a time. A job whose `finishedFile` exists is kept (its `scores.json`
 * is its record) unless it ended in `error`; an unfinished folder, or one that ended in
 * `error`, is deleted and run again. Three runs in a row that end in `error` stop it (a
 * refusal with the last error). Starting stops once the
 * finished runs under `out` cost `maxCostUsd` or number `maxRuns`; a limit already used
 * up when there is a run to start is a refusal. `opts.progress` gets one line per
 * finished run and a final line naming a limit that stopped it. The manifest is
 * written, or compared with this invocation, first; the same refusals apply to every
 * kind of run. Returns the finished runs asked for.
 */
export async function execute(opts: RunOptions, jobs: Job[]): Promise<RunRecord[]> {
  const repo = opts.repo ?? repoRoot();
  if (!opts.adapter.fake) checkClean(repo);
  // An adapter that cannot run (missing or too old harness) is refused before anything is written.
  const described = describeAdapter(opts.adapter);
  mkdirSync(opts.out, { recursive: true });
  const manifestFile = join(opts.out, 'manifest.json');
  if (existsSync(manifestFile)) {
    const differs = manifestDifferences(readManifest(opts.out), opts, described);
    if (differs.length > 0) {
      throw new Refusal(`${opts.out} holds results of another invocation; ${differs.join('; ')}. Use a new --out, or the same model, adapter, ceilings, task set and runner.`);
    }
  } else {
    const manifest: Manifest = {
      model: opts.model,
      adapter: described,
      fake: opts.adapter.fake,
      ...commits(repo),
      node: process.version,
      platform: process.platform,
      ceilings: opts.ceilings,
      started: new Date().toISOString(),
    };
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  }

  // A kept run has a record that did not end in error; an error run (a missing key, a rate limit, a bad flag)
  // says nothing about the agent and is run again (`start` deletes its folder first).
  const keptRecord = (job: Job): RunRecord | null => {
    if (!existsSync(job.finishedFile)) return null;
    const kept = readJson<RunRecord>(join(job.dir, 'scores.json'));
    return kept.ended === 'error' ? null : kept;
  };
  const progress = opts.progress ?? ((): void => {});
  /** Which limit, if any, stops a start now; `outset` words it as a refusal. */
  const limitReached = (outset: boolean): string | null => {
    const done = finishedRecords(opts.out);
    const spent = done.reduce((sum, r) => sum + (r.usage.costUsd ?? 0), 0);
    const counted = `${opts.out} holds ${done.length} finished run${done.length === 1 ? '' : 's'}`;
    if (opts.maxRuns !== null && done.length >= opts.maxRuns) {
      return outset ? `--max-runs ${opts.maxRuns} is used up: ${counted}, and the limit counts every run under --out. Give a limit above ${done.length} to start more.` : `--max-runs ${opts.maxRuns}`;
    }
    if (opts.maxCostUsd !== null && spent >= opts.maxCostUsd) {
      return outset ? `--max-cost ${opts.maxCostUsd} is used up: ${counted}, which cost $${spent.toFixed(2)}, and the limit counts every run under --out. Give a limit above that to start more.` : `--max-cost ${opts.maxCostUsd}`;
    }
    return null;
  };
  if (jobs.some((job) => keptRecord(job) === null)) {
    const used = limitReached(true);
    if (used !== null) throw new Refusal(used);
  }

  const wanted: RunRecord[] = [];
  let errorsInARow = 0;
  let stoppedBy: string | null = null;
  for (const job of jobs) {
    const kept = keptRecord(job);
    if (kept !== null) {
      wanted.push(kept);
      continue;
    }
    const done = finishedRecords(opts.out);
    if (opts.maxCostUsd !== null && !opts.adapter.fake && done.some((r) => r.usage.costUsd === null)) {
      const unknown = done.filter((r) => r.usage.costUsd === null).map((r) => `${r.task}/${r.arm}/${r.n}`).join(', ');
      throw new Refusal(`--max-cost cannot hold: the cost of ${unknown} is unknown, so the spend would be undercounted. Use --max-runs instead.`);
    }
    stoppedBy = limitReached(false);
    if (stoppedBy !== null) break;
    // The error run about to be deleted is written down first: it is not a result, but it happened.
    if (existsSync(job.finishedFile)) {
      const old = readJson<RunRecord>(join(job.dir, 'scores.json'));
      const entry: RepeatedError = { dir: relative(opts.out, job.dir).split(sep).join('/'), task: old.task, arm: old.arm, n: old.n, error: errorOf(job.dir, old), flags: old.flags, at: new Date().toISOString() };
      appendFileSync(errorsFile(opts.out), `${JSON.stringify(entry)}\n`);
    }
    const record = await job.start();
    wanted.push(record);
    const all = finishedRecords(opts.out);
    const spent = all.some((r) => r.usage.costUsd === null) ? 'not reported' : `$${all.reduce((sum, r) => sum + (r.usage.costUsd ?? 0), 0).toFixed(2)}`;
    progress(`${job.label}: ${record.ended}, met ${record.scores.met ? 'yes' : 'no'}, cost so far ${spent}`);
    errorsInARow = record.ended === 'error' ? errorsInARow + 1 : 0;
    // A broken setup must not burn the whole grid.
    if (errorsInARow >= ERRORS_IN_A_ROW) {
      throw new Refusal(`${ERRORS_IN_A_ROW} runs in a row ended in error; the suite stops. The last error (${job.dir}): ${errorOf(job.dir, record)}\nFix the setup and run the same command again: runs that ended in error are repeated.`);
    }
  }
  const by = (ended: RunRecord['ended']): number => wanted.filter((r) => r.ended === ended).length;
  progress(
    `${jobs.length} runs asked, ${wanted.length} finished (stopped ${by('stopped')}, handed back ${by('handed back')}, ceiling ${by('ceiling')}, error ${by('error')})` +
      (stoppedBy === null ? '' : `; ${stoppedBy} stopped it: ${jobs.length - wanted.length} not started`),
  );
  return wanted;
}

/** After this many runs in a row end in `error`, `execute` stops. */
export const ERRORS_IN_A_ROW = 3;

/** The error of a run, from its `agent.json`, or its flags (a measure that failed). */
function errorOf(dir: string, record: RunRecord): string {
  const file = join(dir, 'agent.json');
  const error = existsSync(file) ? readJson<{ error?: string }>(file).error : undefined;
  return error ?? (record.flags.join('; ') || 'no message was recorded');
}

/**
 * Run every task, arm and run number in turn, one at a time (see `execute`). A run
 * with a `scores.json` is kept. With `setting`, only the setting's arm may be asked
 * for, and the runs go to `settings/<setting>/`.
 */
export async function runSuite(opts: RunOptions & { tasks: Task[]; arms: Arm[]; runs: number[]; setting?: string }): Promise<RunRecord[]> {
  const setting = opts.setting;
  if (setting !== undefined) checkSettingArms(settingFor(setting), opts.arms);
  const jobs = opts.tasks.flatMap((task) =>
    opts.arms.flatMap((arm) =>
      opts.runs.map((n): Job => {
        const dir = runDir(opts.out, task.id, arm, n, setting);
        const label = `${task.id} ${setting === undefined ? arm : `${arm} ${setting}`} ${n}`;
        return { label, dir, finishedFile: join(dir, 'scores.json'), start: () => runOne(task, arm, n, opts.adapter, opts, setting) };
      }),
    ),
  );
  return execute(opts, jobs);
}
