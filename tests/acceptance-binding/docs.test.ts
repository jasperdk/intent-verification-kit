// acceptance-binding: README.md states what an acceptance covers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const README = readFileSync(join(import.meta.dirname, '../../README.md'), 'utf8').replace(/\s+/g, ' ');

test('README documents the accepted state and what accept says about the verified files', () => {
  expect(README).toContain('**accepted state**');
  expect(README).toContain('`reviews/<nn>/files.txt`');
  expect(README).toContain('Files: the same as verify run 2 was made on');
  expect(README).toContain('`verified`, `changed` or `unknown`');
});

test('README says where a change after an acceptance is shown', () => {
  expect(README).toContain('#### Files changed after an acceptance');
  for (const where of ['`accepted_files`', '`## Changed after acceptance`', '`changed_after`', '`changed_files`', 'after acceptance', 'After the acceptance:']) {
    expect(README).toContain(where);
  }
});

test('README limit says a change after an acceptance is recorded and shown, not refused', () => {
  expect(README).toContain('**A change after an acceptance is recorded and shown, not refused.**');
  expect(README).not.toContain('Code changed after an acceptance is caught only if a check fails');
  expect(README).toContain('says only that the person saw the files that were published, not that the result is right');
});
