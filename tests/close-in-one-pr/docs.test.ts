import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { runInstructions } from '../../src/commands/instructions.js';
import { project } from '../helpers/project.js';

const repo = (path: string) => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8');
const words = (text: string) => text.replace(/\s+/g, ' ');
const instructions = (artefact: string) => words(runInstructions({ cwd: project(), artefact }).stdout);

// archive-after-merge: the closing pull request queues the archive; archiving in it stays for a project without the job.
const CLOSING = 'The closing pull request of a change ends with "ivk archive <change> --queue"';
const EXCEPTIONS = ['an acceptance is asked', 'the intent gate is closed'];

test('instructions loop says the closing pull request ends with its archive, and names the exceptions', () => {
  const loop = instructions('loop');
  expect(loop).toContain(CLOSING);
  for (const exception of EXCEPTIONS) expect(loop).toContain(exception);
  expect(loop).toContain('says in the pull request which exception applies');
  expect(loop).toContain('ivk archive <change> --undo');
});

test('README and CLAUDE.md say the closing pull request ends with its archive, and name the exceptions', () => {
  for (const file of ['README.md', 'CLAUDE.md']) {
    const text = words(repo(file));
    expect(text, file).toContain('closing pull request');
    expect(text, file).toContain('archive <change> --undo');
    for (const exception of EXCEPTIONS) expect(text, file).toContain(exception);
  }
});

test('README documents undo, before.yaml and what an approval of a delta binds', () => {
  const readme = words(['docs/commands/archive.md', 'docs/workflow.md'].map(repo).join('\n'));
  expect(readme).toContain('before.yaml');
  expect(readme).toContain('named item');
  expect(readme).toContain('a merged archive is never taken back');
  expect(readme).toContain('canonical changed: <capability>: <Kind> "<name>"');
});

test('instructions intent and elicit say an outcome must be checkable in the closing pull request', () => {
  for (const artefact of ['intent', 'elicit']) {
    const text = instructions(artefact);
    expect(text, artefact).toContain('checkable in the closing pull request');
    expect(text, artefact).toContain('belongs to the verdict or to a later change');
  }
});

// After --undo the reopened change folder is new to git: a commit that stages only
// tracked files would leave it out (review of #315).
test('every description of following main after an undo stages the reopened change', () => {
  const readme = words(['README.md', 'docs/commands/archive.md'].map(repo).join('\n'));
  expect(readme).not.toContain('commit -am');
  expect(readme).toContain('git add -A ivk && git commit -m "take back the archive of shift-handover"');
  for (const text of [instructions('loop'), words(repo('CLAUDE.md'))]) {
    expect(text).toContain('git add -A ivk');
  }
});
