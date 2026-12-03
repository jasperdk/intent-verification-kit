import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import type { Risk } from './intent/types.js';
import { UsageError } from './project.js';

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
  consistency: number;
  alignment: number;
  overall: number | null;
  decision: 'accept' | 'accept-deviation';
  revisions: number;
}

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
  /** Every recorded verify run, the one `archive` made included. */
  verify_runs: number;
  failed_runs: number;
  /** The latest decision and the number of decisions at `high`; `null` below. */
  review: { decision: 'accept' | 'accept-deviation'; revisions: number } | null;
  corrects: string[];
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
    entries.push({ kind: kindOf(record), id: String(record.id ?? record.change ?? ''), line, data: record });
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
    verify_runs: event.verify_runs,
    failed_runs: event.failed_runs,
    review: event.review === null ? null : { decision: event.review.decision, revisions: event.review.revisions },
    corrects: event.corrects,
  };
  return JSON.stringify(ordered);
}

/** Append one line. Existing bytes are never rewritten. */
export function appendLine(file: string, event: LedgerLine): void {
  const existing = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const separator = existing !== '' && !existing.endsWith('\n') ? '\n' : '';
  appendFileSync(file, `${separator}${formatLine(event)}\n`);
}

/** Append one `v` 2 event. Existing bytes are never rewritten. */
export function appendEvent(file: string, event: LedgerEvent): void {
  appendLine(file, event);
}
