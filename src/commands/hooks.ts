import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chosenAdapters, chosenNames, machineAdapters } from '../hooks/harness.js';
import { hookStates, installHooks, type InstallOptions, WORKFLOW } from '../hooks/installed.js';
import { type CommandResult, readConfig, requireProjectRoot, usageGuard } from '../project.js';

export interface HooksInstallOptions extends InstallOptions {
  cwd: string;
}

/**
 * Whether the hooks work only on this machine: the project's `package.json` does not list
 * `ivk` among its packages, so a teammate's clone and CI lack it (first-run).
 */
export function localOnly(root: string): boolean {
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

/** What `hooks status` and `validate` say where a project takes hooks from the machine and does not bring ivk (machine-hooks). */
export const MACHINE_NO_PACKAGE =
  'the project takes hooks from the machine (machine_hooks in ivk/config.yaml) but its package.json does not list ivk, ' +
  "so nothing holds the machine's ivk to the version the project expects: add ivk to the project's packages " +
  '(docs/hooks.md#install-the-cli-in-a-project)';

const LOCAL_ONLY_NOTE =
  "note: ivk is only on this machine: the project does not bring it, so a teammate's agent is refused until ivk is " +
  'installed, and the CI guard cannot run. See docs/hooks.md#install-the-cli-in-a-project';

/**
 * What `hooks install` and `hooks status` say wherever the guard workflow is there (public-repo-policy):
 * GitHub starts `pull_request_target` in a public repository only where an Actions policy allows it.
 * The tool does not ask GitHub whether the repository is public, so every project is told.
 */
export const ACTIONS_POLICY_NOTE =
  `note: a public repository on GitHub needs an Actions policy that allows pull_request_target for ${WORKFLOW}, ` +
  'or the guard workflow never starts and the required guard check never reports; a private repository needs none. ' +
  'Create it in the repository\'s Settings, Actions, Policies. See docs/hooks.md#branch-protection-and-the-actions-policy';

/** `ivk hooks install`: write the hooks; exit `2` when a file was left untouched. */
export function runHooksInstall(opts: HooksInstallOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const { lines, refused } = installHooks(root, opts);
    // The guard workflow is there after the command: written, kept, or (dry run) about to be.
    const guard = existsSync(join(root, WORKFLOW)) || (opts.dryRun === true && lines.some((l) => l.startsWith(`${WORKFLOW}: would add`)));
    const note = [...(guard ? [ACTIONS_POLICY_NOTE] : []), ...(localOnly(root) ? [LOCAL_ONLY_NOTE] : [])];
    return { exitCode: refused.length > 0 ? 2 : 0, stdout: [...lines, ...note].join('\n'), stderr: refused.join('\n') };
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
    // A hook the machine should provide is installed there, not by "hooks install" (machine-hooks).
    const machine = machineAdapters(root, chosen);
    for (const harness of machine) {
      const where = harness.machineFiles?.(process.env)[0] ?? "the harness's settings outside the project";
      const own = hooks.filter((h) => h.place === 'machine' && h.id.startsWith(`${harness.name} `));
      if (own.some((h) => h.state === 'missing')) {
        lines.push(
          `The project takes the ${harness.name} hooks from the machine (machine_hooks in ivk/config.yaml), and this machine does not have them: ` +
            `an agent here is checked only by the guard on its pull request. Put in ${where}: ${harness.machineEntry?.() ?? ''}`,
        );
      } else if (own.some((h) => h.state !== 'current')) {
        lines.push(`The ${harness.name} hooks come from the machine: bring them up to date in ${where}: ${harness.machineEntry?.() ?? ''}`);
      }
    }
    if (machine.length > 0 && local) lines.push(`note: ${MACHINE_NO_PACKAGE}`);
    if (failing.some((h) => h.place !== 'machine')) lines.push('Run "ivk hooks install" to add or update them.');
    // What each chosen harness's hooks cannot show, such as whether the harness trusts them.
    lines.push(...chosen.flatMap((a) => a.statusNotes ?? []));
    if (existsSync(join(root, WORKFLOW))) lines.push(ACTIONS_POLICY_NOTE);
    if (local) lines.push(LOCAL_ONLY_NOTE);
    return { exitCode, stdout: lines.join('\n'), stderr: '' };
  });
}
