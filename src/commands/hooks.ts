import { hookStates, installHooks, type InstallOptions } from '../hooks/installed.js';
import { type CommandResult, requireProjectRoot, usageGuard } from '../project.js';

export interface HooksInstallOptions extends InstallOptions {
  cwd: string;
}

/** `openintend hooks install`: write the hooks; exit `2` when a file was left untouched. */
export function runHooksInstall(opts: HooksInstallOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const { lines, refused } = installHooks(root, opts);
    return { exitCode: refused.length > 0 ? 2 : 0, stdout: lines.join('\n'), stderr: refused.join('\n') };
  });
}

export interface HooksStatusOptions {
  cwd: string;
  json?: boolean;
}

/**
 * `openintend hooks status`: each hook and its state. Exit `1` when a hook the project
 * needs is not current, or the pre-push hook is there and not current.
 */
export function runHooksStatus(opts: HooksStatusOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const hooks = hookStates(root);
    const failing = hooks.filter((h) => h.state !== 'current' && !(h.id === 'git pre-push' && h.state === 'missing'));
    const exitCode = failing.length > 0 ? 1 : 0;
    if (opts.json) return { exitCode, stdout: JSON.stringify({ hooks }, null, 2), stderr: '' };
    const width = Math.max(...hooks.map((h) => h.id.length));
    const lines = hooks.map((h) => {
      const state = h.id === 'git pre-push' && h.state === 'missing' ? 'not installed (optional)' : h.state;
      return `${h.id.padEnd(width)}  ${state}  (${h.file})`;
    });
    if (failing.length > 0) lines.push('Run "openintend hooks install" to add or update them.');
    return { exitCode, stdout: lines.join('\n'), stderr: '' };
  });
}
