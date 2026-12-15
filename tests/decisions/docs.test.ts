// decision-records (#467): the README and the documentation pages describe decisions.
import { expect, test } from 'vitest';
import { documentation, repoFile } from '../helpers/docs.js';

test('the README and the pages describe how a decision is written, published, checked, superseded and found', () => {
  const readme = repoFile('README.md');
  for (const text of ['ivk decisions', 'ivk/decisions/', '### Decision:']) expect(readme, text).toContain(text);

  const page = repoFile('docs/decisions.md');
  // Written, published, checked, superseded, found.
  for (const text of [
    '### Decision: <name>',
    'Applies to:',
    'Chosen:',
    'Reason:',
    'Rejected:',
    'ivk/decisions/<slug>.md',
    'ivk/contexts/<context>/decisions/<slug>.md',
    'ivk verify',
    'CHECK: none',
    'guards what is built later',
    'Supersedes:',
    'Superseded by:',
    'Removed by:',
    'decisions:',
    'ivk decisions',
  ]) {
    expect(page, text).toContain(text);
  }
  // The comparison with specs and the mapping to architecture decision records.
  expect(page).toContain('| | Spec | Decision |');
  expect(page).toContain('| ADR status | Here |');

  const command = repoFile('docs/commands/decisions.md');
  for (const text of ['--context', '--change', '--all', '--json']) expect(command, text).toContain(text);

  const docs = documentation();
  for (const code of [
    'decision-invalid',
    'decision-unknown-context',
    'decision-twice',
    'decision-not-current',
    'decision-unnamed',
    'decision-named-unused',
    'decision-unknown-rule',
  ]) {
    expect(docs, code).toContain(code);
  }
  expect(repoFile('docs/README.md')).toContain('decisions.md');
});
