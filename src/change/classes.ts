import { createHash } from 'node:crypto';
import { sameText } from '../fidelity/report.js';
import { BASELINE, type Baseline, type Check, parseSpec, REPLAY, type ReplayMark, SPEC_SCHEMA, type SpecFile } from '../intent/spec-file.js';
import { fenceTracker } from '../intent/fence.js';
import { parseSectionDelta } from '../intent/section-delta.js';
import type { Issue } from '../intent/types.js';
import type { MergedCapability } from './capabilities.js';

/**
 * The class of an item of a `flow: 2` change: a scenario, or the checks listed for one
 * constraint under Constraint Checks. `regression`: the same as in the canonical spec;
 * `baseline`: declared by the agent to describe behaviour the code already has;
 * `new`: everything else. Classes change no gate.
 */
export type ItemClass = 'new' | 'baseline' | 'regression';

/** Which item: a scenario of a criterion, or a constraint check entry (`criterion: null`). */
export interface ItemRef {
  kind: 'scenario' | 'constraint';
  criterion: string | null;
  name: string;
}

export interface ClassedItem extends ItemRef {
  capability: string;
  class: ItemClass;
  /** The reason of a baseline; `null` for the other classes. */
  reason: string | null;
  /** The item's `CHECK` commands, in file order. */
  commands: string[];
  /** The line of the item's heading in the merged spec. */
  line: number;
  /** `itemHash` of the item: what a red is recorded against. */
  hash: string;
  /** The reason of its `REPLAY: none (<reason>)` line: a replay cannot judge it; `null` without one. */
  unreplayable: string | null;
}

/** A spec item as the classes read it. */
interface Item extends ItemRef {
  body: string;
  checks: Check[];
  baselines: Baseline[];
  replays?: ReplayMark[];
  line: number;
}

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();
export const itemKey = (ref: ItemRef) => `${ref.kind}\u0000${ref.criterion === null ? '' : key(ref.criterion)}\u0000${key(ref.name)}`;

/** Every scenario, then every constraint check entry, in file order. */
function itemsOf(spec: SpecFile): Item[] {
  return [
    ...spec.criteria.flatMap((criterion) =>
      criterion.scenarios.map(
        (s): Item => ({ kind: 'scenario', criterion: criterion.name, name: s.name, body: s.body, checks: s.checks, baselines: s.baselines, replays: s.replays, line: s.line }),
      ),
    ),
    ...spec.constraintChecks.map(
      (c): Item => ({ kind: 'constraint', criterion: null, name: c.name, body: c.body, checks: c.checks, baselines: c.baselines, replays: c.replays, line: c.line }),
    ),
  ];
}

/** The text without its `BASELINE` and `REPLAY` lines: what they say is about the evidence, not the behaviour. */
const withoutMarks = (body: string) =>
  body
    .split(/\r?\n/)
    .filter((line) => !BASELINE.test(line) && !REPLAY.test(line))
    .join('\n');

/**
 * The hash a red is recorded against: the item's text and `CHECK` lines, its `BASELINE`
 * and `REPLAY` lines left out, with line ends and trailing spaces evened out. Such a line
 * added or removed leaves it the same; any other edit changes it.
 */
export function itemHash(body: string): string {
  const text = withoutMarks(body)
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

const sameBaselines = (a: Baseline[], b: Baseline[]) =>
  a.length === b.length && a.every((x, i) => x.reason === b[i].reason);

/** The canonical items by identity. */
const index = (spec: SpecFile | null) => new Map((spec === null ? [] : itemsOf(spec)).map((item) => [itemKey(item), item]));

const isRegression = (item: Item, canonical: Map<string, Item>) => {
  const before = canonical.get(itemKey(item));
  return before !== undefined && sameText(withoutMarks(before.body), withoutMarks(item.body));
};

/** The canonical spec a capability's items are compared with; none for an old-format capability. */
export function canonicalSpecOf(m: MergedCapability): SpecFile | null {
  return m.oldFormat || m.spec.canonical === null ? null : parseSpec(m.spec.canonical);
}

/** Every item of one merged capability with its class, in file order. Nothing without a merged spec. */
export function classifyCapability(m: MergedCapability): ClassedItem[] {
  if (m.spec.text === null) return [];
  const canonical = index(canonicalSpecOf(m));
  return itemsOf(parseSpec(m.spec.text)).map((item) => {
    const cls: ItemClass = isRegression(item, canonical) ? 'regression' : item.baselines.length > 0 ? 'baseline' : 'new';
    return {
      capability: m.capability,
      kind: item.kind,
      criterion: item.criterion,
      name: item.name,
      class: cls,
      reason: cls === 'baseline' ? item.baselines[0].reason : null,
      commands: item.checks.flatMap((c) => ('command' in c ? [c.command] : [])),
      line: item.line,
      hash: itemHash(item.body),
      unreplayable: item.replays?.find((mark) => mark.reason !== null)?.reason ?? null,
    };
  });
}

/** Every item of every merged capability a change touches, with its class. */
export function classifyItems(merged: MergedCapability[]): ClassedItem[] {
  return merged.flatMap(classifyCapability);
}

/** How many items of each class. */
export function countClasses(items: ClassedItem[]): Record<ItemClass, number> {
  const counts: Record<ItemClass, number> = { new: 0, baseline: 0, regression: 0 };
  for (const item of items) counts[item.class]++;
  return counts;
}

const MISPLACED = 'A "BASELINE:" line belongs in a scenario or a constraint check entry, beside its CHECK lines.';

/** An issue of a `BASELINE` line: the item it is in (`null`: in none) and which of the item's `BASELINE` lines it is. */
export type BaselineIssue = Issue & { line: number; item: ItemRef | null; index: number };

/**
 * What is wrong with the `BASELINE` lines of a spec, judged against the canonical spec
 * (`null`: none, as for a new or old-format capability). Lines are in `spec`.
 */
export function baselineIssues(spec: SpecFile, canonical: SpecFile | null): BaselineIssue[] {
  const issues: BaselineIssue[] = [];
  const add = (code: string, message: string, line: number, item: ItemRef | null, index = 0) =>
    issues.push({ level: 'error', code, message, line, item, index });
  for (const stray of spec.strayBaselines) {
    add('baseline-misplaced', MISPLACED, stray.line, null, -1);
  }
  const before = index(canonical);
  for (const item of itemsOf(spec)) {
    const ref: ItemRef = { kind: item.kind, criterion: item.criterion, name: item.name };
    const what = item.kind === 'scenario' ? `Scenario "${item.name}"` : `Constraint check "${item.name}"`;
    item.baselines.forEach((baseline, i) => {
      if (baseline.reason === '') {
        add('baseline-without-reason', `${what} declares a baseline without a reason: write "- BASELINE: <why the behaviour already exists>".`, baseline.line, ref, i);
      }
      if (i > 0) add('baseline-repeated', `${what} has more than one "BASELINE:" line.`, baseline.line, ref, i);
    });
    const old = before.get(itemKey(item));
    if (item.baselines.length > 0 && old !== undefined && isRegression(item, before) && !sameBaselines(item.baselines, old.baselines)) {
      add(
        'baseline-on-regression',
        `${what} is unchanged from the canonical spec: it is a regression, not a baseline. Remove the "BASELINE:" line.`,
        item.baselines[0].line,
        ref,
      );
    }
  }
  return issues.sort((a, b) => a.line - b.line);
}

/** The issues of the `BASELINE` lines of one merged capability's spec, lines in the merged spec. */
export function mergedBaselineIssues(m: MergedCapability): BaselineIssue[] {
  return m.spec.text === null ? [] : baselineIssues(parseSpec(m.spec.text), canonicalSpecOf(m));
}

/** An issue as `validate` reports it: without the item it was found in. */
export const plainIssue = ({ item: _item, index: _index, ...issue }: BaselineIssue): Issue => issue;

/**
 * The issues of the `BASELINE` lines of a capability whose spec is a `delta.md`, with
 * lines in the delta. An issue of an item the delta does not add or modify has no line
 * and says so with `suffix`; a misplaced line in the canonical spec is not the delta's.
 */
export function deltaBaselineIssues(m: MergedCapability, delta: string, suffix: string): Issue[] {
  const fenced = fenceTracker();
  const open = delta.split(/\r?\n/).map((text, i) => ({ line: i + 1, text: fenced(text) ? null : text }));
  const baselinesIn = (from: number, to: number) =>
    open.filter((l) => l.line >= from && l.line <= to && l.text !== null && BASELINE.test(l.text)).map((l) => l.line);

  const ranges = new Map<string, [number, number]>();
  for (const op of parseSectionDelta(delta, SPEC_SCHEMA).operations) {
    if (op.kind !== 'items' || op.action === 'REMOVED') continue;
    for (const item of op.items) {
      if (key(op.section) === 'criteria') {
        for (const s of item.scenarios) ranges.set(itemKey({ kind: 'scenario', criterion: item.name, name: s.name }), [s.line, s.endLine]);
      } else if (key(op.section) === 'constraint checks') {
        ranges.set(itemKey({ kind: 'constraint', criterion: null, name: item.name }), [item.line, item.endLine]);
      }
    }
  }
  const placed = new Set([...ranges.values()].flatMap(([from, to]) => baselinesIn(from, to)));
  const stray: Issue[] = baselinesIn(1, open.length)
    .filter((line) => !placed.has(line))
    .map((line) => ({ level: 'error', code: 'baseline-misplaced', message: MISPLACED, line }));

  const mapped = mergedBaselineIssues(m).flatMap((issue): Issue[] => {
    if (issue.item === null) return [];
    const range = ranges.get(itemKey(issue.item));
    const line = range === undefined ? undefined : baselinesIn(...range)[issue.index];
    const { line: _line, ...rest } = plainIssue(issue);
    return [line === undefined ? { ...rest, message: rest.message + suffix } : { ...rest, line }];
  });
  return [...stray, ...mapped].sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}
