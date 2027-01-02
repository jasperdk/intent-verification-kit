import { join } from 'node:path';
import { isMap, isScalar, isSeq, LineCounter, type Node, parseDocument } from 'yaml';
import type { Issue, Risk } from './intent/types.js';
import { approversOf, countedApprovers } from './approvers.js';
import { ownersOf } from './owners.js';
import { asText, CONFIG_PATH, readYaml, RISKS } from './project.js';

/**
 * The risk policy: the `risk:` map in `ivk/config.yaml`. For each of the three
 * classes it names the intent sections that must be present and not empty, and when a
 * person is asked to accept a verified change. A class or a field the map leaves out
 * keeps today's rule (`DEFAULT_POLICY`). The reader never throws: a value it cannot use
 * is reported (`policyIssues`, for `validate`) and the default for that field is used.
 */

export const ACCEPTANCE_RULES = ['never', 'when-unchecked', 'always'] as const;
export type AcceptanceRule = (typeof ACCEPTANCE_RULES)[number];

/** Who opens the `intent` gate at a class: a person with `ivk approve`, or the policy (configurable-gates). */
/** Who opens the `intent` gate, the strictest first (ai-approver put `approver` between the two). */
export const INTENT_GATE_RULES = ['person', 'approver', 'policy'] as const;
export type IntentGateRule = (typeof INTENT_GATE_RULES)[number];

/** The one value of `risk.<class>.request` (risk-policy-origin): the policy opens the intent gate only for a change that names a request. */
export const REQUEST_RULES = ['required'] as const;

/** Who answers an acceptance a class asks (ai-approver): a person, as without the key, or the approver. */
export const ACCEPT_BY_RULES = ['person', 'approver'] as const;
export type AcceptByRule = (typeof ACCEPT_BY_RULES)[number];
export type RequestRule = (typeof REQUEST_RULES)[number];

export interface ClassPolicy {
  /** The required sections, built-in ones spelled as the schema spells them. */
  sections: string[];
  acceptance: AcceptanceRule;
  /** Who opens the `intent` gate; absent is `person`, today's rule. */
  intent?: IntentGateRule;
  /** Whether an opener of the `intent` gate other than a person needs a request; absent is not. */
  request?: RequestRule;
  /** Who answers an acceptance the class asks; absent is `person` (ai-approver). */
  accept_by?: AcceptByRule;
}

export type RiskPolicy = Record<Risk, ClassPolicy>;

/** The six sections of an intent in the intent-driven format. */
export const BUILT_IN_SECTIONS = [
  'Intent',
  'Domain Context',
  'Outcomes',
  'Constraints',
  'Out of Scope',
  'Ethical Considerations',
] as const;

/** Today's rules: what a project without a `risk:` map gets. */
export const DEFAULT_POLICY: RiskPolicy = {
  low: { sections: ['Intent'], acceptance: 'never' },
  standard: { sections: ['Intent', 'Domain Context'], acceptance: 'never' },
  high: { sections: [...BUILT_IN_SECTIONS], acceptance: 'when-unchecked' },
};

const FIELDS = ['sections', 'acceptance', 'intent', 'request', 'accept_by'];

/** A section name as compared: whitespace runs made one space, lower case. */
export const sectionKey = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();

/** A problem with the policy: the path of the value in config.yaml and the message. */
interface PolicyProblem {
  path: Array<string | number>;
  message: string;
  /** The issue's code where it is not `risk-policy-invalid`. */
  code?: string;
}

const isPlainMap = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** A section name as given, or null when it cannot be one: text on one line, not empty, no `#`. */
function sectionName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.replace(/\s+/g, ' ').trim();
  if (name === '' || /[\r\n#]/.test(value)) return null;
  const builtIn = BUILT_IN_SECTIONS.find((s) => sectionKey(s) === sectionKey(name));
  return builtIn ?? name;
}

/** The policy in effect for a `risk:` value, and what in it cannot be used. */
function read(value: unknown): { policy: RiskPolicy; problems: PolicyProblem[] } {
  const policy: RiskPolicy = {
    low: { ...DEFAULT_POLICY.low, sections: [...DEFAULT_POLICY.low.sections] },
    standard: { ...DEFAULT_POLICY.standard, sections: [...DEFAULT_POLICY.standard.sections] },
    high: { ...DEFAULT_POLICY.high, sections: [...DEFAULT_POLICY.high.sections] },
  };
  const problems: PolicyProblem[] = [];
  if (value === undefined || value === null) return { policy, problems };
  if (!isPlainMap(value)) {
    problems.push({ path: [], message: `risk must be a map of low, standard and high, not "${asText(value)}"` });
    return { policy, problems };
  }
  for (const [name, classValue] of Object.entries(value)) {
    if (!(RISKS as readonly string[]).includes(name)) {
      problems.push({ path: [name], message: `risk: "${name}" is not a risk class: use low, standard or high` });
      continue;
    }
    const risk = name as Risk;
    if (classValue === undefined || classValue === null) continue;
    if (!isPlainMap(classValue)) {
      problems.push({
        path: [name],
        message: `risk.${name} must be a map with sections, acceptance and intent, not "${asText(classValue)}"`,
      });
      continue;
    }
    for (const [field, fieldValue] of Object.entries(classValue)) {
      const path = [name, field];
      if (!FIELDS.includes(field)) {
        problems.push({ path, message: `risk.${name}: unknown field "${field}": use sections, acceptance or intent` });
      } else if (fieldValue === undefined || fieldValue === null) {
        continue;
      } else if (field === 'intent') {
        if ((INTENT_GATE_RULES as readonly unknown[]).includes(fieldValue)) {
          policy[risk].intent = fieldValue as IntentGateRule;
        } else {
          problems.push({ path, message: `risk.${name}.intent "${asText(fieldValue)}" is not person or policy, or approver (a named approver's review)` });
        }
      } else if (field === 'accept_by') {
        if ((ACCEPT_BY_RULES as readonly unknown[]).includes(fieldValue)) {
          policy[risk].accept_by = fieldValue as AcceptByRule;
        } else {
          problems.push({ path, message: `risk.${name}.accept_by "${asText(fieldValue)}" is not person or approver` });
        }
      } else if (field === 'request') {
        if ((REQUEST_RULES as readonly unknown[]).includes(fieldValue)) {
          policy[risk].request = fieldValue as RequestRule;
        } else {
          problems.push({ path, message: `risk.${name}.request "${asText(fieldValue)}" is not required` });
        }
      } else if (field === 'acceptance') {
        if ((ACCEPTANCE_RULES as readonly unknown[]).includes(fieldValue)) {
          policy[risk].acceptance = fieldValue as AcceptanceRule;
        } else {
          problems.push({
            path,
            message: `risk.${name}.acceptance "${asText(fieldValue)}" is not never, when-unchecked or always`,
          });
        }
      } else if (!Array.isArray(fieldValue)) {
        problems.push({
          path,
          message: `risk.${name}.sections must be a list of section names, not "${asText(fieldValue)}"`,
        });
      } else {
        const sections: string[] = [];
        let usable = true;
        (fieldValue as unknown[]).forEach((entry, index) => {
          const section = sectionName(entry);
          if (section === null) {
            usable = false;
            problems.push({
              path: [...path, index],
              message: `risk.${name}.sections: "${asText(entry)}" is not a section name`,
            });
          } else if (!sections.some((s) => sectionKey(s) === sectionKey(section))) {
            sections.push(section);
          }
        });
        // One bad entry makes the list unusable: the names left could require less than today's rules.
        if (usable) policy[risk].sections = sections;
      }
    }
  }
  return { policy, problems };
}

/** The policy in effect for a `risk:` value, and the messages of what in it cannot be used. */
export function readPolicy(value: unknown): { policy: RiskPolicy; issues: string[] } {
  const { policy, problems } = read(value);
  return { policy, issues: problems.map((p) => p.message) };
}

/**
 * The `risk-policy-invalid` errors of a config text, each on the line of the value it
 * names. A config that does not parse, or is not a map, gives none: the commands report it.
 */
export function policyIssues(text: string): Issue[] {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { lineCounter });
  if (doc.errors.length > 0 || !isMap(doc.contents)) return [];
  const config = doc.toJS() as Record<string, unknown>;
  if (!('risk' in config)) return [];
  const lineOf = (node: Node | null | undefined) =>
    node?.range ? lineCounter.linePos(node.range[0]).line : undefined;

  /** The line of the deepest part of `path` (under `risk`) the document has. */
  const lineAt = (path: Array<string | number>): number | undefined => {
    let current: unknown = doc.contents;
    let line: number | undefined;
    for (const segment of ['risk', ...path]) {
      if (isMap(current)) {
        const pair = current.items.find((p) => isScalar(p.key) && asText(p.key.value) === String(segment));
        if (!pair) break;
        line = lineOf(pair.key as Node) ?? line;
        current = pair.value;
      } else if (isSeq(current) && typeof segment === 'number') {
        const item = current.items[segment] as Node | undefined;
        if (!item) break;
        line = lineOf(item) ?? line;
        current = item;
      } else break;
    }
    return line;
  };

  const { policy, problems } = read(config.risk);
  // A request counts only from a named owner: without owners no request ever counts (risk-policy-origin).
  if (!ownersOf(config).set) {
    for (const risk of RISKS) {
      if (policy[risk].request === 'required') {
        problems.push({
          path: [risk, 'request'],
          message: `risk.${risk}.request: required needs owners in ivk/config.yaml: a request counts only when a named owner marked it`,
        });
      }
    }
  }
  // A step goes to the approver only where owners and approvers are both named (ai-approver).
  const missing = [...(ownersOf(config).names.length === 0 ? ['owners'] : []), ...(countedApprovers(config).length === 0 && approversOf(config).names.length === 0 ? ['approvers'] : [])];
  if (missing.length > 0) {
    for (const risk of RISKS) {
      for (const field of ['intent', 'accept_by'] as const) {
        if (policy[risk][field] !== 'approver') continue;
        problems.push({
          path: [risk, field],
          code: 'approver-without-names',
          message: `risk.${risk}.${field}: approver needs ${missing.join(' and ')} in ivk/config.yaml: the step stays a person's until the default branch names both`,
        });
      }
    }
  }
  return problems
    .map((p): Issue => ({ level: 'error', code: p.code ?? 'risk-policy-invalid', message: p.message, line: lineAt(p.path) }))
    .sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

/** The policy of the project at `root`. A config that does not read gives today's rules. */
export function riskPolicy(root: string): RiskPolicy {
  try {
    return read(readYaml(join(root, CONFIG_PATH), 'ivk/config.yaml').risk).policy;
  } catch {
    return DEFAULT_POLICY;
  }
}

/** Whether a policy sets an intent rule at any class, `person` included: a project that opted into configurable gates. */
export function setsIntentGateRule(policy: RiskPolicy): boolean {
  return RISKS.some((risk) => policy[risk].intent !== undefined);
}

/** Who opens the `intent` gate at a risk class. */
export function intentGateRule(policy: RiskPolicy, risk: Risk): IntentGateRule {
  return policy[risk].intent ?? 'person';
}

/** Who answers an acceptance asked at a risk class (ai-approver). */
export function acceptByRule(policy: RiskPolicy, risk: Risk): AcceptByRule {
  return policy[risk].accept_by ?? 'person';
}

/** Whether a policy hands any step to the approver (ai-approver). */
export function handsToApprover(policy: RiskPolicy): boolean {
  return RISKS.some((risk) => intentGateRule(policy, risk) === 'approver' || acceptByRule(policy, risk) === 'approver');
}

/** Whether an opener of the `intent` gate other than a person needs a request at a risk class (risk-policy-origin). */
export function requiresRequest(policy: RiskPolicy, risk: Risk): boolean {
  return policy[risk].request === 'required';
}

/** Whether a policy requires a request at any class. */
export function setsRequest(policy: RiskPolicy): boolean {
  return RISKS.some((risk) => requiresRequest(policy, risk));
}

/** When a person is asked to accept a verified change at a risk class. */
export function acceptanceRule(policy: RiskPolicy, risk: Risk): AcceptanceRule {
  return policy[risk].acceptance;
}

/** The sections a policy names that are not built-in, in the order first named (low, standard, high). */
export function projectSections(policy: RiskPolicy): string[] {
  const found: string[] = [];
  for (const risk of RISKS) {
    for (const name of policy[risk].sections) {
      const builtIn = BUILT_IN_SECTIONS.some((s) => sectionKey(s) === sectionKey(name));
      if (!builtIn && !found.some((f) => sectionKey(f) === sectionKey(name))) found.push(name);
    }
  }
  return found;
}

/** The project sections a policy requires at one class, in its order. */
export function projectSectionsAt(policy: RiskPolicy, risk: Risk): string[] {
  return policy[risk].sections.filter((name) => !BUILT_IN_SECTIONS.some((s) => sectionKey(s) === sectionKey(name)));
}

/**
 * How `head` is weaker than `base`, one line per class and field: a section `base`
 * required that `head` does not, an acceptance rule lower than before
 * (`always` above `when-unchecked` above `never`), and an intent rule of `policy` where
 * `base` had `person`, and a request `base` required that `head` does not. Empty when `head`
 * is as strong or stronger.
 */
export function weakerPolicy(base: RiskPolicy, head: RiskPolicy): string[] {
  const found: string[] = [];
  for (const risk of RISKS) {
    const kept = new Set(head[risk].sections.map(sectionKey));
    for (const name of base[risk].sections) {
      if (!kept.has(sectionKey(name))) found.push(`${risk}: no longer requires "${name}"`);
    }
    const was = base[risk].acceptance;
    const now = head[risk].acceptance;
    if (ACCEPTANCE_RULES.indexOf(now) < ACCEPTANCE_RULES.indexOf(was)) found.push(`${risk}: acceptance ${was} -> ${now}`);
    const [intentWas, intentNow] = [intentGateRule(base, risk), intentGateRule(head, risk)];
    if (INTENT_GATE_RULES.indexOf(intentNow) > INTENT_GATE_RULES.indexOf(intentWas)) found.push(`${risk}: intent ${intentWas} -> ${intentNow}`);
    // A move between the approver and a request (ai-approver): each is another kind of cover, so neither way is stronger.
    else if (intentWas === 'approver' && intentNow !== 'approver' && requiresRequest(head, risk)) found.push(`${risk}: intent approver -> a request`);
    else if (intentNow === 'approver' && intentWas !== 'approver' && requiresRequest(base, risk)) found.push(`${risk}: intent a request -> approver`);
    if (acceptByRule(base, risk) === 'person' && acceptByRule(head, risk) === 'approver') found.push(`${risk}: accept_by person -> approver`);
    if (requiresRequest(base, risk) && !requiresRequest(head, risk)) found.push(`${risk}: request required -> none`);
  }
  return found;
}
