import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Command, CommanderError } from 'commander';
import { Refusal } from '../../src/change/approvals.js';
import { UsageError } from '../../src/project.js';
import { agreement, agreementFile, keyFile, sample } from './calibration.js';
import { guards, renderGuardTable } from './guards.js';
import { repoRoot } from './paths.js';
import { renderReport } from './report.js';
import { claudeCodeAdapter } from './adapters/claude-code.js';
import { runNarrow, NARROW } from './narrow.js';
import { posthoc } from './posthoc.js';
import { DEFAULT_CEILINGS, readJson, runSettings, runSuite, sharedTools } from './run.js';
import { SETTINGS } from './settings.js';
import type { RunOptions } from './run.js';
import { checkTask, listTasks, pilotTasks, selectTasks } from './task.js';
import type { Adapter, Arm, Setting, Task } from './types.js';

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
  executable?: string;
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

function parseSettings(text: string): Setting[] {
  return text.split(',').map((name) => {
    if (!SETTINGS.includes(name.trim() as Setting)) throw new UsageError(`--settings: unknown setting "${name.trim()}"; the settings are ${SETTINGS.join(', ')}`);
    return name.trim() as Setting;
  });
}

/** The limit flags are checked before the adapter: a run that could spend without bound is never started. */
function adapterFor(flags: RunFlags, maxCost: number | null, maxRuns: number | null): Adapter {
  if (maxCost === null && maxRuns === null) throw new UsageError('a run needs --max-cost <usd> or --max-runs <n>');
  if (flags.adapter !== 'claude-code') throw new UsageError(`--adapter: unknown adapter "${flags.adapter}"; the adapter is claude-code`);
  return claudeCodeAdapter({ executable: flags.executable, stopHook: sharedTools().stopHook });
}

/** The options every kind of run shares: limits, ceilings and adapter, checked in that order. */
function runOptions(flags: RunFlags): RunOptions {
  const maxCostUsd = number('--max-cost', flags.maxCost, false);
  const maxRuns = number('--max-runs', flags.maxRuns, true);
  const ceilings = {
    ...DEFAULT_CEILINGS,
    turns: number('--turns', flags.turns, true) ?? DEFAULT_CEILINGS.turns,
    minutes: number('--minutes', flags.minutes, false) ?? DEFAULT_CEILINGS.minutes,
  };
  const adapter = adapterFor(flags, maxCostUsd, maxRuns);
  // A long run says how it goes: one line per finished run and a final line, on stderr as they happen.
  const progress = (line: string): void => void process.stderr.write(`${line}\n`);
  return { out: flags.out, model: flags.model, ceilings, maxCostUsd, maxRuns, adapter, progress };
}

async function start(flags: RunFlags, tasks: Task[], arms: Arm[], runs: number[]): Promise<string> {
  const records = await runSuite({ ...runOptions(flags), tasks, arms, runs });
  return `${records.length} runs finished in ${flags.out}\n`;
}

/** `--only N1,N3`: eval ids that exist, upper-cased. */
function parseOnly(text: string | undefined): string[] | undefined {
  if (text === undefined) return undefined;
  const ids = text.split(',').map((s) => s.trim().toUpperCase());
  for (const id of ids) {
    if (!NARROW.some((e) => e.id === id)) throw new UsageError(`--only: no narrow eval "${id}"; the evals are ${NARROW.map((e) => e.id).join(', ')}`);
  }
  return ids;
}

function withRunFlags(command: Command): Command {
  return command
    .requiredOption('--out <dir>', 'results folder; an existing one is resumed')
    .requiredOption('--model <id>', 'the model the agent runs on')
    .option('--adapter <name>', 'agent adapter', 'claude-code')
    .option('--max-cost <usd>', 'stop starting runs once the runs cost this much')
    .option('--max-runs <n>', 'stop starting runs once this many are finished')
    .option('--turns <n>', `turn ceiling of a run (default ${DEFAULT_CEILINGS.turns})`)
    .option('--minutes <n>', `time ceiling of a run (default ${DEFAULT_CEILINGS.minutes})`)
    .option('--executable <path>', 'the claude executable (default: claude from PATH)');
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
      stdout = renderReport(flags.results, listTasks());
    });
  withRunFlags(program.command('run').description('run arms on tasks'))
    .option('--tasks <ids>', 'comma-separated task ids (default: all but the smoke task)')
    .option('--arms <names>', `comma-separated arms (default: ${ARMS.join(',')})`)
    .option('--runs <range>', 'run numbers, 1-5 or 1,3 (default: 1)')
    .action(async (flags: RunFlags) => {
      stdout = await start(flags, selectTasks(listTasks(), flags.tasks), flags.arms === undefined ? ARMS : parseArms(flags.arms), flags.runs === undefined ? [1] : parseRuns(flags.runs));
    });
  withRunFlags(program.command('settings').description('run the openintend arm in the settings baseline, self-review and verifier'))
    .option('--tasks <ids>', 'comma-separated task ids (default: all but the smoke task)')
    .option('--settings <names>', `comma-separated settings (default: ${SETTINGS.join(',')})`)
    .option('--runs <range>', 'run numbers, 1-5 or 1,3 (default: 1)')
    .action(async (flags: RunFlags & { settings?: string }) => {
      const settings = flags.settings === undefined ? [...SETTINGS] : parseSettings(flags.settings);
      const tasks = selectTasks(listTasks(), flags.tasks);
      const runs = flags.runs === undefined ? [1] : parseRuns(flags.runs);
      const records = await runSettings({ ...runOptions(flags), tasks, settings, runs });
      stdout = `${records.length} runs finished in ${flags.out}\n`;
    });
  withRunFlags(program.command('narrow').description('run the narrow evals N1, N3, N4, N5 and N7'))
    .option('--only <ids>', 'comma-separated eval ids (default: all)')
    .option('--runs <n>', 'runs of each eval, cycled through its cases (default: 10)')
    .action(async (flags: RunFlags & { only?: string }) => {
      const opts = runOptions(flags);
      const runs = number('--runs', flags.runs, true) ?? 10;
      const records = await runNarrow({ ...opts, tasks: listTasks(), only: parseOnly(flags.only), runs });
      stdout = `${records.length} narrow runs finished in ${flags.out}\n`;
    });
  program
    .command('posthoc')
    .description('measure N2 and N6 on the finished runs of a results folder; starts no agent')
    .requiredOption('--results <dir>', 'results folder of a run')
    .action((flags: { results: string }) => {
      posthoc(flags.results, listTasks(), sharedTools());
      stdout = `wrote ${join(flags.results, 'posthoc.json')}\n`;
    });
  program
    .command('sample')
    .description('draw a blind sample of first runs for a person to rate; writes calibration/ and ratings.csv; starts no agent')
    .requiredOption('--results <dir>', 'results folder of a run')
    .option('--n <n>', 'runs to draw (default 20)')
    .option('--seed <n>', 'seed of the draw (default 1)')
    .action((flags: { results: string; n?: string; seed?: string }) => {
      const n = number('--n', flags.n, true) ?? 20;
      const seed = flags.seed === undefined ? 1 : Number(flags.seed);
      if (!Number.isInteger(seed)) throw new UsageError(`--seed must be a whole number, not "${flags.seed}"`);
      sample(flags.results, listTasks(), n, seed);
      const drawn = readJson<Record<string, unknown>>(keyFile(flags.results));
      stdout = `${Object.keys(drawn).length} runs sampled into ${join(flags.results, 'calibration')}; write met, partly or missed for each in ${join(flags.results, 'ratings.csv')}\n`;
    });
  program
    .command('agreement')
    .description('compare the ratings in ratings.csv with the acceptance results; writes calibration/agreement.json')
    .requiredOption('--results <dir>', 'results folder with a sample')
    .action((flags: { results: string }) => {
      const result = agreement(flags.results);
      writeFileSync(agreementFile(flags.results), `${JSON.stringify(result, null, 2)}\n`);
      const share = result.rated === 0 ? 'n/a' : (result.agree / result.rated).toFixed(2);
      stdout = [
        `rated ${result.rated}, agree ${result.agree}, share ${share}`,
        ...result.disagreements.map((d) => `disagree: k ${d.k}, ${d.task}, rated ${d.rating}, acceptance met: ${d.met}`),
      ].join('\n') + '\n';
    });
  withRunFlags(program.command('pilot').description('the first plain and the first conflict task (not the smoke task), three arms, runs 1-2')).action(async (flags: RunFlags) => {
    stdout = await start(flags, pilotTasks(listTasks()), ARMS, [1, 2]);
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
    // Anything else is a fault in the runner, not in the request: say all of it, exit 70 (EX_SOFTWARE).
    const text = error instanceof Error ? (error.stack ?? `${error.name}: ${error.message}`) : String(error);
    return { exitCode: 70, stdout, stderr: `${text}\n` };
  }
}

const result = await main(process.argv.slice(2));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
