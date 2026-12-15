// contexts (#465): the README and the documentation pages describe contexts.
import { expect, test } from 'vitest';
import { documentation, repoFile } from '../helpers/docs.js';

test('the documentation describes contexts', () => {
  const readme = repoFile('README.md');
  expect(readme).toContain('ivk/contexts/');
  const docs = documentation();
  for (const text of [
    'ivk/contexts/<context>/context.md',
    'ivk/contexts/<context>/intents/<capability>/',
    '## Purpose',
    '## Language',
    '## Paths',
    'place:',
    'ivk/changes/<id>/contexts/<context>/context.md',
    'context-file-unreadable',
    'context-file-invalid',
    'context-path-claimed',
    'capability-twice',
    'place-unknown-context',
    'place-unknown-capability',
  ]) {
    expect(docs, text).toContain(text);
  }
});
