import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { gateStatus, recordApproval, Refusal } from '../../src/change/approvals.js';
import { changeDigests, computeDigests, type DigestInputs, readDigestInputs } from '../../src/change/digest.js';
import { loadChange, saveChange, STEPS } from '../../src/change/load.js';
import { REPO } from '../helpers/build.js';
import { changeFiles, project, STANDARD_OK, write } from '../helpers/project.js';

const base: DigestInputs = {
  id: 'c1',
  risk: 'standard',
  intents: [{ path: 'cap', content: 'intent' }],
  design: 'design',
  tasks: 'tasks',
  fidelity: 'fidelity',
  base: [{ capability: 'cap', intent: null, capabilityYaml: null }],
};
const changed = (patch: Partial<DigestInputs>) => {
  const a = computeDigests(base);
  const b = computeDigests({ ...base, ...patch });
  return STEPS.filter((step) => a[step] !== b[step]);
};

test('digests are stable', () => {
  expect(computeDigests(base)).toEqual(computeDigests({ ...base }));
  expect(computeDigests(base).intent).toMatch(/^[0-9a-f]{64}$/);
});

test('each input changes its own step and every later one, and nothing earlier', () => {
  expect(changed({ intents: [{ path: 'cap', content: 'other' }] })).toEqual([...STEPS]);
  expect(changed({ risk: 'high' })).toEqual([...STEPS]);
  expect(changed({ id: 'c2' })).toEqual([...STEPS]);
  expect(changed({ design: 'other' })).toEqual(['design', 'tasks', 'fidelity', 'archive']);
  expect(changed({ tasks: 'other' })).toEqual(['tasks', 'fidelity', 'archive']);
  expect(changed({ fidelity: 'other' })).toEqual(['fidelity', 'archive']);
  expect(changed({ base: [{ capability: 'cap', intent: 'now exists', capabilityYaml: null }] })).toEqual(['archive']);
});

test('intent order on disk does not matter, but a renamed capability does', () => {
  const two = [
    { path: 'a', content: '1' },
    { path: 'b', content: '2' },
  ];
  expect(computeDigests({ ...base, intents: two }).intent).toBe(
    computeDigests({ ...base, intents: [...two].reverse() }).intent,
  );
  expect(changed({ intents: [{ path: 'renamed', content: 'intent' }] })).toContain('intent');
});

function approved(steps: readonly string[] = ['intent', 'design', 'tasks']) {
  const root = project(changeFiles('c1'));
  for (const step of steps) {
    const change = loadChange(root, 'c1');
    recordApproval(change, step as never, 'test:reviewer', new Date('2026-11-21T10:00:00Z'));
  }
  return root;
}
const status = (root: string, step: string) => {
  const change = loadChange(root, 'c1');
  return gateStatus(change, changeDigests(change), step as never);
};
const dir = (root: string) => join(root, 'openintend/changes/c1');

test('no approval', () => {
  expect(status(project(changeFiles('c1')), 'intent')).toEqual({ ok: false, reason: 'no approval' });
});

test('a recorded approval is current', () => {
  const root = approved();
  expect(status(root, 'intent').ok).toBe(true);
  expect(status(root, 'tasks').ok).toBe(true);
  expect(loadChange(root, 'c1').approvals[0]).toMatchObject({ seq: 1, step: 'intent', by: 'test:reviewer' });
});

test('editing an artefact makes its approval and later ones stale', () => {
  const root = approved();
  writeFileSync(join(dir(root), 'design.md'), '# Design\nchanged\n');
  expect(status(root, 'intent').ok).toBe(true);
  expect(status(root, 'design')).toEqual({ ok: false, reason: 'stale' });
  expect(status(root, 'tasks')).toEqual({ ok: false, reason: 'stale' });
});

test('editing intent closes every gate', () => {
  const root = approved();
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': '# T\nchanged\n' });
  for (const step of ['intent', 'design', 'tasks']) expect(status(root, step).ok).toBe(false);
});

test('raising risk closes the intent gate', () => {
  const root = approved();
  const change = loadChange(root, 'c1');
  change.risk = 'high';
  saveChange(change);
  expect(status(root, 'intent')).toEqual({ ok: false, reason: 'stale' });
});

test('deleting an intent file makes the approval stale', () => {
  const root = approved();
  rmSync(join(dir(root), 'intents/cap/intent.md'));
  expect(status(root, 'intent')).toEqual({ ok: false, reason: 'stale' });
});

test('progress.md does not affect any gate', () => {
  const root = approved();
  write(root, { 'openintend/changes/c1/progress.md': 'task 1 done\n' });
  for (const step of ['intent', 'design', 'tasks']) expect(status(root, step).ok).toBe(true);
});

test('an approval recorded before a reopen review is superseded', () => {
  const root = approved();
  const change = loadChange(root, 'c1');
  change.reviews.push({
    seq: 4, n: 1, by: 'test:reviewer', at: '2026-11-21T11:00:00.000Z', implementation: 'ref',
    decision: 'reopen', reason: 'misses the goal',
    completeness: 100, correctness: 100, consistency: 90, alignment: 40, overall: 40,
  });
  saveChange(change);
  for (const step of ['intent', 'design', 'tasks']) {
    expect(status(root, step)).toEqual({ ok: false, reason: 'superseded by reopen' });
  }
  recordApproval(loadChange(root, 'c1'), 'intent', 'test:reviewer', new Date());
  expect(status(root, 'intent').ok).toBe(true);
  expect(status(root, 'design').ok).toBe(false);
});

test('a correct review leaves earlier approvals current', () => {
  const root = approved();
  const change = loadChange(root, 'c1');
  change.reviews.push({
    seq: 4, n: 1, by: 'test:reviewer', at: '2026-11-21T11:00:00.000Z', implementation: 'ref',
    decision: 'correct', reason: 'bug',
    completeness: 100, correctness: 50, consistency: 90, alignment: 90, overall: 50,
  });
  saveChange(change);
  for (const step of ['intent', 'design', 'tasks']) expect(status(root, step).ok).toBe(true);
});

test('recordApproval refuses a blank reviewer', () => {
  const root = project(changeFiles('c1'));
  for (const by of ['', '   ']) {
    expect(() => recordApproval(loadChange(root, 'c1'), 'intent', by, new Date())).toThrow(Refusal);
  }
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('recordApproval refuses a step whose previous step is not approved', () => {
  const root = project(changeFiles('c1'));
  expect(() => recordApproval(loadChange(root, 'c1'), 'design', 'test:r', new Date())).toThrow(/intent/);
});

test('fidelity cannot be approved without an accepting review', () => {
  const root = approved();
  write(root, { 'openintend/changes/c1/fidelity.md': '# Fidelity\n' });
  expect(() => recordApproval(loadChange(root, 'c1'), 'fidelity', 'test:r', new Date())).toThrow(/review/);
});

// Skips itself once the change is archived, so nobody has to delete it.
const OWN = join(REPO, 'openintend/changes/deltas-and-authoring');
test.skipIf(!existsSync(OWN))("this repository's approved plan is still current", () => {
  const change = loadChange(REPO, 'deltas-and-authoring');
  const digests = changeDigests(change);
  for (const step of ['intent', 'design', 'tasks'] as const) {
    expect(gateStatus(change, digests, step)).toMatchObject({ ok: true });
  }
});

test('editing delta.md makes the intent approval stale', () => {
  const files = changeFiles('c1');
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/c1/intents/cap/delta.md':
      '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  recordApproval(loadChange(root, 'c1'), 'intent', 'test:reviewer', new Date('2026-11-21T10:00:00Z'));
  expect(status(root, 'intent').ok).toBe(true);
  write(root, {
    'openintend/changes/c1/intents/cap/delta.md': '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\nz\n',
  });
  expect(status(root, 'intent')).toEqual({ ok: false, reason: 'stale' });
});

/** A complete-file change with capability `cap` and a nested capability `cap/delta.md`. */
const NESTED = {
  ...changeFiles('c1'),
  'openintend/changes/c1/intents/cap/delta.md/intent.md': STANDARD_OK,
};

test('a nested capability named delta.md keeps its digest and does not fail', () => {
  const root = project(NESTED);
  const change = loadChange(root, 'c1');
  const inputs = readDigestInputs(change);
  expect(inputs.intents).toEqual([
    { path: 'cap', content: STANDARD_OK },
    { path: 'cap/delta.md', content: STANDARD_OK },
  ]);
  // The same digest as before delta files existed: intent.md entries are [path, content].
  expect(changeDigests(change)).toEqual(computeDigests(inputs));
  recordApproval(change, 'intent', 'test:reviewer', new Date('2026-11-21T10:00:00Z'));
  expect(status(root, 'intent').ok).toBe(true);
});

test('a delta file and a nested capability with the same text have different digests', () => {
  const nested = { ...base, intents: [{ path: 'cap/delta.md', content: 'x' }] };
  const delta = { ...base, intents: [{ path: 'cap/delta.md', content: 'x', delta: true as const }] };
  expect(computeDigests(nested).intent).not.toBe(computeDigests(delta).intent);
});

/** "# Cap\n", one byte, "\n": with FF, FE or C0 the file is not valid UTF-8. */
const withByte = (byte: number) => Buffer.from([0x23, 0x20, 0x43, 0x61, 0x70, 0x0a, byte, 0x0a]);
const digestsWith = (path: string, content: Buffer) => {
  const root = project(changeFiles('c1'));
  writeFileSync(join(root, 'openintend/changes/c1', path), content);
  return changeDigests(loadChange(root, 'c1'));
};

test('intent files that differ only in invalid UTF-8 bytes have different digests', () => {
  const ff = digestsWith('intents/cap/intent.md', withByte(0xff));
  const fe = digestsWith('intents/cap/intent.md', withByte(0xfe));
  expect(ff.intent).not.toBe(fe.intent);
  expect(digestsWith('intents/cap/intent.md', withByte(0xc0)).intent).not.toBe(ff.intent);
});

test('design files that differ only in invalid UTF-8 bytes have different digests', () => {
  const ff = digestsWith('design.md', withByte(0xff));
  const fe = digestsWith('design.md', withByte(0xfe));
  expect(ff.intent).toBe(fe.intent);
  expect(ff.design).not.toBe(fe.design);
});

test('a file that is not valid UTF-8 never hashes like a text file', () => {
  // U+FFFD is what a UTF-8 read makes of the byte FF.
  const text = digestsWith('design.md', Buffer.from('# Cap\n�\n', 'utf8'));
  expect(digestsWith('design.md', withByte(0xff)).design).not.toBe(text.design);
});

test('a valid UTF-8 file with a BOM and CRLF line endings keeps the digest it had before', () => {
  const inputs: DigestInputs = {
    id: 'c1',
    risk: 'standard',
    intents: [{ path: 'cap', content: '﻿# Cap\r\nÆble – ✓\r\n' }],
    design: '﻿# Design\r\nd\r\n',
    tasks: '# Tasks\r\n1. x\r\n',
    fidelity: null,
    base: [{ capability: 'cap', intent: null, capabilityYaml: null }],
  };
  const root = project({
    'openintend/changes/c1/change.yaml': 'id: c1\nrisk: standard\nimplementer: agent:test\n',
    'openintend/changes/c1/intents/cap/intent.md': inputs.intents[0].content as string,
    'openintend/changes/c1/design.md': inputs.design as string,
    'openintend/changes/c1/tasks.md': inputs.tasks as string,
  });
  const digests = changeDigests(loadChange(root, 'c1'));
  expect(digests).toEqual(computeDigests(inputs));
  // Recorded before invalid UTF-8 was hashed as bytes.
  expect(digests).toEqual({
    intent: 'b35dea1e44db114b8e40efaaf4f27d7ca0e55bd43a871d461ec2ac4605b0e439',
    design: '00bd81364e67302f023c6b222dec1060724ade1a59682706a145325350b5766d',
    tasks: '285c10bda80db5336aea2752e74d8c049d30b8a3f576dc3e710fb4a6b06bdce6',
    fidelity: 'a9745aa53300a80fd5e2abbeb6ed268c5ca38013630eee8f35d7358e8d1680fb',
    archive: '3d20feb1d7f13464ba00367b3f45fe65b92f81a8a00bc7d43f1f3ef7038e54b7',
  });
});

test('canonical files that differ only in invalid UTF-8 bytes have different archive digests', () => {
  const archiveWith = (content: Buffer) => {
    const root = project(changeFiles('c1'));
    mkdirSync(join(root, 'openintend/intents/cap'), { recursive: true });
    writeFileSync(join(root, 'openintend/intents/cap/capability.yaml'), content);
    return changeDigests(loadChange(root, 'c1'));
  };
  const ff = archiveWith(withByte(0xff));
  const fe = archiveWith(withByte(0xfe));
  expect(ff.fidelity).toBe(fe.fidelity);
  expect(ff.archive).not.toBe(fe.archive);
});
