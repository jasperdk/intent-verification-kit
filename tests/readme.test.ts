import { expect, test } from 'vitest';
import { CONFIG_KEYS } from '../src/project.js';
import { repoFile, section as docSection } from './helpers/docs.js';

// The hooks page and the pages of the commands it names, all linked from the README.
const README = ['docs/hooks.md', 'docs/commands/hooks.md', 'docs/commands/hook.md', 'docs/commands/guard.md', 'docs/commands/override.md']
  .map(repoFile)
  .join('\n');
const WORKFLOW = repoFile('docs/workflow.md');

test('the README documents the hooks: each command, what is installed, the harnesses and the limits', () => {
  for (const text of [
    'openintend guard',
    'openintend hook claude-code',
    'openintend hooks install',
    'openintend hooks status',
    'openintend override',
    '.claude/settings.json',
    '.github/workflows/openintend-guard.yml',
    '--pre-push',
    '\n## Limits of the hooks\n',
    'Claude Code',
  ]) {
    expect(README, text).toContain(text);
  }
});

test('the README documents the zones as the Autonomy Boundary', () => {
  const start = WORKFLOW.indexOf('## Zones: the Autonomy Boundary');
  expect(start).toBeGreaterThan(-1);
  const section = WORKFLOW.slice(start, WORKFLOW.indexOf('\n## ', start + 1));
  for (const text of [
    'https://intentdrivendevelopment.org/concepts/autonomy-boundary/',
    'force_high',
    '`approve`',
    '`accept`',
    '`verdict`',
    '`**`',
    '`*`',
    '`?`',
    'risk: high',
    'owner-step',
    'force-high-invalid',
    'force-high-no-match',
    'security',
    'compliance',
    'short',
    'was removed or narrowed',
  ]) {
    expect(section, text).toContain(text);
  }
  expect(repoFile('docs/not-built-yet.md')).not.toContain('force_high');
});

test('the README lists the config keys in one table and the config codes of validate', () => {
  // The table is in docs/file-formats.md, the codes on the page of `openintend validate`.
  const formats = repoFile('docs/file-formats.md');
  const start = formats.indexOf('### Config keys');
  expect(start).toBeGreaterThan(-1);
  const table = formats.slice(start, formats.indexOf('\n#', start + 1));
  for (const key of CONFIG_KEYS) {
    expect(table, key.path).toContain(`| \`${key.path}\` |`);
  }
  const validate = repoFile('docs/commands/validate.md');
  for (const code of ['config-unknown-key', 'config-invalid-value', 'config-not-read', 'config-unknown-version']) {
    expect(validate, code).toContain(`| \`${code}\` |`);
  }
  expect(repoFile('docs/not-built-yet.md')).not.toContain('ignored');
});

test('the README documents the verdict rates per risk class', () => {
  // On the page of `openintend ledger`, linked from the README's command table.
  const section = docSection(repoFile('docs/commands/ledger.md'), '## Verdict rates per risk class');
  expect(section).not.toBe('');
  for (const text of [
    "IDD's thresholds",
    'https://intentdrivendevelopment.org',
    'without data',
    'does not adopt',
    'unknown is never `met`',
    'five verdicts',
    'rounded down',
    'met and not corrected',
    'fewer than 20 verdicts',
    'below 85%',
    'at or above 85% over 20 or more',
    'at or above 95% over 50 or more',
    'decide nothing',
    'not a rating',
    '`verdictRates`',
    'labelled `unknown`',
  ]) {
    expect(section, text).toContain(text);
  }
});
