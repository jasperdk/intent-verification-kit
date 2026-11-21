import { sameText } from './fidelity/report.js';
import type { IntentDoc } from './intent/types.js';

/** `+` added, `~` modified, `-` removed, `''` unchanged. */
export type Marker = '+' | '~' | '-' | '';

export interface OutlineItem {
  marker: Marker;
  kind: 'criterion' | 'constraint';
  name: string;
  scenarios: Array<{ marker: Marker; name: string }>;
}

interface Named {
  name: string;
  body: string;
}

function marked(doc: IntentDoc, marker: Marker): OutlineItem[] {
  return [
    ...doc.criteria.map((c) => ({
      marker,
      kind: 'criterion' as const,
      name: c.name,
      scenarios: c.scenarios.map((s) => ({ marker, name: s.name })),
    })),
    ...doc.constraints.map((c) => ({ marker, kind: 'constraint' as const, name: c.name, scenarios: [] })),
  ];
}

/**
 * Criteria with the scenarios they sit under, then constraints, in file order, all
 * unmarked. Scenarios the parser could not place under a criterion are not listed.
 */
export function outline(doc: IntentDoc): OutlineItem[] {
  return marked(doc, '');
}

const byName = <T extends Named>(items: readonly T[]) =>
  new Map(items.map((item) => [item.name.toLowerCase(), item]));

const missingFrom = <T extends Named>(items: readonly T[], present: readonly Named[]) => {
  const names = new Set(present.map((p) => p.name.toLowerCase()));
  return items.filter((item) => !names.has(item.name.toLowerCase()));
};

/** `+` when new, `~` when its text differs, `''` otherwise. */
function markerOf(before: Named | undefined, after: Named): Marker {
  if (before === undefined) return '+';
  return sameText(before.body, after.body) ? '' : '~';
}

/**
 * The merged intent's outline, marked against the canonical intent: the same matching
 * as the fidelity report's changed rows. Removed items are listed after the merged
 * items of their kind; removed scenarios after the criterion's merged scenarios.
 * Without a canonical intent, every item is added.
 */
export function changeOutline(canonical: IntentDoc | null, merged: IntentDoc): OutlineItem[] {
  if (canonical === null) return marked(merged, '+');

  const oldCriteria = byName(canonical.criteria);
  const criteria: OutlineItem[] = merged.criteria.map((criterion) => {
    const before = oldCriteria.get(criterion.name.toLowerCase());
    if (before === undefined) {
      return {
        marker: '+',
        kind: 'criterion',
        name: criterion.name,
        scenarios: criterion.scenarios.map((s) => ({ marker: '+' as Marker, name: s.name })),
      };
    }
    const oldScenarios = byName(before.scenarios);
    const scenarios = [
      ...criterion.scenarios.map((s) => ({ marker: markerOf(oldScenarios.get(s.name.toLowerCase()), s), name: s.name })),
      ...missingFrom(before.scenarios, criterion.scenarios).map((s) => ({ marker: '-' as Marker, name: s.name })),
    ];
    const changed = !sameText(before.body, criterion.body) || scenarios.some((s) => s.marker !== '');
    return { marker: changed ? '~' : '', kind: 'criterion', name: criterion.name, scenarios };
  });
  for (const removed of missingFrom(canonical.criteria, merged.criteria)) {
    criteria.push({
      marker: '-',
      kind: 'criterion',
      name: removed.name,
      scenarios: removed.scenarios.map((s) => ({ marker: '-', name: s.name })),
    });
  }

  const oldConstraints = byName(canonical.constraints);
  const constraints: OutlineItem[] = [
    ...merged.constraints.map((c) => ({
      marker: markerOf(oldConstraints.get(c.name.toLowerCase()), c),
      kind: 'constraint' as const,
      name: c.name,
      scenarios: [],
    })),
    ...missingFrom(canonical.constraints, merged.constraints).map((c) => ({
      marker: '-' as Marker,
      kind: 'constraint' as const,
      name: c.name,
      scenarios: [],
    })),
  ];
  return [...criteria, ...constraints];
}
