import { join } from 'node:path';
import { parse } from 'yaml';
import { readIfExists } from '../change/load.js';
import { nameKey, parseDecisions } from './design.js';
import { parseRecord } from './record.js';
import { recordLabel } from './records.js';

/**
 * Whether a project path is in a folder of decision records (`decision-records`):
 * `ivk/decisions/…` or `ivk/contexts/<context>/decisions/…`. Null for any other path.
 */
export function recordPathOf(path: string): { context: string | null } | null {
  if (/^ivk\/decisions\/./.test(path)) return { context: null };
  const inContext = /^ivk\/contexts\/([^/]+)\/decisions\/./.exec(path);
  return inContext ? { context: inContext[1] } : null;
}

/** The names `decisions:` of an archived change's change.yaml holds, compared as names are; none when it cannot be read. */
function reversedNames(folder: string): Set<string> {
  try {
    const data = parse(readIfExists(join(folder, 'change.yaml')) ?? '') as { decisions?: { supersede?: unknown; remove?: unknown } } | null;
    const names = [data?.decisions?.supersede, data?.decisions?.remove].flatMap((list) => (Array.isArray(list) ? list : []));
    return new Set(names.filter((n): n is string => typeof n === 'string').map(nameKey));
  } catch {
    return new Set();
  }
}

/**
 * Whether the archive folder `folder` (absolute, in the head) writes the record at `path`:
 * a decision of its design.md is published there, or its change.yaml names the record that
 * stands there on the base under `decisions:`. Rule K checks that the bytes are what the archive gives.
 */
export function archiveWritesRecord(folder: string, base: string, path: string): boolean {
  const design = readIfExists(join(folder, 'design.md'));
  // The ids of a scope's records (`item-states`): written by an archive that publishes or marks a record.
  if (path.endsWith('/items.yaml')) {
    const scope = recordPathOf(path)?.context ?? null;
    const publishes = design !== null && parseDecisions(design).decisions.some((d) => (d.scope?.context ?? null) === scope);
    return publishes || reversedNames(folder).size > 0;
  }
  if (design !== null && parseDecisions(design).decisions.some((d) => recordLabel(d.scope?.context ?? null, d.name) === path)) return true;
  const before = readIfExists(join(base, path));
  if (before === null) return false;
  const name = parseRecord(before).name;
  return name !== '' && reversedNames(folder).has(nameKey(name));
}
