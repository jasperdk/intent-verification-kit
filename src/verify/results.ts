/**
 * Test reports for `verify --results`: the JSON files Vitest's (and Jest's) `json`
 * reporter writes, and answering a test selection from them instead of running it.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { UsageError } from '../project.js';
import type { CheckResult } from './run.js';
import { type Selection, selects } from './selection.js';
import { agentNext } from '../hints.js';

export interface ReportedTest {
  /** Relative to the project root, with `/`. */
  file: string;
  /** Describe titles and title joined by ` > `, as Vitest matches `-t`. */
  name: string;
  /** `passed`, `failed`, `skipped`, `pending`, `todo` or `disabled`. */
  status: string;
  /** The report file it came from. */
  report: string;
}

export interface ReportedFile {
  file: string;
  /** Why the file did not load, when it did not: its tests never ran. */
  loadError: string | undefined;
}

export interface Reports {
  /** The report files read, in name order. */
  reports: string[];
  tests: ReportedTest[];
  files: ReportedFile[];
}

const MAX_TAIL = 20;

interface JsonAssertion {
  ancestorTitles?: unknown;
  title?: unknown;
  status?: unknown;
}
interface JsonFile {
  name?: unknown;
  status?: unknown;
  message?: unknown;
  assertionResults?: unknown;
}

const notReport = (path: string) =>
  new UsageError(
    `${path} is not a JSON test report (a file the json reporter of Vitest or Jest writes)`,
    agentNext('give --results the JSON report of a test run (vitest --reporter=json), or a folder of them'),
  );

function readOne(root: string, path: string, into: Reports): void {
  let body: unknown;
  try {
    body = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw notReport(path);
  }
  const testResults = (body as { testResults?: unknown } | null)?.testResults;
  if (!Array.isArray(testResults)) throw notReport(path);
  for (const entry of testResults as JsonFile[]) {
    if (typeof entry?.name !== 'string' || !Array.isArray(entry.assertionResults)) throw notReport(path);
    const file = relative(root, resolve(root, entry.name)).split(sep).join('/');
    const assertions = entry.assertionResults as JsonAssertion[];
    const message = typeof entry.message === 'string' ? entry.message.trim() : '';
    const failedEmpty = entry.status === 'failed' && assertions.length === 0;
    const loadError = message !== '' || failedEmpty ? (message.split('\n')[0] ?? '') || 'no test ran' : undefined;
    into.files.push({ file, loadError });
    for (const a of assertions) {
      if (typeof a?.title !== 'string' || typeof a.status !== 'string') throw notReport(path);
      const ancestors = Array.isArray(a.ancestorTitles) ? a.ancestorTitles.map(String) : [];
      into.tests.push({ file, name: [...ancestors, a.title].join(' > '), status: a.status, report: path });
    }
  }
}

/**
 * Read a report file, or every `*.json` file directly in a folder. A path that does not
 * exist, a folder without one, or a file that is not a JSON test report is a usage error.
 */
export function readReports(root: string, path: string): Reports {
  const at = resolve(root, path);
  if (!existsSync(at)) {
    throw new UsageError(`--results: ${path} does not exist`, agentNext('give --results the JSON report of a test run, or a folder of them'));
  }
  const files = statSync(at).isDirectory()
    ? readdirSync(at, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.json'))
        .map((e) => join(at, e.name))
        .sort()
    : [at];
  if (files.length === 0) {
    throw new UsageError(`--results: ${path} holds no test report (*.json)`, agentNext('run the tests with a JSON reporter into that folder first'));
  }
  const reports: Reports = { reports: files, tests: [], files: [] };
  for (const file of files) readOne(root, file, reports);
  return reports;
}

const loadLine = (f: ReportedFile) => `${f.file}: failed to load: ${f.loadError}`;
const failLine = (t: ReportedTest) => `${t.file} > ${t.name}: failed`;

/**
 * Answer a test selection from the reports: `passed` when a selected test passed and
 * none failed; `failed` when one failed, a selected file failed to load, or no selected
 * test passed (`selects no test of the suite`).
 */
export function answerSelection(command: string, selection: Selection, reports: Reports): CheckResult {
  const tests = reports.tests.filter((t) => selects(selection, t.file, t.name));
  // A file that did not load has no tests to match a pattern against: a filter that names it is enough.
  const broken = reports.files.filter((f) => f.loadError !== undefined && selects({ ...selection, pattern: undefined }, f.file, ''));
  const failed = [...broken.map(loadLine), ...tests.filter((t) => t.status === 'failed').map(failLine)];
  const result = (passed: boolean, tail: string): CheckResult => ({
    command,
    status: passed ? 'passed' : 'failed',
    exitCode: passed ? 0 : 1,
    durationMs: 0,
    tail,
  });
  if (failed.length > 0) return result(false, failed.slice(0, MAX_TAIL).join('\n'));
  if (!tests.some((t) => t.status === 'passed')) return result(false, 'selects no test of the suite');
  return result(true, '');
}

/** `<file> > <name>` of every test that appears in more than one report. */
export function duplicateTests(reports: Reports): string[] {
  const seen = new Map<string, Set<string>>();
  for (const t of reports.tests) {
    const key = `${t.file} > ${t.name}`;
    seen.set(key, (seen.get(key) ?? new Set()).add(t.report));
  }
  return [...seen].filter(([, from]) => from.size > 1).map(([key]) => key);
}

/** Every failed test and every file that failed to load, as `npm test` would fail on them. */
export function failedTests(reports: Reports): string[] {
  return [
    ...reports.tests.filter((t) => t.status === 'failed').map(failLine),
    ...reports.files.filter((f) => f.loadError !== undefined).map(loadLine),
  ];
}
