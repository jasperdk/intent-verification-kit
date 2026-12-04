import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
export const BIN = fileURLToPath(new URL('../../bin/openintend.js', import.meta.url));

/** Vitest global setup: acceptance tests run the built binary. */
export default function setup(): void {
  // On Windows `npx` is a .cmd file, which Node starts only through a shell.
  execFileSync('npx', ['tsc'], { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });
  // The evals code (and the stop hook tests use) is compiled to evals/.build.
  execFileSync('npx', ['tsc', '-p', 'tsconfig.evals.json'], { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });
}
