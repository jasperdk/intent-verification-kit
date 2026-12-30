import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { defaultBranch } from '../archive/default-branch.js';
import { covers, zonesOf } from '../guard/zones.js';
import { parseIntentFile, validateIntentFile } from '../intent/intent-file.js';
import type { Risk } from '../intent/types.js';
import { CONFIG_PATH, defaultRiskOf, higherRisk, RISKS } from '../project.js';
import {
  acceptByRule,
  INTENT_GATE_RULES,
  ACCEPTANCE_RULES,
  type AcceptanceRule,
  DEFAULT_POLICY,
  intentGateRule,
  readPolicy,
  requiresRequest,
  type RiskPolicy,
  riskPolicy,
  weakerPolicy,
} from '../risk-policy.js';
import { effectiveRisk, mergedCapabilities } from './capabilities.js';
import { git } from './history.js';
import { otherHolders, requestOf, requestProblem } from './request.js';
import type { Change } from './load.js';

/**
 * configurable-gates: which person steps a change's risk policy takes over, read from a
 * source an agent cannot change. Everything here only reads.
 *
 * The policy a gate follows is the default branch's (`origin/HEAD`, read from git, never the
 * working tree), or that of the project folders `Change.policyFrom` names (the guard names the
 * base branch's checkout and its tip; the stricter wins), or, without either, the checkout's
 * own. Only the `intent` and `acceptance` rules are read this way: the required sections are
 * what `validate` checks in the checkout.
 */

/** One gate the policy opened instead of a person, as `change.yaml` and the ledger line record it. */
export interface PolicyRecord {
  step: 'intent' | 'accept';
  /** `risk.<class>.intent` or `risk.<class>.acceptance`. */
  key: string;
  value: string;
  /** The commit of the default branch the setting was read from; null when it was not read from git. */
  commit: string | null;
  /** The request the change names, where the class required one (risk-policy-origin); absent elsewhere. */
  request?: number;
}

/** The policy gates follow, and where it was read. */
export interface GatePolicy {
  policy: RiskPolicy;
  /** The default branch's commit, or null for a checkout or the guard's folders. */
  commit: string | null;
  /** The config texts it was read from, null for one that is missing: compared with the checkout's. */
  configs: Array<string | null>;
  /**
   * `default_risk` read from the same source (policy-gate-gaps): the highest of the guard's
   * folders, the default branch's or the checkout's; null when one does not read.
   */
  defaultRisk: Risk | null;
}

const parseConfig = (text: string | null): Record<string, unknown> => {
  if (text === null) return {};
  try {
    const data: unknown = parseYaml(text);
    return data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const policyOfText = (text: string | null): RiskPolicy => readPolicy(parseConfig(text).risk).policy;

const readText = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/** The highest `default_risk` of config texts (a missing one reads `standard`), or null when one does not read. */
function defaultRiskOfTexts(texts: Array<string | null>): Risk | null {
  let out: Risk | null = null;
  for (const text of texts) {
    try {
      const risk = defaultRiskOf(parseConfig(text));
      out = out === null ? risk : higherRisk(out, risk);
    } catch {
      return null;
    }
  }
  return out ?? 'standard';
}

/** The stricter of policies for the gates: a step goes to the policy only when every one gives it. */
function stricter(policies: RiskPolicy[]): RiskPolicy {
  const out = structuredClone(policies[0] ?? DEFAULT_POLICY);
  for (const risk of RISKS) {
    for (const policy of policies.slice(1)) {
      // The stricter intent rule by rank: a person before the approver before the policy (ai-approver).
      const [mine, theirs] = [intentGateRule(out, risk), intentGateRule(policy, risk)];
      if (INTENT_GATE_RULES.indexOf(theirs) < INTENT_GATE_RULES.indexOf(mine)) out[risk].intent = theirs;
      if (acceptByRule(policy, risk) === 'person') delete out[risk].accept_by;
      if (requiresRequest(policy, risk)) out[risk].request = 'required';
      const rank = (rule: AcceptanceRule) => ACCEPTANCE_RULES.indexOf(rule);
      if (rank(policy[risk].acceptance) > rank(out[risk].acceptance)) out[risk].acceptance = policy[risk].acceptance;
    }
  }
  return out;
}

/** Where the gates of a change read their policy (see the file comment). */
export function gatePolicy(change: Pick<Change, 'root' | 'policyFrom'>): GatePolicy {
  if (change.policyFrom !== undefined && change.policyFrom.length > 0) {
    const configs = change.policyFrom.map((project) => readText(join(project, CONFIG_PATH)));
    return { policy: stricter(configs.map(policyOfText)), commit: null, configs, defaultRisk: defaultRiskOfTexts(configs) };
  }
  const ref = defaultBranch(change.root);
  if (ref !== null) {
    const commit = git(change.root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])?.trim() ?? null;
    const text = git(change.root, ['show', `${ref}:./${CONFIG_PATH}`]);
    return { policy: policyOfText(text), commit, configs: [text], defaultRisk: defaultRiskOfTexts([text]) };
  }
  return { policy: riskPolicy(change.root), commit: null, configs: [], defaultRisk: defaultRiskOfTexts([readText(join(change.root, CONFIG_PATH))]) };
}

/** `default_risk` of the policy source the gates of a change at `root` read, or null when it does not read. */
export function sourceDefaultRisk(change: Pick<Change, 'root' | 'policyFrom'>): Risk | null {
  return gatePolicy(change).defaultRisk;
}

/**
 * A change whose `risk` is read again from its policy source, where it declares none: for a change
 * given `policyFrom` after it was loaded (the guard names the base branch), so the head's own
 * `default_risk` sets no class (policy-gate-gaps).
 */
export function withSourceRisk<T extends Change>(change: T): T {
  if (change.riskDeclared !== false) return change;
  const risk = sourceDefaultRisk(change);
  return risk === null ? change : { ...change, risk };
}

/**
 * The class the intent rule is read at: the highest of the change's risk, `default_risk` and
 * every stored risk it touches. `default_risk` is the policy source's, as the rules are
 * (policy-gate-gaps): a branch's own config moves no gate.
 */
export function governingClass(change: Change, risk: Risk = effectiveRisk(change), source: GatePolicy = gatePolicy(change)): Risk {
  // An unreadable default risk is `validate`'s to report, and `personNeeded` keeps the gate closed; the change's own classes still count.
  return higherRisk(risk, source.defaultRisk ?? 'standard');
}

/** How the checkout's config weakens the policy source's: its risk policy, its zones or its default risk; `[]` when it does not. */
export function checkoutWeakens(change: Pick<Change, 'root' | 'checkoutConfigFrom'>, source: GatePolicy): string[] {
  if (source.configs.length === 0) return [];
  const mine = readText(join(change.checkoutConfigFrom ?? change.root, CONFIG_PATH));
  const found = new Set<string>();
  for (const text of source.configs) {
    if (text === mine) continue;
    for (const line of weakerPolicy(policyOfText(text), policyOfText(mine))) found.add(`the risk policy: ${line}`);
    const theirs = parseConfig(text);
    const ours = parseConfig(mine);
    const kept = zonesOf(ours.force_high).patterns;
    for (const zone of zonesOf(theirs.force_high).patterns) {
      if (!kept.some((k) => covers(k, zone))) found.add(`the zone "${zone}"`);
    }
    try {
      if (RISKS.indexOf(defaultRiskOf(ours)) < RISKS.indexOf(defaultRiskOf(theirs))) found.add('default_risk');
    } catch {
      found.add('default_risk');
    }
  }
  return [...found];
}

/** Why a change needs a person whatever its policy, or null. */
export function personNeeded(change: Change, source: GatePolicy): string | null {
  if ((change.riskStatements ?? []).length > 0 || change.riskStatementsValue !== undefined) {
    return 'a risk statement is approved by a person, whatever the risk policy';
  }
  const defaultRisk = source.defaultRisk;
  if (defaultRisk === null) return 'default_risk cannot be read';
  if (RISKS.indexOf(change.risk) < RISKS.indexOf(defaultRisk)) {
    return `its risk "${change.risk}" is below default_risk "${defaultRisk}", which a person approves`;
  }
  const weakens = checkoutWeakens(change, source);
  if (weakens.length > 0) {
    return `this checkout's ivk/config.yaml weakens ${weakens.join(', ')} against the default branch, which only the owner merges`;
  }
  return null;
}

/** The first error of the change's own intents, merged, or null when they validate. */
export function intentError(change: Change, risk: Risk): string | null {
  const sections = riskPolicy(change.root);
  for (const merged of mergedCapabilities(change)) {
    if (merged.intent.source !== 'file' && merged.intent.source !== 'delta') continue;
    const issue =
      merged.intent.issues.find((i) => i.level === 'error') ??
      (merged.intent.text === null
        ? undefined
        : validateIntentFile(parseIntentFile(merged.intent.text, sections), risk, { policy: sections }).find((i) => i.level === 'error'));
    if (merged.intent.text === null && issue === undefined) return `${merged.capability}: the intent cannot be read`;
    if (issue !== undefined) return `${merged.capability}: ${issue.message}`;
  }
  return null;
}

/** The intent gate as the policy decides it: null when the rule at the governing class is `person`. */
export type PolicyIntent = { open: true; record: PolicyRecord } | { open: false; reason: string } | null;

/** Whether the policy opens a change's `intent` gate (no person's approval is looked at here). */
export function policyIntent(change: Change, risk?: Risk): PolicyIntent {
  const source = gatePolicy(change);
  const governing = governingClass(change, risk, source);
  if (intentGateRule(source.policy, governing) !== 'policy') return null;
  const key = `risk.${governing}.intent`;
  const person = personNeeded(change, source);
  if (person !== null) return { open: false, reason: `not opened by policy ${key}: ${person}` };
  const error = intentError(change, governing);
  if (error !== null) return { open: false, reason: `not opened by policy ${key} until the intent validates: ${error}` };
  const record: PolicyRecord = { step: 'intent', key, value: 'policy', commit: source.commit };
  if (!requiresRequest(source.policy, governing)) return { open: true, record };
  const request = requestNamed(change);
  if (typeof request === 'string') return { open: false, reason: `not opened by policy ${key}: risk.${governing}.request is required and ${request}` };
  return { open: true, record: { ...record, request } };
}

/** The request of a change where one is required, or why it has none that can count. */
function requestNamed(change: Change): number | string {
  let value: unknown;
  try {
    value = (change.doc.toJS() as Record<string, unknown> | null)?.request;
  } catch {
    value = undefined;
  }
  if (value === undefined || value === null) return 'change.yaml names no request';
  const problem = requestProblem(value);
  const request = requestOf(value);
  if (problem !== null || request === null) return `change.yaml's ${problem ?? 'request is not an issue number'}`;
  const others = otherHolders([change.root], change.id, request);
  if (others.length > 0) return `request #${request} is named by ${others.join(', ')} already: a request serves one change`;
  return request;
}

/** The words a gate opened by a record shows: `by policy risk.high.intent: policy at <commit>`. */
export function policyNote(record: PolicyRecord): string {
  const request = record.request === undefined ? '' : `, request #${record.request}, which the guard checks`;
  return `by policy ${record.key}: ${record.value}${record.commit === null ? '' : ` at ${record.commit.slice(0, 12)}`}${request}`;
}

const RECORD_FIELDS = ['step', 'key', 'value', 'commit'];
const RECORD_KEY = /^risk\.(low|standard|high)\.(intent|acceptance)$/;
const RECORD_VALUES = ['policy', 'never', 'when-unchecked'];
/** A full commit hash (SHA-1 or SHA-256), never one of zeros: the commit a policy record names. */
export const COMMIT_HASH = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const isCommitHash = (text: string) => COMMIT_HASH.test(text) && !/^0+$/.test(text);

/**
 * What is wrong with the `policy:` value of a change.yaml, or null when it is the shape verify
 * writes (`schemas/change.schema.json`): a list whose entries hold exactly `step`, `key`,
 * `value` and `commit`, and an `intent` record also `request` where one was required; at most one
 * record per step (policy-gate-gaps). No key, or null, is no record.
 */
export function policyRecordsProblem(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value)) return 'it is not a list of records';
  const steps = new Map<unknown, number>();
  for (const [i, entry] of value.entries()) {
    const at = `entry ${i + 1}`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return `${at} is not a record`;
    const e = entry as Record<string, unknown>;
    const keys = Object.keys(e);
    const extra = keys.filter((k) => !RECORD_FIELDS.includes(k) && !(k === 'request' && e.step === 'intent'));
    if (extra.length > 0) return `${at} holds ${extra.map((k) => `"${k}"`).join(', ')}, which a policy record never holds`;
    const missing = RECORD_FIELDS.filter((k) => !keys.includes(k));
    if (missing.length > 0) return `${at} has no ${missing.map((k) => `"${k}"`).join(', ')}`;
    if (e.step !== 'intent' && e.step !== 'accept') return `${at} has a step other than intent or accept`;
    const earlier = steps.get(e.step);
    if (earlier !== undefined) return `${at} repeats the step "${e.step}" of entry ${earlier}: a step has at most one record`;
    steps.set(e.step, i + 1);
    if (typeof e.key !== 'string' || !RECORD_KEY.test(e.key)) return `${at} has a key other than risk.<class>.intent or risk.<class>.acceptance`;
    if (typeof e.value !== 'string' || !RECORD_VALUES.includes(e.value)) return `${at} has a value other than ${RECORD_VALUES.join(', ')}`;
    if (e.commit !== null && (typeof e.commit !== 'string' || !isCommitHash(e.commit))) return `${at} has a commit that is neither a full commit hash nor null`;
    if ('request' in e && requestOf(e.request) === null) return `${at} has a request that is not an issue number`;
  }
  return null;
}
