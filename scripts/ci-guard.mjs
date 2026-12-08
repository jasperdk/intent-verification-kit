#!/usr/bin/env node
// This repository's CI guard: a thin wrapper over `openintend guard` (after `npm run build`).
//
// The guard lives in the package (src/guard/). The CI guard workflow runs
// `node bin/openintend.js guard`; this file keeps `node scripts/ci-guard.mjs <base-ref>`
// working, and exports `guard` for the evals, which import it from here.
//
// Usage: node scripts/ci-guard.mjs <base-ref> [--head <dir>]
// GUARD_ALLOW_OWNER_STEP=1 reports the findings an owner step causes as notices; every
// other finding still fails.

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { guard: guardProjects } = await import(new URL('../dist/guard/guard.js', import.meta.url).href);

/** Compare two project folders. `bin` is accepted and ignored: gates are asked in-process. */
export function guard({ base, head, allowOwnerStep = false }) {
  return guardProjects({ base, head, allowOwnerStep });
}

async function main(argv) {
  if (!argv[0]) {
    console.error('Usage: node scripts/ci-guard.mjs <base-ref>');
    return 2;
  }
  const { buildProgram } = await import(new URL('../dist/cli.js', import.meta.url).href);
  await buildProgram().parseAsync(['node', 'openintend', 'guard', ...argv]);
  return process.exitCode ?? 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
