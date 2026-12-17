import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chosenAdapters, chosenNames } from '../hooks/harness.js';
import { hookStates, installHooks, type InstallOptions, WORKFLOW } from '../hooks/installed.js';
import { type CommandResult, readConfig, requireProjectRoot, usageGuard } from '../project.js';

export interface HooksInstallOptions extends InstallOptions {
  cwd: string;
}

/**
 * Whether the hooks work only on this machine: the project's `package.json` does not list
 * `ivk` among its packages, so a teammate's clone and CI lack it (first-run).
 */
function localOnly(root: string): boolean {
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<string, unknown>;
    return !['dependencies', 'devDependencies', 'optionalDependencies'].some((key) => {
      const deps = pkg[key];
      return typeof deps === 'object' && deps !== null && Object.hasOwn(deps, 'ivk');
    });
  } catch {
    return true;
  }
}

const LOCAL_ONLY_NOTE =
  "note: ivk is only on this machine: the project does not bring it, so a teammate's agent is refused until ivk is " +
  'installed, and the CI guard cannot run. See docs/hooks.md#install-the-cli-in-a-project';

/**
 * GitHub blocks `pull_request_target` in a public repository until an Actions policy allows
 * it, so there the guard workflow never starts (first-run). Whether the repository is public
 * is GitHub's to say, so the note is printed wherever the guard workflow is.
 */
const ACTIONS_POLICY_NOTE =
  `note: in a public repository on GitHub the guard workflow does not start until an Actions policy allows ` +
  `pull_request_target for ${WORKFLOW} (Settings > Actions > Policies); a private repository needs none. ` +
  'See docs/hooks.md#allow-the-guard-in-a-public-repository';

/** The notes that end `install` and `status`: the Actions policy, then a tool only on this machine. */
function setupNotes(root: string): string[] {
  return [...(existsSync(join(root, WORKFLOW)) ? [ACTIONS_POLICY_NOTE] : []), ...(localOnly(root) ? [LOCAL_ONLY_NOTE] : [])];
}

/** `ivk hooks install`: write the hooks; exit `2` when a file was left untouched. */
export function runHooksInstall(opts: HooksInstallOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const { lines, refused } = installHooks(root, opts);
    return { exitCode: refused.length > 0 ? 2 : 0, stdout: [...lines, ...setupNotes(root)].join('\n'), stderr: refused.join('\n') };
  });
}

export interface HooksStatusOptions {
  cwd: string;
  json?: boolean;
}

/**
 * `ivk hooks status`: each hook and its state. Exit `1` when a hook the project
 * needs is not current, or the pre-push hook is there and not current.
 */
export function runHooksStatus(opts: HooksStatusOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const chosen = chosenAdapters(root);
    const hooks = hookStates(root, chosen);
    // Only a project that names its harnesses is told: without a choice the output is as it was.
    const named = chosenNames(readConfig(root)) === null ? null : chosen.map((a) => a.name);
    const failing = hooks.filter((h) => h.state !== 'current' && !(h.id === 'git pre-push' && h.state === 'missing'));
    const exitCode = failing.length > 0 ? 1 : 0;
    const local = localOnly(root);
    if (opts.json) {
      return { exitCode, stdout: JSON.stringify({ hooks, localOnly: local, ...(named === null ? {} : { harnesses: named }) }, null, 2), stderr: '' };
    }
    const width = Math.max(...hooks.map((h) => h.id.length));
    const lines = hooks.map((h) => {
      const state = h.id === 'git pre-push' && h.state === 'missing' ? 'not installed (optional)' : h.state;
      return `${h.id.padEnd(width)}  ${state}  (${h.file})`;
    });
    if (named !== null) {
      lines.push(
        `Harnesses chosen in ivk/config.yaml: ${named.join(', ')}. An agent of any other harness is checked only by the pre-push hook and the CI guard.`,
      );
    }
    // What a state does not say, once each.
    lines.push(...new Set(hooks.flatMap((h) => (h.note === undefined ? [] : [h.note]))));
    if (failing.length > 0) lines.push('Run "ivk hooks install" to add or update them.');
    // What each chosen harness's hooks cannot show, such as whether the harness trusts them.
    lines.push(...chosen.flatMap((a) => a.statusNotes ?? []));
    lines.push(...setupNotes(root));
    return { exitCode, stdout: lines.join('\n'), stderr: '' };
  });
}
