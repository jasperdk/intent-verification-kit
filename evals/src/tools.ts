import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { repoRoot } from './paths.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../src/temp.js';

/** The compiled stop rule, which the global test setup builds to `evals/.build`. */
const COMPILED = ['evals', '.build', 'evals', 'src'];

/**
 * A temporary folder holding a copy of Intent Verification Kit (the built tool, its adapters
 * and its two dependencies), the compiled stop hook, and `binDir` with the shim `ivk`
 * for POSIX shells and for `cmd`. Workspaces reach Intent Verification Kit only through a shim,
 * so nothing in them leads to the repository.
 */
export function prepareTools(): { dir: string; binDir: string; stopHook: string } {
  const dir = makeTemporaryFolder('ivk-eval-tools-');
  try {
    return fill(dir);
  } catch (error) {
    removeTemporaryFolder(dir);
    throw error;
  }
}

/** Remove a tool folder `prepareTools` made. Without this call it is removed when the process ends. */
export function removeTools(tools: { dir: string }): void {
  removeTemporaryFolder(tools.dir);
}

function fill(dir: string): { dir: string; binDir: string; stopHook: string } {
  const root = repoRoot();
  const copy = (from: string[], to: string[]): void => {
    const source = join(root, ...from);
    if (!existsSync(source)) throw new Error(`${source}: missing; run "npm run build" and compile the evals first`);
    cpSync(source, join(dir, ...to), { recursive: true });
  };
  copy(['bin'], ['bin']);
  copy(['dist'], ['dist']);
  // For every arm, so the settings of an arm see the same tool: the skill's place and format come from here.
  copy(['adapters'], ['adapters']);
  copy(['package.json'], ['package.json']);
  copy(['node_modules', 'commander'], ['node_modules', 'commander']);
  copy(['node_modules', 'yaml'], ['node_modules', 'yaml']);
  copy([...COMPILED, 'stop.js'], ['evals', 'stop.js']);
  copy([...COMPILED, 'stop-hook.js'], ['evals', 'stop-hook.js']);

  const binDir = join(dir, 'shims');
  mkdirSync(binDir);
  const entry = join(dir, 'bin', 'ivk.js');
  for (const name of ['ivk']) {
    const posix = join(binDir, name);
    writeFileSync(posix, `#!/bin/sh\nexec node "${entry.split(sep).join('/')}" "$@"\n`);
    chmodSync(posix, 0o755);
    writeFileSync(join(binDir, `${name}.cmd`), `@echo off\r\nnode "${entry}" %*\r\n`);
  }

  return { dir, binDir, stopHook: join(dir, 'evals', 'stop-hook.js') };
}
