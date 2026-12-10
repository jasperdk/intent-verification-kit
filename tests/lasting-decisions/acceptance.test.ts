import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { shownNow, stillShown } from '../../src/change/gates.js';
import { loadChange, saveChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { decideAs } from '../helpers/workflow.js';
import {
  archive,
  archived,
  canonicalOf,
  criterion,
  deltaChange,
  gatesOf,
  H,
  INTENT,
  INTENT_FILE,
  NOW,
  projectWith,
  read,
  ready,
  SPEC,
  SPEC_FILE,
  U,
  verify,
} from './setup.js';

// Each test makes projects, some with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const loadLine = (root: string) => JSON.parse(read(root, 'openintend/ledger.jsonl').trim().split('\n').at(-1)!) as Record<string, unknown>;
const accept = (root: string, id = 'h') => gatesOf(root, id).accept;
/** Edit a canonical file as the archive of another change would leave it. */
const move = (root: string, file: string, from: string, to: string) => {
  const text = read(root, file);
  expect(text).toContain(from);
  write(root, { [file]: text.replace(from, to) });
};
/** Make the latest acceptance look like one recorded before this change. */
function forget(root: string, id = 'h') {
  const change = loadChange(root, id);
  for (const decision of change.decisions) delete (decision as { bound?: unknown }).bound;
  saveChange(change);
}

// An acceptance survives an unrelated archive

test('an unrelated archive leaves the acceptance current and the checks must pass again', () => {
  const root = projectWith(H, U);
  ready(root, 'h');
  archived(root, 'u');
  expect(gatesOf(root, 'h')).toMatchObject({
    intent: { open: true },
    accept: { open: true, by: 'test:reviewer' },
    archive: { open: false, reason: 'verified against other files' },
  });
  expect(runGate({ cwd: root, change: 'h', step: 'accept' }).exitCode).toBe(0);
  // A failing check on the new merged text still refuses; a passing one archives, and nobody is asked.
  const failing = runArchive({ cwd: root, change: 'h', now: NOW, runner: (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: '' }) });
  expect(failing.exitCode).toBe(1);
  expect(failing.stderr).toContain('failed');
  expect(archive(root, 'h').exitCode).toBe(0);
  expect(loadLine(root)).toMatchObject({ id: 'h', review: { decision: 'accept-with-gaps', revisions: 1 } });
  expect(read(root, INTENT_FILE)).toContain('### Constraint: B');
});

test('an unrelated archive of another capability the change touches leaves the acceptance current', () => {
  const root = project({
    ...canonicalOf('cap'),
    ...canonicalOf('cap2'),
    ...H,
    'openintend/changes/h/change.yaml': `${H['openintend/changes/h/change.yaml']}capabilities: [cap2]\n`,
  });
  ready(root, 'h');
  move(root, 'openintend/intents/cap2/spec.md', 'It SHALL work.', 'It SHALL work well.');
  expect(accept(root)).toMatchObject({ open: true });
  move(root, 'openintend/intents/cap2/spec.md', 'none (read by hand)', 'none (nobody looked)');
  expect(accept(root)).toEqual({ open: false, reason: 'stale: unchecked row cap2: Constraint "A" reworded' });
});

test('a row that is no longer unchecked ends no acceptance', () => {
  const root = projectWith(H);
  ready(root, 'h');
  move(root, SPEC_FILE, '- CHECK: none (read by hand)', '- CHECK: `check-a`');
  expect(accept(root)).toMatchObject({ open: true, by: 'test:reviewer' });
});

// An acceptance ends when what it was made on changed

test("an edit of the change's own files ends the acceptance and the reason says so", () => {
  const root = projectWith(H);
  ready(root, 'h');
  move(root, 'openintend/changes/h/specs/cap/delta.md', 'It SHALL do n.', 'It SHALL do n well.');
  expect(accept(root)).toEqual({ open: false, reason: "stale: the change's own files changed" });
  const gate = runGate({ cwd: root, change: 'h', step: 'accept' });
  expect(gate.exitCode).toBe(1);
  expect(gate.stdout).toContain("stale: the change's own files changed");
});

test('an edit of the intent ends the acceptance, also after the intent is approved again', () => {
  const root = projectWith(H);
  ready(root, 'h');
  move(root, 'openintend/changes/h/intents/cap/delta.md', 'A new thing is true.', 'A newer thing is true.');
  expect(accept(root)).toEqual({ open: false, reason: 'intent closed' });
  approveIntentAs(root, 'h');
  expect(accept(root)).toEqual({ open: false, reason: "stale: the change's own files changed" });
});

test('a criterion the change names, altered, removed or added by another archive, ends the acceptance', () => {
  for (const [from, to, how] of [
    ['It SHALL work.', 'It SHALL always work.', 'Criterion "C" altered'],
    ['### Criterion: C\n', '### Criterion: Z\n', 'Criterion "C" removed'],
    ['## Constraint Checks', `${criterion('cn', 'O', 'It SHALL be theirs.', 'check-z')}## Constraint Checks`, 'Criterion "CN" added'],
  ]) {
    const root = projectWith(H);
    ready(root, 'h');
    move(root, SPEC_FILE, from, to);
    const gate = accept(root);
    expect(gate.open).toBe(false);
    expect(gate).toMatchObject({ reason: expect.stringContaining(`stale: cap: ${how} by another archive`) });
  }
});

test('an outcome the change names that moved ends the acceptance, also after the intent is approved again', () => {
  const root = projectWith(H);
  ready(root, 'h');
  move(root, INTENT_FILE, 'Something is true.', 'Something is always true.');
  expect(gatesOf(root, 'h').intent).toEqual({ open: false, reason: 'canonical changed: cap: Outcome "O" altered by another archive' });
  expect(accept(root)).toEqual({ open: false, reason: 'intent closed' });
  approveIntentAs(root, 'h');
  expect(gatesOf(root, 'h').intent.open).toBe(true);
  // The merged text is what it was, because the delta replaces O; what it replaces is not.
  expect(accept(root)).toEqual({ open: false, reason: 'stale: cap: Outcome "O" altered by another archive' });
});

test('a constraint and the constraint check of the same name are told apart', () => {
  const both = deltaChange('h', {
    intent: '## MODIFIED Constraints\n### Constraint: X\nIt is very fast.\n',
    spec: '## MODIFIED Constraint Checks\n### Constraint: X\n- CHECK: `check-x2`\n',
  });
  // Only the check moved.
  const one = projectWith(both);
  ready(one, 'h');
  move(one, SPEC_FILE, '- CHECK: `check-x`', '- CHECK: `check-other`');
  expect(accept(one)).toEqual({ open: false, reason: 'stale: cap: Constraint check "X" altered by another archive' });
  // Only the constraint moved.
  const two = projectWith(both);
  ready(two, 'h');
  move(two, INTENT_FILE, 'It is fast.', 'It is quick.');
  approveIntentAs(two, 'h');
  expect(accept(two)).toEqual({ open: false, reason: 'stale: cap: Constraint "X" altered by another archive' });
});

test('a row that became unchecked, or is unchecked in other words, ends the acceptance', () => {
  const cases: Array<[string, (root: string) => void, string]> = [
    [
      'a new unchecked row',
      (root) => {
        move(root, INTENT_FILE, '## Out of Scope', '### Constraint: D\nIt is kind.\n## Out of Scope');
        write(root, { [SPEC_FILE]: `${read(root, SPEC_FILE)}### Constraint: D\n- CHECK: none (ask people)\n` });
      },
      'unchecked row cap: Constraint "D" is new',
    ],
    ['a check taken away', (root) => move(root, SPEC_FILE, '- CHECK: `check-x`', '- CHECK: none (too slow)'), 'unchecked row cap: Constraint "X" is new'],
    ['another reason', (root) => move(root, SPEC_FILE, 'none (read by hand)', 'none (nobody looked)'), 'unchecked row cap: Constraint "A" reworded'],
    ['another statement', (root) => move(root, INTENT_FILE, 'It reads well.', 'It reads like a novel.'), 'unchecked row cap: Constraint "A" reworded'],
  ];
  for (const [what, act, reason] of cases) {
    const root = projectWith(H);
    ready(root, 'h');
    act(root);
    expect(gatesOf(root, 'h').intent.open, what).toBe(true);
    expect(accept(root), what).toEqual({ open: false, reason: `stale: ${reason}` });
  }
});

test('a change with complete files is bound to the whole canonical files', () => {
  const dir = 'openintend/changes/h';
  const { [`${dir}/intents/cap/delta.md`]: _i, [`${dir}/specs/cap/delta.md`]: _s, ...rest } = H;
  const complete = { ...rest, [`${dir}/intents/cap/intent.md`]: INTENT, [`${dir}/specs/cap/spec.md`]: SPEC, ...canonicalOf('cap2') };
  const root = projectWith({ ...complete, [`${dir}/change.yaml`]: `${rest[`${dir}/change.yaml`]}capabilities: [cap2]\n` });
  ready(root, 'h');
  move(root, 'openintend/intents/cap2/spec.md', 'It SHALL work.', 'It SHALL work well.');
  expect(accept(root).open).toBe(true);
  move(root, SPEC_FILE, 'It SHALL work.', 'It SHALL always work.');
  expect(accept(root)).toEqual({ open: false, reason: 'stale: cap: the canonical spec changed' });
});

test('several reasons are all named', () => {
  const root = projectWith(H);
  ready(root, 'h');
  move(root, 'openintend/changes/h/specs/cap/delta.md', 'It SHALL do n.', 'It SHALL do n well.');
  move(root, SPEC_FILE, 'It SHALL work.', 'It SHALL always work.');
  move(root, SPEC_FILE, 'none (read by hand)', 'none (nobody looked)');
  expect(accept(root)).toEqual({
    open: false,
    reason: 'stale: the change\'s own files changed; cap: Criterion "C" altered by another archive; unchecked row cap: Constraint "A" reworded',
  });
});

test('canonical text that moved since the prompt was shown is another prompt, although the merged text is the same', () => {
  const root = projectWith(H);
  ready(root, 'h', false);
  const shown = shownNow(loadChange(root, 'h'));
  expect(stillShown(loadChange(root, 'h'), shown)).toBe(true);
  // Criterion C is replaced by the change, so the merged text stays as it was shown.
  move(root, SPEC_FILE, 'It SHALL work.', 'It SHALL always work.');
  const now = shownNow(loadChange(root, 'h'));
  expect([now.intent, now.spec]).toEqual([shown.intent, shown.spec]);
  expect(stillShown(loadChange(root, 'h'), shown)).toBe(false);
});

test('the five acceptances of docs-split: the second and third are not asked, the fifth is', () => {
  const second = deltaChange('second', {
    intent: '## ADDED Constraints\n### Constraint: B\nIt is small.\n',
    spec: '## ADDED Constraint Checks\n### Constraint: B\n- CHECK: `check-b`\n',
  });
  const third = deltaChange('third', {
    intent: '## ADDED Outcomes\n### Outcome: P\nIt is there.\n',
    spec: `## ADDED Criteria\n${criterion('CP', 'P', 'It SHALL be there.', 'check-p')}`,
  });
  const root = projectWith(H, second, third);
  ready(root, 'h'); // 1
  archived(root, 'second'); // 2
  verify(root, 'h');
  expect(accept(root).open).toBe(true);
  archived(root, 'third'); // 3
  verify(root, 'h');
  expect(accept(root).open).toBe(true);
  expect(loadChange(root, 'h').decisions).toHaveLength(1);
  // 5: the change corrects a CHECK line of its own spec.
  move(root, 'openintend/changes/h/specs/cap/delta.md', '`check-n`', '`check-n-corrected`');
  verify(root, 'h');
  expect(accept(root).open).toBe(false);
  expect(archive(root, 'h').exitCode).toBe(1);
});

// Decisions recorded before this change

test('an acceptance recorded without what it was made on stays bound to the whole merged text', () => {
  const root = projectWith(H);
  ready(root, 'h');
  forget(root);
  expect(accept(root)).toMatchObject({ open: true, by: 'test:reviewer' });
  verify(root, 'h');
  expect(accept(root)).toMatchObject({ open: true });
  move(root, SPEC_FILE, '- CHECK: `check-x`', '- CHECK: `check-y`');
  expect(accept(root)).toEqual({ open: false, reason: 'stale' });
});

test('a record of what an acceptance was made on that cannot be read is a broken project file', () => {
  const root = projectWith(H);
  ready(root, 'h');
  const file = join(root, 'openintend/changes/h/change.yaml');
  const text = readFileSync(file, 'utf8');
  expect(text).toMatch(/bound:\n {6}own: /);
  writeFileSync(file, text.replace(/( {4}bound:)\n {6}own: .*\n/, '$1\n      own: 7\n'));
  const gate = runGate({ cwd: root, change: 'h', step: 'intent' });
  expect(gate.exitCode).toBe(2);
  expect(gate.stderr).toContain('Invalid reviews: entry 1');
});

test('a fix answer still closes the gate, whatever moved', () => {
  const root = projectWith(H);
  ready(root, 'h', false);
  decideAs(root, 'h', 'fix', 'wrong');
  move(root, SPEC_FILE, '- CHECK: `check-x`', '- CHECK: `check-y`');
  expect(accept(root)).toEqual({ open: false, reason: 'answered fix' });
});
