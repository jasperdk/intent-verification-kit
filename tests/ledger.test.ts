import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  appendEvent,
  appendLine,
  type ArchiveEvent3,
  findEntry,
  formatEvent,
  formatLine,
  type LedgerEvent,
  lineHash,
  readLedger,
  summarise,
  type VerdictEvent,
} from '../src/ledger.js';
import { UsageError } from '../src/project.js';
import { REPO } from './helpers/build.js';
import { project } from './helpers/project.js';

const LEGACY =
  '{"date":"2026-11-21","change":"intent-format-and-validate","risk":"standard","implementer":"agent:claude","completeness":100,"correctness":100,"consistency":90,"alignment":90,"overall":90}';
const event: LedgerEvent = {
  v: 2, id: 'c1', date: '2026-11-22', risk: 'standard', implementer: 'agent:x',
  performers: { intent: 'human', implement: 'agent:x' },
  completeness: 100, correctness: null, consistency: 90, alignment: 95, overall: null,
  decision: 'accept', revisions: 1,
};

test("this repository's first ledger line is read as a legacy row", () => {
  const first = readFileSync(join(REPO, 'openintend/ledger.jsonl'), 'utf8').split('\n')[0];
  expect(first).toBe(LEGACY);
  const [entry] = readLedger(first + '\n');
  expect(entry).toMatchObject({ kind: 'legacy', id: 'intent-format-and-validate', line: 1 });
});

test('events have a fixed key order and keep nulls', () => {
  expect(formatEvent(event)).toBe(
    '{"v":2,"id":"c1","date":"2026-11-22","risk":"standard","implementer":"agent:x",' +
      '"performers":{"intent":"human","implement":"agent:x"},"completeness":100,"correctness":null,' +
      '"consistency":90,"alignment":95,"overall":null,"decision":"accept","revisions":1}',
  );
});

test('appending leaves earlier bytes unchanged, even without a trailing newline', () => {
  for (const existing of [LEGACY + '\n', LEGACY, '']) {
    const root = project({ 'openintend/ledger.jsonl': existing });
    const file = join(root, 'openintend/ledger.jsonl');
    appendEvent(file, event);
    const after = readFileSync(file, 'utf8');
    expect(after.startsWith(existing)).toBe(true);
    const entries = readLedger(after);
    expect(entries.at(-1)).toMatchObject({ kind: 'event', id: 'c1' });
    expect(entries).toHaveLength(existing ? 2 : 1);
    expect(after.endsWith('\n')).toBe(true);
  }
});

test('find by id covers events and legacy rows', () => {
  const entries = readLedger(`${LEGACY}\n${formatEvent(event)}\n`);
  expect(findEntry(entries, 'c1')?.kind).toBe('event');
  expect(findEntry(entries, 'intent-format-and-validate')?.kind).toBe('legacy');
  expect(findEntry(entries, 'other')).toBeUndefined();
});

test('a malformed line is reported with its line number', () => {
  expect(() => readLedger(`${LEGACY}\n{oops\n`)).toThrow(UsageError);
  expect(() => readLedger(`${LEGACY}\n{oops\n`)).toThrow(/line 2/);
  expect(() => readLedger(`${LEGACY}\n[1]\n`)).toThrow(/line 2/);
});

// The two example lines of the design of the change `intent-first`, byte for byte.
const ARCHIVE3 =
  '{"v":3,"type":"archive","id":"shift-handover","date":"2026-12-01","risk":"standard","implementer":"agent:claude","performers":{"intent":"human","spec":"agent:claude","implement":"agent:claude"},"outcomes":1,"criteria":1,"checks":2,"unchecked":0,"assumptions":1,"verify_runs":3,"failed_runs":2,"review":null,"corrects":[]}';
const VERDICT =
  '{"v":3,"type":"verdict","id":"shift-handover","date":"2026-12-09","verdict":"partly","note":"Cancelled tasks should have been listed."}';

test('v 3 archive and verdict lines have the fixed key order of the design', () => {
  // Keys deliberately out of order: formatLine puts them in place.
  const archive = {
    corrects: [], review: null, failed_runs: 2, verify_runs: 3, assumptions: 1, unchecked: 0, checks: 2,
    criteria: 1, outcomes: 1,
    performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
    implementer: 'agent:claude', risk: 'standard', date: '2026-12-01', id: 'shift-handover', type: 'archive', v: 3,
  } as ArchiveEvent3;
  const verdict = {
    note: 'Cancelled tasks should have been listed.', verdict: 'partly', date: '2026-12-09',
    id: 'shift-handover', type: 'verdict', v: 3,
  } as VerdictEvent;
  expect(formatLine(archive)).toBe(ARCHIVE3);
  expect(formatLine(verdict)).toBe(VERDICT);
  expect(formatLine(event)).toBe(formatEvent(event));
});

test('a high-risk archive line keeps its review and corrects', () => {
  const line = formatLine({
    ...(JSON.parse(ARCHIVE3) as ArchiveEvent3),
    risk: 'high',
    review: { decision: 'accept-deviation', revisions: 2 },
    corrects: ['earlier'],
  });
  expect(line).toContain('"review":{"decision":"accept-deviation","revisions":2},"corrects":["earlier"]}');
});

test('verdict and unknown lines among archive lines', () => {
  const text = [LEGACY, formatEvent(event), ARCHIVE3, VERDICT, '{"v":3,"type":"x","id":"c1"}', '{"v":3,"id":"y"}', ''].join('\n');
  const entries = readLedger(text);
  expect(entries.map((e) => e.kind)).toEqual(['legacy', 'event', 'event', 'verdict', 'unknown', 'unknown']);
  // The archive line is found though a verdict for the same ID follows it.
  expect(findEntry(entries, 'shift-handover')).toMatchObject({ kind: 'event', line: 3 });
  // A verdict or an unknown line alone does not make an ID archived.
  expect(findEntry(readLedger(`${VERDICT}\n`), 'shift-handover')).toBeUndefined();
  expect(findEntry(entries, 'y')).toBeUndefined();
  expect(findEntry(entries, 'c1')).toMatchObject({ kind: 'event', line: 2 });
});

test('appendLine appends v 3 lines without touching earlier bytes', () => {
  const root = project({ 'openintend/ledger.jsonl': LEGACY });
  const file = join(root, 'openintend/ledger.jsonl');
  appendLine(file, JSON.parse(ARCHIVE3) as ArchiveEvent3);
  appendLine(file, JSON.parse(VERDICT) as VerdictEvent);
  // Each new line is the old one with `prev`, the hash of the line before it, as its last key.
  const archive = ARCHIVE3.replace(/\}$/, `,"prev":"${lineHash(LEGACY)}"}`);
  const verdict = VERDICT.replace(/\}$/, `,"prev":"${lineHash(archive)}"}`);
  expect(readFileSync(file, 'utf8')).toBe(`${LEGACY}\n${archive}\n${verdict}\n`);
});

const LOOP_KEYS = '"failed_runs":2,"rounds":3,"approvals":2,"blocks":1,"spec_versions":2,"review":null';
const ARCHIVE3_LOOP = ARCHIVE3.replace('"failed_runs":2,"review":null', LOOP_KEYS);

test('an archive line without the loop keys still reads', () => {
  const entries = readLedger(`${ARCHIVE3}\n${ARCHIVE3_LOOP.replace('"id":"shift-handover"', '"id":"looped"')}\n`);
  expect(entries.map((e) => e.kind)).toEqual(['event', 'event']);
  expect(findEntry(entries, 'shift-handover')).toMatchObject({ kind: 'event', line: 1 });
  const { rows } = summarise(entries);
  // Unknown, never 0: the line was written before rounds were counted.
  expect(rows[0]).toMatchObject({ id: 'shift-handover', checks: 2, failedRuns: 2, rounds: null });
  expect(rows[1]).toMatchObject({ id: 'looped', rounds: 3 });
  expect(summarise(readLedger(`${LEGACY}\n${formatEvent(event)}\n`)).rows.map((r) => r.rounds)).toEqual([null, null]);
});

test('a line with the loop keys and a line without round-trip', () => {
  expect(ARCHIVE3_LOOP).toContain(LOOP_KEYS);
  for (const line of [ARCHIVE3, ARCHIVE3_LOOP]) {
    const [entry] = readLedger(`${line}\n`);
    expect(formatLine(entry.data as unknown as ArchiveEvent3)).toBe(line);
  }
  // Keys out of order are put in place: the four directly after failed_runs.
  const shuffled = { spec_versions: 2, blocks: 1, approvals: 2, rounds: 3, ...(JSON.parse(ARCHIVE3) as ArchiveEvent3) };
  expect(formatLine(shuffled)).toBe(ARCHIVE3_LOOP);
  // A key that is zero is written; a key that is absent is not.
  expect(formatLine({ ...(JSON.parse(ARCHIVE3) as ArchiveEvent3), rounds: 0, blocks: 0 })).toContain('"failed_runs":2,"rounds":0,"blocks":0,"review"');
});

test('a line with the run keys and a line without round-trip, the run keys last', () => {
  const withRun = `${ARCHIVE3_LOOP.slice(0, -1)},"run":3,"run_by":"verify"}`;
  for (const line of [ARCHIVE3, ARCHIVE3_LOOP, withRun]) {
    const [entry] = readLedger(`${line}\n`);
    expect(entry.kind).toBe('event');
    expect(formatLine(entry.data as unknown as ArchiveEvent3)).toBe(line);
  }
  // Keys out of order are put in place: the two after corrects.
  const shuffled = { run_by: 'verify' as const, run: 3, ...(JSON.parse(ARCHIVE3_LOOP) as ArchiveEvent3) };
  expect(formatLine(shuffled)).toBe(withRun);
  // A line written before the keys existed gains none.
  expect(formatLine(JSON.parse(ARCHIVE3) as ArchiveEvent3)).not.toContain('"run"');
});
