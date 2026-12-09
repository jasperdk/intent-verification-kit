import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { stringify } from 'yaml';
import { writeAtomic } from '../atomic.js';
import { readYaml, UsageError } from '../project.js';
import type { CheckRecord } from './evidence.js';
import { fileHint } from '../hints.js';

/** One recorded run of `verify` (or of `archive`, which runs the checks itself). */
export interface VerifyRun {
  n: number;
  at: string;
  by: 'verify' | 'archive';
  /** The hash of the merged intent the run checked. */
  intent: string;
  /** The hash of the merged spec the run checked. */
  spec: string;
  /**
   * The checked state the run was made of (`checkedState`): present only when the
   * project's files were the same before and after the checks ran. Runs recorded
   * before `archive` could reuse a run have none, and are never reused.
   */
  state?: string;
  checks: number;
  passed: number;
  failed: number;
  unchecked: number;
  ok: boolean;
  /**
   * What each distinct check did, in the order it ran. Absent on runs recorded before
   * check results existed: such a run has none.
   */
  results?: CheckRecord[];
}

const FILE = 'verify.yaml';
const labelOf = (changeDir: string) => `openintend/changes/${basename(changeDir)}/${FILE}`;

const STATUSES: readonly string[] = ['passed', 'failed', 'timed out', 'no tests'];
const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value > 0;
const isTally = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

/** What is wrong with one entry under `results:`, or null. */
function resultFault(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'must be a map';
  const r = value as Record<string, unknown>;
  if (!isText(r.command)) return 'needs command, the check that ran';
  if (typeof r.status !== 'string' || !STATUSES.includes(r.status)) return `needs status: ${STATUSES.join(', ')}`;
  if (!(r.exit_code === null || (typeof r.exit_code === 'number' && Number.isInteger(r.exit_code)))) {
    return 'needs exit_code, a whole number or null';
  }
  if (!(typeof r.duration_ms === 'number' && r.duration_ms >= 0)) return 'needs duration_ms, a number of zero or more';
  if (!(r.tests === null || isTally(r.tests))) return 'needs tests, a whole number or null';
  return null;
}

/**
 * What is wrong with a recorded run, or null. Every field is checked for presence and
 * type, and the counts, `ok` and `results` must agree with each other, as
 * `verifyChange` writes them.
 */
function runFault(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'a run must be a map';
  const run = value as Record<string, unknown>;
  if (!isCount(run.n)) return 'a run needs n, a whole number above zero';
  const name = `run ${run.n}`;
  if (!isText(run.at)) return `${name} needs at, a time`;
  if (run.by !== 'verify' && run.by !== 'archive') return `${name} needs by: verify or archive`;
  if (!isText(run.intent)) return `${name} needs intent, a hash`;
  if (!isText(run.spec)) return `${name} needs spec, a hash`;
  if (run.state !== undefined && !isText(run.state)) return `${name}: state must be a hash`;
  for (const field of ['checks', 'passed', 'failed', 'unchecked']) {
    if (!isTally(run[field])) return `${name} needs ${field}, a whole number of zero or more`;
  }
  if (typeof run.ok !== 'boolean') return `${name} needs ok, true or false`;
  const checks = run.checks as number;
  const failed = run.failed as number;
  if ((run.passed as number) + failed !== checks) return `${name}: passed and failed must add up to checks`;
  const ok = checks > 0 && failed === 0;
  if (run.ok !== ok) {
    if (run.ok) return checks === 0 ? `${name}: ok is true but no check ran` : `${name}: ok is true but ${failed} of ${checks} checks failed`;
    return `${name}: ok is false but every one of ${checks} checks passed`;
  }
  if (run.results === undefined) return null;
  if (!Array.isArray(run.results)) return `${name}: results must be a list`;
  for (const [i, result] of run.results.entries()) {
    const why = resultFault(result);
    if (why !== null) return `${name}: result ${i + 1} ${why}`;
  }
  if (run.results.length !== checks) return `${name}: results holds ${run.results.length} checks but checks is ${checks}`;
  const notPassed = run.results.filter((r: { status: string }) => r.status !== 'passed').length;
  if (notPassed !== failed) {
    return `${name}: results holds ${notPassed} check${notPassed === 1 ? '' : 's'} that did not pass but failed is ${failed}`;
  }
  return null;
}

/**
 * The runs recorded in a change's `verify.yaml`, a list under `runs:`, read strictly:
 * a run with a missing or mistyped field, or one that disagrees with itself, and a
 * `published:` that names no recorded run, make the file broken. A broken file is a
 * UsageError that names the run and what is wrong.
 */
export function readRuns(changeDir: string): VerifyRun[] {
  const file = join(changeDir, FILE);
  if (!existsSync(file)) return [];
  const label = labelOf(changeDir);
  const doc = readYaml(file, label);
  const runs = doc.runs;
  if (runs === undefined || runs === null) return [];
  if (!Array.isArray(runs)) throw new UsageError(`Cannot read ${label}: runs: must be a list of verify runs`, fileHint(label, 'runs: must be a list of verify runs'));
  for (const run of runs) {
    const why = runFault(run);
    if (why !== null) throw new UsageError(`Cannot read ${label}: ${why}`, fileHint(label, why));
  }
  const published = doc.published;
  if (published !== undefined && published !== null && !(runs as VerifyRun[]).some((r) => r.n === published)) {
    throw new UsageError(
      `Cannot read ${label}: published: ${String(published)} names no recorded run`,
      fileHint(label, 'published: must name a recorded run'),
    );
  }
  return runs as VerifyRun[];
}

/** Append a run, numbered one past the highest recorded. */
export function appendRun(changeDir: string, run: Omit<VerifyRun, 'n'>): VerifyRun {
  const runs = readRuns(changeDir);
  const recorded: VerifyRun = { n: runs.reduce((max, r) => Math.max(max, r.n), 0) + 1, ...run };
  writeAtomic(join(changeDir, FILE), stringify({ runs: [...runs, recorded] }));
  return recorded;
}

/**
 * Write which run a change is published on, as `published:` beside `runs:`. Written by
 * `archive` just before the change folder moves; no run is appended after it.
 */
export function recordPublished(changeDir: string, n: number): void {
  writeAtomic(join(changeDir, FILE), stringify({ runs: readRuns(changeDir), published: n }));
}
