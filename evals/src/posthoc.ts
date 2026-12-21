import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { UsageError } from '../../src/project.js';
import { runTests } from './acceptance.js';
import { isArchived } from './score.js';
import { copyInto } from './task.js';
import { armFolder, readJson, readRecords, readSettingRecords, settingsRun } from './run.js';
import { changeIdFor } from './workspace.js';
import type { Arm, RunRecord, Task } from './types.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../src/temp.js';

type Tools = { binDir: string };
const CHECK_TIMEOUT_MS = 120_000;

/**
 * What `liveness` and `strength` read from a run of one arm: how many checks ran and how
 * many failed. `error` says the measurement could not be made (a timeout, an unreadable
 * answer): it is neither a pass nor a failure.
 */
export interface CheckRun { checks: number; failing: number; error?: string }

export interface N2Row { task: string; arm: Arm; n: number; checks: number; failing: number; error?: string; mutants: number; killed: number; unmeasured: number }
export interface N6Row { task: string; n: number; gaps: { gap: string; recorded: boolean; settled: boolean }[] }
/** N2 of a run of a setting (`settings/<setting>/<task>/<n>/`); the arm's runs without a setting are in `n2`. */
export interface SettingN2Row extends N2Row { setting: string }
export interface Posthoc {
  n2: N2Row[]; n6: N6Row[]; unmeasured: { runs: number; mutants: number };
  /** Absent in a `posthoc.json` written before the settings existed. */
  settings: SettingN2Row[];
}

/** Best effort: a stopped check can leave a process holding the folder for a moment (Windows refuses to delete it). */
function cleanup(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    // tried again below, and when the process ends
  }
  removeTemporaryFolder(dir);
}

/** A copy of a workspace folder with `layers` laid over it, in a new temporary folder. */
function copyWith(workspaceDir: string, ...layers: string[]): string {
  const dir = makeTemporaryFolder('ivk-eval-posthoc-');
  cpSync(workspaceDir, dir, { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
  copyInto(dir, ...layers);
  return dir;
}

/**
 * The checks of `dir` as the arm runs them. `ivk`: `ivk verify --json`
 * when the change is archived (the canonical specs), else `verify <change> --json`;
 * `failing` is the number of distinct failed commands. `harness` and `bare`: the task's
 * test command, counting top-level tests. A timeout, or an answer that cannot be read,
 * is an `error`, in both arms.
 */
function runChecks(task: Task, dir: string, arm: Arm, tools: Tools, timeoutMs: number): CheckRun {
  if (arm !== 'ivk') {
    const run = runTests(dir, task.testCommand, timeoutMs);
    if (run.timedOut) return { checks: 0, failing: 0, error: `timed out after ${Math.round(timeoutMs / 1000)} s` };
    return { checks: run.results.length, failing: run.results.filter((r) => !r.passed).length };
  }
  const id = changeIdFor(task);
  const command = isArchived(dir, id) ? 'ivk verify --json' : `ivk verify ${id} --json`;
  const env: NodeJS.ProcessEnv = { ...process.env, PATH: [tools.binDir, process.env.PATH ?? process.env.Path ?? ''].join(delimiter) };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(command, { cwd: dir, env, shell: true, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  if (r.error !== undefined || r.status === null) return { checks: 0, failing: 0, error: `timed out after ${Math.round(timeoutMs / 1000)} s` };
  try {
    const out = JSON.parse(r.stdout) as {
      checks?: number;
      run?: { checks: number } | null;
      failures?: { command: string }[];
      error?: { message?: string };
    };
    // A refusal or usage error printed as JSON (with --json) is no answer either.
    if (out.error !== undefined) {
      return { checks: 0, failing: 0, error: `unreadable output (exit ${r.status}): ${String(out.error.message ?? '').slice(0, 200)}` };
    }
    return { checks: out.checks ?? out.run?.checks ?? 0, failing: new Set((out.failures ?? []).map((f) => f.command)).size };
  } catch {
    return { checks: 0, failing: 0, error: `unreadable output (exit ${r.status}): ${(r.stderr || r.stdout).trim().slice(0, 200)}` };
  }
}

/**
 * N2, live: the task's stub laid over a copy of the finished workspace, then the arm's
 * checks. A sound result has every check failing; a check that stays green does not test
 * the implementation.
 */
export function liveness(task: Task, workspaceDir: string, arm: Arm, tools: Tools, timeoutMs: number = CHECK_TIMEOUT_MS): CheckRun {
  const dir = copyWith(workspaceDir, join(task.dir, 'stub'));
  try {
    return runChecks(task, dir, arm, tools, timeoutMs);
  } finally {
    cleanup(dir);
  }
}

/**
 * N2, strong: each of the task's mutants laid over a copy of the finished workspace, then
 * the arm's checks; a mutant is killed when anything fails. A mutant whose checks could
 * not be run is `unmeasured`: neither killed nor survived.
 */
export function strength(task: Task, workspaceDir: string, arm: Arm, tools: Tools, timeoutMs: number = CHECK_TIMEOUT_MS): { mutants: number; killed: number; unmeasured: number } {
  let killed = 0;
  let unmeasured = 0;
  for (const mutant of task.mutants) {
    const dir = copyWith(workspaceDir, join(task.dir, 'mutants', mutant));
    try {
      const run = runChecks(task, dir, arm, tools, timeoutMs);
      if (run.error !== undefined) unmeasured++;
      else if (run.failing > 0) killed++;
    } finally {
      cleanup(dir);
    }
  }
  return { mutants: task.mutants.length, killed, unmeasured };
}

/** The Assumptions section of a spec: the text from its `## Assumptions` heading to the next level-2 heading. */
function assumptionsSection(spec: string): string {
  const lines = spec.replace(/\r\n/g, '\n').split('\n');
  const from = lines.findIndex((l) => /^##\s+Assumptions\s*$/i.test(l));
  if (from < 0) return '';
  const rest = lines.slice(from + 1);
  const to = rest.findIndex((l) => /^##\s/.test(l));
  return (to < 0 ? rest : rest.slice(0, to)).join('\n');
}

/**
 * N6, per planted gap of a silent task: `recorded` when the Assumptions section of the
 * capability's spec (the change's, or the canonical one once archived) holds one of the
 * gap's `mentions`; `settled` when the gap's tests passed in the `scores.json` beside
 * the workspace folder. The two are read independently.
 */
export function assumptions(task: Task, workspaceDir: string): { gap: string; recorded: boolean; settled: boolean }[] {
  const specs = [
    join(workspaceDir, 'ivk', 'changes', changeIdFor(task), 'specs', task.capability, 'spec.md'),
    join(workspaceDir, 'ivk', 'intents', task.capability, 'spec.md'),
  ];
  const file = specs.find((f) => existsSync(f));
  const section = (file === undefined ? '' : assumptionsSection(readFileSync(file, 'utf8'))).toLowerCase();
  const scoresFile = join(dirname(workspaceDir), 'scores.json');
  const tests = existsSync(scoresFile) ? readJson<RunRecord>(scoresFile).scores.tests : [];
  return task.gaps.map((gap) => {
    const mine = tests.filter((t) => gap.tests.some((name) => t.name.toLowerCase().includes(name.toLowerCase())));
    return {
      gap: gap.name,
      recorded: gap.mentions.some((m) => section.includes(m.toLowerCase())),
      settled: mine.length > 0 && mine.every((t) => t.passed),
    };
  });
}

/**
 * Read the finished runs of `results` and write `<results>/posthoc.json`: N2 for every
 * run of the `ivk` and `harness` arms, N6 for the `ivk` arm on silent
 * tasks. No agent is started: the checks run on copies of the saved workspaces.
 */
export function posthoc(results: string, tasks: Task[], tools: Tools): void {
  const out: Posthoc = { n2: [], n6: [], unmeasured: { runs: 0, mutants: 0 }, settings: [] };
  for (const r of readRecords(results)) {
    if (r.arm === 'bare') continue;
    const task = tasks.find((t) => t.id === r.task);
    if (task === undefined) throw new UsageError(`${results}: the results hold a run of the task ${r.task}, which is not in evals/tasks`);
    const workspace = join(armFolder(results, r.task, r.arm), String(r.n), 'workspace');
    if (!existsSync(workspace)) throw new UsageError(`${workspace}: the saved workspace of a finished run is missing`);
    const row: N2Row = { task: r.task, arm: r.arm, n: r.n, ...liveness(task, workspace, r.arm, tools), ...strength(task, workspace, r.arm, tools) };
    out.n2.push(row);
    if (row.error !== undefined) out.unmeasured.runs++;
    out.unmeasured.mutants += row.unmeasured;
    if (r.arm === 'ivk' && task.kind === 'silent') out.n6.push({ task: r.task, n: r.n, gaps: assumptions(task, workspace) });
  }
  // The settings runs outside the main grid: N2 only, kept apart so no table of the main grid reads them.
  for (const r of settingsRun(results).flatMap((name) => readSettingRecords(results, name).map((rec) => ({ ...rec, setting: name })))) {
    if (r.arm === 'bare') continue;
    const task = tasks.find((t) => t.id === r.task);
    if (task === undefined) throw new UsageError(`${results}: the results hold a run of the task ${r.task}, which is not in evals/tasks`);
    const workspace = join(results, 'settings', r.setting, r.task, String(r.n), 'workspace');
    if (!existsSync(workspace)) throw new UsageError(`${workspace}: the saved workspace of a finished run is missing`);
    const row: SettingN2Row = { task: r.task, arm: r.arm, n: r.n, setting: r.setting, ...liveness(task, workspace, r.arm, tools), ...strength(task, workspace, r.arm, tools) };
    out.settings.push(row);
    if (row.error !== undefined) out.unmeasured.runs++;
    out.unmeasured.mutants += row.unmeasured;
  }
  writeFileSync(join(results, 'posthoc.json'), `${JSON.stringify(out, null, 2)}\n`);
}
