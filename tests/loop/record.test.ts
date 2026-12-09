import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { appendEvent, readEvents } from '../../src/loop/record.js';
import { UsageError } from '../../src/project.js';
import { project, write } from '../helpers/project.js';

const AT = '2026-12-04T10:00:00.000Z';
const FILE = 'openintend/changes/c1/loop.yaml';

/** A change folder in a temporary project, holding `loop.yaml` with the text given, or no such file. */
function changeDir(loopYaml?: string): string {
  const root = project({ 'openintend/changes/c1/x': '' });
  if (loopYaml !== undefined) write(root, { [FILE]: loopYaml });
  return join(root, 'openintend/changes/c1');
}

test('no file reads as no events', () => {
  expect(readEvents(changeDir())).toEqual([]);
});

test('an empty file reads as no events', () => {
  expect(readEvents(changeDir(''))).toEqual([]);
  expect(readEvents(changeDir('events:\n'))).toEqual([]);
  expect(readEvents(changeDir('events: []\n'))).toEqual([]);
});

test('events are numbered from 1 and kept in order', () => {
  const dir = changeDir();
  expect(appendEvent(dir, { at: AT, type: 'round', run: null })).toEqual({ n: 1, at: AT, type: 'round', run: null });
  appendEvent(dir, { at: AT, type: 'block', reason: 'A and B conflict', item: 'Read only' });
  appendEvent(dir, { at: AT, type: 'lift' });
  expect(readEvents(dir)).toEqual([
    { n: 1, at: AT, type: 'round', run: null },
    { n: 2, at: AT, type: 'block', reason: 'A and B conflict', item: 'Read only' },
    { n: 3, at: AT, type: 'lift' },
  ]);
});

test('every kind of event is read back as it was recorded', () => {
  const dir = changeDir();
  appendEvent(dir, { at: AT, type: 'round', run: 3 });
  appendEvent(dir, { at: AT, type: 'block', reason: 'no item' });
  for (const reason of ['archived', 'owner', 'budget', 'blocked'] as const) appendEvent(dir, { at: AT, type: 'stop', reason });
  expect(readEvents(dir).map((e) => [e.n, e.type])).toEqual([
    [1, 'round'],
    [2, 'block'],
    [3, 'stop'],
    [4, 'stop'],
    [5, 'stop'],
    [6, 'stop'],
  ]);
  expect(readEvents(dir)[0]).toEqual({ n: 1, at: AT, type: 'round', run: 3 });
  expect(readEvents(dir)[1]).toEqual({ n: 2, at: AT, type: 'block', reason: 'no item' });
});

test('the file is a list under events:, with the time as text', () => {
  const dir = changeDir();
  appendEvent(dir, { at: AT, type: 'stop', reason: 'budget' });
  const text = readFileSync(join(dir, 'loop.yaml'), 'utf8');
  expect(parse(text)).toEqual({ events: [{ n: 1, at: AT, type: 'stop', reason: 'budget' }] });
});

test('a new event is numbered one past the highest recorded', () => {
  const dir = changeDir(`events:\n  - n: 7\n    at: ${AT}\n    type: lift\n`);
  expect(appendEvent(dir, { at: AT, type: 'lift' }).n).toBe(8);
});

const BROKEN: Record<string, string> = {
  'events is not a list': 'events: 3\n',
  'a round without a time': 'events:\n  - n: 1\n    type: round\n    run: null\n',
  'an unknown type': `events:\n  - n: 1\n    at: ${AT}\n    type: pause\n`,
  'a stop with an unknown reason': `events:\n  - n: 1\n    at: ${AT}\n    type: stop\n    reason: tired\n`,
  'a block with an empty reason': `events:\n  - n: 1\n    at: ${AT}\n    type: block\n    reason: "  "\n`,
  'a block without a reason': `events:\n  - n: 1\n    at: ${AT}\n    type: block\n`,
  'a block whose item is not text': `events:\n  - n: 1\n    at: ${AT}\n    type: block\n    reason: r\n    item: 4\n`,
  'a round without a run': `events:\n  - n: 1\n    at: ${AT}\n    type: round\n`,
  'a round whose run is text': `events:\n  - n: 1\n    at: ${AT}\n    type: round\n    run: three\n`,
  'an event without a number': `events:\n  - at: ${AT}\n    type: lift\n`,
  'a number that is not a whole number above zero': `events:\n  - n: 0\n    at: ${AT}\n    type: lift\n`,
  'an event that is not a map': 'events:\n  - lift\n',
  'text that is not YAML': 'events: [\n',
};

test.each(Object.entries(BROKEN))('a broken file is a usage error naming it: %s', (_name, text) => {
  const dir = changeDir(text);
  expect(() => readEvents(dir)).toThrow(UsageError);
  expect(() => readEvents(dir)).toThrow(FILE);
});

test('nothing is appended to a broken file', () => {
  const dir = changeDir('events: 3\n');
  expect(() => appendEvent(dir, { at: AT, type: 'lift' })).toThrow(UsageError);
  expect(readFileSync(join(dir, 'loop.yaml'), 'utf8')).toBe('events: 3\n');
});

test('reading creates no file', () => {
  const dir = changeDir();
  readEvents(dir);
  expect(existsSync(join(dir, 'loop.yaml'))).toBe(false);
});

test('a round may hold failing and spec', () => {
  const dir = changeDir();
  appendEvent(dir, { at: AT, type: 'round', run: 2, failing: ['check-a'], spec: 'abc' });
  appendEvent(dir, { at: AT, type: 'round', run: 3, failing: [], spec: 'abc' });
  appendEvent(dir, { at: AT, type: 'stop', reason: 'no-progress' });
  expect(readEvents(dir)).toEqual([
    { n: 1, at: AT, type: 'round', run: 2, failing: ['check-a'], spec: 'abc' },
    { n: 2, at: AT, type: 'round', run: 3, failing: [], spec: 'abc' },
    { n: 3, at: AT, type: 'stop', reason: 'no-progress' },
  ]);

  const broken = [
    `events:\n  - n: 1\n    at: ${AT}\n    type: round\n    run: 1\n    failing: check-a\n    spec: abc\n`,
    `events:\n  - n: 1\n    at: ${AT}\n    type: round\n    run: 1\n    failing: [3]\n    spec: abc\n`,
    `events:\n  - n: 1\n    at: ${AT}\n    type: round\n    run: 1\n    failing: []\n    spec: 4\n`,
  ];
  for (const text of broken) {
    expect(() => readEvents(changeDir(text))).toThrow(UsageError);
    expect(() => readEvents(changeDir(text))).toThrow(FILE);
  }
});
