import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { INTENT_SCHEMA } from '../intent/intent-file.js';
import { parseSectionDelta } from '../intent/section-delta.js';
import { parseSections, type Schema } from '../intent/sections.js';
import { parseSpec, SPEC_SCHEMA } from '../intent/spec-file.js';
import type { VRow } from '../verify/report.js';
import { findActive, type ItemEntry } from '../items/entries.js';
import { canonicalEntries, type MergedCapability, mergedCapabilities } from './capabilities.js';
import { type DigestContent, readDigestContent } from './digest.js';
import { intentFiles, type IntentFiles } from './hashes.js';
import { approvedChange, canonicalInHistory } from './history.js';
import { type Approval, canonicalDir, capabilitiesUnder, type Change } from './load.js';

/**
 * What a decision is bound to, by name: a hash of each text, `null` where there was none.
 *
 * An intent approval of a `flow: 2` change is bound, beyond the change's own files, to
 * the canonical intents. A capability the change supplies a complete `intent.md` for is
 * bound whole, under the key `<capability>`. A capability it changes with a `delta.md` is
 * bound by its named items only: one key `<capability>: <Kind> "<name>"` per outcome or
 * constraint the delta adds, modifies or removes.
 *
 * An acceptance is bound to what it was made on: `own`, the files under the change's
 * `intents/` and `specs/`; its named items in the canonical intents and specs; and each
 * unchecked row, under `unchecked: <capability>: <Kind> "<name>"`. An unchecked scenario's row
 * is bound to its own text and the statement of each criterion that holds it, not to the
 * criterion's other scenarios. Whole canonical files
 * are `<capability>/intent.md` and `<capability>/spec.md` there, and an entry under
 * Constraint Checks is a `Constraint check`, so that no two texts share a key.
 */
export type Binding = Record<string, string | null>;

/** A canonical file's content by capability, as the digest reads it; `null` when there is none. */
export type CanonicalReader = (capability: string) => DigestContent | null;

const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const normalise = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

/** The files a change holds for one capability's intent or spec. */
interface Supplied {
  capability: string;
  complete: DigestContent | null;
  delta: DigestContent | null;
}

/** How the items of an intent or a spec are named in a binding. */
interface Named {
  schema: Schema;
  /** The kind a section's items are called by in a key. */
  kindOf: (section: string) => string | undefined;
  wholeKey: (capability: string) => string;
}

const kindIn = (schema: Schema) => (section: string) =>
  schema.sections.find((s) => normalise(s.name) === normalise(section))?.item?.kind;

const INTENT_NAMED: Named = { schema: INTENT_SCHEMA, kindOf: kindIn(INTENT_SCHEMA), wholeKey: (capability) => capability };
const SPEC_NAMED: Named = {
  schema: SPEC_SCHEMA,
  kindOf: (section) => (normalise(section) === 'constraint checks' ? 'Constraint check' : kindIn(SPEC_SCHEMA)(section)),
  wholeKey: (capability) => `${capability}/spec.md`,
};

const suppliedIntents = (files: IntentFiles[]): Supplied[] =>
  files.map(({ capability, intent, delta }) => ({ capability, complete: intent, delta }));

/** True when the change binds any capability by its named items. */
export function hasDelta(change: Change): boolean {
  // A folder with a complete intent.md is bound whole, whether or not it also has a delta.
  return intentFiles(change).some((f) => f.intent === null && f.delta !== null);
}

/** The text of every item `name` of `section`, heading to last line. */
function itemTexts(text: DigestContent | null, schema: Schema, section: string, name: string): string[] {
  if (typeof text !== 'string') return [];
  const found = parseSections(text, schema).sections.find((s) => normalise(s.name) === normalise(section));
  return (found?.items ?? [])
    .filter((item) => normalise(item.name) === normalise(name))
    .map((item) => text.split(/\r?\n/).slice(item.line - 1, item.endLine).join('\n').trimEnd());
}

/** The text of the first item `name` of `section`, or null. */
export const itemText = (text: DigestContent | null, schema: Schema, section: string, name: string): string | null =>
  itemTexts(text, schema, section, name)[0] ?? null;

/** The items a delta adds, modifies or removes, by section and name. */
export function namedItems(delta: DigestContent | null, schema: Schema): Array<{ section: string; name: string }> {
  // Bytes that are not text hold no heading.
  return parseSectionDelta(typeof delta === 'string' ? delta : '', schema).operations.flatMap((operation) =>
    operation.kind === 'items' ? operation.items.map((item) => ({ section: operation.section, name: item.name })) : [],
  );
}

/** The binding of some supplied files against canonical files as `read` gives them. */
function bind(files: Supplied[], read: CanonicalReader, named: Named): Binding {
  const binding: Binding = {};
  for (const { capability, complete, delta } of files) {
    const canonical = read(capability);
    if (complete !== null) {
      binding[named.wholeKey(capability)] = canonical === null ? null : sha(canonical);
      continue;
    }
    for (const { section, name } of namedItems(delta, named.schema)) {
      const text = itemText(canonical, named.schema, section, name);
      binding[`${capability}: ${named.kindOf(section)} "${name}"`] = text === null ? null : sha(text);
    }
  }
  return binding;
}

/** A canonical file as it is on disk now. */
const onDisk =
  (root: string, name: 'intent.md' | 'spec.md'): CanonicalReader =>
  (capability) =>
    readDigestContent(join(canonicalDir(root, capability), name));

/** The binding an intent approval recorded now would have. */
export function bindingOf(change: Change): Binding {
  return bind(suppliedIntents(intentFiles(change)), onDisk(change.root, 'intent.md'), INTENT_NAMED);
}

/** How a key that is no longer what it was moved, in words. */
function moved(key: string, was: string | null, is: string | null): string {
  const whole = /^(.*)\/(intent|spec)\.md$/.exec(key);
  if (whole) return `${whole[1]}: the canonical ${whole[2]} changed`;
  if (!key.includes('"')) return `${key}: the canonical intent changed`;
  return `${key} ${was === null ? 'added' : is === null ? 'removed' : 'altered'} by another archive`;
}

const movedKeys = (then: Binding, now: Binding): string[] =>
  [...new Set([...Object.keys(then), ...Object.keys(now)])]
    .filter((key) => (then[key] ?? null) !== (now[key] ?? null))
    .map((key) => moved(key, then[key] ?? null, now[key] ?? null));

/** A binding as an approval recorded it; `null` when it has none or it cannot be read as one. */
function recordedBinding(approval: Approval): Binding | null {
  const { bound } = approval;
  if (bound === null || typeof bound !== 'object' || Array.isArray(bound)) return null;
  return Object.values(bound).every((hash) => hash === null || typeof hash === 'string') ? bound : null;
}

/**
 * Why the canonical intents moved under an intent approval whose base no longer matches
 * and whose files are those approved: `[]` when nothing the change binds moved (an
 * unrelated archive), one line per key that moved otherwise, or `null` when the change
 * binds no named item or the binding it was approved on cannot be known; the gate then
 * closes as `canonical changed`, as before.
 */
export function movedSinceApproval(change: Change, approval: Approval): string[] | null {
  if (!hasDelta(change)) return null;
  const files = intentFiles(change);
  let then: Binding | null = approval.bound && typeof approval.bound === 'object' ? approval.bound : null;
  if (then === null) {
    if (typeof approval.base !== 'string') return null;
    const contents = canonicalInHistory(change.history ?? change.root, approval.base, files.map((f) => f.capability));
    if (contents === null) return null;
    then = bind(suppliedIntents(files), (capability) => contents.get(capability) ?? null, INTENT_NAMED);
  }
  return movedKeys(then, bindingOf(change));
}

/** A key of an approval's binding: a named item, or the capability it is bound to whole. */
const ITEM_KEY = /^(.+?): (Outcome|Constraint) "([\s\S]*)"$/;
const SECTION_OF: Record<string, string> = { Outcome: 'Outcomes', Constraint: 'Constraints' };
const ENTRY_KIND: Record<string, 'outcome' | 'constraint'> = { Outcome: 'outcome', Constraint: 'constraint' };

/** The current entries of each capability, read once. */
const entriesReader = (root: string) => {
  const known = new Map<string, ItemEntry[]>();
  return (capability: string) => {
    if (!known.has(capability)) known.set(capability, canonicalEntries(root, capability));
    return known.get(capability)!;
  };
};

/**
 * The id each named outcome or constraint of a binding has in the canonical items now: what an
 * intent approval records as `bound_ids`, so that a later supersede of it is seen (item-states-hardening).
 * A key with no active item (one the change adds) has none.
 */
export function boundIds(change: Change, binding: Binding): Record<string, string> {
  const entries = entriesReader(change.root);
  const ids: Record<string, string> = {};
  for (const key of Object.keys(binding)) {
    const item = ITEM_KEY.exec(key);
    if (!item) continue;
    const active = findActive(entries(item[1]), ENTRY_KIND[item[2]], item[3]);
    if (active !== undefined) ids[key] = active.id;
  }
  return ids;
}

/**
 * The bound outcomes and constraints an archive superseded since the approval, one line each:
 * `<capability>: <Kind> "<name>" superseded by <id>`. Read from the ids the approval recorded;
 * for an approval recorded without them, from a superseded item of the bound name. `[]` when none.
 */
export function supersededSinceApproval(change: Change, approval: Approval): string[] {
  const entries = entriesReader(change.root);
  const lines: string[] = [];
  const recorded = approval.bound_ids !== null && typeof approval.bound_ids === 'object' ? approval.bound_ids : undefined;
  const keys = recorded !== undefined ? Object.keys(recorded) : Object.keys(recordedBinding(approval) ?? {});
  for (const key of keys) {
    const item = ITEM_KEY.exec(key);
    if (!item) continue;
    const kind = ENTRY_KIND[item[2]];
    const all = entries(item[1]).filter((e) => e.kind === kind && e.state === 'superseded');
    const id = recorded?.[key];
    const ended =
      recorded !== undefined
        ? all.find((e) => e.id === id)
        : all.find((e) => e.name.replace(/\s+/g, ' ').trim().toLowerCase() === item[3].replace(/\s+/g, ' ').trim().toLowerCase());
    if (ended !== undefined) lines.push(`${key} superseded by ${ended.successor ?? '?'}`);
  }
  return lines;
}

/** Moved lines with each superseded key's line in place of its own: a supersede says what replaced the item. */
export function withSuperseded(moved: string[], superseded: string[]): string[] {
  const keyOf = (line: string) => line.replace(/ superseded by \S+$/, '');
  const keys = superseded.map(keyOf);
  return [...moved.filter((line) => !keys.some((key) => line.startsWith(`${key} `))), ...superseded];
}

/**
 * What an approval was bound to that has another canonical text now, whatever the
 * change's files say since: the keys come from the approval, or, when it recorded none,
 * from the files as they were approved. `null` when neither can be read, so a caller
 * that lets something through on a moved item lets nothing through.
 */
export function movedUnderApproval(change: Change, approval: Approval): string[] | null {
  const read = onDisk(change.root, 'intent.md');
  if (approval.bound !== undefined) {
    const then = recordedBinding(approval);
    if (then === null) return null;
    const now: Binding = {};
    for (const key of Object.keys(then)) {
      const item = ITEM_KEY.exec(key);
      const canonical = read(item ? item[1] : key);
      const text = item ? itemText(canonical, INTENT_SCHEMA, SECTION_OF[item[2]], item[3]) : canonical;
      now[key] = text === null ? null : sha(text);
    }
    return withSuperseded(movedKeys(then, now), supersededSinceApproval(change, approval));
  }
  if (typeof approval.base !== 'string') return null;
  const approved = approvedChange(change, approval);
  if (approved === null) return null;
  const contents = canonicalInHistory(change.root, approval.base, approved.files.map((f) => f.capability));
  if (contents === null) return null;
  const files = suppliedIntents(approved.files);
  return movedKeys(bind(files, (capability) => contents.get(capability) ?? null, INTENT_NAMED), bind(files, read, INTENT_NAMED));
}

/* ------------------------------------------------------------------ acceptances */

/** Every file under the change's `intents/` and `specs/`, with its content; hidden files, which nothing reads, left out. */
function ownFiles(change: Change): Array<[string, DigestContent | null]> {
  const found: Array<[string, DigestContent | null]> = [];
  const walk = (dir: string) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw cause;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (!entry.name.startsWith('.')) found.push([relative(change.dir, path).split(sep).join('/'), readDigestContent(path)]);
    }
  };
  for (const folder of ['intents', 'specs']) walk(join(change.dir, folder));
  return found.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

const KIND: Partial<Record<VRow['kind'], string>> = { outcome: 'Outcome', criterion: 'Criterion', scenario: 'Scenario', constraint: 'Constraint' };

/** Each criterion of a merged spec that holds a scenario of this name; names may repeat between criteria. */
const holdingCriteria = (spec: string | null, scenario: string) =>
  parseSpec(spec ?? '').criteria.filter((c) => c.scenarios.some((s) => normalise(s.name) === normalise(scenario)));

/**
 * An unchecked scenario's own words: for each criterion that holds it, the criterion's
 * statement (its lines before its first scenario) and the scenario's text. Another scenario
 * of the criterion is not among them (runner-and-scenario-gaps).
 */
function scenarioWords(spec: string | null, scenario: string): unknown {
  const lines = (spec ?? '').split(/\r?\n/);
  const text = (from: number, to: number) => lines.slice(from - 1, to).join('\n').trimEnd();
  return {
    scenario: holdingCriteria(spec, scenario).map((c) => ({
      statement: text(c.line, (c.scenarios[0]?.line ?? c.endLine + 1) - 1),
      scenarios: c.scenarios.filter((s) => normalise(s.name) === normalise(scenario)).map((s) => text(s.line, s.endLine)),
    })),
  };
}

/** The merged text behind an unchecked row: the item, and for a constraint its check entry, so the reason counts. */
function rowText(m: MergedCapability, row: VRow): unknown {
  const intent = m.intent.text;
  const spec = m.spec.text;
  switch (row.kind) {
    case 'outcome':
      return itemTexts(intent, INTENT_SCHEMA, 'Outcomes', row.item);
    case 'constraint':
      return [itemTexts(intent, INTENT_SCHEMA, 'Constraints', row.item), itemTexts(spec, SPEC_SCHEMA, 'Constraint Checks', row.item)];
    case 'criterion':
      return itemTexts(spec, SPEC_SCHEMA, 'Criteria', row.item);
    default:
      return scenarioWords(spec, row.item);
  }
}

/** An unchecked scenario's row as acceptances recorded before runner-and-scenario-gaps bound it: to the whole text of each criterion that holds it. */
const wholeCriteria = (spec: string | null, scenario: string): unknown =>
  holdingCriteria(spec, scenario).map((c) => itemTexts(spec, SPEC_SCHEMA, 'Criteria', c.name));

/** The key of an unchecked row, and the rows of `rows` that are unchecked, by key, each with its merged capability. */
function uncheckedRows(change: Change, rows: VRow[]): Map<string, Array<{ m: MergedCapability; row: VRow }>> {
  const merged = new Map(mergedCapabilities(change).map((m) => [m.capability, m]));
  const found = new Map<string, Array<{ m: MergedCapability; row: VRow }>>();
  for (const row of rows) {
    const m = merged.get(row.capability);
    if (row.status !== 'unchecked' || m === undefined) continue;
    const key = `unchecked: ${row.capability}: ${KIND[row.kind] ?? row.kind} "${row.item}"`;
    found.set(key, [...(found.get(key) ?? []), { m, row }]);
  }
  return found;
}

/**
 * What an acceptance recorded now would be made on. `rows` are the rows of the merged
 * intent and spec (`reviewRows`); only the unchecked ones count.
 */
export function acceptanceBinding(change: Change, rows: VRow[]): Binding {
  const specs: Supplied[] = capabilitiesUnder(join(change.dir, 'specs'), ['spec.md', 'delta.md']).map((capability) => {
    const folder = join(change.dir, 'specs', ...capability.split('/'));
    return { capability, complete: readDigestContent(join(folder, 'spec.md')), delta: readDigestContent(join(folder, 'delta.md')) };
  });
  const intents = suppliedIntents(intentFiles(change));
  const binding: Binding = {
    own: sha(ownFiles(change)),
    // `own` is a capability name too, so a whole intent is named by its file here.
    ...bind(intents, onDisk(change.root, 'intent.md'), { ...INTENT_NAMED, wholeKey: (capability) => `${capability}/intent.md` }),
    ...bind(specs, onDisk(change.root, 'spec.md'), SPEC_NAMED),
  };
  for (const [key, found] of uncheckedRows(change, rows)) binding[key] = sha(found.map(({ m, row }) => rowText(m, row)));
  return binding;
}

/**
 * The unchecked scenarios' rows as an acceptance recorded before runner-and-scenario-gaps
 * bound them, to the whole text of their criteria. An acceptance that recorded that hash is
 * compared on it, as it was; one recorded since is compared on the scenario's own words.
 */
export function earlierRowBinding(change: Change, rows: VRow[]): Binding {
  const binding: Binding = {};
  for (const [key, found] of uncheckedRows(change, rows)) {
    if (found.every(({ row }) => row.kind === 'scenario')) binding[key] = sha(found.map(({ m, row }) => wholeCriteria(m.spec.text, row.item)));
  }
  return binding;
}

/** A row's key. A named item of a capability called `unchecked` has its quote before a second colon. */
const ROW_KEY = /^unchecked: ([^"]+?: \w+ "[\s\S]*")$/;

/**
 * What an acceptance was made on that is no longer so, one line each; `[]` when all of
 * it stands. A row that is unchecked now counts when it was not, or in other words; a
 * row that no longer is ends nothing. `earlier` holds a row as acceptances recorded before
 * runner-and-scenario-gaps bound it (`earlierRowBinding`); a row recorded so stands while that holds.
 */
export function changedSinceAcceptance(then: Binding, now: Binding, earlier: Binding = {}): string[] {
  const own = then.own !== now.own;
  const changed = own ? ["the change's own files changed"] : [];
  const rows: string[] = [];
  for (const key of Object.keys(now)) {
    if (key === 'own') continue;
    const row = ROW_KEY.exec(key);
    const known = Object.hasOwn(then, key);
    if (known && (then[key] === now[key] || (Object.hasOwn(earlier, key) && then[key] === earlier[key]))) continue;
    if (row) rows.push(`unchecked row ${row[1]} ${known ? 'reworded' : 'is new'}`);
    else if (known) changed.push(moved(key, then[key], now[key]));
    // With other files the change names other items, which the first line says.
    else if (!own) changed.push(`${key} is not on record`);
  }
  return [...changed, ...rows];
}
