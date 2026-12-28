import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PROJECT_FOLDER } from '../project.js';

/**
 * What a change folder is (linked-change-folders): a plain folder directly under
 * `ivk/changes/`, other than `archive`, with a `change.yaml`. An entry there that is a link is
 * no change folder, wherever it leads. Every list of open changes (`status`, `verify`,
 * `validate`, the request check and the guard) is the one here. Everything only reads, and
 * never throws.
 */

const changes = (root: string) => join(root, PROJECT_FOLDER, 'changes');

/** IDs of the open changes, sorted. A folder that is a link is left out. */
export function openChangeIds(root: string): string[] {
  const dir = changes(root);
  try {
    // Dirent.isDirectory() is false for a link, also one that leads to a folder.
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, 'change.yaml')))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/** The names directly under `ivk/changes/`, other than `archive`, that are links. Sorted. */
export function linkedChangeFolders(root: string): string[] {
  try {
    return readdirSync(changes(root), { withFileTypes: true })
      .filter((e) => e.isSymbolicLink() && e.name !== 'archive')
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/** Whether `ivk/changes/<id>` is a link, also one that leads nowhere. */
export function isLinkedChangeFolder(root: string, id: string): boolean {
  if (id === 'archive' || id === '' || /[\\/]/.test(id)) return false;
  try {
    return lstatSync(join(changes(root), id)).isSymbolicLink();
  } catch {
    return false;
  }
}
