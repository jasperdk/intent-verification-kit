import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
export const BIN = fileURLToPath(new URL('../../bin/openintend.js', import.meta.url));

/** The newest modification time under `path`, folders included (a file added or removed changes its folder's time). */
function newest(path: string): number {
  const stat = statSync(path);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let latest = stat.mtimeMs;
  for (const entry of readdirSync(path)) latest = Math.max(latest, newest(join(path, entry)));
  return latest;
}

/**
 * Whether the build that wrote `stamp` is still current: the stamp exists and is newer
 * than every one of `inputs` (files or folders, by path from `root`). A missing input
 * counts as changed.
 */
export function upToDate(root: string, inputs: string[], stamp: string): boolean {
  const stampFile = join(root, stamp);
  if (!existsSync(stampFile)) return false;
  const built = statSync(stampFile).mtimeMs;
  return inputs.every((input) => existsSync(join(root, input)) && newest(join(root, input)) < built);
}

/** What both builds read besides their sources. */
const SHARED = ['tsconfig.json', 'package.json', 'package-lock.json', 'node_modules/typescript/package.json'];

/** Where the stamps are kept: outside `dist`, which is published. */
const STAMPS = 'node_modules/.cache/openintend';

/** Run `tsc` with `args` unless `output` exists and the build that wrote `stamp` is newer than every input. */
function build(args: string[], inputs: string[], output: string, stamp: string): void {
  if (existsSync(join(REPO, output)) && upToDate(REPO, [...inputs, ...SHARED], stamp)) return;
  // On Windows `npx` is a .cmd file, which Node starts only through a shell.
  execFileSync('npx', ['tsc', ...args], { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });
  mkdirSync(dirname(join(REPO, stamp)), { recursive: true });
  writeFileSync(join(REPO, stamp), '');
}

/**
 * Vitest global setup: acceptance tests run the built binary, and the evals code (which
 * the stop hook tests use) is compiled to evals/.build. Each build is skipped while its
 * output is newer than its inputs: `openintend verify` starts vitest once per check, and
 * compiling twice before every check took longer than most checks.
 */
export default function setup(): void {
  build([], ['src'], 'dist/cli.js', `${STAMPS}/dist.built`);
  build(['-p', 'tsconfig.evals.json'], ['src', 'evals/src', 'tsconfig.evals.json'], 'evals/.build/evals/src/cli.js', `${STAMPS}/evals.built`);
}
