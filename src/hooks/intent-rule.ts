import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as YAML from 'yaml';
import { ownerNext } from '../hints.js';
import { type IntentRule, intentRuleOf, weakerRule } from '../intent-rule.js';

const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

const refusal = (what: string) =>
  `Refused: ${what}. The coverage rule (require_intent and intent_exempt in config.yaml) needs a change with an ` +
  'approved intent behind work outside the project folder, and agents never switch it off or add or widen an ' +
  `exemption: only the owner does, with the label "owner-step". ${STOP} ` +
  ownerNext('the owner switches the coverage rule off, or adds or widens an exemption under intent_exempt');

/** The coverage rule of config.yaml text; no file is the rule off, and null is text that does not parse. */
function ruleOf(text: string | null): IntentRule | null {
  if (text === null) return intentRuleOf({});
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length > 0) return null;
    return intentRuleOf(YAML.isMap(doc.contents) ? (doc.toJS() as Record<string, unknown>) : {});
  } catch {
    return null;
  }
}

/**
 * The refusal for an edit of config.yaml at `path` that leaves the coverage rule weaker
 * than the file as it is (risk-zones, intent-coverage), or null. `after` is the text the
 * edit leaves: null when the file is removed, undefined when it cannot be told.
 */
export function checkIntentRule(root: string, path: string, after: string | null | undefined): string | null {
  if (after === undefined) return refusal(`it cannot be told what this edit leaves in ${path}`);
  const abs = join(root, path);
  const before = ruleOf(existsSync(abs) ? readFileSync(abs, 'utf8') : null) ?? intentRuleOf({});
  const next = ruleOf(after);
  if (next === null) return refusal(`this edit leaves ${path} as YAML that does not parse, so the coverage rule cannot be read`);
  const weaker = weakerRule(before, next);
  return weaker.length === 0 ? null : refusal(`this edit of ${path} makes the coverage rule weaker: ${weaker.join('; ')}`);
}
