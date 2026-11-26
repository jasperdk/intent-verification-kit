import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  canonicalCapabilities,
  effectiveRisk,
  mergedCapabilities,
  touchedCapabilities,
} from '../../src/change/capabilities.js';
import { loadChange } from '../../src/change/load.js';
import { UsageError } from '../../src/project.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, STANDARD_OK } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const canonical = (capability: string, files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([name, text]) => [`openintend/intents/${capability}/${name}`, text]));
const codes = (issues: Array<{ code: string }>) => issues.map((issue) => issue.code);

const INTENT_DELTA = '# Delta: cap\n## ADDED Outcomes\n### Outcome: P\nAnother thing is true.\n';
const SPEC_DELTA =
  '# Spec delta: cap\n## ADDED Criteria\n### Criterion: D\nServes: P\nIt SHALL also work.\n' +
  '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n';

test('a new capability with complete files', () => {
  const change = loadChange(project(flow2Files('c1')), 'c1');
  const [merged] = mergedCapabilities(change);
  expect(merged).toMatchObject({ capability: 'cap', exists: false, oldFormat: false });
  expect(merged.intent).toEqual({
    source: 'file',
    file: `${C}/intents/cap/intent.md`,
    text: INTENT_OK,
    canonical: null,
    issues: [],
  });
  expect(merged.spec).toEqual({
    source: 'file',
    file: `${C}/specs/cap/spec.md`,
    text: SPEC_OK,
    canonical: null,
    issues: [],
  });
});

test('an existing capability with an intent delta and a spec delta', () => {
  // flow2Files always writes intent.md; replace it by a delta.
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]: INTENT_DELTA,
    [`${C}/specs/cap/delta.md`]: SPEC_DELTA,
    ...canonical('cap', { 'intent.md': INTENT_OK, 'spec.md': SPEC_OK }),
  });
  const [merged] = mergedCapabilities(loadChange(root, 'c1'));
  expect(merged).toMatchObject({ capability: 'cap', exists: true, oldFormat: false });
  expect(merged.intent).toMatchObject({ source: 'delta', file: `${C}/intents/cap/delta.md`, canonical: INTENT_OK, issues: [] });
  expect(merged.intent.text).toContain('### Outcome: O');
  expect(merged.intent.text).toContain('### Outcome: P');
  expect(merged.spec).toMatchObject({ source: 'delta', file: `${C}/specs/cap/delta.md`, canonical: SPEC_OK, issues: [] });
  expect(merged.spec.text).toContain('### Criterion: C');
  expect(merged.spec.text).toContain('### Criterion: D');
});

test('a spec-only change takes the canonical intent', () => {
  const files = flow2Files('c1', { extra: 'capabilities:\n  - cap\n' });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({ ...files, ...canonical('cap', { 'intent.md': INTENT_OK, 'spec.md': 'old spec\n' }) });
  const change = loadChange(root, 'c1');
  expect(touchedCapabilities(change)).toEqual(['cap']);
  const [merged] = mergedCapabilities(change);
  expect(merged.intent).toEqual({
    source: 'canonical',
    file: 'openintend/intents/cap/intent.md',
    text: INTENT_OK,
    canonical: INTENT_OK,
    issues: [],
  });
  expect(merged.spec).toMatchObject({ source: 'file', text: SPEC_OK, canonical: 'old spec\n' });
});

test('without a spec in the change, the canonical spec, else none', () => {
  const withCanonical = project({ ...flow2Files('c1', { spec: null }), ...canonical('cap', { 'intent.md': INTENT_OK, 'spec.md': SPEC_OK }) });
  expect(mergedCapabilities(loadChange(withCanonical, 'c1'))[0].spec).toEqual({
    source: 'canonical',
    file: 'openintend/intents/cap/spec.md',
    text: SPEC_OK,
    canonical: SPEC_OK,
    issues: [],
  });
  const without = project(flow2Files('c1', { spec: null }));
  expect(mergedCapabilities(loadChange(without, 'c1'))[0].spec).toEqual({
    source: 'none',
    file: null,
    text: null,
    canonical: null,
    issues: [],
  });
});

test('touched capabilities are intents/ ∪ specs/ ∪ capabilities:, sorted, each once', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'b', extra: 'capabilities:\n  - c\n  - b\n' }),
    [`${C}/specs/a/nested/spec.md`]: SPEC_OK,
    ...canonical('c', { 'intent.md': INTENT_OK }),
    ...canonical('a/nested', { 'intent.md': INTENT_OK }),
  });
  expect(touchedCapabilities(loadChange(root, 'c1'))).toEqual(['a/nested', 'b', 'c']);
});

test('a complete file and a delta in one folder is intent-and-delta, for the intent and the spec', () => {
  const root = project({
    ...flow2Files('c1'),
    [`${C}/intents/cap/delta.md`]: INTENT_DELTA,
    [`${C}/specs/cap/delta.md`]: SPEC_DELTA,
    ...canonical('cap', { 'intent.md': INTENT_OK, 'spec.md': SPEC_OK }),
  });
  const [merged] = mergedCapabilities(loadChange(root, 'c1'));
  expect(codes(merged.intent.issues)).toEqual(['intent-and-delta']);
  expect(codes(merged.spec.issues)).toEqual(['intent-and-delta']);
  expect(merged.spec.issues[0].message).toMatch(/spec\.md/);
});

test('a delta against an old-format capability is delta-against-old-format', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]: INTENT_DELTA,
    [`${C}/specs/cap/delta.md`]: SPEC_DELTA,
    ...canonical('cap', { 'intent.md': STANDARD_OK }),
  });
  const [merged] = mergedCapabilities(loadChange(root, 'c1'));
  expect(merged.oldFormat).toBe(true);
  expect(codes(merged.intent.issues)).toEqual(['delta-against-old-format']);
  expect(codes(merged.spec.issues)).toEqual(['delta-against-old-format']);
  expect(merged.intent.text).toBeNull();
  expect(merged.spec.text).toBeNull();
});

test('an old-format capability needs a complete intent.md and spec.md', () => {
  const files = flow2Files('c1', { spec: null, extra: 'capabilities:\n  - cap\n' });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({ ...files, ...canonical('cap', { 'intent.md': STANDARD_OK }) });
  const [merged] = mergedCapabilities(loadChange(root, 'c1'));
  expect(merged.oldFormat).toBe(true);
  expect(codes(merged.intent.issues)).toEqual(['old-format-needs-complete-files']);
  expect(codes(merged.spec.issues)).toEqual(['old-format-needs-complete-files']);
});

test('complete new files over an old-format capability are fine', () => {
  const root = project({ ...flow2Files('c1'), ...canonical('cap', { 'intent.md': STANDARD_OK }) });
  const [merged] = mergedCapabilities(loadChange(root, 'c1'));
  expect(merged.oldFormat).toBe(true);
  expect(merged.intent.issues).toEqual([]);
  expect(merged.spec.issues).toEqual([]);
});

test('a spec or a listed capability with no intent anywhere is spec-without-intent', () => {
  const files = flow2Files('c1', { extra: 'capabilities:\n  - listed\n' });
  delete files[`${C}/intents/cap/intent.md`];
  const merged = mergedCapabilities(loadChange(project(files), 'c1'));
  expect(merged.map((m) => [m.capability, m.intent.source, codes(m.intent.issues)])).toEqual([
    ['cap', 'none', ['spec-without-intent']],
    ['listed', 'none', ['spec-without-intent']],
  ]);
  expect(merged[0].intent).toMatchObject({ file: null, text: null, canonical: null });
});

test('effective risk is the higher of the change risk and each existing capability stored risk', () => {
  const files = { ...flow2Files('c1', { risk: 'low', extra: 'capabilities:\n  - cap\n' }) };
  const stored = project({ ...files, ...canonical('cap', { 'intent.md': INTENT_OK, 'capability.yaml': 'risk: high\n' }) });
  expect(effectiveRisk(loadChange(stored, 'c1'))).toBe('high');
  expect(effectiveRisk(loadChange(project(files), 'c1'))).toBe('low');
  const defaulted = project(
    { ...files, ...canonical('cap', { 'intent.md': INTENT_OK }) },
    'version: 1\ndefault_risk: standard\n',
  );
  expect(effectiveRisk(loadChange(defaulted, 'c1'))).toBe('standard');
});

test('canonical capabilities are the folders under openintend/intents with an intent.md', () => {
  const root = project({
    ...canonical('b', { 'intent.md': INTENT_OK }),
    ...canonical('a/nested', { 'intent.md': INTENT_OK }),
    ...canonical('empty', { 'capability.yaml': 'risk: low\n' }),
    'openintend/intents/dir/intent.md/keep': 'x',
  });
  expect(canonicalCapabilities(root)).toEqual(['a/nested', 'b']);
  expect(canonicalCapabilities(project())).toEqual([]);
});

test.skipIf(process.getuid?.() === 0)('a canonical folder that cannot be listed is a usage error naming it', () => {
  const root = project({ ...canonical('a/nested', { 'intent.md': INTENT_OK }), ...canonical('b', { 'intent.md': INTENT_OK }) });
  const folder = join(root, 'openintend/intents/a');
  chmodSync(folder, 0o000);
  try {
    expect(() => canonicalCapabilities(root)).toThrow(UsageError);
    expect(() => canonicalCapabilities(root)).toThrow(/^Cannot read openintend\/intents\/a: EACCES/);
  } finally {
    chmodSync(folder, 0o755);
  }
});

test('openintend/intents that is a file counts as no canonical capabilities', () => {
  expect(canonicalCapabilities(project({ 'openintend/intents': 'x' }))).toEqual([]);
});
