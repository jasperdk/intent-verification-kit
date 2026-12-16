import type { MergedCapability } from '../change/capabilities.js';
import { type ClassedItem, classifyCapability, classifyItems, type ItemClass, itemKey } from '../change/classes.js';
import { sameText } from '../same-text.js';
import { idsOf, withIds } from '../items/change.js';
import { parseIntentFile } from '../intent/intent-file.js';
import { section, type SItem } from '../intent/sections.js';
import { servedNames } from '../intent/serves.js';
import { type Check, parseSpec } from '../intent/spec-file.js';
import type { DroppedCheck, FewerTests, RemovedItem } from './evidence.js';
import type { VerifyRun } from './record.js';
import { type RedStatus, redWithReplay } from './red.js';
import type { CheckResult, CheckStatus } from './run.js';

export type RowKind = 'outcome' | 'criterion' | 'scenario' | 'constraint' | 'assumption';
/** `removed`: an item of the canonical spec that the change removes; it serves nothing. */
export type RowStatus = CheckStatus | 'unchecked' | 'removed' | '';

export interface VRow {
  capability: string;
  kind: RowKind;
  item: string;
  /** What serves the row: criteria or scenario names, or the command. */
  via: string;
  status: RowStatus;
  /** Added or modified by the change. */
  changed: boolean;
  /** The class of a scenario, or of a constraint's constraint check entry; `''` for any other row. */
  class: ItemClass | '';
  /** The reason of a baseline; `null` otherwise. */
  reason: string | null;
  /** The red of a classed row (`redWithReplay`); absent or `''` for any other row. */
  red?: string;
}

export interface Counts {
  outcomes: number;
  criteria: number;
  checks: number;
  unchecked: number;
  assumptions: number;
  /** Items the change declares baselines. */
  baselines: number;
}

/** Worse first: a row takes the worst status of what serves it. */
const RANK: Record<RowStatus, number> = { 'timed out': 4, failed: 3, 'no tests': 2, passed: 1, unchecked: 0, removed: 0, '': 0 };

function worst(statuses: RowStatus[]): RowStatus {
  return statuses.reduce<RowStatus>((w, s) => (RANK[s] > RANK[w] ? s : w), 'unchecked');
}

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();
const index = <T extends { name: string }>(items: T[]) => new Map(items.map((item) => [key(item.name), item]));
const differs = (before: { body: string } | undefined, body: string) => before === undefined || !sameText(before.body, body);
const commandsOf = (checks: Check[]) => checks.flatMap((c) => ('command' in c ? [c.command] : []));
const nonesOf = (checks: Check[]) => checks.flatMap((c) => ('none' in c ? [`none (${c.none})`] : []));
const code = (command: string) => `\`${command}\``;

interface Analysed {
  row: VRow;
  /** Commands of a scenario, or of a constraint's own constraint check. */
  commands: string[];
  /** For a constraint: its constraint check is new or differs. */
  checkChanged?: boolean;
}

/** Every row of one merged capability; `statusOf` gives a command's status. */
function analyse(m: MergedCapability, statusOf: (command: string) => RowStatus): Analysed[] {
  const capability = m.capability;
  const intent = withIds(parseIntentFile(m.intent.text ?? ''), idsOf(m), m.capability);
  const spec = parseSpec(m.spec.text ?? '');
  const oldIntent = m.intent.canonical === null ? null : parseIntentFile(m.intent.canonical);
  const oldSpec = m.spec.canonical === null ? null : parseSpec(m.spec.canonical);
  const oldOutcomes = index(oldIntent?.outcomes ?? []);
  const oldConstraints = index(oldIntent?.constraints ?? []);
  const oldCriteria = index(oldSpec ? (section(oldSpec.doc, 'Criteria')?.items ?? []) : []);
  const oldChecks = index(oldSpec ? (section(oldSpec.doc, 'Constraint Checks')?.items ?? []) : []);
  const oldAssumptions = index(oldSpec?.assumptions ?? []);
  const classes = new Map<string, ClassedItem>();
  for (const classed of classifyCapability(m)) if (!classes.has(itemKey(classed))) classes.set(itemKey(classed), classed);
  const row = (
    kind: RowKind,
    item: string,
    via: string,
    status: RowStatus,
    changed: boolean,
    classed?: ClassedItem,
  ): VRow => ({
    capability,
    kind,
    item,
    via,
    status,
    changed,
    class: classed?.class ?? '',
    reason: classed?.reason ?? null,
  });

  // Criteria with their scenarios, in file order.
  const criteria = spec.criteria.map((criterion) => {
    const before = oldCriteria.get(key(criterion.name)) as SItem | undefined;
    const oldScenarios = index(before?.children ?? []);
    const scenarios = criterion.scenarios.map((scenario): Analysed => {
      const commands = commandsOf(scenario.checks);
      const status = worst(commands.map(statusOf));
      const changed = differs(oldScenarios.get(key(scenario.name)), scenario.body);
      const classed = classes.get(itemKey({ kind: 'scenario', criterion: criterion.name, name: scenario.name }));
      return { row: row('scenario', scenario.name, commands.map(code).join(', '), status, changed, classed), commands };
    });
    const status = worst(scenarios.map((s) => s.row.status));
    const via = criterion.scenarios.map((s) => s.name).join(', ');
    return {
      criterion,
      analysed: { row: row('criterion', criterion.name, via, status, differs(before, criterion.body)), commands: [] },
      scenarios,
    };
  });
  const names = [...intent.outcomes, ...intent.constraints].map((item) => item.name);
  const serves = new Map(criteria.map((c) => [c, servedNames(c.criterion.servesText, names, intent.ids, intent.idScope).map(key)]));
  const servedBy = (name: string) => criteria.filter((c) => serves.get(c)!.includes(key(name)));
  const checkItems = index(section(spec.doc, 'Constraint Checks')?.items ?? []);
  const constraintChecks = index(spec.constraintChecks);

  const out: Analysed[] = [];
  for (const outcome of intent.outcomes) {
    const serving = servedBy(outcome.name);
    out.push({
      row: row(
        'outcome',
        outcome.name,
        serving.map((c) => c.criterion.name).join(', '),
        worst(serving.map((c) => c.analysed.row.status)),
        differs(oldOutcomes.get(key(outcome.name)), outcome.body),
      ),
      commands: [],
    });
  }
  for (const c of criteria) out.push(c.analysed, ...c.scenarios);
  for (const constraint of intent.constraints) {
    const serving = servedBy(constraint.name);
    const checks = constraintChecks.get(key(constraint.name))?.checks ?? [];
    const item = checkItems.get(key(constraint.name));
    const commands = commandsOf(checks);
    const checkChanged = item !== undefined && differs(oldChecks.get(key(constraint.name)), item.body);
    const via = [...serving.map((c) => c.criterion.name), ...commands.map(code), ...nonesOf(checks)].join(', ');
    const status = worst([...serving.map((c) => c.analysed.row.status), ...commands.map(statusOf)]);
    const changed = differs(oldConstraints.get(key(constraint.name)), constraint.body) || checkChanged;
    const classed = classes.get(itemKey({ kind: 'constraint', criterion: null, name: constraint.name }));
    out.push({ row: row('constraint', constraint.name, via, status, changed, classed), commands, checkChanged });
  }
  for (const assumption of spec.assumptions) {
    out.push({
      row: row('assumption', assumption.name, '', '', differs(oldAssumptions.get(key(assumption.name)), assumption.body)),
      commands: [],
    });
  }
  return out;
}

/** The rows with the red of each scenario row and each constraint row that has a class. */
export function withRed(rows: VRow[], status: RedStatus): VRow[] {
  const labels = new Map(
    status.items.map((i) => [`${i.item.capability}\u0000${i.item.kind}\u0000${key(i.item.name)}`, redWithReplay(i, status)]),
  );
  return rows.map((row) =>
    row.class === '' ? row : { ...row, red: labels.get(`${row.capability}\u0000${row.kind}\u0000${key(row.item)}`) ?? '' },
  );
}

/** One row per outcome, criterion, scenario, constraint and assumption of every merged capability. */
export function buildRows(merged: MergedCapability[], results: Map<string, CheckResult>): VRow[] {
  const statusOf = (command: string): RowStatus => results.get(command)?.status ?? 'unchecked';
  return merged.flatMap((m) => analyse(m, statusOf).map((a) => a.row));
}

/**
 * What the change adds or modifies: outcomes, criteria and assumptions; the distinct
 * commands of changed scenarios and constraint checks; changed constraints that are unchecked.
 */
export function countChanged(merged: MergedCapability[]): Counts {
  // A baseline is never a regression: every one is added or modified by the change.
  const baselines = classifyItems(merged).filter((item) => item.class === 'baseline').length;
  const counts: Counts = { outcomes: 0, criteria: 0, checks: 0, unchecked: 0, assumptions: 0, baselines };
  const commands = new Set<string>();
  for (const m of merged) {
    for (const { row, commands: own, checkChanged } of analyse(m, () => 'passed')) {
      if (!row.changed) continue;
      if (row.kind === 'outcome') counts.outcomes++;
      if (row.kind === 'criterion') counts.criteria++;
      if (row.kind === 'assumption') counts.assumptions++;
      if (row.kind === 'scenario') own.forEach((c) => commands.add(c));
      if (row.kind === 'constraint') {
        if (checkChanged) own.forEach((c) => commands.add(c));
        if (row.status === 'unchecked') counts.unchecked++;
      }
    }
  }
  counts.checks = commands.size;
  return counts;
}

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

/** A fence longer than any run of backticks in `text`. */
function fenced(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}\n${text}\n${fence}`;
}

/** What `renderFidelity` shows beside the rows: removed items, dropped checks, fewer tests. */
export interface Evidence {
  removed: RemovedItem[];
  dropped: DroppedCheck[];
  fewer: FewerTests[];
  /** Say under the table what a red run is: for a bound change, or one with a red run on record. */
  redNote?: boolean;
  /** The decisions whose checks the run ran (decision-records); no section without one. */
  decisions?: DecisionRow[];
  /** The rules the change inherits, with their status (inherited-rules); the section is left out when there are none. */
  inherited?: InheritedRow[];
  /** The criteria the change revises or supersedes, one line each (item-states); no section without one. */
  criteria?: string[];
}

/** One row of the `## Decisions` section of the fidelity report. */
export interface DecisionRow {
  name: string;
  /** `project` or `context <name>`. */
  scope: string;
  from: 'added' | 'current';
  /** Each check as written: a command in backticks, or `none (<reason>)`. */
  checks: string[];
  /** The worst result of its commands, or `not checkable: <reason>` when its only checks are `none`. */
  status: string;
  /** An added decision in a red run: `red`, or `passed at red: <reason>`; empty otherwise. */
  red: string;
}

/** One rule in scope for a change, as `fidelity.md` lists it. */
export interface InheritedRow {
  set: string;
  name: string;
  /** Its checks: commands in backticks, or `none (<reason>)`. */
  via: string;
  status: RowStatus;
}

/** Why an unchecked inherited rule asks nothing. */
export const INHERITED_UNCHECKED = 'not asked: judged when the rule was approved';

/** The rows of the rules in scope: each takes the worst status of its commands, `unchecked` without one. */
export function inheritedRows(rules: Array<{ set: string; name: string; checks: Check[] }>, results: Map<string, CheckResult>): InheritedRow[] {
  return rules.map((rule) => {
    const commands = commandsOf(rule.checks);
    const status = commands.length === 0 ? 'unchecked' : worst(commands.map((c) => results.get(c)?.status ?? 'unchecked'));
    return { set: rule.set, name: rule.name, via: [...commands.map(code), ...nonesOf(rule.checks)].join(', '), status };
  });
}

function inheritedSection(rows: InheritedRow[]): string[] {
  if (rows.length === 0) return [];
  return [
    '',
    '## Inherited rules',
    '',
    'The rules in scope for the change, each from its rule set. Their checks ran with the change; an unchecked rule asks nothing here.',
    '',
    '| Rule set | Constraint | Checks | Status |',
    '|---|---|---|---|',
    ...rows.map((r) => `| ${cell(r.set)} | ${cell(r.name)} | ${cell(r.via)} | ${r.status === 'unchecked' ? `unchecked: ${INHERITED_UNCHECKED}` : r.status} |`),
  ];
}

/** What the Red column is, and is not. */
export const RED_NOTE =
  'A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; ' +
  'stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red ' +
  '(not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); ' +
  'no red: never seen failing. ' +
  'Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; ' +
  'a red run alone was never replayed.';

const NO_EVIDENCE: Evidence = { removed: [], dropped: [], fewer: [] };

/** A removed item as a row of the report: status `removed`, served by what it had. */
function removedRow(item: RemovedItem): string {
  // A removed criterion is served by its scenarios, as a criterion row is.
  const via = item.scenarios !== undefined ? item.scenarios.join(', ') : item.checks.map(code).join(', ');
  return `| ${cell(item.capability)} | ${item.kind} | ${cell(item.item)} | ${cell(via)} | removed | yes |  |  |`;
}

export function renderFidelity(id: string, rows: VRow[], run: VerifyRun, failures: CheckResult[], evidence: Evidence = NO_EVIDENCE): string {
  const { removed, dropped, fewer } = evidence;
  const lines = [
    `# Fidelity: ${id}`,
    '',
    `Verified: run ${run.n} at ${run.at}, ${run.passed} of ${run.checks} checks passed`,
    `Removed: ${removed.length === 0 ? 'none' : `${removed.length} item(s), in the rows marked removed`}`,
    '',
    '| Capability | Kind | Item | Served by | Status | Changed | Class | Red |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map(
      (r) =>
        `| ${cell(r.capability)} | ${r.kind} | ${cell(r.item)} | ${cell(r.via)} | ${r.status} | ${r.changed ? 'yes' : ''} | ${r.class} | ${cell(r.red ?? '')} |`,
    ),
    ...removed.map(removedRow),
    ...(evidence.redNote ? ['', RED_NOTE] : []),
    ...inheritedSection(evidence.inherited ?? []),
    ...decisionSection(evidence.decisions ?? []),
    ...criteriaSection(evidence.criteria ?? []),
    '',
    '## Baselines',
    '',
  ];
  const baselines = rows.filter((r) => r.class === 'baseline');
  if (baselines.length === 0) lines.push('None.');
  for (const r of baselines) lines.push(`- ${r.capability} / ${r.kind} / ${r.item}: ${(r.reason ?? '').replace(/\r?\n/g, ' ')}`);
  lines.push('', '## Checks', '');
  const results = run.results ?? [];
  if (results.length === 0) lines.push('None.');
  else {
    lines.push('| Check | Status | Exit | Duration | Tests |', '|---|---|---|---|---|');
    for (const r of results) {
      const less = fewer.find((f) => f.command === r.command);
      const tests = r.tests === null ? '-' : less ? `${r.tests} (${less.before} in run ${less.run})` : String(r.tests);
      lines.push(`| ${cell(code(r.command))} | ${r.status} | ${r.exit_code ?? '-'} | ${r.duration_ms} ms | ${tests} |`);
    }
  }
  lines.push('', '## Dropped checks', '');
  if (dropped.length === 0) lines.push('None.');
  for (const d of dropped) lines.push(`- ${code(d.command)}: last run in run ${d.run}, ${d.status}`);
  lines.push('', '## Failures', '');
  if (failures.length === 0) lines.push('None.');
  for (const failure of failures) {
    lines.push(`### ${failureLine(failure)}`, '', fenced(failure.tail), '');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

/** The `## Criteria` section: each criterion the change revises or supersedes, with its id (item-states); nothing without one. */
function criteriaSection(lines: string[]): string[] {
  if (lines.length === 0) return [];
  return ['', '## Criteria', '', 'The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.', '', ...lines];
}

/** The `## Decisions` section: one row per decision whose checks the run ran; nothing without one. */
function decisionSection(rows: DecisionRow[]): string[] {
  if (rows.length === 0) return [];
  return [
    '',
    '## Decisions',
    '',
    '| Decision | Applies to | From | Checks | Status | Red |',
    '|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${cell(r.name)} | ${r.scope} | ${r.from} | ${cell(r.checks.join(', '))} | ${cell(r.status)} | ${cell(r.red)} |`),
  ];
}

/** `` `cmd`: failed (exit 3) `` or `` `cmd`: timed out ``. */
export function failureLine(failure: CheckResult): string {
  const exit = failure.status === 'failed' && failure.exitCode !== null ? ` (exit ${failure.exitCode})` : '';
  return `${code(failure.command)}: ${failure.status}${exit}`;
}
