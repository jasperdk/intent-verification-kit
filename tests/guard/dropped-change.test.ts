// guard-gaps, rule L: an open change that holds the owner's approval or acceptance does not
// disappear unseen. Dropping it is the owner's decision, which the label `owner-step` covers.
import { appendFileSync, cpSync, mkdtempSync, realpathSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { guard } from '../../src/guard/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

const DIR = 'ivk/changes/demo';

/** A copy of the project as it is now: the base of a pull request. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

/** An approved open change `demo`, and the base that holds it. */
function approved(): { head: string; base: string } {
  const head = project(flow2Files('demo'));
  approveIntentAs(head, 'demo');
  return { head, base: baseOf(head) };
}

const dropped = (findings: string[]) => findings.filter((f) => /^ivk\/changes\/demo: .*dropped/.test(f));

/** Reported without the label, and a notice with it. */
function reported(base: string, head: string) {
  const without = guard({ base, head });
  expect(dropped(without.violations), without.violations.join('\n')).toHaveLength(1);
  const finding = dropped(without.violations)[0];
  expect(finding).toMatch(/owner/);
  expect(finding).toMatch(/owner-step/);
  expect(without.ownerStep).toContain(finding);
  const labelled = guard({ base, head, allowOwnerStep: true });
  expect(labelled.violations).toEqual([]);
  expect(dropped(labelled.notices)).toHaveLength(1);
}

test('an approved change that is deleted is a finding the label covers', () => {
  const whole = approved();
  rmSync(join(whole.head, DIR), { recursive: true });
  reported(whole.base, whole.head);

  const main = approved();
  rmSync(join(main.head, DIR, 'change.yaml'));
  reported(main.base, main.head);
});

test('an approval that went stale still makes the deletion visible', () => {
  const head = project(flow2Files('demo'));
  approveIntentAs(head, 'demo');
  appendFileSync(join(head, DIR, 'intents/cap/intent.md'), '\nEdited after the approval.\n');
  const base = baseOf(head);
  rmSync(join(head, DIR), { recursive: true });
  reported(base, head);
});

test('a change moved to another name is reported as dropped', () => {
  const { head, base } = approved();
  renameSync(join(head, DIR), join(head, 'ivk/changes/demo-two'));
  reported(base, head);
});

test('an unapproved change can be deleted, and an archived one is not dropped', () => {
  const head = project(flow2Files('demo'));
  const base = baseOf(head);
  rmSync(join(head, DIR), { recursive: true });
  expect(guard({ base, head }).violations).toEqual([]);

  const done = project(flow2Files('demo'));
  makeVerified(done, 'demo');
  const before = baseOf(done);
  expect(runArchive({ cwd: done, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(guard({ base: before, head: done }).violations).toEqual([]);
});
