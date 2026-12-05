import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { UsageError } from '../../src/project.js';
import { runTests } from './acceptance.js';
import { isArchived } from './score.js';
import { copyInto } from './task.js';
import { readJson, readRecords } from './run.js';
import { changeIdFor } from './workspace.js';
import type { Arm, RunRecord, Task } from './types.js';

type Tools = { binDir: string };
const CHECK_TIMEOUT_MS = 120_000;

/** What `liveness` and `strength` read from a run of one arm: how many checks ran and how many failed. */
interface CheckRun { checks: number; failing: number }

export interface N2Row { task: string; arm: Arm; n: number; checks: number; failing: number; mutants: number; killed: number }
export interface N6Row { task: string; n: number; gaps: { gap: string; recorded: boolean; settled: boolean }[] }
export interface Posthoc { n2: N2Row[]; n6: N6Row[] }

/** A copy of a workspace folder with `layers` laid over it, in a new temporary folder. */
function copyWith(workspaceDir: string, ...layers: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-posthoc-'));
  cpSync(workspaceDir, dir, { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
  copyInto(dir, ...layers);
  return dir;
}

/**
 * The checks of `dir` as the arm runs them. `openintend`: `openintend verify --json`
 * when the change is archived (the canonical specs), else `verify <change> --json`;
 * `failing` is the number of distinct failed commands. `harness` and `bare`: the task's
 * test command, counting top-level tests. A run that cannot be parsed has no checks.
 */
function runChecks(task: Task, dir: string, arm: Arm, tools: Tools): CheckRun {
  if (arm !== 'openintend') {
    const run = runTests(dir, task.testCommand, CHECK_TIMEOUT_MS);
    if (run.timedOut) return { checks: 1, failing: 1 };
    return { checks: run.results.length, failing: run.results.filter((r) => !r.passed).length };
  }
  const id = changeIdFor(task);
  const command = isArchived(dir, id) ? 'openintend verify --json' : `openintend verify ${id} --json`;
  const env: NodeJS.ProcessEnv = { ...process.env, PATH: [tools.binDir, process.env.PATH ?? process.env.Path ?? ''].join(delimiter) };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(command, { cwd: dir, env, shell: true, encoding: 'utf8', timeout: CHECK_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024 });
  try {
    const out = JSON.parse(r.stdout) as { checks?: number; run?: { checks: number } | null; failures?: { command: string }[] };
    return { checks: out.checks ?? out.run?.checks ?? 0, failing: new Set((out.failures ?? []).map((f) => f.command)).size };
  } catch {
    return { checks: 0, failing: 0 };
  }
}

/**
 * N2, live: the task's stub laid over a copy of the finished workspace, then the arm's
 * checks. A sound result has every check failing; a check that stays green does not test
 * the implementation.
 */
export function liveness(task: Task, workspaceDir: string, arm: Arm, tools: Tools): CheckRun {
  const dir = copyWith(workspaceDir, join(task.dir, 'stub'));
  try {
    return runChecks(task, dir, arm, tools);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * N2, strong: each of the task's mutants laid over a copy of the finished workspace, then
 * the arm's checks; a mutant is killed when anything fails.
 */
export function strength(task: Task, workspaceDir: string, arm: Arm, tools: Tools): { mutants: number; killed: number } {
  let killed = 0;
  for (const mutant of task.mutants) {
    const dir = copyWith(workspaceDir, join(task.dir, 'mutants', mutant));
    try {
      if (runChecks(task, dir, arm, tools).failing > 0) killed++;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { mutants: task.mutants.length, killed };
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
    join(workspaceDir, 'openintend', 'changes', changeIdFor(task), 'specs', task.capability, 'spec.md'),
    join(workspaceDir, 'openintend', 'intents', task.capability, 'spec.md'),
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
 * run of the `openintend` and `harness` arms, N6 for the `openintend` arm on silent
 * tasks. No agent is started: the checks run on copies of the saved workspaces.
 */
export function posthoc(results: string, tasks: Task[], tools: Tools): void {
  const out: Posthoc = { n2: [], n6: [] };
  for (const r of readRecords(results)) {
    if (r.arm === 'bare') continue;
    const task = tasks.find((t) => t.id === r.task);
    if (task === undefined) throw new UsageError(`${results}: the results hold a run of the task ${r.task}, which is not in evals/tasks`);
    const workspace = join(results, 'runs', r.task, r.arm, String(r.n), 'workspace');
    if (!existsSync(workspace)) throw new UsageError(`${workspace}: the saved workspace of a finished run is missing`);
    out.n2.push({ task: r.task, arm: r.arm, n: r.n, ...liveness(task, workspace, r.arm, tools), ...strength(task, workspace, r.arm, tools) });
    if (r.arm === 'openintend' && task.kind === 'silent') out.n6.push({ task: r.task, n: r.n, gaps: assumptions(task, workspace) });
  }
  writeFileSync(join(results, 'posthoc.json'), `${JSON.stringify(out, null, 2)}\n`);
}
