/**
 * The evidence a `flow: 2` verify run keeps: what each check did (`results:` in
 * `verify.yaml`), the number of tests a test selection ran, the items the change
 * removes from a canonical spec, and the checks an earlier run ran that the latest did
 * not. Read by the fidelity report, `--json` and the ledger.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { MergedCapability } from '../change/capabilities.js';
import { type Check, parseSpec } from '../intent/spec-file.js';
import type { RedReason, VerifyRun } from './record.js';
import type { CheckResult, CheckStatus, Runner } from './run.js';
import { readJunit } from './junit.js';
import { selectionReport } from './results.js';
import { placeWith, type ReportFormat, type TestRunner, VITEST } from './selection.js';

/** One check of one run as `verify.yaml` records it, under `results:`. Holds no output. */
export interface CheckRecord {
  command: string;
  status: CheckStatus;
  /** `null` when the command was stopped, ended by a signal or never started. */
  exit_code: number | null;
  duration_ms: number;
  /** Tests a test selection ran; `null` when not known, and for every other check. */
  tests: number | null;
  /** A red run only: why a check of a new item is not red. Absent on a red check, a baseline's check and every other run. */
  not_red?: RedReason;
}

/** An item of a canonical spec that the change's merged spec no longer holds. */
export interface RemovedItem {
  capability: string;
  kind: 'criterion' | 'scenario' | 'constraint';
  item: string;
  /** The commands it had; for a criterion, those of its scenarios. */
  checks: string[];
  /** For a removed criterion: the names of its scenarios, each also a removed item. */
  scenarios?: string[];
}

/** A command an earlier run ran and the latest did not: the last run that ran it and how it ended there. */
export interface DroppedCheck {
  command: string;
  run: number;
  status: CheckStatus;
}

/** A check that ran fewer tests than in the run before (`run`, with `before` tests). */
export interface FewerTests {
  command: string;
  run: number;
  before: number;
  after: number;
}

/** A word as `sh` reads it back: plain when it holds no character `sh` gives a meaning, else in single quotes. */
const shellQuote = (word: string) => (/^[A-Za-z0-9_\-.,=:/@%+]+$/.test(word) ? word : `'${word.replace(/'/g, `'\\''`)}'`);

/**
 * A selection with the runner's report words added (Vitest's json reporter by
 * default), `{file}` replaced by `file`; the runner's own output still prints.
 */
export function withReport(command: string, file: string, runner: TestRunner = VITEST): string {
  const words = runner.report.map((w) =>
    w.includes('{file}') ? `"${w.replaceAll('{file}', file).replace(/["\\$`]/g, '\\$&')}"` : shellQuote(w),
  );
  return `${command} ${words.join(' ')}`;
}

/** Tests in a report that ran: passed or failed. `null` when the file cannot be read as a report of the format. */
export function testsInReport(file: string, format: ReportFormat = 'json'): number | null {
  try {
    if (format === 'junit') {
      const report = readJunit(readFileSync(file, 'utf8'));
      return report === null ? null : report.tests.filter((t) => t.status !== 'skipped').length;
    }
    const body = JSON.parse(readFileSync(file, 'utf8')) as { testResults?: unknown };
    if (!Array.isArray(body.testResults)) return null;
    let ran = 0;
    for (const entry of body.testResults as Array<{ assertionResults?: unknown }>) {
      if (!Array.isArray(entry?.assertionResults)) return null;
      for (const a of entry.assertionResults as Array<{ status?: unknown }>) {
        if (a?.status === 'passed' || a?.status === 'failed') ran++;
      }
    }
    return ran;
  } catch {
    return null;
  }
}

const NO_TESTS = 'ran no test: the selection exited 0 without running one';

/** Run one test selection with a report in a temporary folder outside the project, and count its tests. */
function runSelection(command: string, cwd: string, timeoutMs: number, runner: Runner, testRunner: TestRunner): CheckResult {
  const dir = mkdtempSync(join(tmpdir(), 'ivk-report-'));
  try {
    const file = join(dir, testRunner.reportFormat === 'junit' ? 'report.xml' : 'report.json');
    const result = runner(withReport(command, file, testRunner), cwd, timeoutMs);
    const tests = testsInReport(file, testRunner.reportFormat);
    const report = selectionReport(cwd, file, testRunner.reportFormat);
    if (result.status === 'passed' && tests === 0) {
      return { ...result, command, status: 'no tests', tests, report, tail: result.tail === '' ? NO_TESTS : `${result.tail}\n${NO_TESTS}` };
    }
    return { ...result, command, tests, report };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Run each distinct command once, in first-seen order. A test selection of one of
 * the runners (`placeWith`) is counted; every other command is run as written and
 * judged by its exit code.
 */
/** Answers a check without running it, as from test reports. */
export type Answerer = (command: string) => CheckResult;

export function runChangeChecks(
  commands: string[],
  cwd: string,
  timeoutMs: number,
  runner: Runner,
  runners: readonly TestRunner[] = [VITEST],
  answer?: Answerer,
): Map<string, CheckResult> {
  const results = new Map<string, CheckResult>();
  for (const command of commands) {
    if (results.has(command)) continue;
    // Answered, not run (`archive --results --no-run`): no command is started.
    if (answer !== undefined) {
      results.set(command, { ...answer(command), command });
      continue;
    }
    const placed = placeWith(command, runners);
    if (placed.placement.kind === 'selection') results.set(command, runSelection(command, cwd, timeoutMs, runner, placed.runner!));
    else results.set(command, { ...runner(command, cwd, timeoutMs), command, tests: null });
  }
  return results;
}

export function toRecord(result: CheckResult): CheckRecord {
  return {
    command: result.command,
    status: result.status,
    exit_code: result.exitCode,
    duration_ms: result.durationMs,
    tests: result.tests ?? null,
  };
}

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();
const commandsOf = (checks: Check[]) => [...new Set(checks.flatMap((c) => ('command' in c ? [c.command] : [])))];

/** Every criterion, scenario and constraint check of a canonical spec that the merged spec does not hold. */
export function removedItems(merged: MergedCapability[]): RemovedItem[] {
  const out: RemovedItem[] = [];
  for (const m of merged) {
    if (m.spec.canonical === null || m.spec.text === null) continue;
    const before = parseSpec(m.spec.canonical);
    const after = parseSpec(m.spec.text);
    const criteria = new Map(after.criteria.map((c) => [key(c.name), c]));
    const add = (kind: RemovedItem['kind'], item: string, checks: string[], scenarios?: string[]) =>
      out.push({ capability: m.capability, kind, item, checks, ...(scenarios ? { scenarios } : {}) });
    for (const criterion of before.criteria) {
      const now = criteria.get(key(criterion.name));
      if (now === undefined) {
        const checks = [...new Set(criterion.scenarios.flatMap((s) => commandsOf(s.checks)))];
        add('criterion', criterion.name, checks, criterion.scenarios.map((s) => s.name));
        for (const s of criterion.scenarios) add('scenario', s.name, commandsOf(s.checks));
        continue;
      }
      const scenarios = new Set(now.scenarios.map((s) => key(s.name)));
      for (const s of criterion.scenarios) if (!scenarios.has(key(s.name))) add('scenario', s.name, commandsOf(s.checks));
    }
    const constraints = new Set(after.constraintChecks.map((c) => key(c.name)));
    for (const c of before.constraintChecks) if (!constraints.has(key(c.name))) add('constraint', c.name, commandsOf(c.checks));
  }
  return out;
}

const withResults = (runs: VerifyRun[]) =>
  [...runs].filter((r) => Array.isArray(r.results)).sort((a, b) => a.n - b.n) as Array<VerifyRun & { results: CheckRecord[] }>;

/** The latest run, when it recorded results, and the earlier runs that did. */
function split(runs: VerifyRun[]) {
  const latest = runs.reduce<VerifyRun | undefined>((best, r) => (!best || r.n > best.n ? r : best), undefined);
  if (!latest || !Array.isArray(latest.results)) return undefined;
  return { latest: latest as VerifyRun & { results: CheckRecord[] }, earlier: withResults(runs).filter((r) => r.n < latest.n) };
}

/** Commands an earlier run ran and the latest did not, with the last run that ran each. */
export function droppedChecks(runs: VerifyRun[]): DroppedCheck[] {
  const parts = split(runs);
  if (!parts) return [];
  const now = new Set(parts.latest.results.map((r) => r.command));
  const last = new Map<string, DroppedCheck>();
  for (const run of parts.earlier) {
    for (const r of run.results) {
      if (!now.has(r.command)) {
        last.delete(r.command);
        last.set(r.command, { command: r.command, run: run.n, status: r.status });
      }
    }
  }
  return [...last.values()].sort((a, b) => a.run - b.run);
}

/** Checks of the latest run that ran fewer tests than in the latest earlier run that ran them with a known count. */
export function fewerTests(runs: VerifyRun[]): FewerTests[] {
  const parts = split(runs);
  if (!parts) return [];
  const out: FewerTests[] = [];
  for (const r of parts.latest.results) {
    if (r.tests === null || r.tests === undefined) continue;
    const before = [...parts.earlier]
      .reverse()
      .map((run) => ({ run, rec: run.results.find((x) => x.command === r.command) }))
      .find(({ rec }) => rec !== undefined && typeof rec.tests === 'number');
    if (before && before.rec!.tests! > r.tests) {
      out.push({ command: r.command, run: before.run.n, before: before.rec!.tests!, after: r.tests });
    }
  }
  return out;
}
