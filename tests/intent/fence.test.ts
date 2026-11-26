import { expect, test } from 'vitest';
import { fenceTracker } from '../../src/intent/fence.js';

const track = (lines: string[]) => {
  const fenced = fenceTracker();
  return lines.map((line) => fenced(line));
};

test('an opening fence may carry an info string; a closing fence may not', () => {
  expect(track(['text', '```markdown', '# a', '```markdown', '# b', '```', '# c'])).toEqual([
    false, true, true, true, true, true, false,
  ]);
});

test('a fence closes only with the same character and at least the same length', () => {
  expect(track(['~~~~', '```', '~~~', '~~~~~ \t', '# after'])).toEqual([true, true, true, true, false]);
});

test('up to three spaces of indent; four is not a fence', () => {
  expect(track(['   ```', '# in', '   ```', '    ```', '# out'])).toEqual([true, true, true, false, false]);
});
