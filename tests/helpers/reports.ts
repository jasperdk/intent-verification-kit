import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export type TestStatus = 'passed' | 'failed' | 'skipped' | 'pending' | 'todo';

/** One file of a report: its tests as `[name, status]` (`a > b` is describe `a`, test `b`), or a load error. */
export type ReportFile = Array<[string, TestStatus]> | { loadError: string };

/**
 * Write a Vitest `json` reporter file at `<root>/<path>` for files given relative to
 * the project root, the shape `verify --results` reads.
 */
export function writeReport(root: string, path: string, files: Record<string, ReportFile>): string {
  const testResults = Object.entries(files).map(([file, tests]) => {
    const name = join(root, file);
    if (!Array.isArray(tests)) {
      return { name, status: 'failed', message: tests.loadError, assertionResults: [], startTime: 0, endTime: 0 };
    }
    const assertionResults = tests.map(([full, status]) => {
      const parts = full.split(' > ');
      const title = parts.pop()!;
      return { ancestorTitles: parts, title, fullName: [...parts, title].join(' '), status, failureMessages: [] };
    });
    const failed = tests.some(([, s]) => s === 'failed');
    return { name, status: failed ? 'failed' : 'passed', message: '', assertionResults, startTime: 0, endTime: 0 };
  });
  const out = join(root, path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ numTotalTests: 0, success: true, testResults }));
  return out;
}
