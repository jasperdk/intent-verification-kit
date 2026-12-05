import { expect, test } from 'vitest';
import { askChoice, askReasons, askValid } from '../src/prompt.js';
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

// askChoice and askReasons: numbered lists, nothing preselected

test('askChoice lists each choice with what it leads to and takes only a number of the list', async () => {
  const choices = [
    { value: 'a', label: 'First', detail: 'does one thing' },
    { value: 'b', label: 'Second', detail: 'does another' },
  ];
  const picked = fakeTerminal(['', 'first', '2']);
  expect(await askChoice(picked, choices)).toBe('b');
  expect(picked.output()).toContain('  1. First: does one thing\n  2. Second: does another\nChoice (1-2): ');
  expect(picked.output()).toContain('Type a number from 1 to 2.');
  for (const answers of [['', '', ''], ['0', '3', '-1'], ['1.0', ' 1 2', 'y'], []]) {
    expect(await askChoice(fakeTerminal(answers), choices)).toBeNull();
  }
  expect(await askChoice(fakeTerminal([' 1 ']), choices)).toBe('a');
});

test('askReasons joins the picked reasons in list order, with a written one last', async () => {
  const offered = ['Reason one', 'Reason two'];
  const t = fakeTerminal(['2,1']);
  expect(await askReasons(t, offered)).toBe('Reason one; Reason two');
  expect(t.output()).toBe('Reasons:\n  1. Reason one\n  2. Reason two\n  3. Write my own\nReason (numbers, separated by commas): ');
  expect(await askReasons(fakeTerminal(['3', '', ' My own. ']), offered)).toBe('My own.');
  expect(await askReasons(fakeTerminal(['1, 3', 'And this.']), offered)).toBe('Reason one; And this.');
  expect(await askReasons(fakeTerminal(['2 2']), offered)).toBe('Reason two');
});

test('askReasons takes nothing by default', async () => {
  const offered = ['Reason one'];
  for (const answers of [['', '', ''], ['0', '3', 'one'], ['2', '', '', ''], ['2'], []]) {
    expect(await askReasons(fakeTerminal(answers), offered)).toBeNull();
  }
  // With nothing to offer, a reason is written.
  expect(await askReasons(fakeTerminal(['', 'Written.']), [])).toBe('Written.');
  expect(await askReasons(fakeTerminal([]), [])).toBeNull();
});
