import { withMovedItemsAt } from '../change/moved-items.js';
import { inheritedShowLines, inheritedValue } from '../rules/display.js';
import { reasonsFor } from '../decision/rules.js';
import { isRuleSetName } from '../rules/sets.js';
import { capabilityContextLines, contextsLine, termsOf } from '../context/display.js';
import { contextOf } from '../context/layout.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { type MergedCapability, type MergedFile, mergedCapabilities } from '../change/capabilities.js';
import { redLabel, redStatus, type RedStatus } from '../verify/red.js';
import { type ClassedItem, classifyCapability, type ItemClass, itemKey, type ItemRef } from '../change/classes.js';
import { canonicalDir, changesDir, isChangeId, loadChange, readIfExists } from '../change/load.js';
import { INTENT_SCHEMA, isOldFormat, parseIntentFile, projectSectionsOf } from '../intent/intent-file.js';
import { parseIntent } from '../intent/parse.js';
import { parseSections } from '../intent/sections.js';
import { parseSpec } from '../intent/spec-file.js';
import type { Issue } from '../intent/types.js';
import {
  intentChangeOutline,
  type IntentOutlineItem,
  intentOutline,
  outline,
  type OutlineItem,
} from '../outline.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { type RiskPolicy, riskPolicy } from '../risk-policy.js';
import { agentNext } from '../hints.js';
import { canonicalEntries } from '../change/capabilities.js';
import { canonicalIds, mergedIds, withIds } from '../items/change.js';
import { bodyOf, fileItems, type ItemEntry, parseId } from '../items/entries.js';
import { hintIssue } from '../issue-hints.js';
import { Refusal } from '../change/approvals.js';
import { failure } from '../hints.js';
import { type OwnerPrompt, PROMPT_STEPS, promptText } from '../owner-prompts.js';
import { MAX_WIDTH } from '../wrap.js';
import { readApprovalPrompt } from './approve.js';
import { readAcceptancePrompt } from './accept.js';
import { readVerdictPrompt } from './verdict.js';

export interface ShowOptions {
  cwd: string;
  name: string;
  json?: boolean;
  /** The step whose owner prompt to show for the change: approve, accept or verdict (owner-prompts-json). */
  prompt?: string;
}

/**
 * `show <change> --prompt <step>`: what the owner step would show and offer for the change,
 * read without a terminal. Where the step would refuse because of the change, its reason
 * and exit 1. What the step asks of the computer (a terminal, a way to publish) is not
 * asked. Reads only: it records nothing and gives no way to answer.
 */
function showPrompt(root: string, name: string, step: string, json: boolean): CommandResult {
  if (!(PROMPT_STEPS as readonly string[]).includes(step)) {
    throw new UsageError(`"${step}" is not a step with a prompt: use approve, accept or verdict`, agentNext(`ivk show ${name} --prompt approve, accept or verdict`));
  }
  let value: OwnerPrompt;
  try {
    value =
      step === 'approve'
        ? readApprovalPrompt(root, name, MAX_WIDTH)
        : step === 'accept'
          ? readAcceptancePrompt(root, name, MAX_WIDTH)
          : readVerdictPrompt(root, name, MAX_WIDTH);
  } catch (cause) {
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  }
  return { exitCode: 0, stdout: json ? JSON.stringify(value, null, 2) : promptText(value), stderr: '' };
}

/** A canonical capability in the old format. */
interface Block {
  capability: string;
  items: OutlineItem[];
}

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** The canonical intent text of a capability, or `null` when `name` is not one. */
function capabilityText(root: string, name: string): string | null {
  if (!name.split('/').every((segment) => SEGMENT.test(segment))) return null;
  return readIfExists(join(canonicalDir(root, name), 'intent.md'));
}

function isOpenChange(root: string, name: string): boolean {
  return isChangeId(name) && existsSync(join(changesDir(root), name, 'change.yaml'));
}

/**
 * The lines of a rule set with, after the line of each rule, the current decisions that
 * give its reason (decision-records): `Reason: decision <name> (ivk decisions --all)`.
 */
function withRuleReasons(root: string, set: string, items: Array<{ name: string }>, lines: string[]): string[] {
  const out = [...lines];
  for (const item of items) {
    const reasons = reasonsFor(root, set, item.name);
    if (reasons.length === 0) continue;
    const at = out.findIndex((line) => line.trimEnd().replace(/  \[[OCR]\d+, [a-z]+\]$/, '').endsWith(item.name));
    if (at === -1) continue;
    const indent = `${/^\s*/.exec(out[at])![0]}  `;
    out.splice(at + 1, 0, ...reasons.map((p) => `${indent}Reason: decision ${p.record.name} (ivk decisions --all)`));
  }
  return out;
}

/** The outline of an old-format intent, whose items have no marker. */
function itemLines(items: OutlineItem[]): string[] {
  return items.flatMap((item) => [
    `  ${item.kind === 'criterion' ? 'Criterion' : 'Constraint'}: ${item.name}`,
    ...item.scenarios.map((s) => `    Scenario: ${s.name}`),
  ]);
}

/**
 * True for a canonical intent to show in the intent-driven format: not old-format, and
 * with an element only that format has or a spec beside it.
 */
function isIntentDriven(root: string, name: string, text: string): boolean {
  if (isOldFormat(text)) return false;
  if (readIfExists(join(canonicalDir(root, name), 'spec.md')) !== null) return true;
  const names = parseSections(text, INTENT_SCHEMA).sections.map((s) => s.name);
  return names.includes('Outcomes') || names.includes('Out of Scope');
}

interface FileView {
  source: MergedFile['source'];
  file: string | null;
  issues: Issue[];
}

/** The class of an item of a change, and a baseline's reason. Absent on a canonical capability. */
interface Classed {
  class?: ItemClass;
  reason?: string;
  /** For a new item of a bound change, or of one with a red run: `run <n>`, `stale`, `error` or `no red`. */
  red?: string;
}

/** The red of each new item, by `itemKey`, for one capability; empty when nothing is to be shown. */
type RedLabels = Map<string, string>;

function redLabelsOf(status: RedStatus, capability: string): RedLabels {
  const labels: RedLabels = new Map();
  if (!status.bound && !status.recorded) return labels;
  for (const { item, red } of status.items) {
    if (item.capability !== capability || item.class !== 'new') continue;
    const label = redLabel(red, status);
    if (label !== '-' && !labels.has(itemKey(item))) labels.set(itemKey(item), label);
  }
  return labels;
}

type ClassedOutlineItem = IntentOutlineItem &
  Classed & {
    scenarios: Array<IntentOutlineItem['scenarios'][number] & Classed>;
    /** Its id and state, on a canonical capability (`item-states`). */
    id?: string;
    state?: string;
  };

/** A capability of a change, or a canonical capability in the intent-driven format. */
interface Block2 {
  capability: string;
  intent?: FileView;
  spec?: FileView;
  items: ClassedOutlineItem[];
  /** The project sections of the intent the risk policy names, with their text; absent when there are none. */
  sections?: Array<{ name: string; text: string }>;
  /** One line per superseded or removed item of a canonical capability (`item-states`). */
  ended?: string[];
}

/** `{ sections }` for an intent's project sections, or nothing when it has none. */
function sectionsOf(text: string | null, policy: RiskPolicy): Pick<Block2, 'sections'> {
  const sections = text === null ? [] : projectSectionsOf(text, policy);
  return sections.length === 0 ? {} : { sections };
}

/** `class` and, for a baseline, `reason` of the item `ref`; nothing for an item without a class. */
function classOf(classes: Map<string, ClassedItem>, ref: ItemRef, reds: RedLabels): Classed {
  const found = classes.get(itemKey(ref));
  if (!found) return {};
  const red = reds.get(itemKey(ref));
  return {
    class: found.class,
    ...(found.reason === null ? {} : { reason: found.reason }),
    ...(red === undefined ? {} : { red }),
  };
}

/** The outline with the class of each scenario and constraint check; removed items have none. */
function withClasses(items: IntentOutlineItem[], merged: MergedCapability, reds: RedLabels): ClassedOutlineItem[] {
  const classes = new Map<string, ClassedItem>();
  for (const item of classifyCapability(merged)) if (!classes.has(itemKey(item))) classes.set(itemKey(item), item);
  return items.map((item) => {
    const own = item.kind === 'constraint' && item.marker !== '-' ? classOf(classes, { kind: 'constraint', criterion: null, name: item.name }, reds) : {};
    const scenarios = item.scenarios.map((s) =>
      item.kind === 'criterion' && s.marker !== '-'
        ? { ...s, ...classOf(classes, { kind: 'scenario', criterion: item.name, name: s.name }, reds) }
        : s,
    );
    return { ...item, ...own, scenarios };
  });
}

/** The red of a new item in words: `red in run 1`, `red stale`, `red error`, `no red`. */
const redWords = (red: string) => (red.startsWith('run ') ? `red in ${red}` : red === 'stale' || red === 'error' ? `red ${red}` : red);

/** `  [new]`, `  [new, red in run 1]`, `  [baseline: <reason>]`, or nothing. */
const classLabel = (c: Classed & { name: string }) =>
  c.class === undefined
    ? ''
    : `  [${c.class}${c.class === 'baseline' ? `: ${c.reason ?? ''}` : ''}${c.red === undefined ? '' : `, ${redWords(c.red)}`}]`;

const hasErrors = (file: MergedFile) => file.issues.some((issue) => issue.level === 'error');
const view = ({ source, file, issues }: MergedFile, root: string): FileView => ({
  source,
  file,
  issues: withMovedItemsAt(root, file ?? null, issues).map((issue) => hintIssue(root, file ?? '', issue)),
});

/**
 * A capability of a change: its merged intent and spec marked against the
 * canonical ones. An old-format canonical intent is not compared: the change's complete
 * files are all added. Each file is judged on its own. A merged intent with errors
 * cannot be trusted, so the canonical outline is shown unmarked, with the issues; a
 * spec with errors, or none yet, leaves its criteria out and the intent is still shown.
 */
function flow2Block(merged: MergedCapability, root: string, reds: RedLabels = new Map(), ids?: ReadonlyMap<string, string>): Block2 {
  const policy = riskPolicy(root);
  const canonicalIntent =
    merged.oldFormat || merged.intent.canonical === null ? null : parseIntentFile(merged.intent.canonical);
  const canonicalSpec = merged.oldFormat || merged.spec.canonical === null ? null : parseSpec(merged.spec.canonical);
  const intentUsable = merged.intent.text !== null && !hasErrors(merged.intent);
  const specUsable = merged.spec.text !== null && !hasErrors(merged.spec);
  const items = !intentUsable
    ? intentOutline(canonicalIntent, specUsable ? canonicalSpec : null)
    : intentChangeOutline(
        { intent: canonicalIntent, spec: specUsable ? canonicalSpec : null },
        {
          intent: withIds(parseIntentFile(merged.intent.text!), ids, merged.capability),
          spec: specUsable ? parseSpec(merged.spec.text!) : null,
        },
      );
  return {
    capability: merged.capability,
    intent: view(merged.intent, root),
    spec: view(merged.spec, root),
    items: specUsable ? withClasses(items, merged, reds) : items,
    ...sectionsOf(intentUsable ? merged.intent.text : null, policy),
  };
}

const KIND_LABEL = { outcome: 'Outcome', constraint: 'Constraint', criterion: 'Criterion' } as const;

function block2Lines(block: Block2): string[] {
  const column = (marker: string) => (marker === '' ? ' ' : marker);
  const issues = [block.intent, block.spec].flatMap((file) =>
    (file?.issues ?? []).map((issue) => {
      const path = file?.file ?? block.capability;
      const where = issue.line === undefined ? path : `${path}:${issue.line}`;
      return [`  ${where} ${issue.level} ${issue.code} ${issue.message}`, ...(issue.hint ? [`    ${issue.hint}`] : [])];
    }),
  ).flat();
  const items = block.items.flatMap((item) => [
    `${column(item.marker)} ${KIND_LABEL[item.kind]}: ${item.name}${item.serves.length > 0 ? ` → ${item.serves.join(', ')}` : ''}${classLabel(item)}${item.id === undefined ? '' : `  [${item.id}, ${item.state}]`}`,
    ...item.scenarios.map((s) => `${column(s.marker)}   Scenario: ${s.name}${classLabel(s)}`),
  ]);
  const first = (text: string) => (text.split(/\r?\n[ \t]*\r?\n/)[0] ?? '').replace(/\s+/g, ' ').trim();
  const sections = (block.sections ?? []).map((s) => `  Section: ${s.name}: ${first(s.text) || '(empty)'}`);
  return [block.capability, ...issues, ...items, ...sections, ...(block.ended ?? [])];
}

/**
 * The outline of a change or a capability. An open change wins over a capability of
 * the same name. Reads only: writes nothing.
 */
export function runShow(opts: ShowOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const name = opts.name;
    if (opts.prompt !== undefined) return showPrompt(root, name, opts.prompt, opts.json === true);
    // One item by its id (`item-states`): <capability>#<id>.
    if (name.includes('#')) {
      const item = itemByIdLines(root, name);
      return { exitCode: 0, stdout: opts.json ? JSON.stringify(item.value, null, 2) : item.lines.join('\n'), stderr: '' };
    }
    const canonical = capabilityText(root, name);
    const lines: string[] = [];
    let value;

    if (isOpenChange(root, name)) {
      if (canonical !== null) lines.push(`"${name}" is both a change and a capability; showing the change.`);
      const policy = riskPolicy(root);
      const change = loadChange(root, name);
      const merged = mergedCapabilities(change);
      const red = redStatus(change, merged);
      const blocks = merged.map((m) => flow2Block(m, root, redLabelsOf(red, m.capability), mergedIds(change, m)));
      const contexts = contextsLine(change);
      if (contexts !== null) lines.push(contexts);
      lines.push(...(blocks.length === 0 ? [`${name}: no intents`] : blocks.flatMap(block2Lines)));
      lines.push(...inheritedShowLines(change));
      const rules = inheritedValue(change);
      value = { kind: 'change', name, capabilities: blocks, ...(rules === undefined ? {} : { rules }) };
    } else if (canonical !== null && isIntentDriven(root, name, canonical)) {
      const spec = readIfExists(join(canonicalDir(root, name), 'spec.md'));
      const entries = canonicalEntries(root, name);
      const block: Block2 = {
        capability: name,
        items: withEntries(intentOutline(withIds(parseIntentFile(canonical), canonicalIds(root, name), name), spec === null ? null : parseSpec(spec)), entries),
        ...sectionsOf(canonical, riskPolicy(root)),
        ended: endedLines(name, entries),
      };
      const [title, ...rest] = block2Lines(block);
      lines.push(title, ...capabilityContextLines(root, name), ...(isRuleSetName(name) ? withRuleReasons(root, name, block.items, rest) : rest));
      const context = contextOf(root, name);
      value = {
        kind: 'capability',
        name,
        ...(context === null ? {} : { context, language: termsOf(root, context) }),
        capabilities: [{ capability: name, items: block.items, ...(block.sections ? { sections: block.sections } : {}) }],
      };
    } else if (canonical !== null) {
      const block: Block = { capability: name, items: outline(parseIntent(canonical)) };
      lines.push(name, ...capabilityContextLines(root, name), ...itemLines(block.items));
      value = { kind: 'capability', name, capabilities: [{ capability: name, items: block.items }] };
    } else {
      throw new UsageError(
        `No open change or capability named "${name}"`,
        agentNext('name an open change (ivk status lists them) or a capability under ivk/intents or ivk/contexts'),
      );
    }

    return { exitCode: 0, stdout: opts.json ? JSON.stringify(value, null, 2) : lines.join('\n'), stderr: '' };
  });
}

/** The outline with each item's id and state, where an active entry of its kind has its name (`item-states`). */
function withEntries(items: IntentOutlineItem[], entries: ItemEntry[]): ClassedOutlineItem[] {
  return items.map((item) => {
    const entry = entries.find((e) => e.state === 'active' && e.kind === item.kind && e.name.toLowerCase() === item.name.toLowerCase());
    return entry === undefined ? item : { ...item, id: entry.id, state: entry.state };
  });
}

const ENTRY_LABEL: Record<string, string> = { outcome: 'Outcome', constraint: 'Constraint', criterion: 'Criterion', decision: 'Decision' };

/** One line per superseded or removed item of a capability, with what ended it. */
function endedLines(capability: string, entries: ItemEntry[]): string[] {
  return entries
    .filter((e) => e.state !== 'active')
    .map((e) => {
      const why = e.state === 'superseded' ? `superseded by ${capability}#${e.successor ?? '?'}` : 'removed';
      return `  ${e.id} ${ENTRY_LABEL[e.kind]}: ${e.name}  [${why}${e.ended_by === undefined ? '' : ` in change ${e.ended_by}`}]`;
    });
}

/** `show <capability>#<id>`: the item with its state, its text and, once ended, what ended it. */
function itemByIdLines(root: string, name: string): { lines: string[]; value: unknown } {
  const at = name.indexOf('#');
  const capability = name.slice(0, at);
  const id = parseId(name.slice(at + 1));
  const intent = capabilityText(root, capability);
  const entries = intent === null ? [] : canonicalEntries(root, capability);
  const entry = id === null ? undefined : entries.find((e) => e.id === id.id);
  if (entry === undefined) {
    throw new UsageError(
      `No item "${name}"`,
      agentNext(`name an item of a canonical capability in the current format as <capability>#<id> (ivk show ${capability || '<capability>'} lists the ids)`),
    );
  }
  const spec = readIfExists(join(canonicalDir(root, capability), 'spec.md'));
  const text =
    entry.state === 'active'
      ? bodyOf(fileItems(intent, spec).find((i) => i.kind === entry.kind && i.name.toLowerCase() === entry.name.toLowerCase())?.text ?? '')
      : (entry.text ?? '');
  const successor = entry.successor === undefined ? undefined : entries.find((e) => e.id === entry.successor);
  const lines = [
    `${capability}#${entry.id} ${ENTRY_LABEL[entry.kind]}: ${entry.name}`,
    `State: ${entry.state}`,
    ...(entry.since === undefined ? [] : [`Since: change ${entry.since}`]),
    ...(entry.ended_by === undefined ? [] : [`Ended by: change ${entry.ended_by}`]),
    ...(entry.successor === undefined ? [] : [`Successor: ${capability}#${entry.successor}${successor ? ` "${successor.name}"` : ''}`]),
    '',
    text,
  ];
  return { lines, value: { item: `${capability}#${entry.id}`, capability, ...entry, text } };
}
