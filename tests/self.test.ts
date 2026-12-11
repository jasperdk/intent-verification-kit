import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { changeDigests } from '../src/change/digest.js';
import { changesDir, loadChange } from '../src/change/load.js';
import { runValidate } from '../src/commands/validate.js';

const root = fileURLToPath(new URL('..', import.meta.url));

// Intent Verification Kit is built with itself: its own intent files must always validate.
test("OpenIntend's own repository validates", () => {
  const result = runValidate({ cwd: root, json: true });
  const out = JSON.parse(result.stdout);
  expect(out.errors).toBe(0);
  expect(out.files.length).toBeGreaterThan(0);
  expect(result.exitCode).toBe(0);
}, 30_000);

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

// Approvals hash file content byte for byte, so git must not rewrite line endings
// under openintend/ on any platform.
test('git checks out openintend/ with LF line endings on every platform', () => {
  const rules = readFileSync(join(root, '.gitattributes'), 'utf8').split(/\r?\n/);
  expect(rules).toContain('openintend/** text eol=lf');
});

test("this repository's zones list its enforcement, and every pattern matches a file", async () => {
  const { inZone, matchingFiles, zonesIn } = await import('../src/guard/zones.js');
  const { patterns, issues } = zonesIn(root);
  expect(issues).toEqual([]);
  for (const pattern of patterns) expect(matchingFiles(root, pattern), pattern).not.toEqual([]);
  for (const path of [
    'src/guard/guard.ts',
    'src/guard/zones.ts',
    'src/hooks/rules.ts',
    'src/hooks/installed.ts',
    'adapters/claude-code/index.mjs',
    'scripts/ci-guard.mjs',
    'scripts/claude-hook.mjs',
    '.claude/settings.json',
    '.github/workflows/ci.yml',
    '.github/workflows/openintend-guard.yml',
    'src/change/approvals.ts',
    'src/change/gates.ts',
    'src/commands/approve.ts',
    'src/commands/accept.ts',
    'src/commands/verdict.ts',
    'src/commands/gate.ts',
    'src/commands/guard.ts',
    'src/commands/override.ts',
  ]) {
    expect(inZone(patterns, path), path).toBeDefined();
  }
  expect(inZone(patterns, 'src/commands/new.ts')).toBeUndefined();
  expect(inZone(patterns, 'README.md')).toBeUndefined();
});
