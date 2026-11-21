import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { mergedIntents, storedRisk } from '../../src/change/merged.js';
import { applyDelta, parseDelta } from '../../src/intent/delta.js';
import { changeFiles, HIGH_OK, project, STANDARD_OK } from '../helpers/project.js';

const DELTA = '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n';
const CHANGE = 'openintend/changes/c1';

/** A change `c1` whose only capability folder holds the given files. */
function withFiles(files: Record<string, string>, extra: Record<string, string> = {}) {
  const base = changeFiles('c1');
  delete base[`${CHANGE}/intents/cap/intent.md`];
  return loadChange(project({ ...base, ...files, ...extra }), 'c1');
}

test('a complete file is merged as it is', () => {
  const change = loadChange(project(changeFiles('c1')), 'c1');
  expect(mergedIntents(change)).toEqual([
    {
      capability: 'cap',
      source: 'intent',
      file: `${CHANGE}/intents/cap/intent.md`,
      text: STANDARD_OK,
      canonical: null,
      issues: [],
      exists: false,
    },
  ]);
});

test('a delta over a canonical intent is applied to it', () => {
  const change = withFiles({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    [`${CHANGE}/intents/cap/delta.md`]: DELTA,
  });
  const [merged] = mergedIntents(change);
  expect(merged).toMatchObject({
    capability: 'cap',
    source: 'delta',
    file: `${CHANGE}/intents/cap/delta.md`,
    canonical: STANDARD_OK,
    issues: [],
    exists: true,
  });
  expect(merged.text).toBe(applyDelta(STANDARD_OK, parseDelta(DELTA)));
  expect(merged.text).toContain('### Constraint: B');
});

test('a delta with no canonical intent is reported and merges to nothing', () => {
  const change = withFiles({ [`${CHANGE}/intents/cap/delta.md`]: DELTA });
  const [merged] = mergedIntents(change);
  expect(merged).toMatchObject({ source: 'delta', text: '', canonical: null, exists: false });
  expect(merged.issues.map((i) => i.code)).toContain('delta-for-new-capability');
});

test('intent.md and delta.md together are reported', () => {
  const change = withFiles({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    [`${CHANGE}/intents/cap/intent.md`]: HIGH_OK,
    [`${CHANGE}/intents/cap/delta.md`]: DELTA,
  });
  const merged = mergedIntents(change);
  expect(merged).toHaveLength(1);
  expect(merged[0]).toMatchObject({
    source: 'intent',
    text: HIGH_OK,
    file: `${CHANGE}/intents/cap/delta.md`,
    exists: true,
  });
  expect(merged[0].issues.map((i) => [i.code, i.line])).toEqual([['intent-and-delta', undefined]]);
});

test('a delta and a complete file in one change, sorted by capability', () => {
  const change = withFiles({
    'openintend/intents/a/intent.md': STANDARD_OK,
    [`${CHANGE}/intents/b/intent.md`]: STANDARD_OK,
    [`${CHANGE}/intents/a/delta.md`]: DELTA.replace('cap', 'a'),
  });
  expect(mergedIntents(change).map((m) => [m.capability, m.source])).toEqual([
    ['a', 'delta'],
    ['b', 'intent'],
  ]);
});

test('storedRisk never falls below the canonical risk', () => {
  const change = withFiles(
    { 'openintend/intents/cap/intent.md': STANDARD_OK, 'openintend/intents/cap/capability.yaml': 'risk: high\n' },
    { [`${CHANGE}/change.yaml`]: 'id: c1\nrisk: low\nimplementer: agent:test\n' },
  );
  expect(storedRisk(change, 'cap', true)).toBe('high');
  expect(storedRisk(change, 'cap', false)).toBe('low');
});

test('a nested capability named delta.md is a complete file, not a delta', () => {
  const change = loadChange(
    project({ ...changeFiles('c1'), [`${CHANGE}/intents/cap/delta.md/intent.md`]: HIGH_OK }),
    'c1',
  );
  expect(mergedIntents(change).map((m) => [m.capability, m.source, m.file, m.issues])).toEqual([
    ['cap', 'intent', `${CHANGE}/intents/cap/intent.md`, []],
    ['cap/delta.md', 'intent', `${CHANGE}/intents/cap/delta.md/intent.md`, []],
  ]);
});
