import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { agentNext, ownerNext } from '../hints.js';
import { configAbsent, loginKey, ownersIn } from '../owners.js';
import { CONFIG_PATH } from '../project.js';

/**
 * owner-identities in the guard. Where the base branch names owners (`owners` in
 * `ivk/config.yaml`), the label `owner-step` counts only when GitHub says a named owner
 * opened the pull request, added the latest label and made every push to its branch from
 * the label's second on. Changing the names is a finding only that label covers. All of it
 * pure: the guard command asks GitHub (`github.ts`) and hands the answer in.
 */

const CONFIG = 'ivk/config.yaml';
export const NOT_COUNTED = 'the label "owner-step" does not count';

/** What GitHub says about a pull request, as the guard needs it. Times are as GitHub writes them. */
export interface OwnerStepFacts {
  /** Who opened the pull request. */
  author: string;
  /** Who added the label `owner-step` last, and when; null when GitHub has no record of it. */
  label: { actor: string; at: string } | null;
  /** Every push to the pull request's branch GitHub records: who, when, and the commit it left. */
  pushes: Array<{ actor: string; at: string; after: string }>;
  /** The commit the guard judges. */
  head: string;
}

/** The facts, or why they cannot be had. */
export type Asked = OwnerStepFacts | { unknown: string };

/** The names the guard counts the label by. */
export type Names = { kind: 'none' } | { kind: 'names'; names: string[] } | { kind: 'unknown'; reason: string };

/** The guard's judgement of the label. */
export type Judgement = { accepted: true; notice: string } | { accepted: false; finding: string };

/** `owners` of a project as comparable text: the logins as a set, `none`, or the value as written. */
function namesKey(root: string): string {
  let config: unknown;
  try {
    config = parse(readFileSync(join(root, CONFIG_PATH), 'utf8'));
  } catch (cause) {
    // No config.yaml at all names no one; one that does not read is not known.
    return configAbsent(root) ? 'none' : 'a config.yaml that does not read';
  }
  const value = config !== null && typeof config === 'object' ? (config as Record<string, unknown>).owners : undefined;
  if (value === undefined || value === null || (Array.isArray(value) && value.length === 0)) return 'none';
  if (Array.isArray(value) && value.every((entry) => typeof entry === 'string')) {
    return [...new Set((value as string[]).map(loginKey))].sort().join(', ');
  }
  return JSON.stringify(value);
}

/**
 * The finding when a pull request adds, changes or removes the owners' names, or leaves a
 * value that does not read where it changed it. The same logins in another order or case
 * are no change. Only the owner's label covers it.
 */
export function ownerNameFindings(base: string, head: string): string[] {
  const [before, after] = [namesKey(base), namesKey(head)];
  if (before === after) return [];
  return [
    `${CONFIG}: the names of the owners changed (owners: ${before} -> ${after}). Only a named owner's label "owner-step" counts ` +
      'for an owner step, so the names are changed only by the owner, with that label: a pull request that named its own ' +
      `owner would otherwise count. ${agentNext(`take the change to ${CONFIG} out of the pull request (git checkout <base> -- ${CONFIG}): the owner names the owners`)} ` +
      ownerNext('when this pull request holds the owner\'s own change of the names, the owner adds the label owner-step'),
  ];
}

/** A boolean setting of a project as comparable text: `true`, `false` (also when missing) or the value as written. */
function routeKey(root: string, key = 'approve_by_review'): string {
  let config: unknown;
  try {
    config = parse(readFileSync(join(root, CONFIG_PATH), 'utf8'));
  } catch {
    return configAbsent(root) ? 'false' : 'a config.yaml that does not read';
  }
  const value = config !== null && typeof config === 'object' ? (config as Record<string, unknown>)[key] : undefined;
  if (value === undefined || value === null) return 'false';
  return typeof value === 'boolean' ? String(value) : JSON.stringify(value);
}

/**
 * The finding when a pull request changes `approve_by_review` (approve-by-review): the route lets
 * an owner's review record an approval, so only the owner's label covers turning it on or off.
 */
export function reviewRouteFindings(base: string, head: string): string[] {
  const [before, after] = [routeKey(base), routeKey(head)];
  if (before === after) return [];
  return [
    `${CONFIG}: approve_by_review changed (${before} -> ${after}). With it on, an owner's approving review that names a change ` +
      'records its intent approval after the merge, so only the owner turns it on or off, with the label "owner-step". ' +
      `${agentNext(`take the change to ${CONFIG} out of the pull request (git checkout <base> -- ${CONFIG}): the owner sets approve_by_review`)} ` +
      ownerNext('when this pull request holds the owner\'s own change of the setting, the owner adds the label owner-step'),
  ];
}

/**
 * The finding when a pull request changes `owner_file_review` (owner-file-review): the route lets an
 * owner's review pass the archive job's script, so only the owner's label covers turning it on or off.
 */
export function fileRouteFindings(base: string, head: string): string[] {
  const [before, after] = [routeKey(base, 'owner_file_review'), routeKey(head, 'owner_file_review')];
  if (before === after) return [];
  return [
    `${CONFIG}: owner_file_review changed (${before} -> ${after}). With it on, an owner's approving review of a pull request ` +
      "at its head commit lets a change of the archive job's script through the guard, so only the owner turns it on or off, " +
      `with the label "owner-step". ${agentNext(`take the change to ${CONFIG} out of the pull request (git checkout <base> -- ${CONFIG}): the owner sets owner_file_review`)} ` +
      ownerNext('when this pull request holds the owner\'s own change of the setting, the owner adds the label owner-step'),
  ];
}

/** The names of one side. */
function namesOf(root: string): Names {
  const owners = ownersIn(root);
  if (owners.set === null) return { kind: 'unknown', reason: owners.issues[0] ?? 'config.yaml does not read' };
  if (!owners.set) return { kind: 'none' };
  return { kind: 'names', names: owners.names };
}

/**
 * The names the guard counts the label by: the base branch's. Where the commit the branch
 * started from and the base branch's tip both name owners, only the logins both name; where
 * one does, its names. Either side that does not read is not known.
 */
export function namesInEffect(base: string, tip?: string): Names {
  const sides = [namesOf(base), ...(tip === undefined ? [] : [namesOf(tip)])];
  const unknown = sides.find((side) => side.kind === 'unknown');
  if (unknown !== undefined) return unknown;
  const named = sides.filter((side): side is { kind: 'names'; names: string[] } => side.kind === 'names');
  if (named.length === 0) return { kind: 'none' };
  const [first, ...rest] = named;
  return { kind: 'names', names: first.names.filter((name) => rest.every((side) => side.names.some((other) => loginKey(other) === loginKey(name)))) };
}

const where = (names: string[]) =>
  `The owners are named under owners in ${CONFIG} on the base branch${names.length === 0 ? ', which names none that reads' : `: ${names.join(', ')}`}.`;

const getBackIn = ownerNext(
  'when someone else did it, read what they pushed and add the label owner-step again; when GitHub named the right person but the names miss them, ' +
    'a named owner corrects the names in an owner step (the base branch\'s names decide, so a person who is not named cannot), or the repository admin merges past the required check',
);

const UNKNOWN_HINT = ownerNext(
  'give the guard workflow read access to pull requests and its token (ivk hooks install writes it where owners are named), then run the check again',
);

/** A time GitHub wrote, in milliseconds; NaN when it does not read. */
const timeOf = (at: string) => Date.parse(at);

/** Whether GitHub's answer shows a named owner's step. */
export function judgeOwnerStep(names: string[], asked: Asked): Judgement {
  const owner = (login: string) => names.some((name) => loginKey(name) === loginKey(login));
  const notKnown = (reason: string): Judgement => ({
    accepted: false,
    finding: `${NOT_COUNTED}: the guard could not find out who opened the pull request, added the label and pushed to it (${reason}). ${where(names)} ${UNKNOWN_HINT}`,
  });
  if ('unknown' in asked) return notKnown(asked.unknown);
  const { author, label, pushes, head } = asked;
  if (label === null) return notKnown('GitHub has no record of the label being added');
  const labelled = timeOf(label.at);
  if (Number.isNaN(labelled) || pushes.some((push) => Number.isNaN(timeOf(push.at)))) return notKnown('a time GitHub gave does not read');
  if (!pushes.some((push) => push.after === head)) return notKnown(`GitHub has no record of a push of ${head.slice(0, 7)}, the commit judged`);
  const said: string[] = [];
  if (!owner(author)) said.push(`${author || 'someone GitHub does not name'} opened the pull request`);
  if (!owner(label.actor)) said.push(`${label.actor || 'someone GitHub does not name'} added the label`);
  // A push in the label's second counts as after it: GitHub records times to the second.
  for (const push of pushes.filter((p) => timeOf(p.at) >= Math.floor(labelled / 1000) * 1000 && !owner(p.actor))) {
    said.push(`${push.actor || 'someone GitHub does not name'} pushed ${push.after.slice(0, 7)} after the label was added`);
  }
  if (said.length > 0) {
    return {
      accepted: false,
      finding: `${NOT_COUNTED}: GitHub says ${said.join('; ')}, and only a named owner's step counts. ${where(names)} ${getBackIn}`,
    };
  }
  return {
    accepted: true,
    notice: `the label "owner-step" was added by ${label.actor}, a named owner; GitHub says ${author}, a named owner, opened the pull request, and no one else pushed after the label.`,
  };
}

/**
 * The judgement of the label for a pull request, or null when the base branch names no
 * owners and the label counts as today. GitHub is asked only when there are names.
 */
export function judgeLabel(base: string, tip: string | undefined, ask: () => Asked): Judgement | null {
  const names = namesInEffect(base, tip);
  if (names.kind === 'none') return null;
  if (names.kind === 'unknown') {
    return {
      accepted: false,
      finding: `${NOT_COUNTED}: the guard could not read the names of the owners on the base branch (${names.reason}). ${agentNext(`make ${CONFIG} on the base branch valid YAML`)}`,
    };
  }
  let asked: Asked;
  try {
    asked = ask();
  } catch (cause) {
    asked = { unknown: cause instanceof Error ? cause.message.split('\n')[0] : String(cause) };
  }
  return judgeOwnerStep(names.names, asked);
}
