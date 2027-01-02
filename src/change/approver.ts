import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { approverKey, approversOf, countedApprovers, isNamed } from '../approvers.js';
import { defaultBranch } from '../archive/default-branch.js';
import type { Risk } from '../intent/types.js';
import { ownersOf } from '../owners.js';
import { CONFIG_PATH, PROJECT_FOLDER } from '../project.js';
import { acceptByRule, intentGateRule } from '../risk-policy.js';
import { effectiveRisk } from './capabilities.js';
import { git } from './history.js';
import { type Change, loadChange, openChangeIds } from './load.js';
import { type GatePolicy, gatePolicy, governingClass, intentError, personNeeded } from './policy.js';

/**
 * ai-approver: the answer of an approver, an app's account that reviews a pull request, as
 * `change.yaml` holds it under `approver:` and the ledger line carries it. Only the
 * review-approval job writes one, on the default branch after the merge. Everything here reads.
 */
export interface ApproverRecord {
  step: 'intent' | 'accept';
  answer: 'approved' | 'refused';
  /** The approver's login as GitHub gives it. */
  login: string;
  /** GitHub's numeric id of that account. */
  account_id: number;
  /** What the answer is bound to: the approval digest for `intent`, the acceptance digest for `accept`. */
  digest: string;
  /** The review the answer came from, and the commit it was given at. */
  review: { id: number; url: string; commit: string };
  at: string;
  /** Null for a yes; the review's text for a refusal. */
  reason: string | null;
}

const FIELDS = ['step', 'answer', 'login', 'account_id', 'digest', 'review', 'at', 'reason'];
const REVIEW_FIELDS = ['id', 'url', 'commit'];
const HASH = /^[0-9a-f]{64}$/;
const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const isId = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;

/** What is wrong with one entry of `approver:`, or null. */
function entryProblem(entry: unknown): string | null {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return 'is not a record';
  const e = entry as Record<string, unknown>;
  const keys = Object.keys(e);
  const extra = keys.filter((k) => !FIELDS.includes(k));
  if (extra.length > 0) return `holds ${extra.map((k) => `"${k}"`).join(', ')}, which an approver record never holds`;
  const missing = FIELDS.filter((k) => !keys.includes(k));
  if (missing.length > 0) return `has no ${missing.map((k) => `"${k}"`).join(', ')}`;
  if (e.step !== 'intent' && e.step !== 'accept') return 'has a step other than intent or accept';
  if (e.answer !== 'approved' && e.answer !== 'refused') return 'has an answer other than approved or refused';
  if (typeof e.login !== 'string' || e.login.trim() === '') return 'has a login that is no text';
  if (!isId(e.account_id)) return 'has an account_id that is no account id';
  if (typeof e.digest !== 'string' || !HASH.test(e.digest)) return 'has a digest that is no SHA-256 hash';
  const review = e.review;
  if (review === null || typeof review !== 'object' || Array.isArray(review)) return 'has a review that is not a map of id, url and commit';
  const r = review as Record<string, unknown>;
  const reviewKeys = Object.keys(r);
  if (reviewKeys.length !== REVIEW_FIELDS.length || REVIEW_FIELDS.some((k) => !reviewKeys.includes(k))) return 'has a review that does not hold exactly id, url and commit';
  if (!isId(r.id) || typeof r.url !== 'string' || r.url === '' || typeof r.commit !== 'string' || !COMMIT.test(r.commit)) {
    return 'has a review whose id, url or commit does not read';
  }
  if (typeof e.at !== 'string' || Number.isNaN(Date.parse(e.at))) return 'has a time that does not read';
  if (e.answer === 'approved' ? e.reason !== null : typeof e.reason !== 'string') return 'has a reason that does not fit its answer (null for approved, the text for refused)';
  return null;
}

/**
 * What is wrong with the `approver:` value of a change.yaml, or null when it is the shape the
 * review-approval job writes: a list whose entries hold exactly the keys of `ApproverRecord`,
 * at most one per step, and none for a step that `policy:` has a record of. No key, or null, is
 * no record.
 */
export function approverRecordsProblem(value: unknown, policy?: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value)) return 'it is not a list of records';
  const steps = new Map<unknown, number>();
  for (const [i, entry] of value.entries()) {
    const at = `entry ${i + 1}`;
    const problem = entryProblem(entry);
    if (problem !== null) return `${at} ${problem}`;
    const step = (entry as ApproverRecord).step;
    const earlier = steps.get(step);
    if (earlier !== undefined) return `${at} repeats the step "${step}" of entry ${earlier}: a step has at most one record`;
    steps.set(step, i + 1);
  }
  if (Array.isArray(policy)) {
    for (const entry of policy as unknown[]) {
      const step = entry !== null && typeof entry === 'object' ? (entry as Record<string, unknown>).step : undefined;
      if (steps.has(step)) return `the step "${String(step)}" has a record under policy: and approver:, and a step has at most one`;
    }
  }
  return null;
}

/** The well-formed approver records of an `approver:` value; `[]` when it has any that is not. */
export function approverRecordsOf(value: unknown): ApproverRecord[] {
  if (!Array.isArray(value) || approverRecordsProblem(value) !== null) return [];
  return (value as ApproverRecord[]).map(inOrder);
}

/** A record with its keys in one order, so that two records compare as text whatever order they were written in. */
export const inOrder = ({ step, answer, login, account_id, digest, review, at, reason }: ApproverRecord): ApproverRecord => ({
  step,
  answer,
  login,
  account_id,
  digest,
  review: { id: review.id, url: review.url, commit: review.commit },
  at,
  reason,
});

const docValue = (change: Pick<Change, 'doc'>, key: string): unknown => {
  try {
    return (change.doc.toJS() as Record<string, unknown> | null)?.[key];
  } catch {
    return undefined;
  }
};

/** The approver records a change holds in its checkout. */
export function approverRecords(change: Pick<Change, 'doc'>): ApproverRecord[] {
  return approverRecordsOf(docValue(change, 'approver'));
}

const parseMap = (text: string | null): Record<string, unknown> => {
  if (text === null) return {};
  try {
    const data: unknown = parseYaml(text);
    return data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const readText = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/**
 * The texts of a change's `change.yaml` and of `ivk/config.yaml` where its policy is read: the
 * guard's folders, the default branch (from git, never the working tree), or, without either,
 * the checkout. One pair per source; every one must hold a record and name its login.
 */
function sources(change: Pick<Change, 'root' | 'id' | 'policyFrom'>): Array<{ change: string | null; config: string | null }> {
  const path = `${PROJECT_FOLDER}/changes/${change.id}/change.yaml`;
  if (change.policyFrom !== undefined && change.policyFrom.length > 0) {
    return change.policyFrom.map((project) => ({ change: readText(join(project, path)), config: readText(join(project, CONFIG_PATH)) }));
  }
  const ref = defaultBranch(change.root);
  if (ref !== null) return [{ change: git(change.root, ['show', `${ref}:./${path}`]), config: git(change.root, ['show', `${ref}:./${CONFIG_PATH}`]) }];
  return [{ change: readText(join(change.root, path)), config: readText(join(change.root, CONFIG_PATH)) }];
}

const same = (a: ApproverRecord, b: ApproverRecord) => JSON.stringify(FIELDS.map((k) => a[k as keyof ApproverRecord])) === JSON.stringify(FIELDS.map((k) => b[k as keyof ApproverRecord]));

/** What an approver's step of a change gives: null where the step is not the approver's. */
export type ApproverAnswer =
  | { open: true; record: ApproverRecord }
  | { open: false; reason: string; /** The refusal the reason comes from. */ refused?: ApproverRecord }
  | null;

/** The words a refusal closes a gate with. */
export const refusalReason = (record: Pick<ApproverRecord, 'login' | 'reason'>): string => `refused by approver ${record.login}: ${(record.reason ?? '').replace(/\s+/g, ' ').trim() || 'no reason given'}`;

/** The words a gate an approver opened shows. */
export const approverNote = (record: ApproverRecord): string =>
  `${record.step === 'accept' ? 'accepted' : 'approved'} by approver ${record.login} by review ${record.review.url} at ${record.at}`;

interface Asked {
  step: 'intent' | 'accept';
  /** The setting that hands the step over, as config.yaml spells it. */
  key: string;
  /** What a yes must be bound to now; null when it cannot be worked out. */
  digest: string | null;
  /** Why a person is needed whatever the policy, or null. */
  person: string | null;
}

/** The answer on record for a step the policy source hands to the approver (see the five conditions in design.md). */
function answerFor(change: Change, asked: Asked): Exclude<ApproverAnswer, null> {
  const own = approverRecords(change).find((r) => r.step === asked.step);
  if (own !== undefined && own.answer === 'refused') return { open: false, reason: refusalReason(own), refused: own };
  const from = sources(change);
  const named = from.map((source) => {
    const config = parseMap(source.config);
    return { owners: ownersOf(config).names.length > 0, approvers: countedApprovers(config), any: approversOf(config).names.length > 0 };
  });
  if (named.some((n) => !n.owners || !n.any)) {
    return { open: false, reason: `not handed to the approver by ${asked.key}: the default branch does not name both owners and approvers` };
  }
  if (asked.person !== null) return { open: false, reason: `not handed to the approver by ${asked.key}: ${asked.person}` };
  const waiting = `the approver's answer is not on the default branch (${asked.key}: approver)`;
  if (own === undefined) return { open: false, reason: waiting };
  const held = from.every((source) => approverRecordsOf(parseMap(source.change).approver).some((r) => same(r, own)));
  if (!held) return { open: false, reason: waiting };
  if (asked.digest === null || own.digest !== asked.digest) {
    return { open: false, reason: `the approver's review was given on other text (${own.review.url}): the files changed since` };
  }
  if (named.some((n) => !isNamed(n.approvers, own.login))) {
    return { open: false, reason: `the default branch no longer names ${own.login} under approvers, so its answer does not count` };
  }
  return { open: true, record: own };
}

/** The `intent` gate as the approver decides it: null when the rule at the governing class is not `approver`. */
export function approverIntent(change: Change, digest: string, risk: Risk = effectiveRisk(change), source: GatePolicy = gatePolicy(change)): ApproverAnswer {
  const governing = governingClass(change, risk, source);
  if (intentGateRule(source.policy, governing) !== 'approver') return null;
  const key = `risk.${governing}.intent`;
  const answer = answerFor(change, { step: 'intent', key, digest, person: personNeeded(change, source) });
  if (!answer.open) return answer;
  const error = intentError(change, governing);
  return error === null ? answer : { open: false, reason: `not opened by the approver's answer until the intent validates: ${error}` };
}

/** An asked acceptance as the approver answers it: null when `accept_by` at the risk is not `approver`. */
export function approverAcceptance(change: Change, digest: string | null, risk: Risk = effectiveRisk(change), source: GatePolicy = gatePolicy(change)): ApproverAnswer {
  if (acceptByRule(source.policy, risk) !== 'approver') return null;
  return answerFor(change, { step: 'accept', key: `risk.${risk}.accept_by`, digest, person: personNeeded(change, source) });
}

/** The logins the sources of a change's policy name as approvers that count: those every source names. */
export function sourceApprovers(change: Pick<Change, 'root' | 'id' | 'policyFrom'>): string[] {
  const lists = sources(change).map((source) => countedApprovers(parseMap(source.config)));
  return (lists[0] ?? []).filter((name) => lists.every((list) => list.some((other) => approverKey(other) === approverKey(name))));
}

/** The heading of the open changes an approver refused a step of. */
export const REFUSED_HEADING = 'Refused by an approver:';

export interface ApproverRefusal {
  change: string;
  step: 'intent' | 'accept';
  login: string;
  at: string;
  reason: string;
  review: string;
}

/** The refusals the open changes hold: each goes to the owner (ai-approver). A change that cannot be read holds none. */
export function approverRefusals(root: string): ApproverRefusal[] {
  return openChangeIds(root).flatMap((id) => {
    try {
      return approverRecords(loadChange(root, id))
        .filter((r) => r.answer === 'refused')
        .map((r) => ({ change: id, step: r.step, login: r.login, at: r.at, reason: r.reason ?? '', review: r.review.url }));
    } catch {
      return [];
    }
  });
}

/** The lines that list the refusals, under their heading; none when there is none. */
export function refusalLines(refusals: ApproverRefusal[]): string[] {
  if (refusals.length === 0) return [];
  return [REFUSED_HEADING, ...refusals.map((r) => `  ${r.change}  ${r.step === 'accept' ? 'acceptance' : 'intent'}: ${refusalReason({ login: r.login, reason: r.reason })}`)];
}
