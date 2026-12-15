import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INTENT_OK } from '../helpers/project.js';

/** The day the tests run on. */
export const NOW = new Date('2026-12-14T10:00:00Z');

/** The date `days` before NOW, as the ledger writes it. */
export function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

/** An archive line of `id`, archived `days` before NOW. */
export function archiveLine(id: string, days: number): string {
  return `${JSON.stringify({
    v: 3,
    type: 'archive',
    id,
    date: daysAgo(days),
    risk: 'standard',
    implementer: 'agent:claude',
    performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
    outcomes: 1,
    criteria: 1,
    checks: 2,
    unchecked: 0,
    assumptions: 0,
    verify_runs: 1,
    failed_runs: 0,
    review: null,
    corrects: [],
  })}\n`;
}

/** A verdict line written by hand, for a fixture. */
export function verdictLine(id: string, verdict = 'met'): string {
  return `${JSON.stringify({ v: 3, type: 'verdict', id, date: daysAgo(1), verdict, note: '' })}\n`;
}

/**
 * The ledger and archive folders of changes archived `days` before NOW, each with the
 * outcome `O` of INTENT_OK, and verdict lines for `judged`.
 */
export function archivedFiles(changes: Array<[string, number]>, judged: string[] = []): Record<string, string> {
  const files: Record<string, string> = {
    'ivk/ledger.jsonl': changes.map(([id, days]) => archiveLine(id, days)).join('') + judged.map((id) => verdictLine(id)).join(''),
  };
  for (const [id, days] of changes) files[`ivk/changes/archive/${daysAgo(days)}-${id}/intents/cap/intent.md`] = INTENT_OK;
  return files;
}

export const ledgerText = (root: string) => readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
