// The documentation page on loops (docs/loops.md), linked from the README: what a command can check of it. That each recipe was
// really run on the version it names is stated in the pull request that added it and is
// the reviewer's to accept (see the spec's assumption on recipes).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const README = readFileSync(join(REPO, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
const LOOPS = readFileSync(join(REPO, 'docs/loops.md'), 'utf8').replace(/\r\n/g, '\n');

/** The text under a heading, up to the next heading of the same or a higher level. */
function under(text: string, heading: string): string {
  const level = heading.match(/^#+/)![0].length;
  const lines = text.split('\n');
  const start = lines.indexOf(heading);
  expect(start, `no heading "${heading}"`).toBeGreaterThanOrEqual(0);
  const rest = lines.slice(start + 1);
  // A heading inside a fenced block (a `#` comment of a script) is not a heading.
  let fenced = false;
  const end = rest.findIndex((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    const m = fenced ? null : /^(#+) /.exec(line);
    return m !== null && m[1].length <= level;
  });
  return rest.slice(0, end === -1 ? undefined : end).join('\n');
}

const section = under(LOOPS, '# Running a change as a loop');
const recipesText = under(section, '## Recipes');
const recipes = recipesText
  .split(/^(?=### )/m)
  .filter((part) => part.startsWith('### '))
  .map((part) => ({ title: part.slice(4, part.indexOf('\n')), text: part }));

test('the README has the section, linked from its contents', () => {
  expect(README).toContain('- [Running a change as a loop](docs/loops.md)');
  expect(section).toContain('openintend loop <change>');
  expect(section).toContain('openintend instructions loop');
  expect(section).toContain('examples/handover/');
});

test('the section holds the shell recipe, which loops while the exit code is 1', () => {
  const shell = recipes.find((recipe) => recipe.title === 'An outer shell loop');
  expect(shell, recipes.map((recipe) => recipe.title).join(', ')).toBeDefined();
  const script = /```sh\n([\s\S]*?)```/.exec(shell!.text)?.[1] ?? '';
  expect(script).toContain('while :; do');
  expect(script).toContain('openintend loop "$change"');
  // It goes on at exit 1 only: 0 and 2 both end it.
  expect(script).toContain('[ "$code" -eq 1 ] || exit "$code"');
  expect(script).toContain('openintend instructions loop');
});

test('every recipe names the version it was run on', () => {
  expect(recipes.length).toBeGreaterThanOrEqual(1);
  for (const recipe of recipes) {
    expect(recipe.text, recipe.title).toMatch(/^Run on [A-Z][\w ]* \d+\.\d+(\.\d+)?\b/m);
    // A recipe is something to copy: it holds a fenced block.
    expect(recipe.text, recipe.title).toMatch(/```(sh|json)\n/);
  }
  // No placeholder is left where the recipes go.
  expect(recipesText).not.toContain('<!--');
});

test('the four limits of the loop are stated', () => {
  const limits = under(section, '## Limits of the loop');
  const stated = [...limits.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]);
  expect(stated).toEqual([
    'The round count is a record.',
    'The agent writes the checks it loops against.',
    'A judge that reads is weaker than a command that runs.',
    'A block can be lifted by the agent.',
  ]);
  expect(limits).toContain('--lift');
  expect(limits).toContain('`loop.yaml`');
});
