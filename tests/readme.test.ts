import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const README = readFileSync(join(import.meta.dirname, '..', 'README.md'), 'utf8');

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
    '### Limits of the hooks',
    'Claude Code',
  ]) {
    expect(README, text).toContain(text);
  }
});

test('the README documents the zones as the Autonomy Boundary', () => {
  const start = README.indexOf('## Zones: the Autonomy Boundary');
  expect(start).toBeGreaterThan(-1);
  const section = README.slice(start, README.indexOf('\n## ', start + 1));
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
  const notBuilt = README.slice(README.indexOf('## Not built yet'), README.indexOf('\n## ', README.indexOf('## Not built yet') + 1));
  expect(notBuilt).not.toContain('force_high');
});
