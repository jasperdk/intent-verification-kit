import { join } from 'node:path';
import { configAbsent, ownersOf } from './owners.js';
import { asText, CONFIG_PATH, readYaml } from './project.js';

/**
 * ai-approver: the approvers a project names. `approvers` in `ivk/config.yaml` is a list of
 * GitHub logins, read as `owners` is. An approver is an app's account, whose login GitHub
 * writes with the ending `[bot]`; a name is taken with or without it.
 */
export interface Approvers {
  /** Whether the key names anyone; null when the config does not read. */
  set: boolean | null;
  /** The names that read, as written. */
  names: string[];
  issues: string[];
}

/** A login as an approver is named: a GitHub login, with or without the ending `[bot]`. */
const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}(?:\[bot\])?$/;

/** A login to compare: without regard to case and without the ending `[bot]`. */
export const approverKey = (login: string): string => login.toLowerCase().replace(/\[bot\]$/, '');

/** The approvers of a parsed config. */
export function approversOf(config: Record<string, unknown>): { set: boolean; names: string[]; issues: string[] } {
  const value = config.approvers;
  if (value === undefined || value === null) return { set: false, names: [], issues: [] };
  if (!Array.isArray(value)) return { set: true, names: [], issues: [`approvers must be a list of GitHub logins, not "${asText(value)}"`] };
  const names: string[] = [];
  const issues: string[] = [];
  for (const entry of value as unknown[]) {
    if (typeof entry === 'string' && NAME.test(entry)) names.push(entry);
    else issues.push(`approvers: "${asText(entry)}" is not a GitHub login`);
  }
  return { set: value.length > 0, names, issues };
}

/** The approvers of the project at `root`. A config that does not read is not known, and says why. */
export function approversIn(root: string): Approvers {
  if (configAbsent(root)) return { set: false, names: [], issues: [] };
  try {
    return approversOf(readYaml(join(root, CONFIG_PATH), 'ivk/config.yaml'));
  } catch (cause) {
    return { set: null, names: [], issues: [cause instanceof Error ? cause.message.split('\n')[0] : String(cause)] };
  }
}

/** The logins a config names under both `owners` and `approvers`: no approver, since an owner's review is a person's. */
export function ownersAmongApprovers(config: Record<string, unknown>): string[] {
  const owners = new Set(ownersOf(config).names.map(approverKey));
  return approversOf(config).names.filter((name) => owners.has(approverKey(name)));
}

/**
 * The approvers a config names that count: every name that reads and is not an owner too. Empty
 * unless the config also names owners, since only a named owner's label hands a step over.
 */
export function countedApprovers(config: Record<string, unknown>): string[] {
  if (ownersOf(config).names.length === 0) return [];
  const both = new Set(ownersAmongApprovers(config).map(approverKey));
  return approversOf(config).names.filter((name) => !both.has(approverKey(name)));
}

/** Whether `login` is one of `names`. */
export const isNamed = (names: string[], login: string): boolean => names.some((name) => approverKey(name) === approverKey(login));
