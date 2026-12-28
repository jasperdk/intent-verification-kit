import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { asText, PROJECT_FOLDER } from '../project.js';
import { openChangeIds } from './folders.js';

/**
 * risk-policy-origin: the request a change names (`request:` in its change.yaml), an issue
 * number of the project's repository. Where `risk.<class>.request: required`, the policy opens
 * the `intent` gate only for a change that names one no other change names; the guard asks
 * GitHub whether an owner marked it. Everything here only reads, and never throws.
 */

/** The request a `request:` value names, or null when it names none or is no issue number. */
export function requestOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** What is wrong with a `request:` value, or null when it is absent or an issue number. */
export function requestProblem(value: unknown): string | null {
  if (value === undefined || value === null || requestOf(value) !== null) return null;
  return `request "${asText(value)}" is not an issue number: give the number of an issue of the project's repository, as request: 12`;
}

/** One change and the request it names. */
export interface RequestHolder {
  id: string;
  /** Where its change.yaml is, from the project root. */
  path: string;
  request: number;
}

const CHANGES = `${PROJECT_FOLDER}/changes`;

/** Every change, open or archived, of the project at `root` that names a request. */
export function requestHolders(root: string): RequestHolder[] {
  const found: RequestHolder[] = [];
  const look = (folder: string, fallbackId: string) => {
    const path = `${folder}/change.yaml`;
    const file = join(root, path);
    if (!existsSync(file)) return;
    let data: unknown;
    try {
      data = parse(readFileSync(file, 'utf8'));
    } catch {
      return;
    }
    if (data === null || typeof data !== 'object') return;
    const yaml = data as Record<string, unknown>;
    const request = requestOf(yaml.request);
    if (request === null) return;
    found.push({ id: typeof yaml.id === 'string' ? yaml.id : fallbackId, path, request });
  };
  const list = (dir: string) => {
    try {
      return readdirSync(join(root, dir), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    } catch {
      return [];
    }
  };
  // The open changes are the one list's (linked-change-folders): a change folder that is a link names no request.
  for (const name of openChangeIds(root)) look(`${CHANGES}/${name}`, name);
  for (const name of list(`${CHANGES}/archive`)) look(`${CHANGES}/archive/${name}`, name.replace(/^\d{4}-\d{2}-\d{2}-/, ''));
  return found;
}

/**
 * The other changes in the projects at `roots` that name `request`. The change itself is left out
 * by where it is held, never by its id: its open folder, and `own`, the archive folder of a
 * change being archived. An archived change under the same id is another change, and is named
 * with its archive folder.
 */
export function otherHolders(roots: string[], id: string, request: number, own?: string): string[] {
  const self = new Set([`${CHANGES}/${id}/change.yaml`, ...(own === undefined ? [] : [`${own}/change.yaml`])]);
  const names = new Set<string>();
  for (const root of roots) {
    for (const holder of requestHolders(root)) {
      if (holder.request !== request || self.has(holder.path)) continue;
      const archived = holder.path.startsWith(`${CHANGES}/archive/`);
      names.add(archived ? `${holder.id} (archived as ${holder.path.split('/').at(-2)})` : holder.id);
    }
  }
  return [...names].sort();
}
