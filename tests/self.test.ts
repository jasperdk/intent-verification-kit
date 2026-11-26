import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { changeDigests } from '../src/change/digest.js';
import { changesDir, loadChange } from '../src/change/load.js';
import { runValidate } from '../src/commands/validate.js';

const root = fileURLToPath(new URL('..', import.meta.url));

// OpenIntend is built with itself: its own intent files must always validate.
test("OpenIntend's own repository validates", () => {
  const result = runValidate({ cwd: root, json: true });
  const out = JSON.parse(result.stdout);
  expect(out.errors).toBe(0);
  expect(out.files.length).toBeGreaterThan(0);
  expect(result.exitCode).toBe(0);
});

/**
 * Approvals that were already stale on `main` when this test was written, as
 * `<change> <seq>`. There were none: every recorded approval was current.
 */
const STALE_ON_MAIN: string[] = [];

// Learning `flow: 2` must not make any recorded old-flow approval stale.
test("every recorded approval of this repository's old-flow changes is still current", () => {
  const open = readdirSync(changesDir(root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'archive')
    .map((entry) => loadChange(root, entry.name))
    .filter((change) => change.flow !== 2);
  const stale = open.flatMap((change) => {
    const digests = changeDigests(change);
    return change.approvals
      .filter((approval) => approval.digest !== digests[approval.step])
      .map((approval) => `${change.id} ${approval.seq}`);
  });
  expect(stale.filter((entry) => !STALE_ON_MAIN.includes(entry))).toEqual([]);
});
