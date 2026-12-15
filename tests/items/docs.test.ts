// item-states (#494): the README and the documentation pages describe ids and states.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO as repo } from '../helpers/docs.js';

test('the README and the pages describe ids and states', () => {
  for (const page of ['README.md', 'docs/intents-and-specs.md', 'docs/file-formats.md', 'docs/commands/show.md']) {
    const text = readFileSync(join(repo, page), 'utf8');
    for (const word of ['items.yaml', 'Supersedes:', 'items.supersede', 'proposed', 'active', 'superseded', 'removed']) {
      expect(text, `${page}: ${word}`).toContain(word);
    }
  }
});
