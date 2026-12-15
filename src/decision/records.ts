import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contextLabel, contextNames } from '../context/layout.js';
import { decisionSlug, nameKey } from './design.js';
import { type DecisionRecord, isCurrent, parseRecord } from './record.js';

/** The project folder of the records of the project (`null`) or of a context. */
export const decisionsLabel = (context: string | null) => (context === null ? 'ivk/decisions' : `${contextLabel(context)}/decisions`);

/** The project path of a decision's record. */
export const recordLabel = (context: string | null, name: string) => `${decisionsLabel(context)}/${decisionSlug(name)}.md`;

/** A record on disk: where it is, which folder holds it, and what it says. */
export interface PublishedDecision {
  /** Project-relative, with `/`. */
  path: string;
  /** The context whose folder holds it; null for `ivk/decisions/`. */
  context: string | null;
  record: DecisionRecord;
  /** The bytes, as read. */
  text: string;
}

function recordsIn(root: string, context: string | null): PublishedDecision[] {
  const label = decisionsLabel(context);
  let names: string[];
  try {
    names = readdirSync(join(root, ...label.split('/')));
  } catch {
    return [];
  }
  const out: PublishedDecision[] = [];
  for (const name of names.filter((n) => n.endsWith('.md')).sort()) {
    const path = `${label}/${name}`;
    try {
      if (!statSync(join(root, path)).isFile()) continue;
      const text = readFileSync(join(root, path), 'utf8');
      out.push({ path, context, record: parseRecord(text), text });
    } catch {
      // A record that cannot be read is no record here; ledger --check names a file that differs.
    }
  }
  return out;
}

/** Every record of the project: the project's, then each context's, each folder in name order. */
export function publishedDecisions(root: string): PublishedDecision[] {
  return [recordsIn(root, null), ...contextNames(root).map((c) => recordsIn(root, c))].flat();
}

/** The current records of the project. */
export const currentDecisions = (root: string) => publishedDecisions(root).filter((p) => isCurrent(p.record));

/** The record with the name, compared as names are; undefined when there is none. */
export function findDecision(all: PublishedDecision[], name: string): PublishedDecision | undefined {
  return all.find((p) => nameKey(p.record.name) === nameKey(name));
}
