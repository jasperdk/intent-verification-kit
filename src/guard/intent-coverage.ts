import { agentNext, ownerNext } from '../hints.js';
import { intentRuleIn, weakerRule } from '../intent-rule.js';
import { PROJECT_FOLDER } from '../project.js';
import { pathsIn } from './doubles.js';
import { fingerprint } from './fingerprint.js';
import { inZone } from './zones.js';

const CONFIG = `${PROJECT_FOLDER}/config.yaml`;

export interface CoverageOptions {
  base: string;
  head: string;
  /** The tip of the base branch, when it is not `base`. */
  tip?: string;
  /** What git tracks on each side, by path: mode and object. */
  tracked?: { base: Map<string, string>; head: Map<string, string> };
  /** Whether a covering change backs the pull request: asked only when a covered path changed. */
  covered: () => boolean;
}

/**
 * The guard's coverage findings (risk-zones, intent-coverage), as text; each is one the
 * owner's label alone waives.
 *   P. With `require_intent: true` on the base, the tip or the head, each file outside
 *      `ivk/` that the pull request adds, changes or removes, and that the exempt patterns
 *      of all three sides do not exempt, needs a covering change: a change with an open
 *      `intent` gate that the pull request works on or archives, at any risk.
 *   Q. The rule is switched off or its exemptions widened (`weakerRule`), against the base,
 *      and against the tip too when the pull request changed the keys.
 * The candidates are the paths git tracks on either side when they are given, so untracked
 * build output is never one; otherwise the two folders are walked.
 */
export function coverageFindings({ base, head, tip, tracked, covered }: CoverageOptions): string[] {
  const found: string[] = [];
  const rules = [intentRuleIn(base), intentRuleIn(head), ...(tip === undefined ? [] : [intentRuleIn(tip)])];
  const [baseRule, headRule, tipRule] = rules;

  if (rules.some((rule) => rule.on)) {
    const candidates =
      tracked === undefined ? [...pathsIn(base), ...pathsIn(head)] : [...tracked.base.keys(), ...tracked.head.keys()];
    const exempt = (path: string) => rules.every((rule) => inZone(rule.exempt, path) !== undefined);
    const differs = (path: string) =>
      fingerprint(base, path) !== fingerprint(head, path) || (tracked !== undefined && tracked.base.get(path) !== tracked.head.get(path));
    const paths = [...new Set(candidates)]
      .filter((path) => path !== PROJECT_FOLDER && !path.startsWith(`${PROJECT_FOLDER}/`) && !exempt(path) && differs(path))
      .sort();
    if (paths.length > 0 && !covered()) {
      for (const path of paths) {
        found.push(
          `${path}: outside ivk/ and not exempt, and no change with an open intent gate covers this pull request ` +
            `(require_intent in ${CONFIG}). Do this work in a change with "flow: 2" whose intent is approved, and change ` +
            'a file in its folder in this pull request. ' +
            `${agentNext(`take the change to ${path} out of the pull request (git checkout <base> -- ${path}), or do it in such a change`)} ` +
            ownerNext('approve the intent of the change for this work'),
        );
      }
    }
  }

  const changedKeys = JSON.stringify(headRule) !== JSON.stringify(baseRule);
  const weaker = [
    ...new Set([...weakerRule(baseRule, headRule), ...(tipRule !== undefined && changedKeys ? weakerRule(tipRule, headRule) : [])]),
  ];
  if (weaker.length > 0) {
    found.push(
      `${CONFIG}: the coverage rule is weaker: ${weaker.join('; ')}. ` +
        'The coverage rule (require_intent and intent_exempt in config.yaml) is switched off, or its exemptions added ' +
        'or widened, only by the owner, with the label "owner-step". ' +
        `${agentNext(`take the change to ${CONFIG} out of the pull request (git checkout <base> -- ${CONFIG}): the owner weakens the coverage rule`)} ` +
        ownerNext("when this pull request holds the owner's own record, the owner adds the label owner-step"),
    );
  }
  return found;
}
