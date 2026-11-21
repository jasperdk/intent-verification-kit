import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { appendEvent, findEntry, formatEvent, type LedgerEvent, readLedger } from '../src/ledger.js';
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
