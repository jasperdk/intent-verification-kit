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

export interface LedgerEntry {
  /** A line without a version was written by hand before `archive` existed. */
  kind: 'legacy' | 'event';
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
    const kind = record.v === undefined ? 'legacy' : 'event';
    entries.push({ kind, id: String(record.id ?? record.change ?? ''), line, data: record });
  });
  return entries;
}

export function readLedgerFile(file: string): LedgerEntry[] {
  return existsSync(file) ? readLedger(readFileSync(file, 'utf8')) : [];
}

export function findEntry(entries: LedgerEntry[], id: string): LedgerEntry | undefined {
  return entries.find((entry) => entry.id === id);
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

/** Append one event. Existing bytes are never rewritten. */
export function appendEvent(file: string, event: LedgerEvent): void {
  const existing = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const separator = existing !== '' && !existing.endsWith('\n') ? '\n' : '';
  appendFileSync(file, `${separator}${formatEvent(event)}\n`);
}
