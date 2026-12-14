import { expect, test } from 'vitest';
import { carryEdits } from '../../src/change/merge3.js';

const BASE = 'Something is true.\nIt holds on every day of the week.\n';
const THEIRS = 'Something is true.\nIt holds on each day of the year.\n';

test("an edit with an unchanged word on each side is carried beside the change's own words", () => {
  const ours = 'Something is true and fair.\nIt holds on every day of the week.\n';
  expect(carryEdits(BASE, ours, THEIRS)).toEqual({
    text: 'Something is true and fair.\nIt holds on each day of the year.\n',
    edits: [
      { removed: 'every', added: 'each' },
      { removed: 'week.', added: 'year.' },
    ],
  });
  // An archive that changed nothing carries nothing.
  expect(carryEdits(BASE, ours, BASE)).toEqual({ text: ours, edits: [] });
  // Whitespace is carried as the archive made it, a reflow too.
  expect(carryEdits(BASE, ours, 'Something is true.\nIt holds on every day\nof the week.\n')).toEqual({
    text: 'Something is true and fair.\nIt holds on every day\nof the week.\n',
    edits: [{ removed: ' ', added: '\n' }],
  });
  // An edit at the very start has the start of the text as its context.
  expect(carryEdits('a b c d', 'a b c e', 'z b c d')).toEqual({ text: 'z b c e', edits: [{ removed: 'a', added: 'z' }] });
});

test("an edit that touches the change's own words is not carried", () => {
  // The change reworded the very words the archive did.
  expect(carryEdits(BASE, 'Something is true.\nIt holds on all days of the week.\n', THEIRS)).toBeNull();
  // The change's own word stands right beside the archive's edit: no unchanged word between them.
  expect(carryEdits(BASE, 'Something is true.\nIt holds upon every day of the week.\n', THEIRS)).toBeNull();
  expect(carryEdits(BASE, 'Something is true.\nIt holds on every single day of the week.\n', THEIRS)).toBeNull();
  // Both add words at the same place.
  expect(carryEdits('a b', 'a x b', 'a y b')).toBeNull();
  expect(carryEdits('a b', 'a b x', 'a b y')).toBeNull();
});
