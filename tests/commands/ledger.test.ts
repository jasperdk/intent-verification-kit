import { expect, test } from 'vitest';
import { runLedger } from '../../src/commands/ledger.js';
import { readLedger, summarise } from '../../src/ledger.js';
import { cli } from '../helpers/cli.js';
import { project } from '../helpers/project.js';

const v3 = (id: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    v: 3,
    type: 'archive',
    id,
    date: '2026-12-01',
    risk: 'standard',
    implementer: 'agent:claude',
    performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
    outcomes: 1,
    criteria: 1,
    checks: 2,
    unchecked: 0,
    assumptions: 1,
    verify_runs: 3,
    failed_runs: 2,
    review: null,
    corrects: [],
    ...extra,
  });
const v2 = (id: string) =>
  JSON.stringify({
    v: 2,
    id,
    date: '2026-11-21',
    risk: 'high',
    implementer: 'agent:claude',
    performers: {},
    completeness: 100,
    correctness: 98,
    consistency: 100,
    alignment: 100,
    overall: 98,
    decision: 'accept',
    revisions: 1,
  });
const verdictLine = (id: string, verdict: string, note = '', date = '2026-12-09') =>
  JSON.stringify({ v: 3, type: 'verdict', id, date, verdict, note });

const lines = (...ls: string[]) => `${ls.join('\n')}\n`;
const ledger = (text: string, json = false) =>
  runLedger({ cwd: project({ 'openintend/ledger.jsonl': text }), json });

test('summarise: a v 2 row keeps its overall, a v 3 row its counts', () => {
  const { rows } = summarise(readLedger(lines(v2('old'), v3('new'))));
  expect(rows).toEqual([
    {
      id: 'old',
      date: '2026-11-21',
      v: 2,
      risk: 'high',
      implementer: 'agent:claude',
      checks: null,
      unchecked: null,
      assumptions: null,
      baselines: null,
      failedRuns: null,
      rounds: null,
      removed: null,
      noProgressStops: null,
      red: null,
      redToBaseline: null,
      acceptance: null,
      overall: 98,
      verdict: null,
      verdictNote: null,
      correctedBy: [],
    },
    {
      id: 'new',
      date: '2026-12-01',
      v: 3,
      risk: 'standard',
      implementer: 'agent:claude',
      checks: 2,
      unchecked: 0,
      assumptions: 1,
      baselines: null,
      failedRuns: 2,
      rounds: null,
      removed: null,
      noProgressStops: null,
      red: null,
      redToBaseline: null,
      acceptance: null,
      overall: null,
      verdict: null,
      verdictNote: null,
      correctedBy: [],
    },
  ]);
});

test('summarise: the latest verdict for an ID wins', () => {
  const { rows, totals } = summarise(
    readLedger(lines(v3('a'), verdictLine('a', 'met'), verdictLine('a', 'partly', 'Missed a case.'))),
  );
  expect(rows[0]).toMatchObject({ verdict: 'partly', verdictNote: 'Missed a case.' });
  expect(totals).toEqual({ met: 0, partly: 1, missed: 0, none: 0, corrected: 0 });
});

test('summarise: a verdict for an ID with no archive line is ignored', () => {
  const { rows, totals } = summarise(readLedger(lines(verdictLine('ghost', 'met'), v3('a'))));
  expect(rows.map((r) => r.id)).toEqual(['a']);
  expect(totals).toEqual({ met: 0, partly: 0, missed: 0, none: 1, corrected: 0 });
});

test('summarise: corrected by the changes whose corrects names the row', () => {
  const { rows, totals } = summarise(readLedger(lines(v3('a'), v3('b', { corrects: ['a'] }))));
  expect(rows[0]).toMatchObject({ id: 'a', correctedBy: ['b'] });
  expect(rows[1]).toMatchObject({ id: 'b', correctedBy: [] });
  expect(totals.corrected).toBe(1);
});

test('summarise: legacy and unknown lines', () => {
  const legacy = '{"change":"hand","date":"2026-10-01"}';
  const unknown = '{"v":3,"type":"note","id":"a"}';
  const { rows } = summarise(readLedger(lines(legacy, unknown, v3('a'))));
  expect(rows.map((r) => [r.id, r.v])).toEqual([
    ['hand', null],
    ['a', 3],
  ]);
});

test('mixed ledger: both listed, totals show one partly and one without a verdict', () => {
  const r = ledger(lines(v2('old'), v3('new'), verdictLine('new', 'partly', 'Cancelled tasks should have been listed.')));
  expect(r.exitCode).toBe(0);
  const out = r.stdout.split('\n');
  expect(out[0]).toBe('old  2026-11-21  high  agent:claude  overall 98  rounds -  -');
  expect(out[1]).toBe(
    'new  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds -  removed -  no-progress stops -  red -  red to baseline -  partly',
  );
  expect(out[2]).toBe('met 0, partly 1, missed 0, no verdict 1, corrected 0');
});

test('a corrected row names what corrected it', () => {
  const r = ledger(lines(v3('a'), v3('b', { corrects: ['a'] }), verdictLine('b', 'met')));
  expect(r.stdout.split('\n')[0]).toMatch(/ -  corrected by b$/);
  expect(r.stdout.split('\n')[1]).toMatch(/ met$/);
  expect(r.stdout.split('\n')[2]).toBe('met 1, partly 0, missed 0, no verdict 1, corrected 1');
});

test('an empty ledger', () => {
  expect(ledger('').stdout).toBe('No archived changes.');
  expect(ledger('').exitCode).toBe(0);
});

test('--json prints rows and totals', () => {
  const r = ledger(lines(v3('a'), verdictLine('a', 'met')), true);
  expect(r.exitCode).toBe(0);
  const parsed = JSON.parse(r.stdout);
  expect(parsed.rows[0]).toMatchObject({ id: 'a', verdict: 'met' });
  expect(parsed.totals).toEqual({ met: 1, partly: 0, missed: 0, none: 0, corrected: 0 });
});

test('a broken ledger line: exit 2', () => {
  const r = ledger('not json\n');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('line 1');
});

test('through the binary, with --json', () => {
  const root = project({ 'openintend/ledger.jsonl': lines(v3('a')) });
  const r = cli(root, ['ledger', '--json']);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).totals.none).toBe(1);
  expect(cli(root, ['ledger']).stdout).toContain('no verdict 1');
}, 30_000);

const LOOP = { rounds: 3, approvals: 2, blocks: 1, spec_versions: 2 };

test('ledger shows a rounds column', () => {
  const legacy = '{"change":"hand","date":"2026-10-01"}';
  const r = ledger(lines(legacy, v2('old'), v3('before'), v3('looped', LOOP), v3('quiet', { ...LOOP, rounds: 0 })));
  expect(r.exitCode).toBe(0);
  const out = r.stdout.split('\n');
  // Unknown is "-", never 0: lines written by hand, v 2 lines and v 3 lines without the keys.
  expect(out[0]).toMatch(/ {2}rounds - {2}-$/);
  expect(out[1]).toBe('old  2026-11-21  high  agent:claude  overall 98  rounds -  -');
  expect(out[2]).toBe('before  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds -  removed -  no-progress stops -  red -  red to baseline -  -');
  expect(out[3]).toBe('looped  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds 3  removed -  no-progress stops -  red -  red to baseline -  -');
  expect(out[4]).toMatch(/ {2}rounds 0 {2}removed - {2}no-progress stops - {2}red - {2}red to baseline - {2}-$/);
});

test('ledger --json rows carry rounds', () => {
  const r = ledger(lines(v2('old'), v3('before'), v3('looped', LOOP), v3('quiet', { ...LOOP, rounds: 0 })), true);
  expect(r.exitCode).toBe(0);
  const rows = JSON.parse(r.stdout).rows as Array<{ id: string; rounds: number | null }>;
  expect(rows.map((row) => [row.id, row.rounds])).toEqual([
    ['old', null],
    ['before', null],
    ['looped', 3],
    ['quiet', 0],
  ]);
  for (const row of rows) expect(row).toHaveProperty('rounds');
});

test('ledger shows the baselines', () => {
  const text = lines(v3('c1', { baselines: 2 }));
  expect(ledger(text).stdout.split('\n')[0]).toContain('assumptions 1  baselines 2  failed runs 2');
  expect(JSON.parse(ledger(text, true).stdout).rows[0]).toMatchObject({ baselines: 2 });
});

test('a line without baselines shows -', () => {
  const text = lines(v3('c1'), v2('old'));
  const out = ledger(text).stdout.split('\n');
  expect(out[0]).toContain('assumptions 1  baselines -  failed runs 2');
  expect(out[1]).toBe('old  2026-11-21  high  agent:claude  overall 98  rounds -  -');
  const rows = JSON.parse(ledger(text, true).stdout).rows;
  expect(rows.map((r: { baselines: number | null }) => r.baselines)).toEqual([null, null]);
});

test('ledger shows red counts', () => {
  const text = lines(v3('c1', { red: 1, red_to_baseline: 0 }), v3('c0'), v2('old'));
  const out = ledger(text).stdout.split('\n');
  expect(out[0]).toContain('no-progress stops -  red 1  red to baseline 0');
  // A line written before red was counted: unknown, not 0.
  expect(out[1]).toContain('no-progress stops -  red -  red to baseline -');
  expect(out[2]).toBe('old  2026-11-21  high  agent:claude  overall 98  rounds -  -');
  const rows = JSON.parse(ledger(text, true).stdout).rows;
  expect(rows.map((r: { red: number | null; redToBaseline: number | null }) => [r.red, r.redToBaseline])).toEqual([
    [1, 0],
    [null, null],
    [null, null],
  ]);
});
