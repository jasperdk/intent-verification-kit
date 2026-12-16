import { servedNames } from '../intent/serves.js';
import type { Declaration } from './delta.js';
import {
  bodyOf,
  deriveEntries,
  type FileItem,
  fileItems,
  findActive,
  type ItemEntry,
  type ItemKind,
  nextId,
  promiseOf,
  sameIds,
  sortEntries,
} from './entries.js';

type FileKind = Exclude<ItemKind, 'decision'>;

/** An item a change touches. */
export interface ItemRef {
  kind: FileKind;
  id: string;
  name: string;
}

/** An item the change keeps under its id, with its text before and after. */
export interface Revision extends ItemRef {
  /** Its name before, when the change renamed it. */
  was_named?: string;
  was: string;
  now: string;
  /** Whether what it promises changed (`promiseOf`): only then is a person shown it. */
  promise_changed: boolean;
}

/** An item the change supersedes, with its successor. */
export interface Superseded extends ItemRef {
  by: { id: string; name: string };
  /** True when a `Supersedes:` line says so; false when the tool forces it (a criterion). */
  declared: boolean;
}

/** What a change does with the items of one capability. */
export interface ItemPlan {
  capability: string;
  /** Every entry after the archive: the ended ones as they were, the rest updated. */
  after: ItemEntry[];
  /** New items that supersede nothing. */
  proposed: ItemRef[];
  revised: Revision[];
  superseded: Superseded[];
  removed: ItemRef[];
  /** Whether `archive` writes `items.yaml`: it exists, or the order of the items no longer gives their ids. */
  write: boolean;
  /** Each active outcome's and constraint's id after the change, to its name: for `Serves:` lines. */
  ids: Map<string, string>;
}

export interface PlanInput {
  capability: string;
  change: string;
  /** The capability's items now. */
  entries: ItemEntry[];
  declarations: Declaration[];
  canonicalIntent: string | null;
  canonicalSpec: string | null;
  mergedIntent: string | null;
  mergedSpec: string | null;
  /** Whether the capability has an `items.yaml` now. */
  hasFile: boolean;
}

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();

/** Each active outcome's and constraint's name to its id, and its id to its name. */
function idMaps(entries: ItemEntry[]): { byName: Map<string, string>; byId: Map<string, string> } {
  const active = entries.filter((e) => e.state === 'active' && (e.kind === 'outcome' || e.kind === 'constraint'));
  return { byName: new Map(active.map((e) => [key(e.name), e.id])), byId: new Map(active.map((e) => [e.id, e.name])) };
}

/** The ids a criterion's `Serves:` line names, read against the items of one state. */
function servedIds(serves: string | undefined, entries: ItemEntry[], capability: string): string[] {
  const { byName, byId } = idMaps(entries);
  return servedNames(serves ?? '', [...byId.values()], byId, capability)
    .map((name) => byName.get(key(name)) ?? `?${key(name)}`)
    .sort();
}

/**
 * What a change does with a capability's items, worked out from its canonical and merged
 * files and what its deltas declare. An item keeps its id when the delta modifies it by name
 * or by `Id:`, or when an item of its kind keeps its name; it is superseded when a
 * `Supersedes:` line names it, and a criterion also when the items it serves differ; an active
 * item no merged item keeps is removed. New ids are given in file order. Pure.
 */
export function planItems(input: PlanInput): ItemPlan {
  const { capability, change, entries, declarations } = input;
  const before = fileItems(input.canonicalIntent, input.canonicalSpec);
  const merged = fileItems(input.mergedIntent, input.mergedSpec);
  const after: ItemEntry[] = entries.map((e) => ({ ...e }));
  const plan: ItemPlan = { capability, after, proposed: [], revised: [], superseded: [], removed: [], write: false, ids: new Map() };
  const used = new Set<string>();
  const textOf = (entry: ItemEntry) => before.find((b) => b.kind === entry.kind && key(b.name) === key(entry.name))?.text ?? '';
  const declared = (item: FileItem) => declarations.find((d) => d.kind === item.kind && d.action !== 'REMOVED' && key(d.heading) === key(item.name));
  const end = (entry: ItemEntry, state: 'superseded' | 'removed', successor?: string) => {
    const at = after.find((e) => e.id === entry.id)!;
    at.state = state;
    at.ended_by = change;
    if (successor !== undefined) at.successor = successor;
    at.text = bodyOf(textOf(entry));
  };

  const place = (kinds: FileKind[]) => {
    for (const item of merged.filter((m) => kinds.includes(m.kind))) {
      const d = declared(item);
      let previous: ItemEntry | undefined;
      let supersedes = false;
      if (d !== undefined && d.action === 'MODIFIED' && d.target !== null) {
        previous = d.target;
        supersedes = d.supersedes !== null;
      } else if (d === undefined || d.action !== 'ADDED') {
        previous = findActive(entries, item.kind, item.name);
      }
      if (previous !== undefined && used.has(previous.id)) previous = undefined;
      if (previous !== undefined && item.kind === 'criterion' && !supersedes) {
        // A criterion follows what it serves: other items than before, or one the change supersedes.
        const old = before.find((b) => b.kind === 'criterion' && key(b.name) === key(previous!.name));
        if (servedIds(old?.serves, entries, capability).join() !== servedIds(item.serves, after, capability).join()) supersedes = true;
      }
      if (previous !== undefined) used.add(previous.id);
      if (previous !== undefined && !supersedes) {
        const oldText = textOf(previous);
        if (d !== undefined || oldText !== item.text) {
          plan.revised.push({
            kind: item.kind,
            id: previous.id,
            name: item.name,
            ...(key(previous.name) === key(item.name) ? {} : { was_named: previous.name }),
            was: bodyOf(oldText),
            now: bodyOf(item.text),
            promise_changed: promiseOf(oldText, item.kind) !== promiseOf(item.text, item.kind),
          });
        }
        after.find((e) => e.id === previous!.id)!.name = item.name;
        continue;
      }
      const id = nextId(after, item.kind);
      after.push({ id, kind: item.kind, name: item.name, state: 'active', since: change });
      if (previous !== undefined) {
        end(previous, 'superseded', id);
        plan.superseded.push({ kind: item.kind, id: previous.id, name: previous.name, by: { id, name: item.name }, declared: d?.supersedes != null });
      } else {
        plan.proposed.push({ kind: item.kind, id, name: item.name });
      }
    }
    for (const entry of entries.filter((e) => kinds.includes(e.kind as FileKind) && e.state === 'active' && !used.has(e.id))) {
      end(entry, 'removed');
      plan.removed.push({ kind: entry.kind as FileKind, id: entry.id, name: entry.name });
    }
  };
  // Outcomes and constraints first: a criterion's `Serves:` is read against their ids after the change.
  place(['outcome', 'constraint']);
  place(['criterion']);

  plan.after = sortEntries(after);
  plan.ids = idMaps(after).byId;
  const derived = deriveEntries(merged);
  plan.write = input.hasFile || after.some((e) => e.state !== 'active') || !sameIds(after, derived);
  return plan;
}
