import { expect, test } from 'vitest';
import { servedNames, splitServes } from '../../src/intent/serves.js';

const LOOP = 'A loop ends in one of four ways, and each is recorded';
const REASON = 'A reason is picked, not composed';

test('a comma name alone', () => {
  expect(servedNames(LOOP, [LOOP])).toEqual([LOOP]);
  expect(servedNames(`  ${LOOP}  `, ['Other', LOOP])).toEqual([LOOP]);
});

test('a comma name between other names', () => {
  expect(servedNames(`First, ${REASON}, Last`, ['First', REASON, 'Last'])).toEqual(['First', REASON, 'Last']);
  expect(servedNames(`${REASON}, First`, ['First', REASON])).toEqual([REASON, 'First']);
  expect(servedNames(`Last,${REASON}`, ['Last', REASON])).toEqual(['Last', REASON]);
});

test('case and whitespace', () => {
  expect(servedNames('a reason is picked ,not  composed', [REASON])).toEqual([REASON]);
  expect(servedNames('A REASON IS PICKED,  NOT COMPOSED', [REASON])).toEqual([REASON]);
});

test('the longest name wins', () => {
  const names = ['A', 'B', 'A, B'];
  expect(servedNames('A, B', names)).toEqual(['A, B']);
  expect(servedNames('B, A', names)).toEqual(['B', 'A']);
  expect(servedNames('A, B, C', ['A, B', 'A, B, C', 'C'])).toEqual(['A, B, C']);
});

test('no comma names', () => {
  const names = ['a', 'B', 'c'];
  for (const line of ['a, B ,c', 'x, y', ' , ', '', 'a,,b', 'say "hi", "open, b', '"c, d",e, b']) {
    expect(servedNames(line, names)).toEqual(splitServes(line));
    expect(servedNames(line, [])).toEqual(splitServes(line));
  }
});

test('a part that starts no matching run is kept as written, trimmed', () => {
  expect(servedNames('A reason is picked, not chosen', [REASON])).toEqual(['A reason is picked', 'not chosen']);
  expect(servedNames(' first , Second', ['First'])).toEqual(['first', 'Second']);
});

test('a name in double quotes is one name and is not joined with its neighbours', () => {
  expect(servedNames(`"${REASON}", No ratings`, [REASON, 'No ratings'])).toEqual([REASON, 'No ratings']);
  expect(servedNames('"A", B', ['A, B', 'A', 'B'])).toEqual(['A', 'B']);
});

test('splitServes splits at every comma outside double quotes and trims', () => {
  expect(splitServes(`"${REASON}", b , "c, d",e`)).toEqual([REASON, 'b', 'c, d', 'e']);
  expect(splitServes('say "hi", "open, b')).toEqual(['say "hi"', '"open', 'b']);
  expect(splitServes(' , ')).toEqual([]);
});
