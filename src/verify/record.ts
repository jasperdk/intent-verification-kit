import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { stringify } from 'yaml';
import { writeAtomic } from '../atomic.js';
import { readYaml, UsageError } from '../project.js';
import type { CheckRecord } from './evidence.js';
import { fileHint } from '../hints.js';

/** One item of a red run: what its checks did against what its class expects. */
export interface RedItem {
  /** For a decision (`kind: decision`): `(decision)`, which is no capability name. */
  capability: string;
  kind: 'scenario' | 'constraint' | 'decision';
  /** The criterion of a scenario; `null` for a constraint check entry and a decision. */
  criterion: string | null;
  name: string;
  /**
   * `new`: every check is expected to fail; `baseline`: every check is expected to pass;
   * `decision`: a check of a decision the change adds (decision-records), expected to pass,
   * which never counts against the run.
   */
  class: 'new' | 'baseline' | 'decision';
  /** `itemHash` of the item as the run found it: its text and CHECK lines, BASELINE lines left out. */
  hash: string;
  /** The item did what its class says: for `new`, every check failed; for `baseline`, every check passed; for `decision`, a check failed. */
  red: boolean;
  /** A decision whose checks all passed: why that does not stop the change. */
  reason?: string;
}

/** The capability field of a decision's red item: no capability is named so. */
export const DECISION_ITEM = '(decision)';
/** Why a decision check that passes at red does not stop the change (decision-records). */
export const DECISION_NOT_RED = 'guards what is built later';

/** What a replay found for one item; every result but `passed` has a reason. */
export const REPLAY_RESULTS = ['passed', 'failed', 'not replayed', 'cannot replay'] as const;
export type ReplayResult = (typeof REPLAY_RESULTS)[number];

/** One item of a replay: what its present checks did on the code at the commit of its red run. */
export interface ReplayItem extends Omit<RedItem, 'red'> {
  /** The red run whose commit the item was replayed at. */
  red_run: number;
  /** The commit that red run names; `null` when it names none. */
  commit: string | null;
  replay: ReplayResult;
  /** Why, for every result but `passed`. Holds no output of a check. */
  reason?: string;
}

/**
 * One recorded run of `verify` (or of `archive`, which runs the checks itself). A run
 * with `kind: red` is a red run (`verify <change> --red`), one with `kind: replay` a
 * replay (`verify <change> --replay`); every other run is a green run, and only green
 * runs are read by `readRuns`.
 */
export interface VerifyRun {
  n: number;
  /** `red` on a red run, `replay` on a replay; absent on every other run. */
  kind?: 'red' | 'replay';
  /** A red run in a git repository: the commit checked out when it started. */
  commit?: string;
  /** With `commit`: no file of the repository was changed or untracked then, the change's own `verify.yaml` aside. */
  clean?: boolean;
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
  /**
   * The hash of the decisions whose checks the run ran (decision-records): present only when a
   * decision was in scope. `archive` reuses a run only when it is the hash of the decisions now.
   */
  decisions?: string;
  /**
   * The rule sets in scope for the change (inherited-rules): each with the sha256 of its
   * intent and spec as the run read them. Present only when a rule was in scope.
   */
  rules?: Record<string, string>;
  /**
   * A replay: the hash of the test side and replay settings it ran (`testSideHash`),
   * when they were the same before and after the checks ran.
   */
  test_side?: string;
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
  /** A red run: one entry per new and baseline item it ran. A replay: one per item with a red. */
  items?: RedItem[] | ReplayItem[];
}

export type RedRun = VerifyRun & { kind: 'red'; items: RedItem[] };
export type ReplayRun = VerifyRun & { kind: 'replay'; items: ReplayItem[] };

/**
 * Why a check of a new item is not red in a red run. `passed`, `timed out` and `no tests`
 * did not fail; `no failed test`, `not runnable`, `load failure` and `no report` failed
 * for a reason that shows the check did not reach the behaviour: errors.
 */
export const RED_REASONS = ['passed', 'timed out', 'no tests', 'no failed test', 'not runnable', 'load failure', 'no report'] as const;
export type RedReason = (typeof RED_REASONS)[number];
/** The reasons that are errors: the check failed, but not for a reason that could be the missing behaviour. */
export const ERROR_REASONS: readonly RedReason[] = ['no failed test', 'not runnable', 'load failure', 'no report'];

const FILE = 'verify.yaml';
const labelOf = (changeDir: string) => `ivk/changes/${basename(changeDir)}/${FILE}`;

const STATUSES: readonly string[] = ['passed', 'failed', 'timed out', 'no tests'];
const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value > 0;
const isTally = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

/** A full commit id, as git names it with SHA-1 or SHA-256. */
const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

/** What is wrong with one entry under `items:` of a red run or a replay, or null. */
function itemFault(value: unknown, kind: 'red' | 'replay'): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'must be a map';
  const i = value as Record<string, unknown>;
  if (!isText(i.capability)) return 'needs capability';
  if (kind === 'red' && i.class === 'decision') {
    // A check of a decision the change adds (decision-records).
    if (i.kind !== 'decision' || i.capability !== DECISION_ITEM || i.criterion !== null) return `a decision needs kind: decision, capability: "${DECISION_ITEM}" and criterion: null`;
    if (!isText(i.name)) return 'needs name';
    if (!isText(i.hash)) return 'needs hash';
    if (typeof i.red !== 'boolean') return 'needs red, true or false';
    if (i.red === false && !isText(i.reason)) return 'needs reason: a decision check that passed';
    return null;
  }
  if (i.kind !== 'scenario' && i.kind !== 'constraint') return 'needs kind: scenario or constraint';
  if (!(i.criterion === null || isText(i.criterion))) return 'needs criterion, a name or null';
  if (!isText(i.name)) return 'needs name';
  if (i.class !== 'new' && i.class !== 'baseline') return 'needs class: new or baseline';
  if (!isText(i.hash)) return 'needs hash';
  if (kind === 'red') return typeof i.red === 'boolean' ? null : 'needs red, true or false';
  if (!isCount(i.red_run)) return 'needs red_run, the number of a red run';
  if (!(i.commit === null || (typeof i.commit === 'string' && COMMIT.test(i.commit)))) return 'needs commit, a commit id or null';
  if (!(REPLAY_RESULTS as readonly unknown[]).includes(i.replay)) return `needs replay: ${REPLAY_RESULTS.join(', ')}`;
  if (i.replay !== 'passed' && !isText(i.reason)) return 'needs reason: its replay did not pass';
  if (i.reason !== undefined && !isText(i.reason)) return 'reason must be text';
  return null;
}

/** What is wrong with one entry under `results:`, or null. */
function resultFault(value: unknown, red: boolean): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'must be a map';
  const r = value as Record<string, unknown>;
  if (!isText(r.command)) return 'needs command, the check that ran';
  if (typeof r.status !== 'string' || !STATUSES.includes(r.status)) return `needs status: ${STATUSES.join(', ')}`;
  if (!(r.exit_code === null || (typeof r.exit_code === 'number' && Number.isInteger(r.exit_code)))) {
    return 'needs exit_code, a whole number or null';
  }
  if (!(typeof r.duration_ms === 'number' && r.duration_ms >= 0)) return 'needs duration_ms, a number of zero or more';
  if (!(r.tests === null || isTally(r.tests))) return 'needs tests, a whole number or null';
  if (r.not_red !== undefined) {
    if (!red) return 'not_red: only a red run says why a check is not red';
    if (!(RED_REASONS as readonly unknown[]).includes(r.not_red)) return `not_red must be one of: ${RED_REASONS.join(', ')}`;
  }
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
  if (run.kind !== undefined && run.kind !== 'red' && run.kind !== 'replay') return `${name}: kind must be red or replay, or left out`;
  if (run.commit !== undefined || run.clean !== undefined) {
    if (run.kind !== 'red') return `${name}: only a red run has commit and clean`;
    if (typeof run.commit !== 'string' || !COMMIT.test(run.commit)) return `${name}: commit must be a full commit id, beside clean`;
    if (typeof run.clean !== 'boolean') return `${name} needs clean, true or false, beside commit`;
  }
  if (!isText(run.at)) return `${name} needs at, a time`;
  if (run.by !== 'verify' && run.by !== 'archive') return `${name} needs by: verify or archive`;
  if (!isText(run.intent)) return `${name} needs intent, a hash`;
  if (!isText(run.spec)) return `${name} needs spec, a hash`;
  if (run.state !== undefined && !isText(run.state)) return `${name}: state must be a hash`;
  if (run.decisions !== undefined && !isText(run.decisions)) return `${name}: decisions must be a hash`;
  if (run.rules !== undefined) {
    const rules = run.rules;
    if (rules === null || typeof rules !== 'object' || Array.isArray(rules) || !Object.values(rules).every(isText)) {
      return `${name}: rules must map each rule set to a hash`;
    }
  }
  if (run.test_side !== undefined) {
    if (run.kind !== 'replay') return `${name}: only a replay has test_side`;
    if (!isText(run.test_side)) return `${name}: test_side must be a hash`;
  }
  for (const field of ['checks', 'passed', 'failed', 'unchecked']) {
    if (!isTally(run[field])) return `${name} needs ${field}, a whole number of zero or more`;
  }
  if (typeof run.ok !== 'boolean') return `${name} needs ok, true or false`;
  const checks = run.checks as number;
  const failed = run.failed as number;
  if ((run.passed as number) + failed !== checks) return `${name}: passed and failed must add up to checks`;
  if (run.kind === 'red' || run.kind === 'replay') {
    const { kind } = run;
    // Here ok means "every item did what its class says", not "every check passed"; an item that is not replayed is no failure.
    if (!Array.isArray(run.items) || run.items.length === 0) {
      return `${name}: a ${kind === 'red' ? 'red run' : 'replay'} needs items, a list of the items it ran`;
    }
    for (const [i, item] of run.items.entries()) {
      const why = itemFault(item, kind);
      if (why !== null) return `${name}: item ${i + 1} ${why}`;
    }
    const done =
      kind === 'red'
        ? run.items.every((item: RedItem) => item.red || item.class === 'decision')
        : run.items.every((item: ReplayItem) => item.replay === 'passed' || item.replay === 'not replayed');
    if (run.ok !== done) {
      return run.ok ? `${name}: ok is true but an item did not do what its class says` : `${name}: ok is false but every item did what its class says`;
    }
  } else if (run.items !== undefined) {
    return `${name}: only a red run or a replay has items`;
  }
  // On a red run and a replay the counts and results still mean what they mean on every run; only ok differs.
  const ok = checks > 0 && failed === 0;
  if (run.kind === undefined && run.ok !== ok) {
    if (run.ok) return checks === 0 ? `${name}: ok is true but no check ran` : `${name}: ok is true but ${failed} of ${checks} checks failed`;
    return `${name}: ok is false but every one of ${checks} checks passed`;
  }
  if (run.results === undefined) return null;
  if (!Array.isArray(run.results)) return `${name}: results must be a list`;
  for (const [i, result] of run.results.entries()) {
    const why = resultFault(result, run.kind === 'red');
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
function readAllRuns(changeDir: string): VerifyRun[] {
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

/**
 * The green runs of a change: every recorded run but its red runs and replays. Neither
 * is ever the latest run, a passing run or a run to compare with; this is what every
 * reader of "the runs" sees. The whole file is checked, red runs and replays included.
 */
export function readRuns(changeDir: string): VerifyRun[] {
  return readAllRuns(changeDir).filter((run) => run.kind === undefined);
}

/** The red runs of a change (`kind: red`), in file order. */
export function readRedRuns(changeDir: string): RedRun[] {
  return readAllRuns(changeDir).filter((run): run is RedRun => run.kind === 'red');
}

/** The replays of a change (`kind: replay`), in file order. */
export function readReplays(changeDir: string): ReplayRun[] {
  return readAllRuns(changeDir).filter((run): run is ReplayRun => run.kind === 'replay');
}

/** Append a run, numbered one past the highest recorded. */
export function appendRun(changeDir: string, run: Omit<VerifyRun, 'n'>): VerifyRun {
  const runs = readAllRuns(changeDir);
  const recorded: VerifyRun = { n: runs.reduce((max, r) => Math.max(max, r.n), 0) + 1, ...run };
  writeAtomic(join(changeDir, FILE), stringify({ runs: [...runs, recorded] }));
  return recorded;
}

/**
 * Write which run a change is published on, as `published:` beside `runs:`. Written by
 * `archive` just before the change folder moves; no run is appended after it.
 */
export function recordPublished(changeDir: string, n: number): void {
  writeAtomic(join(changeDir, FILE), stringify({ runs: readAllRuns(changeDir), published: n }));
}
