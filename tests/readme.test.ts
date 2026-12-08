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
