import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CONFIG_KEYS } from '../src/project.js';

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

test('the README lists the config keys in one table and the config codes of validate', () => {
  const start = README.indexOf('### Config keys');
  expect(start).toBeGreaterThan(-1);
  const table = README.slice(start, README.indexOf('\n#', start + 1));
  for (const key of CONFIG_KEYS) {
    expect(table, key.path).toContain(`| \`${key.path}\` |`);
  }
  for (const code of ['config-unknown-key', 'config-invalid-value', 'config-not-read', 'config-unknown-version']) {
    expect(README, code).toContain(`| \`${code}\` |`);
  }
  const notBuilt = README.slice(README.indexOf('## Not built yet'), README.indexOf('\n## ', README.indexOf('## Not built yet') + 1));
  expect(notBuilt).not.toContain('ignored');
});

test('the README documents the verdict rates per risk class', () => {
  const start = README.indexOf('#### Verdict rates per risk class');
  expect(start).toBeGreaterThan(-1);
  const section = README.slice(start, README.indexOf('\n## ', start + 1));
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
