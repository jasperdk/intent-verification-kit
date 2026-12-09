import { existsSync, readFileSync } from 'node:fs';
import { writeAtomic } from './atomic.js';
import type { Risk } from './intent/types.js';
import { asText, UsageError } from './project.js';

/** One archived change, as written by `archive`. Key order is the order on disk. */
export interface LedgerEvent {
  v: 2;
  id: string;
  date: string;
  risk: Risk;
  /** `human` or `agent:<name>`; never a person's name. */
  implementer: string;
  performers: Record<string, string>;
  completeness: number;
  correctness: number | null;
  /** `null`: not asked. */
  consistency: number | null;
  alignment: number | null;
  overall: number | null;
  decision: 'accept' | 'accept-deviation';
  revisions: number;
}

/** An accepting answer as an archive line records it: current, or the earlier `accept-deviation`. */
export type AcceptingAnswer = 'accept' | 'accept-with-gaps' | 'accept-deviation';

/** One archived `flow: 2` change, as written by `archive`. Key order is the order on disk. */
export interface ArchiveEvent3 {
  v: 3;
  type: 'archive';
  id: string;
  date: string;
  /** The effective risk: the higher of the change's and every touched capability's. */
  risk: Risk;
  /** `human` or `agent:<name>`; never a person's name. */
  implementer: string;
  performers: Record<string, string>;
  outcomes: number;
  criteria: number;
  checks: number;
  unchecked: number;
  assumptions: number;
  /**
   * The items (scenarios and constraint check entries) the change declared baselines.
   * Absent on lines written before classes existed; absent is unknown, never 0.
   */
  baselines?: number;
  /** Every recorded verify run, the one `archive` made included. */
  verify_runs: number;
  failed_runs: number;
  /**
   * What the loop cost: every round recorded, the approvals of the change, every block
   * recorded, and the distinct spec hashes among the verify runs. Absent on lines
   * written before the loop was recorded; absent is unknown, never 0.
   */
  rounds?: number;
  approvals?: number;
  blocks?: number;
  spec_versions?: number;
  /**
   * The verify run the change was published on and who made it: `verify` when
   * `archive` reused a passing run, `archive` when it ran the checks itself. Absent on
   * lines written before `archive` could reuse a run.
   */
  run?: number;
  run_by?: 'verify' | 'archive';
  /**
   * The acceptance that opened the way and the number of acceptances at `high`; `null`
   * below. The key keeps its earlier name; lines before decision-words say `accept-deviation`.
   */
  review: {
    decision: AcceptingAnswer;
    revisions: number;
    /**
     * Whether files changed between the accepted state and the published state: `null`
     * when the acceptance holds no accepted state or the state now cannot be read.
     * Absent on lines written before it was recorded; absent is unknown, never false.
     */
    changed_after?: boolean | null;
    /** How many files changed after the acceptance; `null` when they cannot be named. Absent is unknown, never 0. */
    changed_files?: number | null;
  } | null;
  corrects: string[];
  /**
   * Items of a canonical spec the change removed: criteria, scenarios and constraint
   * checks. Absent on lines written before it was counted; absent is unknown, never 0.
   */
  removed?: number;
  /**
   * How many times the loop stopped for no progress: the `stop` events with reason
   * `no-progress` in `loop.yaml`. Written last. Absent on lines written before it was
   * counted; absent is unknown, never 0.
   */
  no_progress_stops?: number;
}

/** A person's judgement of an archived change. Key order is the order on disk. */
export interface VerdictEvent {
  v: 3;
  type: 'verdict';
  id: string;
  date: string;
  verdict: 'met' | 'partly' | 'missed';
  note: string;
}

export type LedgerLine = LedgerEvent | ArchiveEvent3 | VerdictEvent;

export interface LedgerEntry {
  /**
   * `legacy`: a line without a version, written by hand before `archive` existed.
   * `event`: an archive line (`v` 1 or 2, or `v` 3 with `type: archive`).
   * `verdict`: a verdict line. `unknown`: any other line, kept and shown, never read.
   */
  kind: 'legacy' | 'event' | 'verdict' | 'unknown';
  id: string;
  line: number;
  data: Record<string, unknown>;
}

export function readLedger(text: string): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = index + 1;
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new UsageError(`openintend/ledger.jsonl line ${line} is not valid JSON`);
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      throw new UsageError(`openintend/ledger.jsonl line ${line} is not a JSON object`);
    }
    const record = data as Record<string, unknown>;
    entries.push({ kind: kindOf(record), id: asText(record.id ?? record.change ?? ''), line, data: record });
  });
  return entries;
}

function kindOf(record: Record<string, unknown>): LedgerEntry['kind'] {
  if (record.v === undefined) return 'legacy';
  // Lines of other versions are read as before: every one of them is an archive line.
  if (record.v !== 3) return 'event';
  if (record.type === 'archive') return 'event';
  if (record.type === 'verdict') return 'verdict';
  return 'unknown';
}

export function readLedgerFile(file: string): LedgerEntry[] {
  return existsSync(file) ? readLedger(readFileSync(file, 'utf8')) : [];
}

/** The archive line of `id`, if it was archived. Verdict and unknown lines are skipped. */
export function findEntry(entries: LedgerEntry[], id: string): LedgerEntry | undefined {
  return entries.find((entry) => entry.id === id && (entry.kind === 'legacy' || entry.kind === 'event'));
}

export function formatEvent(event: LedgerEvent): string {
  const ordered: LedgerEvent = {
    v: 2,
    id: event.id,
    date: event.date,
    risk: event.risk,
    implementer: event.implementer,
    performers: event.performers,
    completeness: event.completeness,
    correctness: event.correctness,
    consistency: event.consistency,
    alignment: event.alignment,
    overall: event.overall,
    decision: event.decision,
    revisions: event.revisions,
  };
  return JSON.stringify(ordered);
}

/** Any ledger line, with the fixed key order of its type. */
export function formatLine(event: LedgerLine): string {
  if (event.v === 2) return formatEvent(event);
  if (event.type === 'verdict') {
    const ordered: VerdictEvent = {
      v: 3,
      type: 'verdict',
      id: event.id,
      date: event.date,
      verdict: event.verdict,
      note: event.note,
    };
    return JSON.stringify(ordered);
  }
  const ordered: ArchiveEvent3 = {
    v: 3,
    type: 'archive',
    id: event.id,
    date: event.date,
    risk: event.risk,
    implementer: event.implementer,
    performers: event.performers,
    outcomes: event.outcomes,
    criteria: event.criteria,
    checks: event.checks,
    unchecked: event.unchecked,
    assumptions: event.assumptions,
    ...(event.baselines === undefined ? {} : { baselines: event.baselines }),
    verify_runs: event.verify_runs,
    failed_runs: event.failed_runs,
    ...(event.rounds === undefined ? {} : { rounds: event.rounds }),
    ...(event.approvals === undefined ? {} : { approvals: event.approvals }),
    ...(event.blocks === undefined ? {} : { blocks: event.blocks }),
    ...(event.spec_versions === undefined ? {} : { spec_versions: event.spec_versions }),
    review:
      event.review === null
        ? null
        : {
            decision: event.review.decision,
            revisions: event.review.revisions,
            ...(event.review.changed_after === undefined ? {} : { changed_after: event.review.changed_after }),
            ...(event.review.changed_files === undefined ? {} : { changed_files: event.review.changed_files }),
          },
    corrects: event.corrects,
    ...(event.run === undefined ? {} : { run: event.run }),
    ...(event.run_by === undefined ? {} : { run_by: event.run_by }),
    ...(event.removed === undefined ? {} : { removed: event.removed }),
    ...(event.no_progress_stops === undefined ? {} : { no_progress_stops: event.no_progress_stops }),
  };
  return JSON.stringify(ordered);
}

/** Append one line, atomically: the file is replaced by its old bytes, unchanged, and the new line. */
export function appendLine(file: string, event: LedgerLine): void {
  const existing = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const separator = existing !== '' && !existing.endsWith('\n') ? '\n' : '';
  writeAtomic(file, `${existing}${separator}${formatLine(event)}\n`);
}

/** Append one `v` 2 event; see `appendLine`. */
export function appendEvent(file: string, event: LedgerEvent): void {
  appendLine(file, event);
}

/** One archived change as `ledger` shows it. Counts are `null` on lines before `v` 3. */
export interface LedgerRow {
  id: string;
  date: string;
  /** The line's version; `null` for an unversioned line written by hand. */
  v: number | null;
  risk: string;
  implementer: string;
  checks: number | null;
  unchecked: number | null;
  assumptions: number | null;
  /** Baseline items; `null` on a line without the key, which is unknown and not 0. */
  baselines: number | null;
  failedRuns: number | null;
  /** The rounds of the loop; `null` on a line without the key, which is unknown and not 0. */
  rounds: number | null;
  /** Items the change removed; `null` on a line before `v` 3 or without the key: unknown, not 0. */
  removed: number | null;
  /** Stops for no progress; `null` on a line before `v` 3 or without the key: unknown, not 0. */
  noProgressStops: number | null;
  /**
   * For a `v` 3 line with an acceptance: whether files changed after it and how many,
   * each `null` when unknown (a line written before it was recorded, or no accepted
   * state). `null` for a line without an acceptance.
   */
  acceptance: { changed: boolean | null; files: number | null } | null;
  /** The old overall score of a `v` 1 or 2 line; `null` on `v` 3. */
  overall: number | null;
  verdict: 'met' | 'partly' | 'missed' | null;
  verdictNote: string | null;
  /** The archived changes whose `corrects` names this one, in ledger order. */
  correctedBy: string[];
}

export interface LedgerTotals {
  met: number;
  partly: number;
  missed: number;
  none: number;
  corrected: number;
}

const VERDICTS = ['met', 'partly', 'missed'] as const;

/** What a `v` 3 line's `review` says about files changed after the acceptance; null without an acceptance. */
function acceptanceOf(review: unknown): LedgerRow['acceptance'] {
  if (review === null || typeof review !== 'object' || Array.isArray(review)) return null;
  const r = review as Record<string, unknown>;
  return { changed: typeof r.changed_after === 'boolean' ? r.changed_after : null, files: num(r.changed_files) };
}
const num = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * One row per archived change, in ledger order, with its latest verdict and the
 * changes that correct it, and the totals. A verdict for an ID without an archive
 * line and lines of an unknown type are ignored. Nothing is rewritten.
 */
export function summarise(entries: LedgerEntry[]): { rows: LedgerRow[]; totals: LedgerTotals } {
  const rows: LedgerRow[] = [];
  const byId = new Map<string, LedgerRow>();
  for (const entry of entries) {
    if (entry.kind !== 'legacy' && entry.kind !== 'event') continue;
    // The first archive line of an ID is the one `findEntry` reads; a repeat is not a second change.
    if (byId.has(entry.id)) continue;
    const { data } = entry;
    const v3 = data.v === 3;
    const row: LedgerRow = {
      id: entry.id,
      date: str(data.date),
      v: num(data.v),
      risk: str(data.risk),
      implementer: str(data.implementer),
      checks: v3 ? num(data.checks) : null,
      unchecked: v3 ? num(data.unchecked) : null,
      assumptions: v3 ? num(data.assumptions) : null,
      baselines: v3 ? num(data.baselines) : null,
      failedRuns: v3 ? num(data.failed_runs) : null,
      rounds: v3 ? num(data.rounds) : null,
      removed: v3 ? num(data.removed) : null,
      noProgressStops: v3 ? num(data.no_progress_stops) : null,
      acceptance: v3 ? acceptanceOf(data.review) : null,
      overall: v3 ? null : num(data.overall),
      verdict: null,
      verdictNote: null,
      correctedBy: [],
    };
    rows.push(row);
    byId.set(row.id, row);
  }
  for (const entry of entries) {
    if (entry.kind === 'verdict') {
      const row = byId.get(entry.id);
      const verdict = entry.data.verdict;
      if (!row || !(VERDICTS as readonly unknown[]).includes(verdict)) continue;
      row.verdict = verdict as LedgerRow['verdict'];
      row.verdictNote = str(entry.data.note);
    } else if (entry.kind === 'event' && entry.data.v === 3 && Array.isArray(entry.data.corrects)) {
      for (const corrected of entry.data.corrects) {
        const row = byId.get(asText(corrected));
        if (row && !row.correctedBy.includes(entry.id)) row.correctedBy.push(entry.id);
      }
    }
  }
  const totals: LedgerTotals = { met: 0, partly: 0, missed: 0, none: 0, corrected: 0 };
  for (const row of rows) {
    totals[row.verdict ?? 'none'] += 1;
    if (row.correctedBy.length > 0) totals.corrected += 1;
  }
  return { rows, totals };
}
