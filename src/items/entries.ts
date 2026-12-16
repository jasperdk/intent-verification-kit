import { parse, stringify } from 'yaml';
import { isOldFormat, parseIntentFile } from '../intent/intent-file.js';
import { parseSpec } from '../intent/spec-file.js';

/**
 * Ids and states of items (`item-states`): an outcome, a constraint or a criterion of a
 * capability, or a decision record. An id is given once by `archive` and never again. Pure.
 */
export type ItemKind = 'outcome' | 'constraint' | 'criterion' | 'decision';

/** `proposed` is never stored: an item of an open change is proposed. */
export type ItemState = 'active' | 'superseded' | 'removed';

export interface ItemEntry {
  /** `O<n>`, `C<n>`, `R<n>` or `D<n>`, unique in its capability or decision scope. */
  id: string;
  kind: ItemKind;
  name: string;
  state: ItemState;
  /** The change that published it; absent for an item whose id was derived. */
  since?: string;
  /** The change that superseded or removed it. */
  ended_by?: string;
  /** The id of the item that superseded it. */
  successor?: string;
  /** Its last text, for an item that is no longer in the canonical files. */
  text?: string;
}

/** The file beside a capability's canonical files, or beside a scope's decision records. */
export const ITEMS_FILE = 'items.yaml';

export const LETTER: Record<ItemKind, string> = { outcome: 'O', constraint: 'C', criterion: 'R', decision: 'D' };
const KIND_OF: Record<string, ItemKind> = { O: 'outcome', C: 'constraint', R: 'criterion', D: 'decision' };
const ORDER: ItemKind[] = ['outcome', 'constraint', 'criterion', 'decision'];

/** An id as written: `O3`, or `<scope>#O3` in full; `null` for anything else. */
export function parseId(text: string): { scope: string | null; id: string; kind: ItemKind } | null {
  const m = /^\s*(?:([^#\s]+)#)?([OCRD])(\d+)\s*$/.exec(text);
  return m ? { scope: m[1] ?? null, id: `${m[2]}${Number(m[3])}`, kind: KIND_OF[m[2]] } : null;
}

const number = (id: string) => Number(id.slice(1));

/** Entries in a fixed order: by kind, then by number. */
export function sortEntries(entries: ItemEntry[]): ItemEntry[] {
  return [...entries].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || number(a.id) - number(b.id));
}

/** The next free id of a kind: one above the highest ever given, ended items included. */
export function nextId(entries: ItemEntry[], kind: ItemKind): string {
  const taken = entries.filter((e) => e.kind === kind).map((e) => number(e.id));
  return `${LETTER[kind]}${taken.length === 0 ? 1 : Math.max(...taken) + 1}`;
}

const STATES: ItemState[] = ['active', 'superseded', 'removed'];
const KEYS = ['id', 'kind', 'name', 'state', 'since', 'ended_by', 'successor', 'text'] as const;

/** The entries of an `items.yaml`; `null` when it cannot be read as entries. Never throws. */
export function parseItems(text: string): ItemEntry[] | null {
  let data: unknown;
  try {
    data = parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const out: ItemEntry[] = [];
  for (const raw of data) {
    if (typeof raw !== 'object' || raw === null) return null;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' ? parseId(r.id) : null;
    if (id === null || id.scope !== null || r.kind !== id.kind || typeof r.name !== 'string' || !STATES.includes(r.state as ItemState)) return null;
    const entry: ItemEntry = { id: id.id, kind: id.kind, name: r.name, state: r.state as ItemState };
    for (const key of ['since', 'ended_by', 'successor', 'text'] as const) if (typeof r[key] === 'string') entry[key] = r[key] as string;
    out.push(entry);
  }
  return out;
}

/** The bytes of an `items.yaml`: the entries sorted, each with its keys in one order. */
export function renderItems(entries: ItemEntry[]): string {
  const plain = sortEntries(entries).map((e) => Object.fromEntries(KEYS.filter((k) => e[k] !== undefined).map((k) => [k, e[k]])));
  return stringify(plain, { lineWidth: 0 });
}

/** An outcome, constraint or criterion of a capability's files, in file order, with its text. */
export interface FileItem {
  kind: Exclude<ItemKind, 'decision'>;
  name: string;
  /** Its lines from its heading on, scenarios included. */
  text: string;
  /** For a criterion, its `Serves:` text. */
  serves?: string;
}

const linesOf = (text: string, from: number, to: number) => text.split(/\r?\n/).slice(from - 1, to).join('\n');

/** The items of an intent and a spec in the current format, in file order; none for an old-format intent. */
export function fileItems(intent: string | null, spec: string | null): FileItem[] {
  if (intent === null || isOldFormat(intent)) return [];
  const parsed = parseIntentFile(intent);
  const items: FileItem[] = [
    ...parsed.outcomes.map((o) => ({ kind: 'outcome' as const, name: o.name, text: linesOf(intent, o.line, o.endLine) })),
    ...parsed.constraints.map((c) => ({ kind: 'constraint' as const, name: c.name, text: linesOf(intent, c.line, c.endLine) })),
  ];
  if (spec !== null) {
    for (const c of parseSpec(spec).criteria) items.push({ kind: 'criterion', name: c.name, text: linesOf(spec, c.line, c.endLine), serves: c.servesText });
  }
  return items;
}

/** The ids the order of the items gives, when no `items.yaml` holds them: each kind counted from 1. */
export function deriveEntries(items: FileItem[]): ItemEntry[] {
  const count: Record<string, number> = {};
  return items.map((item) => {
    count[item.kind] = (count[item.kind] ?? 0) + 1;
    return { id: `${LETTER[item.kind]}${count[item.kind]}`, kind: item.kind, name: item.name, state: 'active' };
  });
}

/** Whether two lists of entries give the same ids to the same items and nothing else. */
export function sameIds(a: ItemEntry[], b: ItemEntry[]): boolean {
  const key = (e: ItemEntry) => `${e.id}\u0000${e.kind}\u0000${e.name}\u0000${e.state}`;
  const ka = sortEntries(a).map(key);
  const kb = sortEntries(b).map(key);
  return ka.length === kb.length && ka.every((k, i) => k === kb[i]);
}

/** The active entry of a kind with the name, compared as names are; or with the id. */
export function findActive(entries: ItemEntry[], kind: ItemKind, name: string): ItemEntry | undefined {
  const key = name.replace(/\s+/g, ' ').trim().toLowerCase();
  return entries.find((e) => e.state === 'active' && e.kind === kind && e.name.replace(/\s+/g, ' ').trim().toLowerCase() === key);
}

/**
 * What an item promises: its text without its heading and its `Id:` and `Supersedes:` lines,
 * whitespace collapsed. A criterion's promise also leaves out its `Serves:` line and its
 * `CHECK:`, `BASELINE:` and `REPLAY:` lines; an outcome or a constraint keeps every other
 * line, also one that reads like those (item-states-hardening).
 */
export function promiseOf(text: string, kind: Exclude<ItemKind, 'decision'>): string {
  const criterion = kind === 'criterion';
  return text
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => !/^\s*(?:id|supersedes):/i.test(line))
    .filter((line) => !criterion || (!/^\s*serves:/i.test(line) && !/^\s*(?:[-*]\s*)?(?:check|baseline|replay):/i.test(line)))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** An item's text without its heading line, as shown to a person. */
export const bodyOf = (text: string) =>
  text
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => !/^\s*(?:id|supersedes):/i.test(line))
    .join('\n')
    .trim();
