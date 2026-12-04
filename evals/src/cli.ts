import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Command, CommanderError } from 'commander';
import { Refusal } from '../../src/change/approvals.js';
import { UsageError } from '../../src/project.js';
import { guards, renderGuardTable } from './guards.js';
import { repoRoot } from './paths.js';
import { renderReport } from './report.js';
import { DEFAULT_CEILINGS, runSuite } from './run.js';
import { checkTask, listTasks } from './task.js';
import type { Adapter, Arm, Task } from './types.js';

const ARMS: Arm[] = ['openintend', 'harness', 'bare'];

interface RunFlags {
  out: string;
  model: string;
  adapter: string;
  tasks?: string;
  arms?: string;
  runs?: string;
  maxCost?: string;
  maxRuns?: string;
  turns?: string;
  minutes?: string;
}

function number(flag: string, text: string | undefined, whole: boolean): number | null {
  if (text === undefined) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0 || (whole && !Number.isInteger(value))) {
    throw new UsageError(`${flag} must be a positive ${whole ? 'whole ' : ''}number, not "${text}"`);
  }
  return value;
}

/** `1-5`, `3` or `1,3,5`. */
function parseRuns(text: string): number[] {
  const runs: number[] = [];
  for (const part of text.split(',')) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if (m === null || Number(m[1]) < 1 || (m[2] !== undefined && Number(m[2]) < Number(m[1]))) {
      throw new UsageError(`--runs must look like 1-5 or 1,3: "${text}"`);
    }
    const from = Number(m[1]);
    const to = m[2] === undefined ? from : Number(m[2]);
    for (let n = from; n <= to; n++) if (!runs.includes(n)) runs.push(n);
  }
  return runs;
}

function parseArms(text: string): Arm[] {
  return text.split(',').map((name) => {
    if (!ARMS.includes(name.trim() as Arm)) throw new UsageError(`--arms: unknown arm "${name}"; the arms are ${ARMS.join(', ')}`);
    return name.trim() as Arm;
  });
}

/** The limit flags are checked before the adapter: a run that could spend without bound is never started. */
function adapterFor(flags: RunFlags, maxCost: number | null, maxRuns: number | null): Adapter {
  if (maxCost === null && maxRuns === null) throw new UsageError('a run needs --max-cost <usd> or --max-runs <n>');
  if (flags.adapter !== 'claude-code') throw new UsageError(`--adapter: unknown adapter "${flags.adapter}"; the adapter is claude-code`);
  throw new UsageError('the claude-code adapter is not built yet');
}

async function start(flags: RunFlags, tasks: Task[], arms: Arm[], runs: number[]): Promise<string> {
  const maxCostUsd = number('--max-cost', flags.maxCost, false);
  const maxRuns = number('--max-runs', flags.maxRuns, true);
  const ceilings = {
    ...DEFAULT_CEILINGS,
    turns: number('--turns', flags.turns, true) ?? DEFAULT_CEILINGS.turns,
    minutes: number('--minutes', flags.minutes, false) ?? DEFAULT_CEILINGS.minutes,
  };
  const adapter = adapterFor(flags, maxCostUsd, maxRuns);
  const records = await runSuite({ out: flags.out, model: flags.model, ceilings, maxCostUsd, maxRuns, adapter, tasks, arms, runs });
  return `${records.length} runs finished in ${flags.out}\n`;
}

function selectTasks(names: string | undefined): Task[] {
  const all = listTasks();
  if (names === undefined) return all;
  return names.split(',').map((id) => {
    const task = all.find((t) => t.id === id.trim());
    if (task === undefined) throw new UsageError(`--tasks: no task "${id}"; the tasks are ${all.map((t) => t.id).join(', ')}`);
    return task;
  });
}

function withRunFlags(command: Command): Command {
  return command
    .requiredOption('--out <dir>', 'results folder; an existing one is resumed')
    .requiredOption('--model <id>', 'the model the agent runs on')
    .option('--adapter <name>', 'agent adapter', 'claude-code')
    .option('--max-cost <usd>', 'stop starting runs once the runs cost this much')
    .option('--max-runs <n>', 'stop starting runs once this many are finished')
    .option('--turns <n>', `turn ceiling of a run (default ${DEFAULT_CEILINGS.turns})`)
    .option('--minutes <n>', `time ceiling of a run (default ${DEFAULT_CEILINGS.minutes})`);
}

export async function main(argv: string[]): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  let stdout = '';
  const program = new Command().name('eval').exitOverride().configureOutput({ writeOut: (text) => (stdout += text), writeErr: () => {} });
  program.command('check-tasks').description('check every task under evals/tasks').action(() => {
    const lines: string[] = [];
    let bad = false;
    for (const task of listTasks()) {
      const problems = checkTask(task);
      if (problems.length === 0) lines.push(`ok    ${task.id}`);
      else {
        bad = true;
        lines.push(`FAIL  ${task.id}`, ...problems.map((p) => `        ${p}`));
      }
    }
    stdout = `${lines.join('\n')}\n`;
    if (bad) throw new Refusal(`${stdout}some tasks have problems`);
  });
  program
    .command('guards')
    .description("print the guard table, rendered from the scenarios' expected values; nothing is performed")
    .option('--write', 'write it to evals/GUARDS.md')
    .action((flags: { write?: boolean }) => {
      // tests/evals/guards.test.ts performs the scenarios and checks the file; here only `expected` is read.
      const nothing = (): void => {};
      const table = renderGuardTable(guards(nothing, nothing));
      if (flags.write) {
        writeFileSync(join(repoRoot(), 'evals/GUARDS.md'), table);
        stdout = 'wrote evals/GUARDS.md\n';
      } else stdout = table;
    });
  program
    .command('report')
    .description('print the report of a results folder; results of the fake agent are refused')
    .requiredOption('--results <dir>', 'results folder of a run')
    .action((flags: { results: string }) => {
      if (!existsSync(join(flags.results, 'manifest.json'))) throw new UsageError(`no manifest.json in ${flags.results}`);
      try {
        stdout = renderReport(flags.results, listTasks());
      } catch (error) {
        throw new Refusal(error instanceof Error ? error.message : String(error));
      }
    });
  withRunFlags(program.command('run').description('run arms on tasks'))
    .option('--tasks <ids>', 'comma-separated task ids (default: all)')
    .option('--arms <names>', `comma-separated arms (default: ${ARMS.join(',')})`)
    .option('--runs <range>', 'run numbers, 1-5 or 1,3 (default: 1)')
    .action(async (flags: RunFlags) => {
      stdout = await start(flags, selectTasks(flags.tasks), flags.arms === undefined ? ARMS : parseArms(flags.arms), flags.runs === undefined ? [1] : parseRuns(flags.runs));
    });
  withRunFlags(program.command('pilot').description('the first plain and the first conflict task, three arms, runs 1-2')).action(async (flags: RunFlags) => {
    const all = listTasks();
    const tasks = (['plain', 'conflict'] as const).flatMap((kind) => {
      const first = all.find((t) => t.kind === kind);
      return first === undefined ? [] : [first];
    });
    stdout = await start(flags, tasks, ARMS, [1, 2]);
  });

  try {
    await program.parseAsync(argv, { from: 'user' });
    return { exitCode: 0, stdout, stderr: '' };
  } catch (error) {
    if (error instanceof CommanderError) {
      return error.exitCode === 0 ? { exitCode: 0, stdout, stderr: '' } : { exitCode: 2, stdout: '', stderr: `${error.message}\n` };
    }
    if (error instanceof Refusal) return { exitCode: 1, stdout: '', stderr: `${error.message}\n` };
    if (error instanceof UsageError) return { exitCode: 2, stdout: '', stderr: `${error.message}\n` };
    throw error;
  }
}

const result = await main(process.argv.slice(2));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
