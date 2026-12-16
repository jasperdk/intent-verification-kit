// The change archive-after-merge (#533): the instructions say the closing pull request queues the archive.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runInstructions } from '../../src/commands/instructions.js';
import { project } from '../helpers/project.js';
import { REPO } from './fixture.js';

const words = (text: string) => text.replace(/\s+/g, ' ');

test('the closing pull request queues the archive', () => {
  const loop = words(runInstructions({ cwd: project(), artefact: 'loop' }).stdout);
  const texts: Array<[string, string]> = [
    ['ivk instructions loop', loop],
    ...['README.md', 'CLAUDE.md', 'docs/commands/archive.md'].map((file): [string, string] => [file, words(readFileSync(join(REPO, file), 'utf8'))]),
  ];
  for (const [name, text] of texts) {
    expect(text, name).toContain('closing pull request');
    expect(text, name).toContain('ivk archive <change> --queue');
  }
  expect(loop).toContain('The closing pull request of a change ends with "ivk archive <change> --queue"');
});
