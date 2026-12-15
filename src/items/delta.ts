import type { ItemAction, SectionDelta } from '../intent/section-delta.js';
import { type ItemEntry, type ItemKind, parseId } from './entries.js';

/** The kind of item an item section of the intent or the spec holds; null for one without ids. */
export function sectionKind(section: string): Exclude<ItemKind, 'decision'> | null {
  const s = section.toLowerCase();
  return s === 'outcomes' ? 'outcome' : s === 'constraints' ? 'constraint' : s === 'criteria' ? 'criterion' : null;
}

/** What a delta says about one item with an id: how it is found, and whether it keeps its id or supersedes. */
export interface Declaration {
  action: ItemAction;
  kind: Exclude<ItemKind, 'decision'>;
  /** The name in the item's heading. */
  heading: string;
  /** The canonical item it acts on, when found: by its `Id:` or `Supersedes:` line, else by name. */
  target: ItemEntry | null;
  /** The value of its `Id:` line, as written. */
  id: string | null;
  /** The value of its `Supersedes:` line, as written. */
  supersedes: string | null;
  line: number;
}

const ID_LINE = /^\s*id:\s*(.*?)\s*$/i;
const SUPERSEDES_LINE = /^\s*supersedes:\s*(.*?)\s*$/i;

/** An `Id:` or `Supersedes:` value: an id of the capability, or a name. */
function lookup(entries: ItemEntry[], kind: ItemKind, value: string, scope: string): ItemEntry | null {
  const id = parseId(value);
  if (id !== null) {
    if (id.kind !== kind || (id.scope !== null && id.scope !== scope)) return null;
    return entries.find((e) => e.id === id.id && e.state === 'active') ?? null;
  }
  const key = value.replace(/\s+/g, ' ').trim().toLowerCase();
  return entries.find((e) => e.kind === kind && e.state === 'active' && e.name.toLowerCase() === key) ?? null;
}

/**
 * The delta with each `MODIFIED` and `REMOVED` item that has an `Id:` or `Supersedes:` line
 * looked up under the canonical name of that item, and those lines taken out of what it
 * publishes; with what each item with an id declares. `entries` are the capability's items
 * now; `scope` its name, for ids written in full. Pure.
 */
export function resolveDelta(delta: SectionDelta, entries: ItemEntry[], scope: string): { delta: SectionDelta; declarations: Declaration[] } {
  const declarations: Declaration[] = [];
  const operations = delta.operations.map((op) => {
    if (op.kind !== 'items') return op;
    const kind = sectionKind(op.section);
    if (kind === null) return op;
    const items = op.items.map((it) => {
      const lines = it.text.split('\n');
      let id: string | null = null;
      let supersedes: string | null = null;
      // Only the lines of the item's own text, before its first scenario.
      const own = it.scenarios.length === 0 ? lines.length : it.scenarios[0].line - it.line;
      const kept = lines.filter((line, i) => {
        if (i === 0 || i >= own) return true;
        const isId = ID_LINE.exec(line);
        if (isId && id === null) {
          id = isId[1];
          return false;
        }
        const isSupersedes = SUPERSEDES_LINE.exec(line);
        if (isSupersedes && supersedes === null) {
          supersedes = isSupersedes[1];
          return false;
        }
        return true;
      });
      const by: string | null = supersedes ?? id;
      const target = by !== null ? lookup(entries, kind, by, scope) : (entries.find((e) => e.kind === kind && e.state === 'active' && e.name.toLowerCase() === it.name.toLowerCase()) ?? null);
      declarations.push({ action: op.action, kind, heading: it.name, target, id, supersedes, line: it.line });
      if (by === null || op.action === 'ADDED') return it;
      const strip = (text: string) =>
        text
          .split('\n')
          .filter((line) => !ID_LINE.test(line) && !SUPERSEDES_LINE.test(line))
          .join('\n');
      return { ...it, name: target?.name ?? it.name, text: kept.join('\n'), body: strip(it.body) };
    });
    return { ...op, items };
  });
  return { delta: { ...delta, operations }, declarations };
}
