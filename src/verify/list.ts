import type { MergedCapability } from '../change/capabilities.js';
import { type Check, parseSpec } from '../intent/spec-file.js';

/** An item of a merged spec that a check serves: a scenario (with its criterion) or a constraint check entry. */
export interface ListedItem {
  capability: string;
  kind: 'scenario' | 'constraint';
  item: string;
  /** The criterion of a scenario. */
  criterion?: string;
}

/** One distinct check command and every item it serves. */
export interface ListedCheck {
  command: string;
  items: ListedItem[];
}

/**
 * The check list of a change: every distinct check command of the merged spec of each
 * capability it touches, in the order `verify` runs them, each with the items it
 * serves, in the order they appear. Reads only the specs; runs nothing.
 */
export function checkList(merged: MergedCapability[]): ListedCheck[] {
  const byCommand = new Map<string, ListedCheck>();
  for (const m of merged) {
    const spec = parseSpec(m.spec.text ?? '');
    const entries: Array<{ checks: Check[]; item: ListedItem }> = [
      ...spec.criteria.flatMap((c) =>
        c.scenarios.map((s) => ({ checks: s.checks, item: { capability: m.capability, kind: 'scenario' as const, item: s.name, criterion: c.name } })),
      ),
      ...spec.constraintChecks.map((c) => ({ checks: c.checks, item: { capability: m.capability, kind: 'constraint' as const, item: c.name } })),
    ];
    const lines = entries
      .flatMap(({ checks, item }) => checks.flatMap((check) => ('command' in check ? [{ line: check.line, command: check.command, item }] : [])))
      .sort((a, b) => a.line - b.line);
    for (const { command, item } of lines) {
      const listed = byCommand.get(command) ?? { command, items: [] };
      byCommand.set(command, listed);
      if (!listed.items.includes(item)) listed.items.push(item);
    }
  }
  return [...byCommand.values()];
}

/** The check list as text: a heading line, then each command in backticks with its items indented. */
export function renderCheckList(id: string, checks: ListedCheck[]): string {
  if (checks.length === 0) return `${id}: no checks`;
  const lines = [`${id}: ${checks.length} check${checks.length === 1 ? '' : 's'}, listed and not run`];
  for (const check of checks) {
    lines.push(`\`${check.command}\``);
    for (const i of check.items) {
      lines.push(`  ${i.capability}: ${i.kind} ${i.item}${i.criterion === undefined ? '' : ` (criterion ${i.criterion})`}`);
    }
  }
  return lines.join('\n');
}
