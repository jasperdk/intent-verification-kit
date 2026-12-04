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

test('reviews: that is not a list is a usage error for flow 2', () => {
  const root = project(flow2Files('c1', { extra: 'reviews: yes\n' }));
  expect(() => loadChange(root, 'c1')).toThrow(/reviews: in .* must be a list/);
});

// Issue 139: String() throws for a map with a toString key, which YAML can hold.
const UNPRINTABLE = '{ toString: 0 }';

test.each([
  ['the id', `id: ${UNPRINTABLE}\nrisk: low\n`, /has id .*toString/],
  ['the risk', `id: c1\nrisk: ${UNPRINTABLE}\n`, /Invalid risk .*toString/],
  ['flow', `id: c1\nrisk: low\nflow: ${UNPRINTABLE}\n`, /Invalid flow .*toString/],
  ['an entry under corrects', `id: c1\nrisk: low\nflow: 2\ncorrects: [${UNPRINTABLE}]\n`, /Invalid entry .*toString.* under corrects/],
  ['an entry under capabilities', `id: c1\nrisk: low\nflow: 2\ncapabilities: [${UNPRINTABLE}]\n`, /Invalid entry .*toString.* under capabilities/],
])('a map with a toString key as %s is a usage error that shows the value', (_name, yaml, message) => {
  const root = project({ 'openintend/changes/c1/change.yaml': yaml });
  expect(() => loadChange(root, 'c1')).toThrow(UsageError);
  expect(() => loadChange(root, 'c1')).toThrow(message);
});

test('status of an archived change whose ledger date is an object with a toString key does not crash', () => {
  const root = project({ 'openintend/ledger.jsonl': '{"v":3,"type":"archive","id":"gone","date":{"toString":0}}\n' });
  expect([0, 1, 2]).toContain(runStatus({ cwd: root, change: 'gone' }).exitCode);
});

test('a map with a toString key as an approval step or a performer does not stop the change loading', () => {
  const yaml = `id: c1\nrisk: low\nperformers:\n  implement: ${UNPRINTABLE}\napprovals:\n  - { seq: 1, digest: aa, step: ${UNPRINTABLE} }\n`;
  const root = project({ 'openintend/changes/c1/change.yaml': yaml });
  const change = loadChange(root, 'c1');
  expect(change.approvals).toEqual([]);
  expect(change.performers.implement).toContain('toString');
});
