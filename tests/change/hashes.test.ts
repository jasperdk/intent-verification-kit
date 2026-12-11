import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { changeHashes, type Hashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const BASE = 'openintend/intents/cap/intent.md';

/** A flow 2 change that replaces an existing capability with complete files. */
function setup(extra = 'corrects:\n  - old\ncapabilities:\n  - cap\n'): string {
  return project({ ...flow2Files('c1', { extra }), [BASE]: INTENT_OK, 'openintend/intents/cap/spec.md': SPEC_OK });
}

const hashes = (root: string) => changeHashes(loadChange(root, 'c1'));

/** Which of the four hashes differ between two runs. */
function changed(before: Hashes, after: Hashes): Array<keyof Hashes> {
  return (Object.keys(before) as Array<keyof Hashes>).filter((key) => before[key] !== after[key]);
}

function afterEdit(edit: (root: string) => void): Array<keyof Hashes> {
  const root = setup();
  const before = hashes(root);
  edit(root);
  return changed(before, hashes(root));
}

const yaml = (root: string, text: string) =>
  writeFileSync(
    join(root, C, 'change.yaml'),
    `id: c1\nflow: 2\nimplementer: agent:test\nperformers:\n  intent: human\n${text}`,
  );

test('every hash is a sha256 hex digest, stable across loads', () => {
  const root = setup();
  const first = hashes(root);
  for (const value of Object.values(first)) expect(value).toMatch(/^[0-9a-f]{64}$/);
  expect(hashes(root)).toEqual(first);
});

test('editing an intent file changes approval and intent', () => {
  expect(afterEdit((root) => write(root, { [`${C}/intents/cap/intent.md`]: `${INTENT_OK}more\n` }))).toEqual([
    'approval',
    'intent',
  ]);
});

test('adding a capability under intents/ changes approval', () => {
  expect(afterEdit((root) => write(root, { [`${C}/intents/other/intent.md`]: INTENT_OK }))).toContain('approval');
});

test('removing an intent file, or moving it to another capability, changes approval', () => {
  const file = `${C}/intents/cap/intent.md`;
  const removed = afterEdit((root) => rmSync(join(root, file)));
  expect(removed).toContain('approval');
  // The same text under another name is another approval: what was approved says which capability it is about.
  const at = (capability: string) => {
    const root = project({ [`${C}/change.yaml`]: 'id: c1\nflow: 2\nrisk: standard\n', [`${C}/intents/${capability}/intent.md`]: INTENT_OK });
    return hashes(root).approval;
  };
  expect(at('renamed')).not.toBe(at('cap'));
});

test('a delta and a capability named delta.md with the same text have different approvals', () => {
  const at = (path: string) =>
    hashes(project({ [`${C}/change.yaml`]: 'id: c1\nflow: 2\nrisk: standard\n', [`${C}/intents/${path}`]: '# Delta: cap\n' })).approval;
  expect(at('cap/delta.md')).not.toBe(at('cap/delta.md/intent.md'));
});

test.each([
  ['risk', 'risk: high\ncorrects:\n  - old\ncapabilities:\n  - cap\n'],
  ['corrects', 'risk: standard\ncorrects:\n  - other\ncapabilities:\n  - cap\n'],
  ['capabilities', 'risk: standard\ncorrects:\n  - old\ncapabilities:\n  - cap\n  - more\n'],
])('editing %s changes approval', (_name, text) => {
  expect(afterEdit((root) => yaml(root, text))).toContain('approval');
});

test.each([
  ['design.md', (root: string) => write(root, { [`${C}/design.md`]: '# Design\nchanged\n' })],
  ['tasks.md', (root: string) => write(root, { [`${C}/tasks.md`]: '# Tasks\n1. other\n' })],
  ['progress.md', (root: string) => write(root, { [`${C}/progress.md`]: '- 1. done\n' })],
])('editing %s does not change approval', (_name, edit) => {
  expect(afterEdit(edit)).not.toContain('approval');
});

test('editing implementer or performers changes no hash', () => {
  const root = setup();
  const before = hashes(root);
  writeFileSync(
    join(root, C, 'change.yaml'),
    'id: c1\nflow: 2\nrisk: standard\nimplementer: agent:other\nperformers:\n  intent: agent:x\n' +
      'corrects:\n  - old\ncapabilities:\n  - cap\n',
  );
  expect(changed(before, hashes(root))).toEqual([]);
});

test('editing the canonical intent changes base only', () => {
  expect(afterEdit((root) => write(root, { [BASE]: `${INTENT_OK}moved\n` }))).toEqual(['base']);
});

test('base covers a capability under intents/ that has no canonical intent yet', () => {
  const root = project(flow2Files('c1'));
  const before = hashes(root);
  write(root, { [BASE]: INTENT_OK });
  expect(changed(before, hashes(root))).toEqual(['base']);
});

test('editing a spec file changes spec only', () => {
  expect(afterEdit((root) => write(root, { [`${C}/specs/cap/spec.md`]: `${SPEC_OK}\nmore\n` }))).toEqual(['spec']);
});

test('the canonical spec counts only when the change has no spec of its own', () => {
  expect(afterEdit((root) => write(root, { 'openintend/intents/cap/spec.md': 'other\n' }))).toEqual([]);
  const root = project({ ...flow2Files('c1', { spec: null }), [BASE]: INTENT_OK, 'openintend/intents/cap/spec.md': SPEC_OK });
  const before = hashes(root);
  write(root, { 'openintend/intents/cap/spec.md': `${SPEC_OK}\nmore\n` });
  expect(changed(before, hashes(root))).toEqual(['spec']);
});

test('an intent file that is not valid UTF-8 is hashed by its bytes', () => {
  // 0xff and 0xfe both read as U+FFFD: a text read could not tell them apart.
  const root = setup();
  const file = join(root, C, 'intents/cap/intent.md');
  writeFileSync(file, Buffer.from([0x23, 0x20, 0xff, 0x0a]));
  const first = hashes(root).approval;
  writeFileSync(file, Buffer.from([0x23, 0x20, 0xfe, 0x0a]));
  expect(hashes(root).approval).not.toBe(first);
});

test('a canonical intent that is not valid UTF-8 is hashed by its bytes in base', () => {
  const root = setup();
  writeFileSync(join(root, BASE), Buffer.from([0x23, 0x20, 0xff, 0x0a]));
  const first = hashes(root).base;
  writeFileSync(join(root, BASE), Buffer.from([0x23, 0x20, 0xfe, 0x0a]));
  expect(hashes(root).base).not.toBe(first);
});

test('a spec file that is not valid UTF-8 is hashed by its bytes', () => {
  const root = setup();
  const file = join(root, C, 'specs/cap/spec.md');
  writeFileSync(file, Buffer.from([0x23, 0x20, 0xff, 0x0a]));
  const first = hashes(root).spec;
  writeFileSync(file, Buffer.from([0x23, 0x20, 0xfe, 0x0a]));
  expect(hashes(root).spec).not.toBe(first);
});

/** The approval hash of `flow2Files('c1')`, computed on `main` before `loop.max_rounds` existed. */
const APPROVAL_BEFORE_THE_BUDGET = 'acdb8686a65cc9ffe76d8b374dfce10a631fad73009e4e726a0b45634754bdb3';

test('a change without a budget hashes as before', () => {
  const change = loadChange(project(flow2Files('c1')), 'c1');
  expect(change.maxRounds).toBeNull();
  expect(changeHashes(change).approval).toBe(APPROVAL_BEFORE_THE_BUDGET);
});

test('the budget is part of the approval', () => {
  const none = hashes(setup());
  const seven = hashes(setup('corrects:\n  - old\ncapabilities:\n  - cap\nloop:\n  max_rounds: 7\n'));
  const eight = hashes(setup('corrects:\n  - old\ncapabilities:\n  - cap\nloop:\n  max_rounds: 8\n'));
  expect(changed(seven, eight)).toEqual(['approval']);
  expect(changed(none, seven)).toEqual(['approval']);
});

test('the red mark is part of the approval', () => {
  const unbound = loadChange(project(flow2Files('c1')), 'c1');
  expect(unbound.red).toBeNull();
  // A change without the key hashes as it did before the key existed.
  expect(changeHashes(unbound).approval).toBe(APPROVAL_BEFORE_THE_BUDGET);
  const none = hashes(setup());
  const bound = hashes(setup('corrects:\n  - old\ncapabilities:\n  - cap\nred: required\n'));
  expect(changed(none, bound)).toEqual(['approval']);
});
