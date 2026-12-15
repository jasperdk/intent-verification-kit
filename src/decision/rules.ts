import type { Change } from '../change/load.js';
import { changeRuleSets, type RuleSetText, rulesOf } from '../rules/scope.js';
import { nameKey } from './design.js';
import { isCurrent } from './record.js';
import { type PublishedDecision, publishedDecisions } from './records.js';

/**
 * A decision's `Rule:` (decision-records): a rule, a constraint of a rule set
 * (inherited-rules), named by its name alone; a rule name is unique across rule sets.
 */
export interface RuleRef {
  name: string;
  set: string;
}

/** The rule a name gives among rule sets, or null. */
export function findRule(name: string, sets: RuleSetText[]): RuleRef | null {
  for (const set of sets) {
    const rule = rulesOf(set).find((r) => nameKey(r.name) === nameKey(name));
    if (rule) return { name: rule.name, set: rule.set };
  }
  return null;
}

/** The rule a decision of a change names: of a rule set the change adds or alters, else of a canonical one. */
export const changeRule = (change: Change, name: string, sets: RuleSetText[] = changeRuleSets(change)) => findRule(name, sets);

/** The `Rule:` line's value in a record: `<name> (<rule set>)`. */
export const ruleLine = (rule: RuleRef) => `${rule.name} (${rule.set})`;

/** The rule a record's `Rule:` value names: the name before ` (<rule set>)`. */
const ruleNameOf = (value: string) => value.replace(/ \([^)]*\)$/, '');

/** The current decisions that give the reason for a rule of a rule set. */
export function reasonsFor(root: string, set: string, rule: string, all: PublishedDecision[] = publishedDecisions(root)): PublishedDecision[] {
  return all.filter((p) => isCurrent(p.record) && p.record.rule !== null && nameKey(ruleNameOf(p.record.rule)) === nameKey(rule) && p.record.rule.endsWith(`(${set})`));
}
