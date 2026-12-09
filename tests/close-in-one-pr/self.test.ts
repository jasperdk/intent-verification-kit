import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { answerOf, changesDir, loadChange } from '../../src/change/load.js';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** The intent gate as it was decided before this change: digest and whole canonical base. */
function openBefore(change: ReturnType<typeof loadChange>, hashes: ReturnType<typeof changeHashes>): boolean {
  const approval = change.approvals.filter((a) => a.step === 'intent').sort((a, b) => b.seq - a.seq)[0];
  if (!approval) return false;
  const revisions = change.decisions.filter((d) => answerOf(d.decision) === 'revise-intent').map((d) => d.seq);
  if (revisions.length > 0 && approval.seq <= Math.max(...revisions)) return false;
  return approval.digest === hashes.approval && approval.base === hashes.base;
}

// Constraint "Recorded approvals keep their state": every intent approval of this
// repository that the earlier rule finds current is current under the binding.
test("every intent gate of this repository's open changes that was open is still open", () => {
  const open = readdirSync(changesDir(root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'archive')
    .map((entry) => loadChange(root, entry.name))
    .filter((change) => change.flow === 2);
  expect(open.length).toBeGreaterThan(0);
  const closed = open.filter((change) => {
    const hashes = changeHashes(change);
    return openBefore(change, hashes) && !flowGates(change, hashes, []).intent.open;
  });
  expect(closed.map((change) => change.id)).toEqual([]);
});
