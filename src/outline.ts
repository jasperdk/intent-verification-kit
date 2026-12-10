import { sameText } from './fidelity/report.js';
import type { IntentFile } from './intent/intent-file.js';
import { servedNames } from './intent/serves.js';
import type { SpecFile } from './intent/spec-file.js';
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

/** An item of an intent-driven capability: from its intent, or a criterion of its spec. */
export interface IntentOutlineItem {
  marker: Marker;
  kind: 'outcome' | 'constraint' | 'criterion';
  name: string;
  /** What a criterion serves; empty for outcomes and constraints. */
  serves: string[];
  /** A criterion's scenarios; empty for outcomes and constraints. */
  scenarios: Array<{ marker: Marker; name: string }>;
}

/** An intent-driven capability's intent and spec, either of which may be missing. */
export interface IntentAndSpec {
  intent: IntentFile | null;
  spec: SpecFile | null;
}

interface Entry {
  kind: IntentOutlineItem['kind'];
  name: string;
  body: string;
  serves: string[];
  scenarios: Named[];
}

const intentEntries = (intent: IntentFile | null): Entry[] =>
  intent === null
    ? []
    : [
        ...intent.outcomes.map((o) => ({ kind: 'outcome' as const, name: o.name, body: o.body, serves: [], scenarios: [] })),
        ...intent.constraints.map((c) => ({
          kind: 'constraint' as const,
          name: c.name,
          body: c.body,
          serves: [],
          scenarios: [],
        })),
      ];

/** The criteria of a spec, each `Serves:` line read against the intent's names. */
function specEntries(spec: SpecFile | null, intent: IntentFile | null): Entry[] {
  const names = intent === null ? [] : [...intent.outcomes, ...intent.constraints].map((item) => item.name);
  return (spec?.criteria ?? []).map((c) => ({
    kind: 'criterion' as const,
    name: c.name,
    body: c.body,
    serves: servedNames(c.servesText, names),
    scenarios: c.scenarios,
  }));
}

function entries({ intent, spec }: IntentAndSpec): Entry[] {
  return [...intentEntries(intent), ...specEntries(spec, intent)];
}

const KINDS: Array<IntentOutlineItem['kind']> = ['outcome', 'constraint', 'criterion'];

/**
 * Outcomes and constraints of the intent, then the criteria of the spec with what they
 * serve and their scenarios, in file order, all unmarked.
 */
export function intentOutline(intent: IntentFile | null, spec: SpecFile | null): IntentOutlineItem[] {
  return entries({ intent, spec }).map((e) => ({
    marker: '',
    kind: e.kind,
    name: e.name,
    serves: e.serves,
    scenarios: e.scenarios.map((s) => ({ marker: '' as Marker, name: s.name })),
  }));
}

/**
 * The merged intent and spec marked against the canonical ones: `+` added, `~` its text
 * (a criterion's includes its `Serves:` line) or a scenario changed, `-` removed. Removed
 * items follow the merged items of their kind; removed scenarios follow a criterion's
 * merged scenarios.
 */
export function intentChangeOutline(before: IntentAndSpec, after: IntentAndSpec): IntentOutlineItem[] {
  const old = entries(before);
  const merged = entries(after);
  return KINDS.flatMap((kind) => {
    const was = old.filter((e) => e.kind === kind);
    const now = merged.filter((e) => e.kind === kind);
    const previous = byName(was);
    const items = now.map((entry): IntentOutlineItem => {
      const prior = previous.get(entry.name.toLowerCase());
      if (prior === undefined) {
        return {
          marker: '+',
          kind,
          name: entry.name,
          serves: entry.serves,
          scenarios: entry.scenarios.map((s) => ({ marker: '+' as Marker, name: s.name })),
        };
      }
      const oldScenarios = byName(prior.scenarios);
      const scenarios = [
        ...entry.scenarios.map((s) => ({ marker: markerOf(oldScenarios.get(s.name.toLowerCase()), s), name: s.name })),
        ...missingFrom(prior.scenarios, entry.scenarios).map((s) => ({ marker: '-' as Marker, name: s.name })),
      ];
      const changed = !sameText(prior.body, entry.body) || scenarios.some((s) => s.marker !== '');
      return { marker: changed ? '~' : '', kind, name: entry.name, serves: entry.serves, scenarios };
    });
    const removed = missingFrom(was, now).map(
      (entry): IntentOutlineItem => ({
        marker: '-',
        kind,
        name: entry.name,
        serves: entry.serves,
        scenarios: entry.scenarios.map((s) => ({ marker: '-' as Marker, name: s.name })),
      }),
    );
    return [...items, ...removed];
  });
}
