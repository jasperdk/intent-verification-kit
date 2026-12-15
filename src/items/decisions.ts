import { join } from 'node:path';
import { type Change, readIfExists } from '../change/load.js';
import type { ChangeDecisionPlan } from '../decision/change.js';
import { nameKey } from '../decision/design.js';
import { decisionsLabel, type PublishedDecision, publishedDecisions } from '../decision/records.js';
import { type ItemEntry, ITEMS_FILE, nextId, parseItems, renderItems } from './entries.js';

/**
 * The ids of decision records (`item-states`): `D<n>`, counted in each scope (the project, or a
 * context), kept in `items.yaml` beside the scope's records, which never hold their id.
 */

/** The project path of a scope's `items.yaml`. */
export const decisionItemsPath = (context: string | null) => `${decisionsLabel(context)}/${ITEMS_FILE}`;

const stateOf = (p: PublishedDecision): ItemEntry['state'] =>
  p.record.supersededBy !== null ? 'superseded' : p.record.removedBy !== null ? 'removed' : 'active';

/** The records whose folder is the scope's. */
const inScope = (all: PublishedDecision[], context: string | null) => all.filter((p) => p.context === context);

/**
 * The entries of a scope's records: those of its `items.yaml`, each with the state its record
 * has now; without one, ids in the order of the records' dates, then their paths.
 */
export function decisionEntries(root: string, context: string | null, all: PublishedDecision[] = publishedDecisions(root)): ItemEntry[] {
  const records = inScope(all, context);
  const stored = (() => {
    const text = readIfExists(join(root, decisionItemsPath(context)));
    return text === null ? null : parseItems(text);
  })();
  if (stored !== null) return stored;
  const ordered = [...records].sort((a, b) => (a.record.date < b.record.date ? -1 : a.record.date > b.record.date ? 1 : a.path < b.path ? -1 : 1));
  return ordered.map((p, i) => ({ id: `D${i + 1}`, kind: 'decision', name: p.record.name, state: stateOf(p) }));
}

/** The id of each record of the project, by its path; a record with none is left out. */
export function decisionIds(root: string, all: PublishedDecision[] = publishedDecisions(root)): Map<string, string> {
  const ids = new Map<string, string>();
  for (const context of [...new Set(all.map((p) => p.context))]) {
    const entries = decisionEntries(root, context, all);
    for (const p of inScope(all, context)) {
      const entry = entries.find((e) => nameKey(e.name) === nameKey(p.record.name));
      if (entry) ids.set(p.path, entry.id);
    }
  }
  return ids;
}

/**
 * The `items.yaml` an archive writes for each scope it publishes or marks a record in: the
 * scope's entries with each added decision given the next id, and each superseded or removed
 * one marked with the change and, when superseded, its successor's id.
 */
export function decisionItemWrites(change: Change, plan: ChangeDecisionPlan): Array<{ path: string; bytes: Buffer }> {
  const all = publishedDecisions(change.root);
  const scopes = new Set<string | null>([
    ...plan.added.map((d) => d.scope?.context ?? null),
    ...plan.superseded.map((s) => s.published.context),
    ...plan.removed.map((p) => p.context),
  ]);
  const writes: Array<{ path: string; bytes: Buffer }> = [];
  const given = new Map<string, string>();
  const entriesOf = new Map<string | null, ItemEntry[]>();
  for (const scope of scopes) entriesOf.set(scope, decisionEntries(change.root, scope, all).map((e) => ({ ...e })));
  // The added decisions first, so a superseded record can name its successor's id.
  for (const d of plan.added) {
    const entries = entriesOf.get(d.scope?.context ?? null)!;
    const id = nextId(entries, 'decision');
    entries.push({ id, kind: 'decision', name: d.name, state: 'active', since: change.id });
    given.set(nameKey(d.name), id);
  }
  const end = (p: PublishedDecision, state: 'superseded' | 'removed', successor?: string) => {
    const entry = entriesOf.get(p.context)!.find((e) => nameKey(e.name) === nameKey(p.record.name));
    if (!entry) return;
    entry.state = state;
    entry.ended_by = change.id;
    if (successor !== undefined) entry.successor = successor;
  };
  for (const s of plan.superseded) end(s.published, 'superseded', given.get(nameKey(s.by.name)));
  for (const p of plan.removed) end(p, 'removed');
  for (const scope of scopes) writes.push({ path: decisionItemsPath(scope), bytes: Buffer.from(renderItems(entriesOf.get(scope)!), 'utf8') });
  return writes;
}
