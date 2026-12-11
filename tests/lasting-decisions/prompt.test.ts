import { expect, test, vi } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { acceptPrompt } from '../../src/commands/accept.js';
import { briefPrompt, intentPrompt } from '../../src/commands/approve.js';
import { approveIntentAs, words } from '../helpers/cli.js';
import { write } from '../helpers/project.js';
import { decideAs } from '../helpers/workflow.js';
import { archived, canonicalOf, commitAll, deltaChange, H, INTENT, INTENT_FILE, M, projectWith, read, ready, SPEC, SPEC_FILE, U, verify } from './setup.js';

// Each test makes projects, some with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const DELTA = 'openintend/changes/h/intents/cap/delta.md';
const at = (root: string) => loadChange(root, 'h').approvals.at(-1)!.at.slice(0, 10);

// The prompts are built by pure functions, and what those return is all a person is shown
// before the first question. No test here starts an owner's command.
const approve = (root: string) => intentPrompt(loadChange(root, 'h'), false, 80);
const accept = (root: string) => acceptPrompt(loadChange(root, 'h'), 80);
/** The end of a prompt, from the last place `from` stands: what is directly above the question. */
function last(prompt: string, from: string): string {
  expect(prompt).toContain(from);
  return words(prompt.slice(prompt.lastIndexOf(from)));
}
const move = (root: string, file: string, from: string, to: string) => {
  expect(read(root, file)).toContain(from);
  write(root, { [file]: read(root, file).replace(from, to) });
};

test('a first approval shows nothing about an earlier one', () => {
  expect(approve(projectWith(H))).not.toContain('since the approval');
});

test('when a moved item is all that changed, the text it replaces is shown as it was and as it is now', () => {
  const root = projectWith(H, M);
  commitAll(root, 'drafted');
  approveIntentAs(root, 'h');
  archived(root, 'm');
  commitAll(root, 'archive m');
  const shown = approve(root);
  const block = last(shown, 'What differs since the approval');
  expect(block).toBe(
    `What differs since the approval of ${at(root)}: ` +
      'cap: Outcome "O": this change still replaces it with the same text, but the text it replaces moved ' +
      'It was: Something is true. It is now: Something is always true. ',
  );
  // The whole summary still stands above it.
  const above = words(shown.slice(0, shown.lastIndexOf('What differs since the approval')));
  for (const part of ['Outcomes', 'Something else is true.', 'A new thing is true.', 'Unchanged: 3 constraints', 'Full text:', 'This approval covers:', 'You will be asked once more']) {
    expect(above).toContain(part);
  }
});

test('a corrected delta shows the old and the new text of each item that differs, and no unrelated one', () => {
  const root = projectWith(H, M, U);
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  archived(root, 'm');
  archived(root, 'u');
  commitAll(root, 'archived m and u');
  move(root, DELTA, 'Something else is true.', 'Something else is always true.');
  move(root, DELTA, '### Outcome: N\nA new thing is true.', '### Outcome: N2\nA newer thing is true.');
  commitAll(root, 'corrected');
  const block = last(approve(root), 'What differs since the approval');
  expect(block).toContain('cap: Outcome "O" It was: Something else is true. It is now: Something else is always true.');
  expect(block).toContain('cap: Outcome "N" It was: A new thing is true. It is now: (not there)');
  expect(block).toContain('cap: Outcome "N2" It was: (not there) It is now: A newer thing is true.');
  // Constraint B came with the unrelated archive: nothing this change decides.
  expect(block).not.toContain('Constraint "B"');
});

test('an edited section, a setting and a capability that came or went are shown too', () => {
  const dir = 'openintend/changes/h';
  const { [DELTA]: _i, [`${dir}/specs/cap/delta.md`]: _s, ...rest } = H;
  const root = projectWith({ ...canonicalOf('cap2'), ...rest, [`${dir}/intents/new/intent.md`]: INTENT, [`${dir}/specs/new/spec.md`]: SPEC });
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  move(root, `${dir}/intents/new/intent.md`, '## Intent\nwhy\n', '## Intent\nbecause\n');
  move(root, `${dir}/change.yaml`, 'risk: high\n', 'risk: standard\nloop:\n  max_rounds: 9\n');
  write(root, { [`${dir}/intents/cap2/delta.md`]: '# Delta: cap2\n## REMOVED Constraints\n### Constraint: A\n' });
  const block = last(approve(root), 'What differs since the approval');
  expect(block).toContain('risk It was: high It is now: standard');
  expect(block).toContain('loop.max_rounds It was: (not there) It is now: 9');
  expect(block).toContain('new: Intent It was: why It is now: because');
  expect(block).toContain('cap2: Constraint "A" It was: It reads well. It is now: (not there)');
});

test('an edit that changes no item says that the files were edited', () => {
  const root = projectWith(H);
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  move(root, DELTA, '# Delta: cap\n', '# Delta: cap\n\n');
  expect(last(approve(root), 'The files were')).toContain('The files were edited since the approval');
  // A comment in an item is no difference in what it says, and is still named.
  const two = projectWith(H);
  approveIntentAs(two, 'h');
  commitAll(two, 'approved');
  move(two, DELTA, 'A new thing is true.', 'A new thing is true.\n<!-- hidden -->');
  expect(last(approve(two), 'What differs since')).toContain('cap: Outcome "N": only its layout or a comment differs');
});

test('an intent sent back and unchanged says that nothing differs', () => {
  const root = projectWith(H);
  ready(root, 'h', false);
  commitAll(root, 'approved');
  decideAs(root, 'h', 'revise-intent', 'wrong');
  expect(last(approve(root), 'Nothing differs')).toContain(`Nothing differs from the text approved on ${at(root)}.`);
});

test('when the earlier text cannot be found the prompt says so and names the moved items', () => {
  const root = projectWith(H);
  approveIntentAs(root, 'h');
  move(root, INTENT_FILE, 'Something is true.', 'Something is always true.');
  expect(last(approve(root), 'The text')).toBe(
    `The text you approved on ${at(root)} cannot be found; moved: cap: Outcome "O" altered by another archive `,
  );
  // Without the named items on record either, the capabilities are what can be named.
  const older = projectWith(H);
  approveIntentAs(older, 'h');
  const change = loadChange(older, 'h');
  for (const approval of change.approvals) delete (approval as { bound?: unknown }).bound;
  saveChange(change);
  move(older, INTENT_FILE, 'Something is true.', 'Something is always true.');
  expect(last(approve(older), 'The text')).toContain('cannot be found; moved: something in cap, which cannot be told');
});

test('approve --all shows the same block above the question of each change', () => {
  const other = deltaChange('i', { intent: '## ADDED Outcomes\n### Outcome: Q\nq\n' });
  const root = projectWith(H, M, other);
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  archived(root, 'm');
  const shown = words(briefPrompt(loadChange(root, 'h'), 1, 2, 80));
  expect(shown).toMatch(/Full text: \S+ What differs since the approval of \S+ cap: Outcome "O": this change still .*? It is now: Something is always true\. $/);
  // The change nobody approved before has no block.
  expect(briefPrompt(loadChange(root, 'i'), 2, 2, 80)).not.toContain('What differs');
});

test('text that moves again after the prompt was shown gives another prompt, which the recording compares', () => {
  const root = projectWith(H);
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  move(root, INTENT_FILE, 'Something is true.', 'Something is always true.');
  const shown = approve(root);
  expect(words(shown)).toContain('It is now: Something is always true.');
  expect(approve(root)).toBe(shown);
  move(root, INTENT_FILE, 'Something is always true.', 'Something is never true.');
  expect(approve(root)).not.toBe(shown);
});

test('an acceptance asked again ends with the names of what changed', () => {
  const root = projectWith(H);
  ready(root, 'h', false);
  expect(accept(root)).not.toContain('since acceptance');
  decideAs(root, 'h', 'accept-with-gaps', 'read by hand');
  const on = loadChange(root, 'h').decisions[0].at.slice(0, 10);
  move(root, 'openintend/changes/h/specs/cap/delta.md', 'It SHALL do n.', 'It SHALL do n well.');
  move(root, SPEC_FILE, 'It SHALL work.', 'It SHALL always work.');
  move(root, SPEC_FILE, 'none (read by hand)', 'none (nobody looked)');
  verify(root, 'h');
  const shown = accept(root);
  expect(last(shown, 'What changed since')).toBe(
    `What changed since acceptance 1 of ${on}: - the change's own files changed - cap: Criterion "C" altered by another archive ` +
      '- unchecked row cap: Constraint "A" reworded ',
  );
  const above = words(shown.slice(0, shown.lastIndexOf('What changed since')));
  for (const part of ['Not shown by any check:', 'constraint / A: nobody looked', 'constraint / E: looked at by hand', 'Every row:']) expect(above).toContain(part);
});

test('an acceptance asked after a fix, and one whose text was not recorded, say what can be said', () => {
  const root = projectWith(H);
  ready(root, 'h', false);
  decideAs(root, 'h', 'fix', 'wrong');
  verify(root, 'h');
  expect(last(accept(root), 'Nothing')).toContain('Nothing that acceptance 1 was made on changed since');

  const older = projectWith(H);
  ready(older, 'h');
  const change = loadChange(older, 'h');
  for (const decision of change.decisions) delete (decision as { bound?: unknown }).bound;
  saveChange(change);
  move(older, SPEC_FILE, '- CHECK: `check-x`', '- CHECK: `check-y`');
  verify(older, 'h');
  expect(last(accept(older), 'Acceptance 1')).toContain('did not record what it was made on, so what changed since cannot be named; the merged spec is another one');
});
