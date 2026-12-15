// project-readme (#497): the documentation describes the project README.
import { expect, test } from 'vitest';
import { repoFile, section } from '../helpers/docs.js';

test('the documentation describes the project README', () => {
  const readme = repoFile('README.md');
  expect(readme).toContain('ivk/README.md');

  const formats = section(repoFile('docs/file-formats.md'), 'The project README');
  for (const part of ['Purpose', 'Rules', 'Capabilities', 'Decisions', 'ivk/rules/intent.md', 'format', 'merge=union']) {
    expect(formats, part).toContain(part);
  }
  for (const [page, words] of Object.entries({
    'docs/commands/init.md': ['ivk/README.md', 'merge=union'],
    'docs/commands/archive.md': ['ivk/README.md', 'left as it is'],
    'docs/commands/validate.md': ['readme-stale', 'readme-missing', 'readme-format-old'],
    'docs/commands/status.md': ['README:'],
    'docs/commands/guard.md': ['ivk/README.md'],
    'docs/hooks.md': ['ivk/README.md'],
  })) {
    const text = repoFile(page);
    for (const word of words) expect(text, `${page}: ${word}`).toContain(word);
  }
});
