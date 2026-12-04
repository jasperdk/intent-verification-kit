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

// The two example lines of the intent-first design, byte for byte.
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
  expect(readFileSync(file, 'utf8')).toBe(`${LEGACY}\n${ARCHIVE3}\n${VERDICT}\n`);
});

// Issue 139: String() throws for an object with a toString key, which JSON can hold.
test('a ledger line whose id, change or corrected id is an object with a toString key is read without a crash', () => {
  const entries = readLedger('{"v":3,"id":{"toString":0}}\n{"v":3,"type":"archive","id":"a","corrects":[{"toString":0}]}\n');
  expect(entries).toHaveLength(2);
  expect(entries[0].id).toContain('toString');
  expect(() => summarise(entries)).not.toThrow();
});
