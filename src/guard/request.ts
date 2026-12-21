import { otherHolders } from '../change/request.js';
import { agentNext, ownerNext } from '../hints.js';
import { loginKey } from '../owners.js';
import { type Names, namesInEffect } from './owners.js';

/**
 * risk-policy-origin in the guard. Where the base branch's policy requires a request at a
 * class, a gate the policy opened counts only when GitHub says the change's request is an issue
 * of the base repository whose title starts with the change id and a colon, that a named owner
 * labelled `ivk-request` last, that nobody outside the owners changed since, and that is not
 * closed as not planned. The guard command asks GitHub (`github.ts`) and hands the answer in;
 * everything here is pure. What cannot be had fails: no file or variable an agent sets is read.
 */

export const REQUEST_LABEL = 'ivk-request';

/** What GitHub says about the item a request names. Times are as GitHub writes them. */
export interface RequestFacts {
  /** `Issue`, `PullRequest`, or null when the repository has no item with the number. */
  kind: 'Issue' | 'PullRequest' | null;
  /** The repository GitHub answered the item from, `owner/name`. */
  repository: string;
  /** The repository the guard judges for: the base repository of the pull request. */
  baseRepository: string;
  title: string;
  createdAt: string;
  state: 'OPEN' | 'CLOSED';
  /** GitHub's state reason: `COMPLETED`, `NOT_PLANNED`, `REOPENED`, or null. */
  stateReason: string | null;
  /** The labels on the item now. */
  labels: string[];
  /** The repository's label now named `ivk-request`, or null when there is none. */
  label: { createdAt: string; updatedAt: string } | null;
  /** The label events of the item in order, with the label's name as GitHub gives it. */
  events: Array<{ type: 'labeled' | 'unlabeled'; label: string; actor: string; at: string }>;
  /** Changes of its title or text after it was opened, in any order. */
  edits: Array<{ what: 'title' | 'text'; actor: string; at: string }>;
}

/** The facts, or why they cannot be had. */
export type RequestAsked = RequestFacts | { unknown: string };

/** The guard's judgement of one request. */
export type RequestJudgement = { counts: true; notices: string[] } | { counts: false; why: string };

const timeOf = (at: string) => Date.parse(at);
/** A time to the second: GitHub records times to the second, so an act in the labelling's second counts as after it. */
const second = (ms: number) => Math.floor(ms / 1000) * 1000;
const someone = (login: string) => login || 'someone GitHub does not name';
const isLabel = (name: string) => name.toLowerCase() === REQUEST_LABEL;

/** Whether GitHub's answer shows a request a named owner marked for the change `id`. */
export function judgeRequest(id: string, names: string[], asked: RequestAsked): RequestJudgement {
  const owner = (login: string) => names.some((name) => loginKey(name) === loginKey(login));
  if ('unknown' in asked) return { counts: false, why: `the guard could not find out what it is (${asked.unknown})` };
  const { kind, repository, baseRepository, title, state, stateReason, labels, label, events, edits } = asked;
  if (kind !== 'Issue' || repository.toLowerCase() !== baseRepository.toLowerCase() || baseRepository === '') {
    const what = kind === null ? 'GitHub has no item with that number' : kind === 'PullRequest' ? 'it is a pull request' : `GitHub answers it from ${repository || 'another repository'}`;
    return { counts: false, why: `it is no issue of the base repository (${what})` };
  }
  // The id exactly, then a colon: no case folding, no Unicode normalisation.
  if (!title.startsWith(`${id}:`)) return { counts: false, why: `its title does not name the change: it must start with "${id}:"` };

  const latest = events.filter((e) => isLabel(e.label)).at(-1);
  const stands = (why: string): RequestJudgement => ({ counts: false, why: `the owner's labelling does not stand: ${why}` });
  if (latest === undefined) return stands(`GitHub has no record of the label ${REQUEST_LABEL} being added`);
  if (latest.type !== 'labeled') return stands(`${someone(latest.actor)} took the label ${REQUEST_LABEL} off`);
  if (!owner(latest.actor)) return stands(`${someone(latest.actor)}, who is not a named owner, added the label ${REQUEST_LABEL} last`);
  if (!labels.some(isLabel) || label === null) return stands(`the label ${REQUEST_LABEL} is no longer on it`);
  const labelled = timeOf(latest.at);
  const times = [labelled, timeOf(label.createdAt), timeOf(label.updatedAt), ...edits.map((e) => timeOf(e.at))];
  if (times.some(Number.isNaN)) return { counts: false, why: 'the guard could not find out what it is (a time GitHub gave does not read)' };
  // GitHub records no rename of a label: one created or changed after the labelling may have had another name then.
  if (second(timeOf(label.createdAt)) > second(labelled) || second(timeOf(label.updatedAt)) > second(labelled)) {
    return stands(`the label ${REQUEST_LABEL} was created, renamed or changed after it was added, and GitHub does not say what it was named then`);
  }
  const after = edits.filter((e) => timeOf(e.at) >= second(labelled));
  const foreign = after.filter((e) => !owner(e.actor));
  if (foreign.length > 0) {
    const said = [...new Set(foreign.map((e) => `${someone(e.actor)} changed its ${e.what}`))];
    return { counts: false, why: `${said.join('; ')} after the owner's labelling, and nobody outside the owners may` };
  }
  if (state === 'CLOSED' && stateReason === 'NOT_PLANNED') return { counts: false, why: 'it is closed as not planned' };
  const notices = [...new Set(after.map((e) => `${e.actor}, a named owner, changed its ${e.what} after the label was added`))];
  return { counts: true, notices };
}

/** One change whose request the guard judges: where the head holds its change.yaml, and the request. */
export interface JudgedChange {
  id: string;
  /** The change.yaml, from the project root. */
  path: string;
  /** The request the policy-opened gate names, or null when no gate the policy opened needs one. */
  gated: number | null;
  /** The request its change.yaml names, or null. */
  named: number | null;
  /** The archive folder of a change this pull request archives, which is the change itself. */
  archivedAs?: string;
}

const where = (names: Names) =>
  names.kind === 'names' ? `The owners are named under owners in ivk/config.yaml on the base branch: ${names.names.join(', ') || 'none that reads'}.` : '';

/**
 * The findings and notices for the requests of the changes a pull request adds, changes, queues
 * or archives. GitHub is asked once per request, and only for a gate the policy opened with one.
 */
export function requestFindings(opts: {
  base: string;
  head: string;
  tip?: string;
  /** Whether the base branch's policy requires a request at any class. */
  required: boolean;
  changes: JudgedChange[];
  ask?: (request: number) => RequestAsked;
}): { findings: string[]; notices: string[] } {
  const findings: string[] = [];
  const notices: string[] = [];
  if (!opts.required) return { findings, notices };
  const names = namesInEffect(opts.base, opts.tip);
  const answers = new Map<number, RequestAsked>();
  const ask = (request: number): RequestAsked => {
    if (!answers.has(request)) {
      let answer: RequestAsked;
      try {
        answer = opts.ask === undefined ? { unknown: 'the guard was given no way to ask GitHub' } : opts.ask(request);
      } catch (cause) {
        answer = { unknown: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
      }
      answers.set(request, answer);
    }
    return answers.get(request)!;
  };
  const roots = [opts.base, ...(opts.tip === undefined ? [] : [opts.tip]), opts.head];
  for (const change of opts.changes) {
    const fail = (request: number, why: string) =>
      findings.push(
        `${change.path}: request #${request} does not count for "${change.id}": ${why}. ${where(names)} ` +
          `${agentNext('name a request that counts, or say in the issue that the change waits for a person')} ` +
          ownerNext(`mark the request (an issue titled "${change.id}: ..." with the label ${REQUEST_LABEL}), or ivk approve ${change.id}`),
      );
    if (change.named !== null) {
      const others = otherHolders(roots, change.id, change.named, change.archivedAs);
      if (others.length > 0) fail(change.named, `${others.join(', ')} names request #${change.named} already, and a request serves one change`);
    }
    if (change.gated === null) continue;
    if (names.kind === 'none') {
      fail(change.gated, 'the base branch names no owners, so no request counts');
      continue;
    }
    if (names.kind === 'unknown') {
      fail(change.gated, `the guard could not find out who the owners are (${names.reason})`);
      continue;
    }
    const judged = judgeRequest(change.id, names.names, ask(change.gated));
    if (!judged.counts) fail(change.gated, judged.why);
    else for (const notice of judged.notices) notices.push(`${change.path}: request #${change.gated} counts; ${notice}.`);
  }
  return { findings, notices };
}
