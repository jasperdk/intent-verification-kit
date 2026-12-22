// owner-command-help: the rules text `ivk init` writes, docs/hooks.md and the README say that
// the help of an owner command may be run and records nothing, and that every other call of
// it is the owner's.
import { expect, test } from 'vitest';
import { instructionsBlock } from '../../src/process-rules.js';
import { cli } from '../helpers/cli.js';
import { repoFile } from '../helpers/docs.js';
import { project } from '../helpers/project.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const words = (text: string) => text.replace(/\s+/g, ' ');

/** What each text says: the help may be run, it records nothing, the rest is the owner's. */
const SAYS = [
  /The help of an owner command \([^)]*`ivk <command> --help`[^)]*\) may be run and records nothing/,
  /every other call of (?:it|one|them|an owner command) is the owner's/,
];
/** The four commands and the three spellings of the help, named where the help is. */
const NAMES = ['`approve`', '`accept`', '`verdict`', '`override`', '`-h`', '`ivk help <command>`'];

test('the rules and the documentation say the help may be read', () => {
  // The rules text as `ivk init` writes it into a new project.
  const root = project();
  expect(cli(root, ['init']).exitCode).toBe(0);
  const written = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  expect(written).toContain(instructionsBlock());
  const texts: Record<string, string> = {
    'the rules text ivk init writes': words(written),
    'docs/hooks.md': words(repoFile('docs/hooks.md')),
    'README.md': words(repoFile('README.md')),
  };
  for (const [name, text] of Object.entries(texts)) {
    for (const says of SAYS) expect(text, `${name}: ${says}`).toMatch(says);
    const sentence = SAYS[0].exec(text)![0];
    for (const named of NAMES) expect(sentence, `${name} names ${named} with the help`).toContain(named);
  }
});
