import { lstatSync } from 'node:fs';
import { isAbsolute, join, normalize } from 'node:path';
import { CONFIG_PATH, type EventName, eventCommandsOf, eventMapOf, readYaml, UsageError } from '../project.js';

/** The events fired by steps only the owner runs: a command under one runs with the owner's permissions. */
export const OWNER_EVENTS: readonly EventName[] = ['approved', 'accepted'];

/** The commands under each owner event of the project at `root`, or the reason they cannot be read. */
export function ownerEventCommands(root: string): { commands: Map<EventName, string[]>; error?: string } {
  const commands = new Map<EventName, string[]>(OWNER_EVENTS.map((event) => [event, []]));
  try {
    const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
    eventMapOf(config);
    for (const event of OWNER_EVENTS) commands.set(event, eventCommandsOf(config, event));
    return { commands };
  } catch (cause) {
    if (!(cause instanceof UsageError)) throw cause;
    return { commands, error: cause.reason };
  }
}

/** Whether `path` is a file (or a link) inside the project at `root`. */
function isFileIn(root: string, path: string): boolean {
  try {
    const stat = lstatSync(join(root, path));
    return stat.isFile() || stat.isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * The repository files a command names: each word (split on white space and the
 * shell's `;|&<>()`, quotes taken off) that is the path of a file, relative to the
 * project root, in any of `roots`; and `package.json` when a word is `npm`, which runs
 * a script of it. What a named file imports or calls is not followed.
 */
export function namedFiles(command: string, roots: readonly string[]): string[] {
  const named = new Set<string>();
  const words = command
    .split(/[\s;|&<>()]+/)
    .map((word) => word.replace(/['"`]/g, ''))
    .filter((word) => word !== '');
  for (const word of words) {
    if (word === 'npm') named.add('package.json');
    if (isAbsolute(word)) continue;
    const path = normalize(word).replace(/\\/g, '/');
    if (path === '.' || path.startsWith('../') || path === '..') continue;
    if (roots.some((root) => isFileIn(root, path))) named.add(path);
  }
  return [...named].sort();
}
