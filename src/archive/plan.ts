import { placeOf } from '../change/load.js';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { MergedCapability } from '../change/capabilities.js';
import { changeContextFiles } from '../change/hashes.js';
import { type Change, readBytesIfExists } from '../change/load.js';
import { changeContextErrors } from '../context/checks.js';
import { CONTEXT_FILE } from '../context/context-file.js';
import { CANONICAL_FILES, contextLabel, contextNames, folderLabel, placeLabel, placesOf } from '../context/layout.js';
import type { Risk } from '../intent/types.js';
import { addedPath, decisionPlan } from '../decision/change.js';
import { markRecord, removedLine, renderRecord, supersededLine } from '../decision/record.js';
import { changeRule, ruleLine } from '../decision/rules.js';
import { itemPlans } from '../items/change.js';
import { ITEMS_FILE, renderItems } from '../items/entries.js';

/**
 * What `archive` writes for a change, worked out before anything is written. `archive`
 * applies it, and the guard's bench (rule K) applies the same plan, so the two cannot drift.
 * Every path is project-relative, with `/`.
 */
export interface PublishPlan {
  /** Files to write, with their bytes, in order. */
  writes: Array<{ path: string; bytes: Buffer }>;
  /** Files to remove: those a move leaves behind at the place the capability left. */
  removes: string[];
  /** Each capability the change moves, with the context it leaves and the one it goes to (`null`: the flat layout). */
  moves: Record<string, { from: string | null; to: string | null }>;
  /** The SHA-256 of each context file the change writes, by context. */
  contexts: Record<string, string>;
  /** The context each published capability lives in afterwards (`null`: the flat layout). */
  places: Map<string, string | null>;
  /** The SHA-256 of each decision record the archive writes or marks, by project path (`decision-records`). */
  decisions: Record<string, string>;
}

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/** The place a capability lives now (the first that holds it), or undefined for a capability with none. */
function placeNow(root: string, capability: string): string | null | undefined {
  const places = placesOf(root, capability);
  return places.length === 0 ? undefined : places[0];
}

/**
 * Why a change's places cannot be published, as refusals: a context file the change supplies
 * that `validate` reports an error on (contexts-hardening), a `place:` to a context neither
 * the project nor the change has, of a capability that is neither canonical nor in the
 * change, and a capability that lives in two places. Reads only.
 */
export function placeRefusals(change: Change, intents: ReadonlySet<string>): string[] {
  const known = new Set([...contextNames(change.root), ...changeContextFiles(change).map((c) => c.context)]);
  const refusals: string[] = changeContextErrors(change.root, change.id).flatMap(({ path, issues }) =>
    issues.map((i) => `${path}: ${i.message} (validate: ${i.code})`),
  );
  for (const [capability, context] of Object.entries(placeOf(change))) {
    if (context !== null && !known.has(context)) {
      refusals.push(`place: "${capability}" goes to the context "${context}", which neither the project nor the change has (${contextLabel(context)}/${CONTEXT_FILE})`);
    }
    if (placeNow(change.root, capability) === undefined && !intents.has(capability)) {
      refusals.push(`place: "${capability}" is neither a canonical capability nor one under the change's intents/`);
    }
  }
  return refusals;
}

/** Whether the change only moves a capability: it supplies no intent and no spec for it, names it nowhere else and states no risk for it. */
function onlyMoved(change: Change, m: MergedCapability, intents: ReadonlySet<string>): boolean {
  return (
    !intents.has(m.capability) &&
    m.spec.source === 'canonical' &&
    !change.capabilities.includes(m.capability) &&
    !(change.riskStatements ?? []).some((s) => s.capability === m.capability)
  );
}

/**
 * The plan of an archive: `risk` gives the risk written to each capability's `capability.yaml`,
 * `date` (`YYYY-MM-DD`) the date the decision records name.
 */
export function publishPlan(
  change: Change,
  merged: MergedCapability[],
  intents: ReadonlySet<string>,
  risk: (capability: string) => Risk | undefined,
  date: string,
): PublishPlan {
  const { root } = change;
  const plan: PublishPlan = { writes: [], removes: [], moves: {}, contexts: {}, places: new Map(), decisions: {} };
  for (const m of merged) {
    const from = placeNow(root, m.capability);
    const to = Object.hasOwn(placeOf(change), m.capability) ? placeOf(change)[m.capability] : (from ?? null);
    const folder = folderLabel(to, m.capability);
    const moved = from !== undefined && from !== to;
    const old = (name: string) => (from === undefined ? null : readBytesIfExists(join(root, placeLabel(from), ...m.capability.split('/'), name)));
    plan.places.set(m.capability, to);
    if (moved) plan.moves[m.capability] = { from, to };

    if (moved && onlyMoved(change, m, intents)) {
      // A move alters no text: the three files go as they are.
      for (const name of CANONICAL_FILES) {
        const bytes = old(name);
        if (bytes !== null) plan.writes.push({ path: `${folder}/${name}`, bytes });
      }
    } else {
      const intent = intents.has(m.capability) ? Buffer.from(m.intent.text ?? '', 'utf8') : moved ? old('intent.md') : null;
      if (intent !== null) plan.writes.push({ path: `${folder}/intent.md`, bytes: intent });
      plan.writes.push({ path: `${folder}/spec.md`, bytes: Buffer.from(m.spec.text ?? '', 'utf8') });
      plan.writes.push({ path: `${folder}/capability.yaml`, bytes: Buffer.from(`risk: ${risk(m.capability)}\n`, 'utf8') });
    }
    if (moved) {
      for (const name of [...CANONICAL_FILES, ITEMS_FILE]) {
        const path = `${placeLabel(from)}/${m.capability}/${name}`;
        if (readBytesIfExists(join(root, path)) !== null) plan.removes.push(path);
      }
    }
  }
  // Ids and states (`item-states`): items.yaml, where it exists or where the order of the items no longer gives their ids.
  for (const items of itemPlans(change, merged)) {
    if (!items.write) continue;
    const folder = folderLabel(plan.places.get(items.capability) ?? null, items.capability);
    plan.writes.push({ path: `${folder}/${ITEMS_FILE}`, bytes: Buffer.from(renderItems(items.after), 'utf8') });
  }
  for (const { context } of changeContextFiles(change)) {
    const bytes = readBytesIfExists(join(change.dir, 'contexts', context, CONTEXT_FILE));
    if (bytes === null) continue;
    plan.writes.push({ path: `${contextLabel(context)}/${CONTEXT_FILE}`, bytes });
    plan.contexts[context] = sha(bytes);
  }
  // Decisions (`decision-records`): one record per decision of the change, and one line added
  // to each record it supersedes or removes. No other file: two archives share none.
  const decisions = decisionPlan(change);
  const record = (path: string, text: string) => {
    const bytes = Buffer.from(text, 'utf8');
    plan.writes.push({ path, bytes });
    plan.decisions[path] = sha(bytes);
  };
  for (const d of decisions.added) {
    const rule = d.rule === null ? null : changeRule(change, d.rule);
    record(addedPath(d), renderRecord(d, change.id, date, rule === null ? null : ruleLine(rule)));
  }
  for (const { published, by } of decisions.superseded) record(published.path, markRecord(published.text, supersededLine(by.name, change.id, date)));
  for (const published of decisions.removed) record(published.path, markRecord(published.text, removedLine(change.id, date)));
  return plan;
}

/** Every project path the plan writes or removes. */
export const planPaths = (plan: PublishPlan): string[] => [...new Set([...plan.removes, ...plan.writes.map((w) => w.path)])];

/**
 * Remove a file, and the folders it leaves empty: up to the `intents` folder of its place
 * (`archive`), or up to `ivk/intents` and `ivk/contexts` themselves (`all`: `archive --undo`,
 * which also takes away a context it created).
 */
export function removeAndPrune(root: string, path: string, all = false): void {
  rmSync(join(root, path), { force: true });
  const stop = new Set([join(root, 'ivk', 'intents'), join(root, 'ivk', 'contexts'), join(root, 'ivk')]);
  const atPlace = (d: string) => !all && /\/ivk\/contexts\/[^/]+\/intents$/.test(d);
  for (let d = dirname(join(root, path)); !stop.has(d) && !atPlace(d) && existsSync(d) && readdirSync(d).length === 0; d = dirname(d)) {
    rmdirSync(d);
  }
}

/** Write the plan into a project: the removals first, then the files. */
export function applyPlan(root: string, plan: PublishPlan): void {
  for (const path of plan.removes) removeAndPrune(root, path);
  for (const { path, bytes } of plan.writes) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), bytes);
  }
}
