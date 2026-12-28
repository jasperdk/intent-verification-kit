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

// The change archive-follows-main (#710): the pages say how a run follows a moving default branch.
test('the CI page and the README say how the archive job follows a moving default branch', () => {
  const ci = words(readFileSync(join(REPO, 'docs/ci.md'), 'utf8'));
  const section = ci.slice(ci.indexOf('## The archive job'), ci.indexOf('### Setting it up'));
  const readme = words(readFileSync(join(REPO, 'README.md'), 'utf8'));
  for (const [name, text] of [['docs/ci.md', section], ['README.md', readme]] as const) {
    expect(text, name).toMatch(/follows (a moving|the) `?main`?|follows a moving default branch/);
    expect(text, name).toMatch(/up to three times|at most three times|three follows/);
    expect(text, name).toMatch(/gives up/);
    expect(text, name).toMatch(/busy (branch|`main`)[^.]*(still )?hold/);
  }
  // The page says what is tested again, the bound's cost, what a give-up prints, the order, and how a newer push's run relates.
  expect(section).toMatch(/tests? (it|the new tip|each archive commit)[^.]* again/);
  expect(section).toMatch(/1\.5 to 2 hours/);
  expect(section).toMatch(/each tip it tested/);
  expect(section).toMatch(/queued longest|oldest queuing merge first|in the order their queuing merges/);
  expect(section).toMatch(/newer push/);
  expect(section).toMatch(/names (each|the) job/);
  // Not today's paragraph: a run that finds main moved no longer leaves its changes to the newer run.
  expect(section).not.toMatch(/the run of the newer push archives them/);
  expect(section).not.toMatch(/leaves every change queued: the run of the newer push/);
});
