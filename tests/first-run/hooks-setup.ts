// The installed hooks of first-run, run as Claude Code and git run them.
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { REPO } from '../helpers/build.js';
import { temporaryFolder } from '../helpers/temp-root.js';

export const SETTINGS = '.claude/settings.json';

/** The command of the installed entry for `event` ('PreToolUse' or 'Stop'). */
export function hookCommand(root: string, event: 'PreToolUse' | 'Stop'): string {
  const settings = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  return settings.hooks[event][0].hooks[0].command as string;
}

/**
 * A folder for PATH: node, sh and git, a fake `npx` that only logs that it was called,
 * and, when asked, an `ivk` on the path that runs this repository's CLI.
 */
export function pathWith(options: { ivk?: boolean } = {}): { bin: string; npxLog: string } {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-first-run-bin-')));
  const bin = join(base, 'bin');
  mkdirSync(bin);
  for (const tool of ['sh', 'git', 'cat', 'dirname', 'basename', 'tr']) {
    const at = execFileSync('/bin/sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).trim();
    symlinkSync(at, join(bin, tool));
  }
  symlinkSync(process.execPath, join(bin, 'node'));
  const npxLog = join(base, 'npx.log');
  writeFileSync(join(bin, 'npx'), `#!/bin/sh\necho "$*" >> '${npxLog}'\nexit 1\n`);
  chmodSync(join(bin, 'npx'), 0o755);
  if (options.ivk) {
    writeFileSync(join(bin, 'ivk'), `#!/bin/sh\nexec '${process.execPath}' '${join(REPO, 'bin', 'ivk.js')}' "$@"\n`);
    chmodSync(join(bin, 'ivk'), 0o755);
  }
  return { bin, npxLog };
}

/** The project's own install of the CLI: node_modules/ivk, linked to this repository. */
export function installIntoProject(root: string): void {
  mkdirSync(join(root, 'node_modules', '.bin'), { recursive: true });
  symlinkSync(REPO, join(root, 'node_modules', 'ivk'));
  symlinkSync(join('..', 'ivk', 'bin', 'ivk.js'), join(root, 'node_modules', '.bin', 'ivk'));
}

/** Run a hook command as Claude Code does: through the shell, with the project in CLAUDE_PROJECT_DIR. */
export function runHook(command: string, root: string, bin: string, input: unknown) {
  const r = spawnSync('/bin/sh', ['-c', command], {
    cwd: root,
    input: JSON.stringify(input),
    encoding: 'utf8',
    env: { ...temporaryFolder(), PATH: bin, HOME: dirname(bin), CLAUDE_PROJECT_DIR: root },
  });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

export const npxCalls = (log: string) => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : []);
