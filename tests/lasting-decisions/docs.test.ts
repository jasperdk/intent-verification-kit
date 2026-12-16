import { expect, test } from 'vitest';
import { repoFile, section } from '../helpers/docs.js';

const words = (text: string) => text.replace(/\s+/g, ' ');
const page = (path: string) => words(repoFile(path));
const inOrder = (text: string, parts: string[]) => {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    expect(at, `"${part}" after position ${from}`).toBeGreaterThanOrEqual(from);
    from = at + part.length;
  }
};

test('docs/workflow.md says what ends a decision and what does not', () => {
  const text = words(section(repoFile('docs/workflow.md'), '### How long a decision lasts'));
  for (const part of [
    "the change's own files",
    'a named item',
    'a row that was not unchecked in the same words',
    'An unrelated archive ends neither',
    'the checks have to pass again',
    'recorded before',
    'is shown what',
    'The agent may then correct the files under `intents/`',
  ]) {
    expect(text).toContain(part);
  }
});

test('the pages of approve and accept say what ends their decision and what the prompt shows', () => {
  const approve = page('docs/commands/approve.md');
  expect(approve).toContain('What differs since the approval of');
  expect(approve).toContain('cannot be found; moved:');
  const accept = page('docs/commands/accept.md');
  expect(accept).not.toContain('An acceptance is tied to the merged intent and spec');
  expect(accept).toContain('An acceptance is tied to what it was made on');
  expect(accept).toContain('What changed since acceptance');
  expect(accept).toContain('`stale: <what changed>`');
  expect(page('docs/commands/gate.md')).toContain('stale: <what changed>');
  expect(page('docs/file-formats.md')).toContain("the change's own files (`own`)");
});

test('the pages of archive and guard say what to do when the default branch moved', () => {
  const follow = words(section(repoFile('docs/commands/archive.md'), '## Following the default branch after an archive'));
  expect(follow).toContain("already archived; its ledger line now follows the default branch's");
  inOrder(follow, ['`git merge --abort`', 'the commit before', '--undo', 'commit', 'git merge origin/main', 'ivk verify', 'ivk archive']);
  const guard = page('docs/commands/guard.md');
  expect(guard).toContain('closed its "intent" gate');
  expect(guard).toContain('no file of the other change differs');
});

test('CLAUDE.md says what an agent does when an archive closed a gate and when main moved', () => {
  const text = words(repoFile('CLAUDE.md'));
  expect(text).toContain('a moved item closed its `intent` gate');
  expect(text).toContain("its ledger line now follows the default branch's");
  inOrder(text, ['published the same capability', 'leave the merge', '`ivk archive <change> --undo`', 'merge `main`', 'verify', 'archive']);
});

test('nothing new is asked of a person: the commands of a decision have the options they had', () => {
  // Read from the source: no owner's command is started, not for its help either.
  const cli = repoFile('src/cli.ts');
  const options = (command: string) => {
    const at = cli.indexOf(`.command('${command}')`);
    expect(at).toBeGreaterThan(-1);
    const end = cli.indexOf('.command(', at + 1);
    return [...cli.slice(at, end === -1 ? undefined : end).matchAll(/\.(?:option|requiredOption)\(\s*'(--[a-z-]+)/g)].map((m) => m[1]).sort();
  };
  expect(options('approve')).toEqual(['--all', '--no-pr']);
  expect(options('accept')).toEqual(['--no-pr']);
  // verdict-sitting, whose approved intent asks for it, adds --all: one sitting for the verdicts that wait.
  expect(options('verdict')).toEqual(['--all', '--no-pr']);
  // archive-after-merge, whose approved intent asks for it, adds --queue, and --results and --no-run for the archive job: anyone's.
  expect(options('archive')).toEqual(['--fresh', '--json', '--no-run', '--queue', '--results', '--undo']);
  expect(options('guard')).toEqual(['--head']);
});

test('no label is named that was not there', () => {
  const labels = new Set([...repoFile('src/owner-step.ts').matchAll(/LABEL = '([^']+)'/g)].map((m) => m[1]));
  expect([...labels]).toEqual(['owner-step']);
});
