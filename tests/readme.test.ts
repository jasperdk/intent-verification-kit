import { expect, test } from 'vitest';
import { repoFile } from './helpers/docs.js';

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
