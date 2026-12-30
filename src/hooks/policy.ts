import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as YAML from 'yaml';
import { ownerNext } from '../hints.js';
import { PROJECT_FOLDER } from '../project.js';
import { readPolicy, type RiskPolicy, weakerPolicy } from '../risk-policy.js';

/**
 * configurable-gates: the hook refuses an edit of `config.yaml` that makes the risk policy
 * (`risk:`) weaker: a section no longer required, an acceptance asked less often, or the intent
 * approval handed to the policy where a person was asked, or a request no longer required. Only the owner weakens it; the guard's
 * rule H is the check that binds. Shell writes to `config.yaml` are refused already (rules.ts).
 */

const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

const refusal = (what: string) =>
  `Refused: ${what}. The risk policy (risk: in ${PROJECT_FOLDER}/config.yaml) decides which steps need a person, and ` +
  `only the owner weakens it: an agent never hands its own gates to the policy. ${STOP} ` +
  ownerNext(`the owner changes risk: in ${PROJECT_FOLDER}/config.yaml`);

/** The policy a config text gives, or null when the text does not parse. */
function policyOf(text: string | null): RiskPolicy | null {
  if (text === null) return readPolicy(undefined).policy;
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length > 0) return null;
    const data = YAML.isMap(doc.contents) ? (doc.toJS() as Record<string, unknown>) : {};
    return readPolicy(data.risk).policy;
  } catch {
    return null;
  }
}

/** A line of `weakerPolicy` with its key spelled as in config.yaml: `risk.high.intent: person -> policy`. */
const keyed = (line: string) => line.replace(/^(low|standard|high): (intent|acceptance|request|accept_by) (\S+) -> (.+)$/, 'risk.$1.$2: $3 -> $4');

/** The refusal for an edit that leaves `path` with `after`, or null. `after` undefined: it cannot be told. */
export function checkPolicy(root: string, path: string, after: string | null | undefined): string | null {
  if (after === undefined) return refusal(`it cannot be told what this edit leaves in ${path}`);
  const abs = join(root, path);
  const before = policyOf(existsSync(abs) ? readFileSync(abs, 'utf8') : null);
  const next = policyOf(after);
  if (next === null) return refusal(`this edit leaves ${path} as YAML that does not parse, so its risk policy cannot be read`);
  // A config that does not parse now gives no policy to weaken: the edit that repairs it passes.
  if (before === null) return null;
  const weaker = weakerPolicy(before, next);
  return weaker.length === 0 ? null : refusal(`this edit of ${path} makes the risk policy weaker: ${weaker.map(keyed).join('; ')}`);
}
