import { expect, test } from 'vitest';
import { mergedCapabilities } from '../../src/change/capabilities.js';
import { loadChange } from '../../src/change/load.js';
import { buildRows, countChanged, renderFidelity } from '../../src/verify/report.js';
import type { VerifyRun } from '../../src/verify/record.js';
import type { CheckResult, CheckStatus } from '../../src/verify/run.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const result = (command: string, status: CheckStatus, tail = ''): CheckResult => ({
  command,
  status,
  exitCode: status === 'passed' ? 0 : status === 'failed' ? 1 : null,
  durationMs: 1,
  tail,
});
const results = (entries: Record<string, CheckStatus>) =>
  new Map(Object.entries(entries).map(([command, status]) => [command, result(command, status)]));
const merged = (files: Record<string, string>) => mergedCapabilities(loadChange(project(files), 'c1'));
const brief = (rows: ReturnType<typeof buildRows>) => rows.map((r) => [r.kind, r.item, r.status, r.changed]);

const INTENT_DELTA = '# Delta: cap\n## ADDED Outcomes\n### Outcome: P\nAnother thing is true.\n';
const SPEC_DELTA =
  '# Spec delta: cap\n## ADDED Criteria\n### Criterion: D\nServes: P\nIt SHALL also work.\n' +
  '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n';

function deltaChange() {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  return merged({
    ...files,
    [`${C}/intents/cap/delta.md`]: INTENT_DELTA,
    [`${C}/specs/cap/delta.md`]: SPEC_DELTA,
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
}

test('one row per outcome, criterion, scenario and constraint, all new', () => {
  const rows = buildRows(merged(flow2Files('c1')), results({ 'check-s': 'passed', 'check-a': 'passed' }));
  expect(rows).toEqual([
    { capability: 'cap', kind: 'outcome', item: 'O', via: 'C', status: 'passed', changed: true, class: '', reason: null },
    { capability: 'cap', kind: 'criterion', item: 'C', via: 'S', status: 'passed', changed: true, class: '', reason: null },
    { capability: 'cap', kind: 'scenario', item: 'S', via: '`check-s`', status: 'passed', changed: true, class: 'new', reason: null },
    { capability: 'cap', kind: 'constraint', item: 'A', via: '`check-a`', status: 'passed', changed: true, class: 'new', reason: null },
  ]);
});

test('a failure rolls up from scenario to criterion to outcome; timed out is worst', () => {
  const failed = buildRows(merged(flow2Files('c1')), results({ 'check-s': 'failed', 'check-a': 'passed' }));
  expect(brief(failed).slice(0, 3)).toEqual([
    ['outcome', 'O', 'failed', true],
    ['criterion', 'C', 'failed', true],
    ['scenario', 'S', 'failed', true],
  ]);
  const spec = SPEC_OK.replace('- CHECK: `check-s`', '- CHECK: `check-s`\n- CHECK: `check-x`');
  const timed = buildRows(merged(flow2Files('c1', { spec })), results({ 'check-s': 'failed', 'check-x': 'timed out', 'check-a': 'passed' }));
  expect(timed[2]).toMatchObject({ kind: 'scenario', status: 'timed out', via: '`check-s`, `check-x`' });
  expect(timed[0].status).toBe('timed out');
});

test('a constraint with only none is unchecked; one served by a criterion takes its status', () => {
  const none = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (checked by hand)');
  const rows = buildRows(merged(flow2Files('c1', { spec: none })), results({ 'check-s': 'passed' }));
  expect(rows.at(-1)).toMatchObject({ kind: 'constraint', item: 'A', status: 'unchecked', via: 'none (checked by hand)' });

  const served = none.replace('Serves: O', 'Serves: O, A');
  const rows2 = buildRows(merged(flow2Files('c1', { spec: served })), results({ 'check-s': 'failed' }));
  expect(rows2.at(-1)).toMatchObject({ kind: 'constraint', item: 'A', status: 'failed', via: 'C, none (checked by hand)' });
});

test('assumptions have a row with no status', () => {
  const spec = `${SPEC_OK}## Assumptions\n### Assumption: Z\nWe guessed.\n`;
  const rows = buildRows(merged(flow2Files('c1', { spec })), results({ 'check-s': 'passed', 'check-a': 'passed' }));
  expect(rows.at(-1)).toEqual({ capability: 'cap', kind: 'assumption', item: 'Z', via: '', status: '', changed: true, class: '', reason: null });
});

test('a delta shows every merged row and marks only what it added or modified', () => {
  const rows = buildRows(deltaChange(), results({ 'check-s': 'passed', 'check-t': 'passed', 'check-a': 'passed' }));
  expect(brief(rows)).toEqual([
    ['outcome', 'O', 'passed', false],
    ['outcome', 'P', 'passed', true],
    ['criterion', 'C', 'passed', false],
    ['scenario', 'S', 'passed', false],
    ['criterion', 'D', 'passed', true],
    ['scenario', 'T', 'passed', true],
    ['constraint', 'A', 'passed', false],
  ]);
});

test('countChanged counts only added and modified items', () => {
  expect(countChanged(deltaChange())).toEqual({ outcomes: 1, criteria: 1, checks: 1, unchecked: 0, assumptions: 0, baselines: 0 });
  const none = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (by hand)');
  expect(countChanged(merged(flow2Files('c1', { spec: `${none}## Assumptions\n### Assumption: Z\nz\n` })))).toEqual({
    outcomes: 1,
    criteria: 1,
    checks: 1,
    unchecked: 1,
    assumptions: 1,
    baselines: 0,
  });
});

test('renderFidelity: header, table and failures with their tails', () => {
  const run: VerifyRun = {
    n: 2,
    at: '2026-12-01T10:00:00.000Z',
    by: 'verify',
    intent: 'i',
    spec: 's',
    checks: 2,
    passed: 1,
    failed: 1,
    unchecked: 0,
    ok: false,
  };
  const rows = buildRows(merged(flow2Files('c1')), results({ 'check-s': 'failed', 'check-a': 'passed' }));
  const text = renderFidelity('c1', rows, run, [result('check-s', 'failed', 'expected 1\n```\ngot 2')]);
  expect(text).toContain('# Fidelity: c1\n');
  expect(text).toContain('Verified: run 2 at 2026-12-01T10:00:00.000Z, 1 of 2 checks passed');
  expect(text).toContain('| Capability | Kind | Item | Served by | Status | Changed | Class |');
  expect(text).toContain('| cap | scenario | S | `check-s` | failed | yes | new |');
  expect(text).toContain('## Baselines\n\nNone.\n');
  expect(text).toContain('## Failures');
  expect(text).toContain('`check-s`: failed (exit 1)');
  expect(text).toContain('````\nexpected 1\n```\ngot 2\n````');
  expect(renderFidelity('c1', [], { ...run, ok: true }, [])).toContain('## Failures\n\nNone.\n');
});

test('a pipe in a command does not break the table', () => {
  const spec = SPEC_OK.replace('`check-s`', '`a | b`');
  const rows = buildRows(merged(flow2Files('c1', { spec })), results({ 'a | b': 'passed', 'check-a': 'passed' }));
  const run = { n: 1, at: 'x', by: 'verify', intent: '', spec: '', checks: 2, passed: 2, failed: 0, unchecked: 0, ok: true } as const;
  expect(renderFidelity('c1', rows, run, [])).toContain('| `a \\| b` |');
});

test('a comma name lists the criterion that serves it', () => {
  const intent = INTENT_OK.replace('### Outcome: O', '### Outcome: A loop ends, and is recorded');
  const spec = SPEC_OK.replace('Serves: O', 'Serves: A loop ends, and is recorded');
  const rows = buildRows(merged(flow2Files('c1', { intent, spec })), results({ 'check-s': 'passed', 'check-a': 'passed' }));
  expect(rows[0]).toMatchObject({ kind: 'outcome', item: 'A loop ends, and is recorded', via: 'C', status: 'passed' });
});

const RUN: VerifyRun = { n: 1, at: 'x', by: 'verify', intent: '', spec: '', checks: 3, passed: 3, failed: 0, unchecked: 0, ok: true };

/** The delta change with scenario `T` declared a baseline. */
function baselineChange() {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  return merged({
    ...files,
    [`${C}/intents/cap/delta.md`]: INTENT_DELTA,
    [`${C}/specs/cap/delta.md`]: `${SPEC_DELTA}- BASELINE: the code | did this already\n`,
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
}

test('fidelity shows the class of every scenario and constraint row', () => {
  const rows = buildRows(baselineChange(), results({ 'check-s': 'passed', 'check-t': 'passed', 'check-a': 'passed' }));
  expect(rows.map((r) => [r.kind, r.item, r.class])).toEqual([
    ['outcome', 'O', ''],
    ['outcome', 'P', ''],
    ['criterion', 'C', ''],
    ['scenario', 'S', 'regression'],
    ['criterion', 'D', ''],
    ['scenario', 'T', 'baseline'],
    ['constraint', 'A', 'regression'],
  ]);
  const text = renderFidelity('c1', rows, RUN, []);
  expect(text).toContain('| cap | scenario | S | `check-s` | passed |  | regression |');
  expect(text).toContain('| cap | scenario | T | `check-t` | passed | yes | baseline |');
  expect(text).toContain('| cap | outcome | O | C | passed |  |  |');
  expect(countChanged(baselineChange()).baselines).toBe(1);
});

test('fidelity lists each baseline with its reason', () => {
  const rows = buildRows(baselineChange(), results({ 'check-s': 'passed', 'check-t': 'passed', 'check-a': 'passed' }));
  expect(rows.find((r) => r.item === 'T')?.reason).toBe('the code | did this already');
  const text = renderFidelity('c1', rows, RUN, []);
  expect(text).toContain('## Baselines\n\n- cap / scenario / T: the code | did this already\n\n## Failures');
});
