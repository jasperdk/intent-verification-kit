import { join } from 'node:path';
import { type MergedCapability, mergedCapabilities } from './change/capabilities.js';
import { reviewRows } from './change/gates.js';
import { capabilitiesUnder, type Change, changesDir, readIfExists } from './change/load.js';
import { sameText } from './fidelity/report.js';
import { INTENT_SCHEMA, parseIntentFile, projectSectionsOf } from './intent/intent-file.js';
import { riskPolicy } from './risk-policy.js';
import { parseIntent } from './intent/parse.js';
import { parseSectionDelta } from './intent/section-delta.js';
import { section, type SItem } from './intent/sections.js';
import { parseSpec } from './intent/spec-file.js';
import { wrapLines } from './wrap.js';

/**
 * What the decision prompts show a person: summaries stated by the tool from the same
 * merged files the hashes are computed from. Nothing here is written by an agent for
 * the prompt; every line is taken from the intent, the spec or the ledger.
 */

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();
const flat = (text: string) => text.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').trim();
const firstParagraph = (text: string) => flat(text.trim().split(/\r?\n[ \t]*\r?\n/)[0] ?? '');

export interface IntentItem {
  capability: string;
  kind: 'outcome' | 'constraint';
  name: string;
  statement: string;
  /** Against the canonical intent; `''` when unchanged. */
  mark: 'new' | 'changed' | '';
}

/** The outcomes and constraints of one merged intent, marked against the canonical intent. */
export function intentItems(m: MergedCapability): IntentItem[] {
  const intent = parseIntentFile(m.intent.text ?? '');
  const old = m.exists && !m.oldFormat && m.intent.canonical !== null ? parseIntentFile(m.intent.canonical) : null;
  const items = (kind: IntentItem['kind'], now: SItem[], before: SItem[] | undefined): IntentItem[] => {
    const index = new Map((before ?? []).map((item) => [key(item.name), item]));
    return now.map((item) => {
      const was = index.get(key(item.name));
      const mark = was === undefined ? 'new' : sameText(was.body, item.body) ? '' : 'changed';
      return { capability: m.capability, kind, name: item.name, statement: flat(item.body), mark };
    });
  };
  return [...items('outcome', intent.outcomes, old?.outcomes), ...items('constraint', intent.constraints, old?.constraints)];
}

/** The capabilities whose intent a change holds, merged. */
function changedIntents(change: Change): MergedCapability[] {
  const own = new Set(capabilitiesUnder(join(change.dir, 'intents')));
  return mergedCapabilities(change).filter((m) => own.has(m.capability));
}

/** The outcomes and constraints a change adds or modifies. */
export function changedItems(change: Change): IntentItem[] {
  return changedIntents(change).flatMap((m) => intentItems(m).filter((item) => item.mark !== ''));
}

/** A section heading with its text, or `(none)`, indented beneath it. */
function heading(indent: string, title: string, body: string[]): string[] {
  return [`${indent}${title}`, ...(body.length > 0 ? body : [`${indent}  (none)`])];
}

const wordCount = (text: string) => text.split(/\s+/).filter((word) => word !== '').length;

/**
 * How many words a change itself asks the owner to read, per capability: those it adds
 * or alters among what `intentSummary` prints in full. Text the change inherits counts
 * nothing, and neither does a capability whose intent cannot be put together.
 */
export function addedWords(change: Change): Array<{ capability: string; words: number }> {
  const policy = riskPolicy(change.root);
  return changedIntents(change).flatMap((m) => {
    const { text, canonical } = m.intent;
    if (text === null || m.intent.issues.some((issue) => issue.level === 'error')) return [];
    const prose = (markdown: string) => [
      firstParagraph(section(parseIntentFile(markdown).doc, 'Intent')?.body ?? ''),
      ...projectSectionsOf(markdown, policy).map((s) => flat(s.text)),
    ];
    const before = new Set(m.exists && !m.oldFormat && canonical !== null ? prose(canonical) : []);
    const added = [
      ...prose(text).filter((part) => !before.has(part)),
      ...intentItems(m).filter((item) => item.mark !== '').map((item) => `${item.name} ${item.statement}`),
    ];
    return [{ capability: m.capability, words: added.reduce((sum, part) => sum + wordCount(part), 0) }];
  });
}

/**
 * The short form `approve --all` shows for each change: per capability its purpose
 * under a heading, the names of its outcomes and constraints numbered under theirs,
 * and the path to the full text. The lines are wrapped to `width`.
 */
export function intentBrief(change: Change, width: number): string[] {
  const lines: string[] = [];
  const policy = riskPolicy(change.root);
  for (const m of changedIntents(change)) {
    const file = m.intent.file ?? `openintend/changes/${change.id}/intents/${m.capability}/`;
    if (m.intent.text === null) {
      lines.push(`  ${m.capability}: the intent cannot be put together: see ${file}`);
      continue;
    }
    const intent = parseIntentFile(m.intent.text);
    const items = intentItems(m);
    const names = (kind: IntentItem['kind']) =>
      items.filter((item) => item.kind === kind).map((item, i) => `      ${i + 1}. ${item.name}`);
    lines.push(
      `  ${m.capability}`,
      ...heading('    ', 'Purpose', [`      ${firstParagraph(section(intent.doc, 'Intent')?.body ?? '') || '(none stated)'}`]),
      ...heading('    ', 'Outcomes', names('outcome')),
      ...heading('    ', 'Constraints', names('constraint')),
      ...projectSectionsOf(m.intent.text, policy).flatMap((s) =>
        heading('    ', s.name, [`      ${firstParagraph(s.text) || '(none stated)'}`]),
      ),
      `    Full text: ${file}`,
    );
  }
  return wrapLines(lines, width);
}

/**
 * The lines `approve` shows about the intent being approved, per capability: the
 * purpose, the outcomes and the constraints under their headings, each item numbered
 * with its name on its own line and its statement below, then what is removed and the
 * path to the full text. Only the layout is the tool's: every word is from the files.
 * The lines are wrapped to `width`.
 */
export function intentSummary(change: Change, width: number): string[] {
  const lines: string[] = [];
  const policy = riskPolicy(change.root);
  for (const m of changedIntents(change)) {
    const fresh = !m.exists || m.oldFormat;
    lines.push(`${m.capability} (${fresh ? 'new' : 'changes the canonical intent'})`, '');
    if (m.intent.text === null) {
      lines.push(`  The intent cannot be put together: see ${m.intent.file ?? 'the change folder'}`, '');
      continue;
    }
    const intent = parseIntentFile(m.intent.text);
    const items = intentItems(m);
    const list = (title: string, kind: IntentItem['kind']) => {
      const of = items.filter((item) => item.kind === kind);
      if (of.length === 0) return;
      lines.push(`  ${title}`);
      of.forEach((item, i) => {
        const number = `${i + 1}. `;
        lines.push(
          `    ${number}${item.name}${!fresh && item.mark ? ` [${item.mark}]` : ''}`,
          `    ${' '.repeat(number.length)}${item.statement}`,
          '',
        );
      });
    };
    lines.push('  Purpose', `    ${firstParagraph(section(intent.doc, 'Intent')?.body ?? '') || '(none stated)'}`, '');
    list('Outcomes', 'outcome');
    list('Constraints', 'constraint');
    // The project sections the risk policy names, with their text.
    for (const s of projectSectionsOf(m.intent.text, policy)) {
      lines.push(`  ${s.name}`, `    ${flat(s.text) || '(none stated)'}`, '');
    }
    if (!fresh && m.intent.canonical !== null) {
      const old = parseIntentFile(m.intent.canonical);
      const names = new Set(items.map((item) => `${item.kind} ${key(item.name)}`));
      const removed = [
        ...old.outcomes.filter((o) => !names.has(`outcome ${key(o.name)}`)).map((o) => `outcome "${o.name}"`),
        ...old.constraints.filter((c) => !names.has(`constraint ${key(c.name)}`)).map((c) => `constraint "${c.name}"`),
      ];
      if (removed.length > 0) lines.push(`  Removed: ${removed.join(', ')}`);
    }
    lines.push(`  Full text: ${m.intent.file ?? `openintend/changes/${change.id}/intents/${m.capability}/`}`, '');
  }
  return wrapLines(lines, width);
}

export interface UncheckedRow {
  capability: string;
  kind: string;
  item: string;
  /** The reason the spec gives in `CHECK: none (...)`, or that nothing serves the row. */
  reason: string;
}

/** The rows no check shows, each with the spec's reason. */
export function uncheckedRows(change: Change): UncheckedRow[] {
  const nones = new Map<string, string>();
  for (const m of mergedCapabilities(change)) {
    for (const check of parseSpec(m.spec.text ?? '').constraintChecks) {
      const reasons = check.checks.flatMap((c) => ('none' in c ? [c.none] : []));
      if (reasons.length > 0) nones.set(`${m.capability}\n${key(check.name)}`, reasons.join('; '));
    }
  }
  return reviewRows(change)
    .filter((row) => row.status === 'unchecked')
    .map((row) => ({
      capability: row.capability,
      kind: row.kind,
      item: row.item,
      reason:
        (row.kind === 'constraint' ? nones.get(`${row.capability}\n${key(row.item)}`) : undefined) ??
        (row.kind === 'scenario' ? 'it has no check' : 'nothing serves it'),
    }));
}

export interface Assumption {
  capability: string;
  name: string;
  statement: string;
}

/** The assumptions the change's spec adds or modifies. */
export function assumptions(change: Change): Assumption[] {
  return mergedCapabilities(change).flatMap((m) => {
    const old = new Map(
      (m.spec.canonical === null ? [] : parseSpec(m.spec.canonical).assumptions).map((a) => [key(a.name), a]),
    );
    return parseSpec(m.spec.text ?? '')
      .assumptions.filter((a) => {
        const was = old.get(key(a.name));
        return was === undefined || !sameText(was.body, a.body);
      })
      .map((a) => ({ capability: m.capability, name: a.name, statement: flat(a.body) }));
  });
}

/** What an archived change set out to do: the outcomes (or, in the earlier format, criteria) in its archive folder. */
export function archivedOutcomes(root: string, id: string, date: string): { folder: string; outcomes: Array<{ name: string; statement: string }> } {
  const folder = `openintend/changes/archive/${date}-${id}`;
  const intents = join(changesDir(root), 'archive', `${date}-${id}`, 'intents');
  const outcomes: Array<{ name: string; statement: string }> = [];
  const add = (items: Array<{ name: string; body: string }>) =>
    outcomes.push(...items.map((item) => ({ name: item.name, statement: flat(item.body) })));
  let capabilities: string[] = [];
  try {
    capabilities = capabilitiesUnder(intents);
  } catch {
    // An archive folder that cannot be read shows no outcomes; the verdict can still be given.
  }
  for (const capability of capabilities) {
    const dir = join(intents, ...capability.split('/'));
    const complete = readIfExists(join(dir, 'intent.md'));
    const delta = readIfExists(join(dir, 'delta.md'));
    if (complete !== null) {
      const parsed = parseIntentFile(complete);
      add(parsed.outcomes.length > 0 ? parsed.outcomes : parseIntent(complete).criteria);
    } else if (delta !== null) {
      for (const operation of parseSectionDelta(delta, INTENT_SCHEMA).operations) {
        if (operation.kind === 'items' && operation.section === 'Outcomes' && operation.action !== 'REMOVED') {
          add(operation.items);
        }
      }
    }
  }
  return { folder, outcomes };
}
