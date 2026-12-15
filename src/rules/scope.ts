import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { type MergedCapability, mergedCapabilities, touchedCapabilities } from '../change/capabilities.js';
import { type Change, placeOf, readIfExists } from '../change/load.js';
import { contextNames, contextOf } from '../context/layout.js';
import { parseIntentFile } from '../intent/intent-file.js';
import { type Check, parseSpec } from '../intent/spec-file.js';
import { EVERYWHERE_LINE, isRuleSetName, PROJECT_RULES, ruleSetContext, ruleSetDir, ruleSetName, ruleSets } from './sets.js';

/**
 * Which rules apply to what (inherited-rules). A rule is in scope for a capability when
 * it is a project rule, a rule of the capability's context, or a rule of another
 * context that applies to every context. Pure over the texts given, apart from the
 * readers at the end.
 */

/** A rule set's intent and spec as read: canonical, or as a change leaves them. */
export interface RuleSetText {
  set: string;
  intent: string | null;
  spec: string | null;
}

export interface Rule {
  /** The rule set it comes from. */
  set: string;
  name: string;
  /** The constraint's text. */
  body: string;
  /** A line of its text is `Applies to: every context`. */
  everywhere: boolean;
  /** Its checks in the rule set's spec; none when the spec has no entry for it. */
  checks: Check[];
}

const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();

/** Whether a rule's text says it applies to every context. */
export const appliesEverywhere = (body: string) => body.split(/\r?\n/).some((line) => line.trim() === EVERYWHERE_LINE);

/** The rules of one rule set, in the order of its intent. */
export function rulesOf(text: RuleSetText): Rule[] {
  if (text.intent === null) return [];
  const checks = new Map(parseSpec(text.spec ?? '').constraintChecks.map((entry) => [key(entry.name), entry.checks]));
  return parseIntentFile(text.intent).constraints.map((constraint) => ({
    set: text.set,
    name: constraint.name,
    body: constraint.body.trim(),
    everywhere: appliesEverywhere(constraint.body),
    checks: checks.get(key(constraint.name)) ?? [],
  }));
}

/** Whether a rule is in scope for a capability in `context` (`null`: the flat layout). */
export function inScope(rule: Rule, context: string | null): boolean {
  const of = ruleSetContext(rule.set);
  return of === null || of === context || rule.everywhere;
}

/** The order of rule sets: the project's first, then by context name. */
const setOrder = (a: string, b: string) => (a === PROJECT_RULES ? -1 : b === PROJECT_RULES ? 1 : a < b ? -1 : a > b ? 1 : 0);

/** The rules in scope for any of `contexts`, each once, in rule-set order and then in the order of its rule set. */
export function rulesFor(contexts: Array<string | null>, sets: RuleSetText[]): Rule[] {
  return [...sets]
    .sort((a, b) => setOrder(a.set, b.set))
    .flatMap(rulesOf)
    .filter((rule) => contexts.some((context) => inScope(rule, context)));
}

/** The canonical rule sets of a project, as they are on disk. */
export function projectRuleSets(root: string): RuleSetText[] {
  return ruleSets(root).map((set) => {
    const dir = ruleSetDir(root, set)!;
    return { set, intent: readIfExists(join(dir, 'intent.md')), spec: readIfExists(join(dir, 'spec.md')) };
  });
}

/** The rule sets as a change leaves them: the canonical ones, with those the change creates or alters merged. */
export function changeRuleSets(change: Change, merged: MergedCapability[] = mergedCapabilities(change)): RuleSetText[] {
  const sets = new Map(projectRuleSets(change.root).map((text) => [text.set, text]));
  for (const m of merged) {
    if (!isRuleSetName(m.capability) || m.intent.text === null) continue;
    sets.set(m.capability, { set: m.capability, intent: m.intent.text, spec: m.spec.text });
  }
  return [...sets.values()].sort((a, b) => setOrder(a.set, b.set));
}

/** The context a capability will live in once the change is archived: its `place:`, else where it lives now. */
export function contextAfter(change: Change, capability: string): string | null {
  const place = placeOf(change);
  return Object.hasOwn(place, capability) ? place[capability] : contextOf(change.root, capability);
}

/** What a change inherits: the rule sets with a rule in scope, and the rules, each once. */
export interface Inherited {
  sets: string[];
  rules: Rule[];
  /** Each rule set in scope: the sha256 of its intent and spec as read. */
  hashes: Record<string, string>;
}

/**
 * The rules in scope for the capabilities a change touches (rule sets excluded): read
 * with each capability's context after the change and the rule sets as the change leaves them.
 */
export function changeRules(change: Change, merged: MergedCapability[] = mergedCapabilities(change)): Inherited {
  const touched = touchedCapabilities(change).filter((capability) => !isRuleSetName(capability));
  const sets = changeRuleSets(change, merged);
  const rules = touched.length === 0 ? [] : rulesFor([...new Set(touched.map((capability) => contextAfter(change, capability)))], sets);
  const names = [...new Set(rules.map((rule) => rule.set))];
  const hashes: Record<string, string> = {};
  for (const text of sets.filter((s) => names.includes(s.set))) {
    hashes[text.set] = createHash('sha256').update(JSON.stringify([text.intent, text.spec])).digest('hex');
  }
  return { sets: names, rules, hashes };
}

/** The rules in scope for one canonical capability, as the rule sets are on disk. */
export function capabilityRules(root: string, capability: string, sets: RuleSetText[] = projectRuleSets(root)): Rule[] {
  if (isRuleSetName(capability)) return [];
  return rulesFor([contextOf(root, capability)], sets);
}

/** The rule-set names a project could have: the project's and one per context. */
export const possibleRuleSets = (root: string) => [null, ...contextNames(root)].map(ruleSetName);
