// guard-line-facts, rule K: what `archive` would refuse on the base branch is a finding,
// beyond the gates, for an archive in the pull request and for a queued one. Refusals that
// depend on the agent's machine are left alone, and a queued change that only waits for the
// owner's acceptance passes.
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { writeQueueRecord } from '../../src/archive/queue.js';
import { readRuns } from '../../src/verify/record.js';
import { flow2Files, project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archiveOrQueue, copy, correctsNothing, decisionTaken, selectedChange, selectedSpec, verified } from './refused-archive.js';

vi.setConfig({ testTimeout: 120_000 });

const HIGH_INTENT = `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n## Constraints\n### Constraint: A\nx\n## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

test('a refusal of archive that is no gate is a finding', () => {
  const cases: Array<[string, (queued: boolean) => { base: string; head: string }, string, RegExp]> = [
    ['what it corrects', correctsNothing, 'fix', /corrects: "ghost" is not an archived change/],
    ['a decision record', decisionTaken, 'dup', /keep-it-plain/],
  ];
  for (const [what, make, id, refusal] of cases) {
    for (const queued of [false, true]) {
      const { base, head } = make(queued);
      for (const allowOwnerStep of [false, true]) {
        const label = `${what}, ${queued ? 'queued' : 'archived'}, ${allowOwnerStep ? 'with' : 'without'} the label`;
        const r = guard({ base, head, allowOwnerStep });
        const found = r.violations.filter((v) => v.includes(`-${id}`) || v.includes(`ivk/changes/${id}`)).filter((v) => /archive( --queue)? refuses it/.test(v));
        expect(found.length, `${label}:\n${r.violations.join('\n')}`).toBeGreaterThan(0);
        expect(found.join('\n'), label).toMatch(refusal);
      }
    }
  }
});

test("refusals of the agent's machine are left alone", () => {
  for (const queued of [false, true]) {
    const head = project(selectedChange('plain', { capability: 'c-plain' }));
    verified(head, 'plain');
    const base = copy(head);
    archiveOrQueue(head, 'plain', queued);
    const r = guard({ base, head });
    expect(r.violations, `${queued ? 'queued' : 'archived'}:\n${r.violations.join('\n')}`).toEqual([]);
  }
});

test('a queued change that waits for the acceptance passes', () => {
  const unchecked = selectedSpec('c-high').replace(/- CHECK: `[^`]*holds[^`]*`/, '- CHECK: none (by hand)');
  expect(unchecked).not.toBe(selectedSpec('c-high'));
  const files = selectedChange('high', { capability: 'c-high', risk: 'high', intent: HIGH_INTENT });
  files['ivk/changes/high/specs/c-high/spec.md'] = unchecked;
  const head = project(files);
  verified(head, 'high');
  const base = copy(head);
  archiveOrQueue(head, 'high', true);
  const r = guard({ base, head });
  expect(r.violations, r.violations.join('\n')).toEqual([]);
});

// A queued change is judged as archive --queue judges it: a check the archive job could not
// answer, one that is no test selection, is a refusal, with or without the label.
test('a queued change whose check is no test selection is a finding', () => {
  const base = project(flow2Files('plain', { capability: 'c-plain' }));
  makeVerified(base, 'plain');
  const head = copy(base);
  const dir = join(head, 'ivk/changes/plain');
  const run = readRuns(dir).at(-1)!;
  expect(run.ok).toBe(true);
  writeQueueRecord(dir, { run: run.n, intent: run.intent, spec: run.spec, queued_on: '' });
  for (const allowOwnerStep of [false, true]) {
    const r = guard({ base, head, allowOwnerStep });
    const found = r.violations.filter((v) => v.startsWith('ivk/changes/plain: queued for the archive, but ivk archive --queue refuses it'));
    expect(found.length, r.violations.join('\n')).toBeGreaterThan(0);
    expect(found.join('\n')).toMatch(/is no test selection/);
  }
});
