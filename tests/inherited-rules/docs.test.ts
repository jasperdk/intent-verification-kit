// inherited-rules (#466): the README and the documentation pages describe rules.
import { expect, test } from 'vitest';
import { documentation, repoFile } from '../helpers/docs.js';

test('the documentation describes rule sets, scope and what the commands show', () => {
  const readme = repoFile('README.md');
  expect(readme).toContain('ivk/rules/');
  expect(readme).toContain('docs/rules.md');
  const page = repoFile('docs/rules.md');
  for (const text of [
    'ivk/rules/',
    'ivk/contexts/<context>/rules/',
    'Applies to: every context',
    'in scope',
    'ivk/changes/<id>/intents/rules/',
    'Inherited rules',
    'Rules:',
    'inherited-constraint-differs',
    'rule-name-twice',
    'rule-set-section',
    'rule-set-empty',
  ]) {
    expect(page, text).toContain(text);
  }
  expect(repoFile('docs/README.md')).toContain('rules.md');
  for (const [command, text] of [
    ['approve', 'Inherited rules'],
    ['status', 'Rules:'],
    ['show', 'Inherited rules'],
    ['verify', 'Inherited rules'],
    ['validate', 'inherited-constraint-differs'],
  ] as const) {
    expect(repoFile(`docs/commands/${command}.md`), command).toContain(text);
  }
  expect(documentation()).toContain('rule-applies-project');
});
