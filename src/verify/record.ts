import { existsSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { stringify } from 'yaml';
import { readYaml, UsageError } from '../project.js';
import type { CheckRecord } from './evidence.js';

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

function isRun(value: unknown): boolean {
  const run = value as Record<string, unknown> | null;
  return (
    run !== null &&
    typeof run === 'object' &&
    typeof run.n === 'number' &&
    typeof run.at === 'string' &&
    typeof run.ok === 'boolean' &&
    typeof run.intent === 'string' &&
    typeof run.spec === 'string'
  );
}

/** The runs recorded in a change's `verify.yaml`, a list under `runs:`. A broken file is a UsageError. */
export function readRuns(changeDir: string): VerifyRun[] {
  const file = join(changeDir, FILE);
  if (!existsSync(file)) return [];
  const label = labelOf(changeDir);
  const runs = readYaml(file, label).runs;
  if (runs === undefined || runs === null) return [];
  if (!Array.isArray(runs) || !runs.every(isRun)) {
    throw new UsageError(`Cannot read ${label}: runs: must be a list of verify runs`);
  }
  return runs as VerifyRun[];
}

/** Append a run, numbered one past the highest recorded. */
export function appendRun(changeDir: string, run: Omit<VerifyRun, 'n'>): VerifyRun {
  const runs = readRuns(changeDir);
  const recorded: VerifyRun = { n: runs.reduce((max, r) => Math.max(max, r.n), 0) + 1, ...run };
  writeFileSync(join(changeDir, FILE), stringify({ runs: [...runs, recorded] }));
  return recorded;
}

/**
 * Write which run a change is published on, as `published:` beside `runs:`. Written by
 * `archive` just before the change folder moves; no run is appended after it.
 */
export function recordPublished(changeDir: string, n: number): void {
  writeFileSync(join(changeDir, FILE), stringify({ runs: readRuns(changeDir), published: n }));
}
