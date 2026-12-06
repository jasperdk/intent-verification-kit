import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { changeDigests } from '../../src/change/digest.js';
import { type Decision2, loadChange, nextSeq, saveChange } from '../../src/change/load.js';
import { runStatus } from '../../src/commands/status.js';
import { UsageError } from '../../src/project.js';
import { changeFiles, flow2Files, project, write } from '../helpers/project.js';

test('loads id, risk, performers and empty lists', () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const change = loadChange(root, 'c1');
  expect(change).toMatchObject({ id: 'c1', risk: 'high', implementer: 'agent:test' });
  expect(change.performers.intent).toBe('human');
  expect(change.approvals).toEqual([]);
  expect(change.reviews).toEqual([]);
});

test('unknown change is a usage error', () => {
  expect(() => loadChange(project(), 'nope')).toThrow(UsageError);
  expect(() => loadChange(project(), 'nope')).toThrow(/nope/);
});

test('archived changes are not open changes', () => {
  const root = project({ 'openintend/changes/archive/change.yaml': 'id: archive\n' });
  expect(() => loadChange(root, 'archive')).toThrow(UsageError);
});

test('a change ID cannot be a path', () => {
  expect(() => loadChange(project(changeFiles('c1')), '../changes/c1')).toThrow(UsageError);
});

test('unparseable change.yaml is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'risk: [oops\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/change\.yaml/);
});

test('id that differs from the folder name is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'id: other\nrisk: low\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/other/);
});

test('invalid risk is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'id: c1\nrisk: severe\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/severe/);
});

test('bootstrap approvals without a digest are ignored', () => {
  const root = project(
    changeFiles('c1', { extra: 'approvals:\n- { step: intent, by: "A", at: 2026-11-21, artefact_sha256: abc }\n' }),
  );
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('saving keeps unknown keys and comments', () => {
  const root = project(changeFiles('c1', { extra: '# keep me\ncustom: 42\n' }));
  const change = loadChange(root, 'c1');
  change.approvals.push({ seq: 1, step: 'intent', by: 'A', at: '2026-11-21T10:00:00.000Z', digest: 'd' });
  saveChange(change);
  const text = readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8');
  expect(text).toContain('# keep me');
  expect(text).toContain('custom: 42');
  expect(loadChange(root, 'c1').approvals).toEqual([
    { seq: 1, step: 'intent', by: 'A', at: '2026-11-21T10:00:00.000Z', digest: 'd' },
  ]);
  write(root, {});
});

test('a change without flow: 2 is flow 1 with no corrects, capabilities or decisions', () => {
  const change = loadChange(project(changeFiles('c1')), 'c1');
  expect(change.flow).toBe(1);
  expect(change.corrects).toEqual([]);
  expect(change.capabilities).toEqual([]);
  expect(change.decisions).toEqual([]);
});

test('flow, corrects and capabilities are read', () => {
  const root = project(flow2Files('c1', { extra: 'corrects:\n  - old-change\ncapabilities:\n  - cap\n  - other/nested\n' }));
  const change = loadChange(root, 'c1');
  expect(change.flow).toBe(2);
  expect(change.corrects).toEqual(['old-change']);
  expect(change.capabilities).toEqual(['cap', 'other/nested']);
});

test('an explicit flow: 1 is flow 1', () => {
  const root = project(changeFiles('c1', { extra: 'flow: 1\n' }));
  expect(loadChange(root, 'c1').flow).toBe(1);
});

test.each(['flow: 3', 'flow: "2"', 'flow: two'])('%s is a usage error', (line) => {
  const root = project(changeFiles('c1', { extra: `${line}\n` }));
  expect(() => loadChange(root, 'c1')).toThrow(UsageError);
  expect(() => loadChange(root, 'c1')).toThrow(/flow/);
});

test.each([
  ['corrects: old-change', /corrects/],
  ['corrects:\n  - 3', /corrects/],
  ['capabilities: cap', /capabilities/],
  ['capabilities:\n  - ../escape', /capabilities/],
  ['capabilities:\n  - ""', /capabilities/],
])('%s is a usage error', (lines, message) => {
  const root = project(flow2Files('c1', { extra: `${lines}\n` }));
  expect(() => loadChange(root, 'c1')).toThrow(UsageError);
  expect(() => loadChange(root, 'c1')).toThrow(message);
});

const DECISION: Decision2 = {
  seq: 2,
  n: 1,
  by: 'Test Reviewer',
  at: '2026-01-01T00:00:00.000Z',
  decision: 'accept',
  intent: 'i'.repeat(64),
  spec: 's'.repeat(64),
};

test('for flow 2 the entries of reviews: are decisions, and reviews stays empty', () => {
  const root = project(flow2Files('c1', { extra: `reviews:\n  - ${JSON.stringify(DECISION)}\n` }));
  const change = loadChange(root, 'c1');
  expect(change.decisions).toEqual([DECISION]);
  expect(change.reviews).toEqual([]);
  expect(nextSeq(change)).toBe(3);
});

test('saveChange keeps flow, corrects, capabilities and comments, and writes decisions as reviews:', () => {
  const root = project(flow2Files('c1', { extra: '# keep me\ncorrects:\n  - old-change\ncapabilities:\n  - cap\n' }));
  const change = loadChange(root, 'c1');
  change.decisions.push(DECISION);
  saveChange(change);
  const text = readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8');
  expect(text).toContain('flow: 2');
  expect(text).toContain('# keep me');
  const again = loadChange(root, 'c1');
  expect(again).toMatchObject({ flow: 2, corrects: ['old-change'], capabilities: ['cap'], decisions: [DECISION] });
});

test('saveChange of a flow 2 change with no decisions writes no reviews:', () => {
  const root = project(flow2Files('c1'));
  saveChange(loadChange(root, 'c1'));
  expect(readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8')).not.toContain('reviews');
});

// Captured on main before flow 2 existed: the digests of a change without `flow: 2`
// must stay byte-identical, or every recorded old-flow approval goes stale.
test('the step digests of a change without flow: 2 are byte-identical to before', () => {
  const root = project(changeFiles('c1'));
  expect(changeDigests(loadChange(root, 'c1'))).toEqual({
    intent: '973b7609cc4eba19d8af5d8f03c2957abc1940d07aa8b35a8bfe5850da15bf2e',
    design: '9fb9656a6a11ec64efd11b19f3683b9b312eb992b69e51dd6ac3375241b7fbdc',
    tasks: '0cc1ba358855c19b4e8c351751b6a5bb82e5a766d619c63e96150d571394e6ef',
    fidelity: 'e17f36754c410f1a864f818d1d9eb18c0c3de59f1730660083bfdd3f95a3a043',
    archive: '2c047df8e8921c4ef39ace5a54d9dbb4959f2b79f94c1b197d3bbb4c5435f85a',
  });
  const withBase = project({
    ...changeFiles('c2', { risk: 'high' }),
    'openintend/intents/cap/intent.md': 'x\n',
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
    'openintend/changes/c2/fidelity.md': 'f\n',
  });
  expect(changeDigests(loadChange(withBase, 'c2'))).toEqual({
    intent: 'b53c43f99a59a9b6f46356b1dbebfc8a44d2d3a3c0093168078824517fad7506',
    design: '6161e50ca0340f8dcaca38e92ec34bff5365cbec163782ed4add8d7562553029',
    tasks: '8a77baa045d7fa8e5dfc67d3d1ca92eb2a2f47dee1a13eda0963a42e6880c1c8',
    fidelity: '6f8c5fd10e031bb8b0b48c14e70a57654ca3f2c6c7c019fdaced62893c1173e4',
    archive: 'ffd8282f6da54144d34caa61db9c54f6275473f86254170fff69ec2daad6932f',
  });
});

test('a change without flow: 2 keeps loading whatever corrects: and capabilities: hold', () => {
  const root = project(changeFiles('c1', { extra: 'corrects: old-change\ncapabilities:\n  - ../anything\n  - 3\n' }));
  const change = loadChange(root, 'c1');
  expect(change).toMatchObject({ flow: 1, corrects: [], capabilities: [] });
  expect(runStatus({ cwd: root }).exitCode).toBe(0);
});

test.each([
  ['null', 'reviews:\n  - null\n', /reviews: entry 1/],
  ['an empty record', 'reviews:\n  - {}\n', /reviews: entry 1/],
  ['a record without seq', `reviews:\n  - ${JSON.stringify({ ...DECISION, seq: undefined })}\n`, /reviews: entry 1/],
  ['an unknown decision', `reviews:\n  - ${JSON.stringify(DECISION)}\n  - ${JSON.stringify({ ...DECISION, seq: 3, decision: 'maybe' })}\n`, /reviews: entry 2/],
  ['a reason that is not text', `reviews:\n  - ${JSON.stringify({ ...DECISION, reason: 5 })}\n`, /reviews: entry 1/],
])('a flow 2 review record that is %s is a usage error', (_name, extra, message) => {
  const root = project(flow2Files('c1', { extra }));
  expect(() => loadChange(root, 'c1')).toThrow(UsageError);
  expect(() => loadChange(root, 'c1')).toThrow(message);
});

test.each([
  ['null', 'reviews:\n  - null\n'],
  ['text', 'reviews:\n  - accepted\n'],
  ['a list', 'reviews:\n  - [1]\n'],
  ['a record without seq', 'reviews:\n  - n: 1\n    decision: accept\n'],
  ['a record whose seq is not a number', 'reviews:\n  - seq: first\n    n: 1\n'],
])('without flow 2, a review record that is %s is a usage error and status exits 2', (_name, extra) => {
  const root = project(changeFiles('c1', { extra }));
  expect(() => loadChange(root, 'c1')).toThrow(UsageError);
  expect(() => loadChange(root, 'c1')).toThrow(/reviews: entry 1 in openintend\/changes\/c1\/change\.yaml/);
  // Asked for by name the change is a broken project file; in the list it is shown as unreadable.
  expect(runStatus({ cwd: root, change: 'c1' }).exitCode).toBe(2);
  const list = runStatus({ cwd: root });
  expect(list.exitCode).toBe(0);
  expect(list.stdout).toContain('c1  unreadable');
});

test('without flow 2, a review record with a seq still loads whatever else it holds', () => {
  const root = project(changeFiles('c1', { extra: 'reviews:\n  - seq: 4\n    n: 1\n    decision: accept\n' }));
  expect(loadChange(root, 'c1').reviews).toEqual([{ seq: 4, n: 1, decision: 'accept' }]);
  expect(runStatus({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('reviews: that is not a list is a usage error for flow 2', () => {
  const root = project(flow2Files('c1', { extra: 'reviews: yes\n' }));
  expect(() => loadChange(root, 'c1')).toThrow(/reviews: in .* must be a list/);
});

test('loop max_rounds is read from change.yaml', () => {
  const load = (extra: string) => loadChange(project(flow2Files('c1', { extra })), 'c1').maxRounds;
  expect(load('loop:\n  max_rounds: 7\n')).toBe(7);
  expect(load('')).toBeNull();
  // A loop: map without the key, or an empty loop:, sets no budget.
  expect(load('loop:\n  other: 1\n')).toBeNull();
  expect(load('loop:\n')).toBeNull();
  // A change without flow: 2 never used the key: whatever it holds is left alone.
  expect(loadChange(project(changeFiles('c1', { extra: 'loop: 5\n' })), 'c1').maxRounds).toBeNull();
});

test.each(['loop:\n  max_rounds: 0\n', 'loop:\n  max_rounds: -1\n', 'loop:\n  max_rounds: 2.5\n', 'loop:\n  max_rounds: many\n', 'loop:\n  max_rounds: "7"\n', 'loop:\n  max_rounds:\n', 'loop: 5\n', 'loop: [7]\n'])(
  'a loop max_rounds that is not a positive integer is a usage error: %j',
  (extra) => {
    const root = project(flow2Files('c1', { extra }));
    expect(() => loadChange(root, 'c1')).toThrow(UsageError);
    expect(() => loadChange(root, 'c1')).toThrow('loop.max_rounds');
    expect(() => loadChange(root, 'c1')).toThrow('openintend/changes/c1/change.yaml');
  },
);
