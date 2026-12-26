import { lstatSync, readdirSync, readlinkSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { EARLIER_FOLDER, EARLIER_WORKFLOW } from '../earlier-names.js';
import { hookConfigFiles, treeHookFiles, WORKFLOW } from '../hooks/installed.js';
import { agentNext } from '../hints.js';
import { PROJECT_FOLDER } from '../project.js';
import { namedFiles, OWNER_EVENTS, ownerEventCommands } from './events.js';
import { publishSettings } from './publish.js';
import { matchingFiles, zonesIn } from './zones.js';

/**
 * What the guard cannot read as the pull request's own (untrusted-pull-requests, "Nothing
 * protected is out of sight"): a protected path, or a folder above one, that became a link
 * leading out of the project; the project folder, or anything in it, as a link at all
 * (linked-change-folders, "Nothing in the project folder is a link"); the guard workflow, or a
 * folder above it, as a link at all; and a submodule in the project folder. Protected are the project folder and everything in it,
 * the hook files, the zones, and the files an owner's step runs. The label covers none of
 * these. A link the base already had is left as it is: it is not the pull request's doing.
 */

export interface UnseenOptions {
  base: string;
  head: string;
  tip?: string;
  /** The project folder's name on the head. */
  folder: string;
  /** The head's tracked entries by path: mode and object. */
  tracked: Map<string, string>;
}

/** Every path under `rel` in `root`, without following a link. */
function walk(root: string, rel: string): string[] {
  const out = [rel];
  let stat;
  try {
    stat = lstatSync(join(root, rel));
  } catch {
    return out;
  }
  if (!stat.isDirectory()) return out;
  for (const name of readdirSync(join(root, rel))) out.push(...walk(root, `${rel}/${name}`));
  return out;
}

/** The literal folders a zone pattern starts with: `src/auth` for `src/auth/**`. */
function literal(pattern: string): string | null {
  const segments: string[] = [];
  for (const segment of pattern.split('/')) {
    if (/[*?]/.test(segment)) break;
    segments.push(segment);
  }
  return segments.length > 0 ? segments.join('/') : null;
}

const linkOf = (root: string, path: string): string | null => {
  try {
    return lstatSync(join(root, path)).isSymbolicLink() ? readlinkSync(join(root, path)) : null;
  } catch {
    return null;
  }
};

/**
 * Where a path of the project leads when each link on the way is read as the text of a path
 * inside the project, chained links too; null when one leads out of it (an absolute target,
 * or one above the project's root) or the chain does not end. Nothing is followed on the
 * disk: in CI the pull request lies inside the judge's folder, where a target that leaves the
 * project can land back inside it.
 */
export function insideTarget(root: string, path: string): string | null {
  // One segment at a time, as the disk resolves a path: a link's text goes in front of what is
  // left, and '..' steps back over a segment only once that segment was checked and is no link.
  const resolved: string[] = [];
  const left = path.split('/');
  let hops = 0;
  while (left.length > 0) {
    const segment = left.shift()!;
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (resolved.length === 0) return null;
      resolved.pop();
      continue;
    }
    const points = linkOf(root, [...resolved, segment].join('/'));
    if (points === null) {
      resolved.push(segment);
      continue;
    }
    if (++hops > 40 || isAbsolute(points) || points.includes('\\')) return null;
    left.unshift(...points.split('/'));
  }
  return resolved.join('/');
}

/**
 * `hidden`: what the guard cannot read as the pull request's own, which ends the judging. `links`: each
 * link the pull request adds in the project folder that stays inside the project (linked-change-folders);
 * a finding with or without the label, beside what the other rules find behind it.
 */
export function survey({ base, head, tip, folder, tracked }: UnseenOptions): { hidden: string[]; links: string[] } {
  const roots = [base, head, ...(tip === undefined ? [] : [tip])];
  const workflows = [WORKFLOW, EARLIER_WORKFLOW];
  const candidates = new Set<string>([...walk(head, folder), ...hookConfigFiles(), ...treeHookFiles(head)]);
  for (const root of roots) {
    for (const zone of zonesIn(root).patterns) {
      const start = literal(zone);
      if (start !== null) candidates.add(start);
      for (const path of matchingFiles(head, zone)) candidates.add(path);
    }
    const commands = [...OWNER_EVENTS.flatMap((event) => ownerEventCommands(root).commands.get(event) ?? []), publishSettings(root).command];
    for (const command of commands) if (command !== null) for (const path of namedFiles(command, [base, head])) candidates.add(path);
  }

  const found = new Map<string, string>();
  const links = new Map<string, string>();
  for (const path of candidates) {
    const segments = path.split('/');
    const workflow = workflows.includes(path);
    for (let i = 1; i <= segments.length; i++) {
      const at = segments.slice(0, i).join('/');
      if (found.has(at) || links.has(at)) break;
      const points = linkOf(head, at);
      if (points === null) continue;
      if (linkOf(base, at) === points) break;
      if (workflow) {
        found.set(
          at,
          `${at}: is a link (to ${points}), and the guard workflow and the folders above it are plain files and folders: ` +
            `the hosting service and the guard would not read the same file. ${agentNext('put the workflow itself there, with ivk hooks install')}`,
        );
        break;
      }
      if (insideTarget(head, at) === null) {
        found.set(
          at,
          `${at}: is a link that leads out of the project (to ${points}), so the guard cannot judge what it leads to as this pull request's. ` +
            agentNext('put the folder or file itself there'),
        );
        break;
      }
      // linked-change-folders: in the project folder nothing is a link the pull request adds, also one that
      // stays inside the project and leads to the same contents. The guard can read through it, so the other
      // rules still judge what lies behind it.
      if (at === folder || at.startsWith(`${folder}/`)) {
        links.set(
          at,
          `${at}: is a link (to ${points}), and nothing in the project folder is a link: a folder or file there is a plain one, ` +
            `also where the link leads to the same contents. The label owner-step does not cover it. ${agentNext('put the folder or file itself there')}`,
        );
        break;
      }
    }
  }

  // A submodule in the project folder, under either name: its files are not in the pull request.
  for (const [path, entry] of tracked) {
    if (!entry.startsWith('160000')) continue;
    if ([folder, PROJECT_FOLDER, EARLIER_FOLDER].some((name) => path === name || path.startsWith(`${name}/`))) {
      found.set(
        path,
        `${path}: is a submodule in the project folder; its files are in another repository and not in this pull request. ` +
          agentNext('take the submodule out and put the files themselves there'),
      );
    }
  }
  return { hidden: [...found.values()].sort(), links: [...links.values()].sort() };
}
