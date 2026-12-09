/**
 * Test reports for `verify --results`: the JSON files Vitest's (and Jest's) `json`
 * reporter writes and, when a runner setting writes them, JUnit XML files; and
 * answering a test selection from them instead of running it.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { UsageError } from '../project.js';
import { readJunit } from './junit.js';
import type { CheckResult } from './run.js';
import { type ReportFormat, type Selection, selects } from './selection.js';
import { agentNext } from '../hints.js';

export interface ReportedTest {
  /** Relative to the project root, with `/`; none when a JUnit report gives none. */
  file: string | undefined;
  /** A JUnit testcase's `classname`, which names it but is not matched. */
  classname?: string;
  /** Describe titles and title joined by ` > `, as Vitest matches `-t`. */
  name: string;
  /** `passed`, `failed`, `skipped`, `pending`, `todo` or `disabled`. */
  status: string;
  /** The report file it came from. */
  report: string;
  /** Set for a test read from a JUnit report; absent for one read from a JSON report. */
  format?: 'junit';
}

export interface ReportedFile {
  file: string | undefined;
  /** The JUnit suite that failed to load, when it gives no file. */
  suite?: string;
  format?: 'junit';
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
    const file = relativePath(root, entry.name);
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

const relativePath = (root: string, file: string) => relative(root, resolve(root, file)).split(sep).join('/');

function readOneJunit(root: string, path: string, into: Reports): void {
  const report = readJunit(readFileSync(path, 'utf8'));
  if (report === null) {
    throw new UsageError(`${path} is not a JUnit XML test report`, agentNext('give --results a JUnit XML report a test run wrote, or a JSON one'));
  }
  const file = (f: string | undefined) => (f === undefined ? {} : { file: relativePath(root, f) });
  for (const t of report.tests) {
    into.tests.push({
      file: undefined,
      ...file(t.file),
      ...(t.classname === undefined ? {} : { classname: t.classname }),
      name: t.name,
      status: t.status,
      report: path,
      format: 'junit',
    });
  }
  for (const f of report.files) {
    into.files.push({ file: undefined, ...file(f.file), ...(f.suite === undefined ? {} : { suite: f.suite }), loadError: f.loadError, format: 'junit' });
  }
}

/**
 * Read a report file, or every report directly in a folder: `*.json` as a JSON
 * report and, when `junit` is among the formats, `*.xml` as a JUnit XML report. A
 * path that does not exist, a folder without one, or a file that is not a test report
 * of its format is a usage error.
 */
export function readReports(root: string, path: string, formats: readonly ReportFormat[] = ['json']): Reports {
  const junit = formats.includes('junit');
  const at = resolve(root, path);
  if (!existsSync(at)) {
    throw new UsageError(`--results: ${path} does not exist`, agentNext('give --results the JSON report of a test run, or a folder of them'));
  }
  const files = statSync(at).isDirectory()
    ? readdirSync(at, { withFileTypes: true })
        .filter((e) => e.isFile() && (e.name.endsWith('.json') || (junit && e.name.endsWith('.xml'))))
        .map((e) => join(at, e.name))
        .sort()
    : [at];
  if (files.length === 0) {
    throw new UsageError(
      `--results: ${path} holds no test report (${junit ? '*.json or *.xml' : '*.json'})`,
      agentNext('run the tests with a JSON (or JUnit XML) reporter into that folder first'),
    );
  }
  const reports: Reports = { reports: files, tests: [], files: [] };
  for (const file of files) {
    if (junit && file.endsWith('.xml')) readOneJunit(root, file, reports);
    else readOne(root, file, reports);
  }
  return reports;
}

/** How a test is named in a message: its file (or, without one, its class) and its name. */
const label = (t: ReportedTest) => [t.file, t.classname, t.name].filter((p) => p !== undefined && p !== '').join(' > ');
const loadLine = (f: ReportedFile) => `${f.file ?? f.suite ?? 'a test suite'}: failed to load: ${f.loadError}`;
const failLine = (t: ReportedTest) => `${label(t)}: failed`;
const NO_FILE = 'the test reports give no file for their tests';

/**
 * Answer a test selection from the reports of its runner's format: `passed` when a
 * selected test passed and none failed; `failed` when one failed, a selected file
 * failed to load, no selected test passed (`selects no test of the suite`), or the
 * selection has a file filter and a test or a failed suite in those reports has no file.
 */
export function answerSelection(command: string, selection: Selection, reports: Reports, format: ReportFormat = 'json'): CheckResult {
  const ofFormat = (x: { format?: 'junit' }) => (x.format ?? 'json') === format;
  const pool = reports.tests.filter(ofFormat);
  const poolFiles = reports.files.filter(ofFormat);
  const result = (passed: boolean, tail: string): CheckResult => ({
    command,
    status: passed ? 'passed' : 'failed',
    exitCode: passed ? 0 : 1,
    durationMs: 0,
    tail,
  });
  const fileless = pool.some((t) => t.file === undefined) || poolFiles.some((f) => f.loadError !== undefined && f.file === undefined);
  if (selection.filters.length > 0 && fileless) return result(false, NO_FILE);
  const tests = pool.filter((t) => selects(selection, t.file, t.name));
  // A file that did not load has no tests to match a pattern against: a filter that names it is enough.
  const broken = poolFiles.filter((f) => f.loadError !== undefined && selects({ ...selection, pattern: undefined }, f.file, ''));
  const failed = [...broken.map(loadLine), ...tests.filter((t) => t.status === 'failed').map(failLine)];
  if (failed.length > 0) return result(false, failed.slice(0, MAX_TAIL).join('\n'));
  if (!tests.some((t) => t.status === 'passed')) return result(false, 'selects no test of the suite');
  return result(true, '');
}

/** `<file> > <name>` of every test that appears in more than one report. */
export function duplicateTests(reports: Reports): string[] {
  const seen = new Map<string, Set<string>>();
  for (const t of reports.tests) {
    const key = label(t);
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
