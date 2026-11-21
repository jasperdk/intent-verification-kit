import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate } from '../../src/commands/validate.js';
import { readLedger } from '../../src/ledger.js';
import { approveAs, cli } from '../helpers/cli.js';
import { changeFiles, HIGH_OK, LOW_OK, project, snapshot, STANDARD_OK, write } from '../helpers/project.js';
import { fillReport, makeReady, reviewAs } from '../helpers/workflow.js';

const NOW = new Date('2026-11-22T09:00:00Z');
const archive = (root: string, id = 'c1') => runArchive({ cwd: root, change: id, now: NOW });
const ledger = (root: string) => readLedger(readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8'));
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** Run archive expecting a refusal that leaves the project byte-identical. */
function refused(root: string, pattern: RegExp) {
  const before = snapshot(root);
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(pattern);
  expect(snapshot(root)).toEqual(before);
}

test('a new capability is published with its risk, history and one ledger event', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(STANDARD_OK);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
  expect(existsSync(join(root, 'openintend/changes/c1'))).toBe(false);
  const archived = 'openintend/changes/archive/2026-11-22-c1';
  expect(existsSync(join(root, archived, 'reviews/01/fidelity.md'))).toBe(true);
  expect(existsSync(join(root, archived, 'change.yaml'))).toBe(true);
  expect(ledger(root)).toEqual([
    expect.objectContaining({
      kind: 'event', id: 'c1',
      data: {
        v: 2, id: 'c1', date: '2026-11-22', risk: 'standard', implementer: 'agent:test',
        performers: { intent: 'human', design: 'agent:test', tasks: 'agent:test', implement: 'agent:test' },
        completeness: 100, correctness: 100, consistency: 90, alignment: 95, overall: 90,
        decision: 'accept', revisions: 1,
      },
    }),
  ]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('the ledger holds no reviewer names', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  archive(root);
  expect(read(root, 'openintend/ledger.jsonl')).not.toContain('test:reviewer');
});

test('archiving again exits 0 and writes nothing', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  archive(root);
  const before = snapshot(root);
  const again = archive(root);
  expect(again.exitCode).toBe(0);
  expect(again.stdout).toContain('already archived');
  expect(snapshot(root)).toEqual(before);
});

test('unknown change exits 2', () => {
  expect(archive(project(), 'nope').exitCode).toBe(2);
});

test.each(['intent', 'design', 'tasks', 'fidelity', 'archive'] as const)(
  'refused without a current %s approval',
  (step) => {
    const root = project(changeFiles('c1'));
    makeReady(root, 'c1');
    const change = loadChange(root, 'c1');
    change.approvals = change.approvals.filter((a) => a.step !== step);
    saveChange(change);
    refused(root, new RegExp(step));
  },
);

test('refused with no review', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  refused(root, /review/);
});

test.each(['correct', 'reopen'] as const)('refused when the latest review decided %s', (decision) => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  write(root, {
    'openintend/changes/c1/fidelity.md': read(root, 'openintend/changes/c1/fidelity.md').replace('commit 1', 'commit 2'),
  });
  reviewAs(root, 'c1', decision);
  refused(root, /latest review/);
});

test('refused when the canonical base changed after archive approval', () => {
  const root = project({ ...changeFiles('c1'), 'openintend/intents/cap/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  writeFileSync(join(root, 'openintend/intents/cap/intent.md'), STANDARD_OK.replace('why', 'edited elsewhere'));
  refused(root, /base changed/);
});

test('refused when an intent does not validate at the risk it would be stored with', () => {
  const root = project(changeFiles('c1', { intent: LOW_OK, risk: 'standard' }));
  makeReady(root, 'c1');
  refused(root, /missing-element/);
});

test('refused when a performer is not "human" or "agent:<name>"', () => {
  const root = project(changeFiles('c1'));
  write(root, {
    'openintend/changes/c1/change.yaml': read(root, 'openintend/changes/c1/change.yaml').replace('intent: human', 'intent: Ada Lovelace'),
  });
  makeReady(root, 'c1');
  refused(root, /performer/);
});

test('replacing one capability and adding another', () => {
  const replacement = STANDARD_OK.replace('why', 'a better why');
  const root = project({
    ...changeFiles('c1', { capability: 'old', intent: replacement }),
    'openintend/changes/c1/intents/group/new/intent.md': STANDARD_OK,
    'openintend/intents/old/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/old/intent.md')).toBe(replacement);
  expect(read(root, 'openintend/intents/group/new/intent.md')).toBe(STANDARD_OK);
  expect(ledger(root)).toHaveLength(1);
});

test('stored risk never falls when a capability is replaced', () => {
  const root = project({
    ...changeFiles('c1', { risk: 'low' }),
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  write(root, {
    'openintend/changes/c1/intents/cap/intent.md': STANDARD_OK + '## Ethical Considerations\nNone.\n',
  });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('a replaced capability with no stored risk keeps at least the project default', () => {
  const root = project({ ...changeFiles('c1', { risk: 'low' }), 'openintend/intents/cap/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
});

test('low risk without scenarios archives unscored and validates in a standard project', () => {
  const root = project(changeFiles('c1', { intent: LOW_OK, risk: 'low' }));
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: low\n');
  expect(ledger(root)[0].data).toMatchObject({ correctness: null, overall: null, completeness: 100 });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode).toBe(0);
  expect(validated.stdout).toContain('1 file(s), 0 error(s)');
});

test('an accepted deviation is in the event and the archived review', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  const file = join(root, 'openintend/changes/c1/fidelity.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('| C › S | met | test |', '| C › S | unmet | fails on empty input |'));
  reviewAs(root, 'c1', 'accept-deviation', 'empty input is out of scope for now');
  approveAs(root, 'c1', ['fidelity', 'archive']);
  expect(archive(root).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ decision: 'accept-deviation', correctness: 0, overall: 0 });
  expect(read(root, 'openintend/changes/archive/2026-11-22-c1/fidelity.md')).toContain(
    '- Reason: empty input is out of scope for now',
  );
});

test('both revisions are archived after a reopen', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  reviewAs(root, 'c1', 'reopen', 'misses the goal');
  refused(root, /./);
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': STANDARD_OK.replace('why', 'the real why') });
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1', 'commit 2');
  reviewAs(root, 'c1');
  approveAs(root, 'c1', ['fidelity', 'archive']);
  expect(archive(root).exitCode).toBe(0);
  const archived = join(root, 'openintend/changes/archive/2026-11-22-c1');
  expect(readdirSync(join(archived, 'reviews'))).toEqual(['01', '02']);
  expect(readFileSync(join(archived, 'reviews/01/intents/cap/intent.md'), 'utf8')).toBe(STANDARD_OK);
  expect(ledger(root)[0].data).toMatchObject({ revisions: 2, decision: 'accept' });
});

test('existing ledger lines are untouched and a legacy row with the same name counts as archived', () => {
  const legacy = '{"date":"2026-11-21","change":"old","risk":"standard","overall":90}\n';
  const root = project({ ...changeFiles('c1'), 'openintend/ledger.jsonl': legacy });
  makeReady(root, 'c1');
  archive(root);
  expect(read(root, 'openintend/ledger.jsonl').startsWith(legacy)).toBe(true);
  expect(ledger(root)).toHaveLength(2);
  expect(archive(root, 'old').stdout).toContain('already archived');
});

test('json output and the built binary', () => {
  const root = project(changeFiles('c1'));
  const refusedRun = cli(root, ['archive', 'c1', '--json']);
  expect(refusedRun.exitCode).toBe(1);
  expect(JSON.parse(refusedRun.stdout)).toMatchObject({ change: 'c1', archived: false });
  expect(JSON.parse(refusedRun.stdout).refusals.length).toBeGreaterThan(0);
  makeReady(root, 'c1');
  const ok = cli(root, ['archive', 'c1', '--json']);
  expect(ok.exitCode).toBe(0);
  expect(JSON.parse(ok.stdout)).toMatchObject({ change: 'c1', archived: true, capabilities: ['cap'] });
});

// Until archive merges deltas (deltas-and-authoring task 6), a change with a
// delta.md is refused, even when the delta file holds a valid complete intent.
test('a change with a delta.md is refused and leaves the project unchanged', () => {
  const files = changeFiles('c1');
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/intents/cap/capability.yaml': 'risk: standard\n',
    'openintend/changes/c1/intents/cap/delta.md': '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  makeReady(root, 'c1');
  const ledgerBefore = read(root, 'openintend/ledger.jsonl');
  refused(root, /cap\/delta\.md.*not supported/);
  expect(existsSync(join(root, 'openintend/intents/cap/delta.md'))).toBe(false);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(STANDARD_OK);
  expect(read(root, 'openintend/ledger.jsonl')).toBe(ledgerBefore);
});

test('a nested capability named delta.md is archived like any complete file', () => {
  const root = project({ ...changeFiles('c1'), 'openintend/changes/c1/intents/cap/delta.md/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(STANDARD_OK);
  expect(read(root, 'openintend/intents/cap/delta.md/intent.md')).toBe(STANDARD_OK);
});
