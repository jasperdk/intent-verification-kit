import { join } from 'node:path';
import { covers, patternProblem } from './guard/zones.js';
import { asText, CONFIG_PATH, readYaml } from './project.js';

/**
 * The coverage rule (risk-zones): `require_intent` and `intent_exempt` in
 * `ivk/config.yaml`. With `require_intent: true` the guard reports each file outside
 * `ivk/` and the exempt paths that a pull request changes without a change whose intent
 * gate is open behind it, at any risk. `intent_exempt` lists path patterns in the syntax
 * of `force_high`. The reader never throws: a value it cannot use is an issue, which
 * `validate` reports, and reads as the rule off, or the entry left out.
 */
export interface IntentRule {
  /** Whether `require_intent` is `true`. */
  on: boolean;
  /** The valid exempt patterns, in the order they are listed. */
  exempt: string[];
  /** One message per value that is not `true` or `false`, or not a list of valid patterns. */
  issues: string[];
}

/** The coverage rule of a parsed config. Absent keys are the rule off with nothing exempt. */
export function intentRuleOf(config: Record<string, unknown>): IntentRule {
  const issues: string[] = [];
  const value = config.require_intent;
  if ('require_intent' in config && typeof value !== 'boolean') {
    issues.push(`require_intent must be true or false, not "${asText(value)}"`);
  }
  const exempt: string[] = [];
  const list = config.intent_exempt;
  if (Array.isArray(list)) {
    for (const entry of list as unknown[]) {
      const problem = patternProblem(entry);
      if (problem) issues.push(`intent_exempt: ${problem}`);
      else exempt.push(entry as string);
    }
  } else if (list !== undefined && list !== null) {
    issues.push(`intent_exempt must be a list of path patterns, not "${asText(list)}"`);
  }
  return { on: value === true, exempt, issues };
}

/** The coverage rule of the project at `root`. A config that does not read is the rule off, and says why. */
export function intentRuleIn(root: string): IntentRule {
  try {
    return intentRuleOf(readYaml(join(root, CONFIG_PATH), 'ivk/config.yaml'));
  } catch (cause) {
    return { on: false, exempt: [], issues: [cause instanceof Error ? cause.message : String(cause)] };
  }
}

/**
 * The ways `after` is weaker than `before`: the rule was on and is not, and each exempt
 * pattern of `after` that no exempt pattern of `before` covers (added or widened), also
 * while the rule is off. Empty when it is as strict or stricter.
 */
export function weakerRule(before: IntentRule, after: IntentRule): string[] {
  const found: string[] = [];
  if (before.on && !after.on) found.push('require_intent is no longer true');
  for (const pattern of after.exempt) {
    if (!before.exempt.some((kept) => covers(kept, pattern))) found.push(`intent_exempt adds or widens "${pattern}"`);
  }
  return found;
}
