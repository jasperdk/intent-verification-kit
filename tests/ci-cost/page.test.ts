// ci-cost: docs/ci.md states what the suite costs before and after, from real runs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const RUN = String.raw`\[run \d+\]\(https://github\.com/jasperdk/intent-verification-kit/actions/runs/\d+\)`;

function section(): string {
  const page = readFileSync(join(REPO, 'docs/ci.md'), 'utf8');
  const at = page.indexOf('\n## What the suite costs\n');
  expect(at, 'the heading "What the suite costs"').toBeGreaterThan(-1);
  return page.slice(at + 1).split(/\n## /)[0];
}

test('ci-cost: the page states the saving from real runs, the job minutes first', () => {
  const text = section();
  // The job minutes of a code run first, then the test step: before and after, as medians.
  const minutes = text.search(/^\| Job minutes of a code run, median \| \d+ \| \d+ \|$/m);
  const step = text.search(/^\| Test step, median \| \d+ s \| \d+ s \|$/m);
  expect(minutes, 'the job minutes').toBeGreaterThan(-1);
  expect(step, 'the test step').toBeGreaterThan(minutes);
  // The before is the last twenty code runs on main before the pull request's commit, each named.
  const before = text.match(new RegExp(`^Before: .*$`, 'm'))?.[0] ?? '';
  expect(before.match(new RegExp(RUN, 'g')) ?? [], 'the twenty runs on main').toHaveLength(20);
  // The ten test files that took longest, before and after, with their seconds.
  for (const when of ['before', 'after']) {
    const at = text.indexOf(`\nThe ten test files that took longest, ${when}:\n`);
    expect(at, `the ten files, ${when}`).toBeGreaterThan(-1);
    const rows = text.slice(at).split('\n\n')[1].split('\n').filter((l) => /^\| `tests\/\S+\.test\.ts` \| \d+ \|$/.test(l));
    expect(rows, `the ten files, ${when}`).toHaveLength(10);
  }
});

test('ci-cost: the page names three pull request runs with their times', () => {
  const text = section();
  const rows = [...text.matchAll(new RegExp(`^\\| Pull request run \\| (\\d+) min (\\d+) s \\| ${RUN} \\|$`, 'gm'))];
  expect(rows.length, 'at least three runs').toBeGreaterThanOrEqual(3);
  // Each with its time from its start to the end of its last job, in minutes and seconds.
  for (const row of rows) expect(Number(row[2]), row[0]).toBeLessThan(60);
  expect(text).toMatch(/each is a code run/);
  // The ten minutes are not claimed here: they are ci-narrowed-runs'.
  expect(text).toMatch(/`ci-narrowed-runs`/);
});

test('ci-cost: the page names the workflow patch for the owner and its effect on job minutes', () => {
  const text = section();
  const patch = text.match(/^\*\*Workflow patch\.\*\* .*$/m)?.[0] ?? '';
  expect(patch, 'the paragraph "Workflow patch."').not.toBe('');
  // A patch handed to the owner on the issue, its effect on job minutes named before the wall time; or none found, said so.
  if (/\bnone\b/.test(patch)) return;
  expect(patch).toMatch(/https:\/\/github\.com\/jasperdk\/intent-verification-kit\/issues\/776/);
  const minutes = patch.indexOf('job minutes');
  expect(minutes, 'the effect on job minutes').toBeGreaterThan(-1);
  expect(patch.indexOf('wall time'), 'then the wall time').toBeGreaterThan(minutes);
  expect(patch).toMatch(/risk/);
});
