import { lstatSync } from 'node:fs';
import { join } from 'node:path';
import { asText, CONFIG_PATH, readYaml } from './project.js';

/**
 * The owners a project names (owner-identities): `owners` in `ivk/config.yaml`, a list of
 * GitHub logins. Where the base branch names owners, the CI guard counts the label
 * `owner-step` only when GitHub says a named owner opened the pull request, added the label
 * and made every push after it. An absent key or an empty list names no one, and nothing
 * changes. The reader never throws: a value it cannot use is an issue, which `validate`
 * reports, and the entry is left out.
 */
export interface Owners {
  /** Whether the project names at least one owner; null when its config does not read. */
  set: boolean | null;
  /** The valid logins, in the order they are listed. */
  names: string[];
  /** One message per value that is not a list of GitHub logins. */
  issues: string[];
}

/** A GitHub login: letters, digits and single hyphens, not at the start or end, at most 39 characters. */
const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/** The owners of a parsed config. */
export function ownersOf(config: Record<string, unknown>): { set: boolean; names: string[]; issues: string[] } {
  const value = config.owners;
  if (value === undefined || value === null) return { set: false, names: [], issues: [] };
  // A value that is there but no list (a string, a map) names owners, none that reads: the label fails closed.
  if (!Array.isArray(value)) return { set: true, names: [], issues: [`owners must be a list of GitHub logins, not "${asText(value)}"`] };
  const names: string[] = [];
  const issues: string[] = [];
  for (const entry of value as unknown[]) {
    if (typeof entry === 'string' && LOGIN.test(entry)) names.push(entry);
    else issues.push(`owners: "${asText(entry)}" is not a GitHub login`);
  }
  // A list whose every entry is broken still names owners: it does not read as no setting.
  return { set: value.length > 0, names, issues };
}

/**
 * Whether `root` has no `ivk/config.yaml` at all. A link that points nowhere is there and
 * does not read, so it is not a project without one: it is not known.
 */
export function configAbsent(root: string): boolean {
  try {
    lstatSync(join(root, CONFIG_PATH));
    return false;
  } catch (cause) {
    return (cause as NodeJS.ErrnoException)?.code === 'ENOENT';
  }
}

/** Whether `owners` is a key with no value (`owners:` or `owners: ~`): read as no setting, which `validate` warns about. */
export const ownersWithoutValue = (config: Record<string, unknown>): boolean => 'owners' in config && config.owners === null;

/** The owners of the project at `root`. A config that does not read is not known, and says why. */
export function ownersIn(root: string): Owners {
  // A project without config.yaml names no one, as one without the key.
  if (configAbsent(root)) return { set: false, names: [], issues: [] };
  try {
    return ownersOf(readYaml(join(root, CONFIG_PATH), 'ivk/config.yaml'));
  } catch (cause) {
    return { set: null, names: [], issues: [cause instanceof Error ? cause.message.split('\n')[0] : String(cause)] };
  }
}

/** The logins as a set to compare: without regard to case or order. */
export const loginKey = (login: string): string => login.toLowerCase();
