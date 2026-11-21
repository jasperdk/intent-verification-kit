import { expect, test } from 'vitest';
import { askValid } from '../src/prompt.js';
import { fakeTerminal } from './helpers/cli.js';

const score = (answer: string) =>
  /^\d+$/.test(answer.trim()) ? Number(answer) : { invalid: 'Type a whole number.' };

test('a valid first answer is returned', async () => {
  const terminal = fakeTerminal(['90']);
  expect(await askValid(terminal, 'Score: ', score)).toBe(90);
  expect(terminal.output()).toBe('Score: ');
});

test('an invalid answer is explained once and asked again', async () => {
  const terminal = fakeTerminal(['yes', '85']);
  expect(await askValid(terminal, 'Score: ', score)).toBe(85);
  expect(terminal.output()).toBe('Score: Type a whole number.\nScore: ');
});

test('three invalid answers give up', async () => {
  const terminal = fakeTerminal(['a', 'b', 'c', '90']);
  expect(await askValid(terminal, 'Score: ', score)).toBeNull();
  expect(terminal.output().match(/Score: /g)).toHaveLength(3);
});

test('input that ends mid-question gives up', async () => {
  expect(await askValid(fakeTerminal([]), 'Score: ', score)).toBeNull();
  expect(await askValid(fakeTerminal(['x']), 'Score: ', score)).toBeNull();
});

test('a parsed value of 0 or an empty string is still a value', async () => {
  expect(await askValid(fakeTerminal(['0']), 'Score: ', score)).toBe(0);
  expect(await askValid(fakeTerminal(['']), 'Anything: ', (a) => a)).toBe('');
});
