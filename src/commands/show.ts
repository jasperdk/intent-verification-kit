import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { type MergedCapability, type MergedFile, mergedCapabilities } from '../change/capabilities.js';
import { redLabel, redStatus, type RedStatus } from '../verify/red.js';
import { type ClassedItem, classifyCapability, type ItemClass, itemKey, type ItemRef } from '../change/classes.js';
import { canonicalDir, changesDir, isChangeId, loadChange, readIfExists } from '../change/load.js';
import { type MergedIntent, mergedIntents } from '../change/merged.js';
import { INTENT_SCHEMA, isOldFormat, parseIntentFile, projectSectionsOf } from '../intent/intent-file.js';
import { parseIntent } from '../intent/parse.js';
import { parseSections } from '../intent/sections.js';
import { parseSpec } from '../intent/spec-file.js';
import type { Issue } from '../intent/types.js';
import {
  changeOutline,
  intentChangeOutline,
  type IntentOutlineItem,
  intentOutline,
  outline,
  type OutlineItem,
} from '../outline.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { type RiskPolicy, riskPolicy } from '../risk-policy.js';
import { agentNext } from '../hints.js';
import { hintIssue } from '../issue-hints.js';

export interface ShowOptions {
  cwd: string;
  name: string;
  json?: boolean;
}

interface Block {
  capability: string;
  source?: MergedIntent['source'];
  file?: string;
  issues?: Issue[];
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
 * A change's capability: the merged intent marked against the canonical one. When the
 * file has errors there is no merged intent to trust, so the canonical outline is shown
 * unmarked, with the issues.
 */
function changeBlock(merged: MergedIntent, root: string): Block {
  const canonical = merged.canonical === null ? null : parseIntent(merged.canonical);
  const broken = merged.issues.some((issue) => issue.level === 'error');
  const items = broken
    ? canonical === null
      ? []
      : outline(canonical)
    : changeOutline(canonical, parseIntent(merged.text));
  const issues = merged.issues.map((issue) => hintIssue(root, merged.file ?? '', issue));
  return { capability: merged.capability, source: merged.source, file: merged.file, issues, items };
}

function itemLines(items: OutlineItem[]): string[] {
  const column = (marker: string) => (marker === '' ? ' ' : marker);
  return items.flatMap((item) => [
    `${column(item.marker)} ${item.kind === 'criterion' ? 'Criterion' : 'Constraint'}: ${item.name}`,
    ...item.scenarios.map((s) => `${column(s.marker)}   Scenario: ${s.name}`),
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

/** The class of an item of a `flow: 2` change, and a baseline's reason. Absent on a canonical capability. */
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
  Classed & { scenarios: Array<IntentOutlineItem['scenarios'][number] & Classed> };

/** A capability of a `flow: 2` change, or a canonical capability in the intent-driven format. */
interface Block2 {
  capability: string;
  intent?: FileView;
  spec?: FileView;
  items: ClassedOutlineItem[];
  /** The project sections of the intent the risk policy names, with their text; absent when there are none. */
  sections?: Array<{ name: string; text: string }>;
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
  issues: issues.map((issue) => hintIssue(root, file ?? '', issue)),
});

/**
 * A capability of a `flow: 2` change: its merged intent and spec marked against the
 * canonical ones. An old-format canonical intent is not compared: the change's complete
 * files are all added. Each file is judged on its own. A merged intent with errors
 * cannot be trusted, so the canonical outline is shown unmarked, with the issues; a
 * spec with errors, or none yet, leaves its criteria out and the intent is still shown.
 */
function flow2Block(merged: MergedCapability, root: string, reds: RedLabels = new Map()): Block2 {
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
          intent: parseIntentFile(merged.intent.text!),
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
    `${column(item.marker)} ${KIND_LABEL[item.kind]}: ${item.name}${item.serves.length > 0 ? ` → ${item.serves.join(', ')}` : ''}${classLabel(item)}`,
    ...item.scenarios.map((s) => `${column(s.marker)}   Scenario: ${s.name}${classLabel(s)}`),
  ]);
  const first = (text: string) => (text.split(/\r?\n[ \t]*\r?\n/)[0] ?? '').replace(/\s+/g, ' ').trim();
  const sections = (block.sections ?? []).map((s) => `  Section: ${s.name}: ${first(s.text) || '(empty)'}`);
  return [block.capability, ...issues, ...items, ...sections];
}

function blockLines(block: Block): string[] {
  const issues = (block.issues ?? []).map((issue) => {
    const where = issue.line === undefined ? block.file : `${block.file}:${issue.line}`;
    return [`  ${where} ${issue.level} ${issue.code} ${issue.message}`, ...(issue.hint ? [`    ${issue.hint}`] : [])];
  }).flat();
  return [block.capability, ...issues, ...itemLines(block.items)];
}

/**
 * The outline of a change or a capability. An open change wins over a capability of
 * the same name. Reads only: writes nothing.
 */
export function runShow(opts: ShowOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const name = opts.name;
    const canonical = capabilityText(root, name);
    const lines: string[] = [];
    let value;

    if (isOpenChange(root, name) && loadChange(root, name).flow === 2) {
      if (canonical !== null) lines.push(`"${name}" is both a change and a capability; showing the change.`);
      const policy = riskPolicy(root);
      const change = loadChange(root, name);
      const merged = mergedCapabilities(change);
      const red = redStatus(change, merged);
      const blocks = merged.map((m) => flow2Block(m, root, redLabelsOf(red, m.capability)));
      lines.push(...(blocks.length === 0 ? [`${name}: no intents`] : blocks.flatMap(block2Lines)));
      value = { kind: 'change', name, capabilities: blocks };
    } else if (isOpenChange(root, name)) {
      if (canonical !== null) lines.push(`"${name}" is both a change and a capability; showing the change.`);
      const blocks = mergedIntents(loadChange(root, name)).map((m) => changeBlock(m, root));
      lines.push(...(blocks.length === 0 ? [`${name}: no intents`] : blocks.flatMap(blockLines)));
      value = {
        kind: 'change',
        name,
        capabilities: blocks.map((b) => ({ capability: b.capability, source: b.source, issues: b.issues, items: b.items })),
      };
    } else if (canonical !== null && isIntentDriven(root, name, canonical)) {
      const spec = readIfExists(join(canonicalDir(root, name), 'spec.md'));
      const block: Block2 = {
        capability: name,
        items: intentOutline(parseIntentFile(canonical), spec === null ? null : parseSpec(spec)),
        ...sectionsOf(canonical, riskPolicy(root)),
      };
      lines.push(...block2Lines(block));
      value = {
        kind: 'capability',
        name,
        capabilities: [{ capability: name, items: block.items, ...(block.sections ? { sections: block.sections } : {}) }],
      };
    } else if (canonical !== null) {
      const block: Block = { capability: name, items: outline(parseIntent(canonical)) };
      lines.push(...blockLines(block));
      value = { kind: 'capability', name, capabilities: [{ capability: name, items: block.items }] };
    } else {
      throw new UsageError(
        `No open change or capability named "${name}"`,
        agentNext('name an open change (openintend status lists them) or a capability under openintend/intents'),
      );
    }

    return { exitCode: 0, stdout: opts.json ? JSON.stringify(value, null, 2) : lines.join('\n'), stderr: '' };
  });
}
