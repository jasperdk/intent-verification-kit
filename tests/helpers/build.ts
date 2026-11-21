import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
export const BIN = fileURLToPath(new URL('../../bin/openintend.js', import.meta.url));

/** Vitest global setup: acceptance tests run the built binary. */
export default function setup(): void {
  execFileSync('npx', ['tsc'], { cwd: REPO, stdio: 'inherit' });
}
