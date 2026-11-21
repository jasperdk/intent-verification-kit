import type { IntentDoc } from '../intent/types.js';

export const ROW_STATUSES = ['met', 'partial', 'unmet', 'not addressed'] as const;
export type RowStatus = (typeof ROW_STATUSES)[number];
export type RowKind = 'criterion' | 'scenario' | 'constraint' | 'ethical';

export interface Row {
  capability: string;
  kind: RowKind;
  item: string;
  status: RowStatus;
  evidence: string;
}

export interface Report {
  id: string;
  /** A pointer to the reviewed implementation, such as a commit. */
  implementation: string;
  rows: Row[];
  /** Everything from "## Review" on: the review block and free-text sections. */
  tail: string;
}

export interface Scores {
  completeness: number;
  correctness: number | null;
}

const NOT_REVIEWED = '## Review\n\nNot reviewed.\n';
const DEFAULT_TAIL = `${NOT_REVIEWED}\n## Deviations\n\nNone recorded.\n`;
const NO_SCENARIOS = 'N/A (no scenarios)';

/** One row per criterion, scenario, constraint and non-empty ethical element. */
export function rowsFromIntents(intents: Array<{ capability: string; doc: IntentDoc }>): Row[] {
  const rows: Row[] = [];
  const add = (capability: string, kind: RowKind, item: string) =>
    rows.push({ capability, kind, item, status: 'not addressed', evidence: '' });

  for (const { capability, doc } of intents) {
    for (const criterion of doc.criteria) {
      add(capability, 'criterion', criterion.name);
      for (const scenario of criterion.scenarios) {
        add(capability, 'scenario', `${criterion.name} › ${scenario.name}`);
      }
    }
    for (const constraint of doc.constraints) add(capability, 'constraint', constraint.name);
    if (doc.elements['Ethical Considerations']?.body.trim()) {
      add(capability, 'ethical', 'Ethical Considerations');
    }
  }
  return rows;
}

const meaningfulLines = (text: string) =>
  text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line !== '');

/** Equal after dropping trailing whitespace on each line and all blank lines. */
export function sameText(a: string, b: string): boolean {
  const left = meaningfulLines(a);
  const right = meaningfulLines(b);
  return left.length === right.length && left.every((line, i) => line === right[i]);
}

const byName = <T extends { name: string }>(items: T[]) =>
  new Map(items.map((item) => [item.name.toLowerCase(), item]));

/**
 * Rows for what a change alters in a capability's intent. With no canonical intent,
 * every row. Otherwise, in the merged intent's order: a criterion that is new or whose
 * statement differs, with all its scenarios; a criterion whose set of scenarios differs,
 * with its new or changed scenarios; any other scenario whose text differs; a constraint
 * that is new or differs; the ethical row if that element's text differs. Removed items
 * have no row.
 */
export function changedRows(capability: string, canonical: IntentDoc | null, merged: IntentDoc): Row[] {
  if (canonical === null) return rowsFromIntents([{ capability, doc: merged }]);

  const rows: Row[] = [];
  const add = (kind: RowKind, item: string) =>
    rows.push({ capability, kind, item, status: 'not addressed', evidence: '' });

  const oldCriteria = byName(canonical.criteria);
  for (const criterion of merged.criteria) {
    const before = oldCriteria.get(criterion.name.toLowerCase());
    const oldScenarios = byName(before?.scenarios ?? []);
    const changedScenario = (scenario: { name: string; body: string }) => {
      const old = oldScenarios.get(scenario.name.toLowerCase());
      return old === undefined || !sameText(old.body, scenario.body);
    };

    let scenarios = criterion.scenarios;
    if (before !== undefined && sameText(before.body, criterion.body)) {
      const names = criterion.scenarios.map((s) => s.name.toLowerCase());
      const sameSet = names.length === oldScenarios.size && names.every((name) => oldScenarios.has(name));
      scenarios = criterion.scenarios.filter(changedScenario);
      if (sameSet) {
        for (const scenario of scenarios) add('scenario', `${criterion.name} › ${scenario.name}`);
        continue;
      }
    }
    add('criterion', criterion.name);
    for (const scenario of scenarios) add('scenario', `${criterion.name} › ${scenario.name}`);
  }

  const oldConstraints = byName(canonical.constraints);
  for (const constraint of merged.constraints) {
    const old = oldConstraints.get(constraint.name.toLowerCase());
    if (old === undefined || !sameText(old.body, constraint.body)) add('constraint', constraint.name);
  }

  const ethical = merged.elements['Ethical Considerations']?.body ?? '';
  if (ethical.trim() && !sameText(canonical.elements['Ethical Considerations']?.body ?? '', ethical)) {
    add('ethical', 'Ethical Considerations');
  }
  return rows;
}

const key = (row: Row) => JSON.stringify([row.capability, row.kind, row.item]);

/** Rows for the intent as it is now, carrying over status and evidence already entered. */
export function mergeRows(fresh: Row[], existing: Row[]): Row[] {
  const known = new Map(existing.map((row) => [key(row), row]));
  return fresh.map((row) => {
    const previous = known.get(key(row));
    return previous ? { ...row, status: previous.status, evidence: previous.evidence } : row;
  });
}

const percent = (part: number, whole: number) => Math.round((100 * part) / whole);

export function scoreRows(rows: Row[]): Scores {
  const addressed = rows.filter((row) => row.status !== 'not addressed').length;
  const scenarios = rows.filter((row) => row.kind === 'scenario');
  const correct = scenarios.filter((row) => row.status === 'met' && row.evidence.trim() !== '');
  return {
    completeness: rows.length === 0 ? 100 : percent(addressed, rows.length),
    correctness: scenarios.length === 0 ? null : percent(correct.length, scenarios.length),
  };
}

export function formatScore(score: number | null): string {
  return score === null ? NO_SCENARIOS : String(score);
}

export function newReport(id: string, rows: Row[]): Report {
  return { id, implementation: '', rows, tail: DEFAULT_TAIL };
}

const cell = (text: string) => text.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
const uncell = (text: string) => text.trim().replace(/\\\|/g, '|');

export function renderReport(report: Report): string {
  const scores = scoreRows(report.rows);
  const lines = [
    `# Fidelity: ${report.id}`,
    '',
    `Implementation: ${report.implementation}`.trimEnd(),
    '',
    '| Capability | Kind | Item | Status | Evidence |',
    '|---|---|---|---|---|',
    ...report.rows.map(
      (r) => `| ${cell(r.capability)} | ${r.kind} | ${cell(r.item)} | ${r.status} | ${cell(r.evidence)} |`,
    ),
    '',
    '## Scores',
    '',
    `- Completeness: ${scores.completeness}`,
    `- Correctness: ${formatScore(scores.correctness)}`,
    '',
  ];
  return `${lines.join('\n')}\n${report.tail}`;
}

export function parseReport(markdown: string): Report {
  const text = markdown.replace(/\r\n/g, '\n');
  const tailAt = text.search(/^## Review\s*$/m);
  const head = tailAt === -1 ? text : text.slice(0, tailAt);
  const tail = tailAt === -1 ? DEFAULT_TAIL : text.slice(tailAt);

  const rows: Row[] = [];
  for (const line of head.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(uncell);
    if (cells.length !== 5 || cells[0] === 'Capability' || /^-+$/.test(cells[0])) continue;
    const [capability, kind, item, status, evidence] = cells;
    if (!['criterion', 'scenario', 'constraint', 'ethical'].includes(kind)) continue;
    rows.push({
      capability,
      kind: kind as RowKind,
      item,
      status: (ROW_STATUSES as readonly string[]).includes(status) ? (status as RowStatus) : 'not addressed',
      evidence,
    });
  }

  return {
    id: /^# Fidelity:\s*(.+)$/m.exec(head)?.[1].trim() ?? '',
    implementation: /^Implementation:[ \t]*(.*)$/m.exec(head)?.[1].trim() ?? '',
    rows,
    tail,
  };
}

/** Replace the "## Review" section of a report's tail, leaving later sections alone. */
export function withReviewBlock(report: Report, lines: string[]): Report {
  const rest = report.tail.replace(/^## Review[^\n]*\n/, '');
  const nextSection = rest.search(/^## /m);
  const after = nextSection === -1 ? '' : rest.slice(nextSection);
  const block = `## Review\n\n${lines.join('\n')}\n`;
  return { ...report, tail: after ? `${block}\n${after}` : block };
}
