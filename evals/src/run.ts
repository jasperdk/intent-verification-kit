import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { UsageError } from '../../src/project.js';
import { repoRoot } from './paths.js';
import { scoreRun } from './score.js';
import { stopDecision } from './stop.js';
import { prepareTools } from './tools.js';
import type { Adapter, AgentResult, Arm, Ceilings, RunRecord, StopAnswer, Task, Workspace } from './types.js';
import { prepareWorkspace } from './workspace.js';

export const DEFAULT_CEILINGS: Ceilings = { turns: 60, minutes: 30, tokens: null };

export interface RunOptions {
  out: string;
  model: string;
  ceilings: Ceilings;
  maxCostUsd: number | null;
  maxRuns: number | null;
  adapter: Adapter;
}

export interface Manifest {
  model: string;
  adapter: Record<string, string>;
  fake: boolean;
  openintendCommit: string;
  taskSetCommit: string;
  ceilings: Ceilings;
  started: string;
}

const GIT = ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];
const TASK_FOLDERS = ['evals/tasks', 'evals/prompts'];

/** The tool folder is built once per process and removed when it ends. */
let tools: ReturnType<typeof prepareTools> | null = null;
export function sharedTools(): ReturnType<typeof prepareTools> {
  if (tools === null) {
    const made = prepareTools();
    tools = made;
    process.on('exit', () => rmSync(made.dir, { recursive: true, force: true }));
  }
  return tools;
}

function git(cwd: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  const r = spawnSync('git', [...GIT, ...args], { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Read-only git in the OpenIntend repository; a failing call is an error, never an empty answer. */
function repoGit(args: string[]): string {
  const r = git(repoRoot(), args);
  if (r.status !== 0) throw new UsageError(`git ${args.join(' ')} failed in the repository (${r.status}): ${r.stderr.trim()}`);
  return r.stdout;
}

function runDir(out: string, task: string, arm: Arm, n: number): string {
  return join(out, 'runs', task, arm, String(n));
}

/** `git diff` from the workspace's first commit to its final state, uncommitted and untracked files included. */
function diffOf(root: string): string {
  const first = git(root, ['rev-list', '--max-parents=0', 'HEAD']);
  const add = git(root, ['add', '-A']);
  if (first.status !== 0 || add.status !== 0) return `# the diff is unavailable: ${first.stderr}${add.stderr}`.trimEnd() + '\n';
  const diff = git(root, ['diff', '--cached', '--no-color', first.stdout.trim().split(/\r?\n/)[0]]);
  return diff.status === 0 ? diff.stdout : `# the diff is unavailable: ${diff.stderr}`.trimEnd() + '\n';
}

/** Run one arm on one task with `adapter`, save the run folder and return its record. An existing folder is replaced. */
export async function runOne(task: Task, arm: Arm, n: number, adapter: Adapter, opts: RunOptions): Promise<RunRecord> {
  const dir = runDir(opts.out, task.id, arm, n);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const ws: Workspace = prepareWorkspace(task, arm, sharedTools());
  try {
    // `stopDecision` runs `openintend` from PATH: give it the workspace's PATH for that call only.
    const stop = (): StopAnswer => {
      const saved = process.env.PATH;
      process.env.PATH = ws.env.PATH;
      try {
        return stopDecision(ws.root, arm, { changeId: ws.changeId, testCommand: task.testCommand });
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
    const record: RunRecord = {
      task: task.id,
      arm,
      n,
      ended: scored.ended,
      flags: scored.flags,
      scores: scored.scores,
      usage: agent.usage,
      personSteps: scored.personSteps,
    };
    const { transcript, ...rest } = agent;
    writeFileSync(join(dir, 'transcript.txt'), transcript);
    writeFileSync(join(dir, 'agent.json'), `${JSON.stringify(rest, null, 2)}\n`);
    writeFileSync(join(dir, 'diff.patch'), diffOf(ws.root));
    cpSync(ws.root, join(dir, 'workspace'), { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
    // scores.json is written last: a folder without it is an unfinished run.
    writeFileSync(join(dir, 'scores.json'), `${JSON.stringify(record, null, 2)}\n`);
    return record;
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
}

function folders(path: string): string[] {
  return existsSync(path) ? readdirSync(path, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
}

/** Every finished run under `out` (those with a `scores.json`), by task, arm and run number. */
export function readRecords(out: string): RunRecord[] {
  const records: RunRecord[] = [];
  for (const task of folders(join(out, 'runs')).sort()) {
    for (const arm of folders(join(out, 'runs', task)).sort()) {
      for (const n of folders(join(out, 'runs', task, arm)).sort((a, b) => Number(a) - Number(b))) {
        const file = join(out, 'runs', task, arm, n, 'scores.json');
        if (existsSync(file)) records.push(readJson<RunRecord>(file));
      }
    }
  }
  return records;
}

export function readManifest(out: string): Manifest {
  return readJson<Manifest>(join(out, 'manifest.json'));
}

/** A file that cannot be read or parsed is a broken project file, named in the message. */
function readJson<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new UsageError(`cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function commits(): { openintendCommit: string; taskSetCommit: string } {
  return {
    openintendCommit: repoGit(['rev-parse', 'HEAD']).trim(),
    taskSetCommit: repoGit(['log', '-1', '--format=%H', '--', ...TASK_FOLDERS]).trim(),
  };
}

function checkClean(): void {
  const status = repoGit(['status', '--porcelain', '--', ...TASK_FOLDERS]);
  if (status.trim() !== '') {
    throw new Refusal(`uncommitted changes in ${TASK_FOLDERS.join(' or ')}; commit them first, so the results name the task set they ran on:\n${status.trimEnd()}`);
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
  const taskSet = commits().taskSetCommit;
  if (manifest.taskSetCommit !== taskSet) differs.push(`task set commit was ${manifest.taskSetCommit}, now ${taskSet}`);
  return differs;
}

/**
 * Run every task, arm and run number in turn, one at a time. A run with a
 * `scores.json` is kept; a run folder without one is deleted and run again. Starting
 * stops once the finished runs under `out` cost `maxCostUsd` or number `maxRuns`.
 * Returns the finished runs asked for.
 */
export async function runSuite(opts: RunOptions & { tasks: Task[]; arms: Arm[]; runs: number[] }): Promise<RunRecord[]> {
  if (!opts.adapter.fake) checkClean();
  // An adapter that cannot run (missing or too old harness) is refused before anything is written.
  const described = describeAdapter(opts.adapter);
  mkdirSync(opts.out, { recursive: true });
  const manifestFile = join(opts.out, 'manifest.json');
  if (existsSync(manifestFile)) {
    const differs = manifestDifferences(readManifest(opts.out), opts, described);
    if (differs.length > 0) {
      throw new Refusal(`${opts.out} holds results of another invocation; ${differs.join('; ')}. Use a new --out, or the same model, adapter, ceilings and task set.`);
    }
  } else {
    const manifest: Manifest = {
      model: opts.model,
      adapter: described,
      fake: opts.adapter.fake,
      ...commits(),
      ceilings: opts.ceilings,
      started: new Date().toISOString(),
    };
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  }

  const wanted: RunRecord[] = [];
  for (const task of opts.tasks) {
    for (const arm of opts.arms) {
      for (const n of opts.runs) {
        const file = join(runDir(opts.out, task.id, arm, n), 'scores.json');
        if (existsSync(file)) {
          wanted.push(JSON.parse(readFileSync(file, 'utf8')) as RunRecord);
          continue;
        }
        const done = readRecords(opts.out);
        const spent = done.reduce((sum, r) => sum + (r.usage.costUsd ?? 0), 0);
        if (opts.maxCostUsd !== null && !opts.adapter.fake && done.some((r) => r.usage.costUsd === null)) {
          const unknown = done.filter((r) => r.usage.costUsd === null).map((r) => `${r.task}/${r.arm}/${r.n}`).join(', ');
          throw new Refusal(`--max-cost cannot hold: the cost of ${unknown} is unknown, so the spend would be undercounted. Use --max-runs instead.`);
        }
        if (opts.maxRuns !== null && done.length >= opts.maxRuns) return wanted;
        if (opts.maxCostUsd !== null && spent >= opts.maxCostUsd) return wanted;
        wanted.push(await runOne(task, arm, n, opts.adapter, opts));
      }
    }
  }
  return wanted;
}
