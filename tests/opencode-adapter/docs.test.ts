// opencode-adapter: the documentation names opencode, its version and what stays open; and the
// opencode tests need neither opencode nor a network.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { repoFile, section } from '../helpers/docs.js';
import { fresh, host, withPlugin } from './helpers.js';

const words = (text: string) => text.replace(/\s+/g, ' ');

test('the documentation names opencode, its version and its limits', () => {
  const hooks = words(repoFile('docs/hooks.md'));
  expect(hooks).toContain('`opencode pre-tool-use`');
  expect(hooks).toMatch(/opencode `?v?2\.\d+\.\d+`?/);
  const limits = words(section(repoFile('docs/hooks.md'), '## Limits of the hooks'));
  for (const limit of [
    /opencode[^.]*no (?:event|stop)[^.]*\./i,
    /`ivk loop`/,
    /`execute`/,
    /--\w|flag/i,
    /later plugin|another plugin/i,
    /fails? to load/i,
  ]) {
    expect(limits, String(limit)).toMatch(limit);
  }
  expect(repoFile('docs/commands/hook.md')).toMatch(/hook opencode pre-tool-use/);
  expect(repoFile('docs/commands/hooks.md')).toContain('.opencode/plugins/ivk.js');
  expect(repoFile('docs/commands/skills.md')).toMatch(
    /opencode[^\n]*\.agents\/skills\/ivk-spec\/SKILL\.md|\.agents\/skills\/ivk-spec\/SKILL\.md[^\n]*opencode/,
  );
  expect(repoFile('README.md')).toMatch(/opencode/);
});

test('the opencode tests start no opencode and use no network', async () => {
  // The plugin is run against the stand-in for opencode's plugin interface, not opencode.
  const root = fresh();
  await withPlugin(root);
  const plugin = await host(root);
  expect([...plugin.hooks.keys()]).toEqual(['execute.before']);
  const dir = join(REPO, 'tests/opencode-adapter');
  for (const name of readdirSync(dir)) {
    const text = readFileSync(join(dir, name), 'utf8');
    if (name === 'docs.test.ts') continue;
    expect(text, name).not.toMatch(/spawn\w*\(\s*['"]opencode['"]|['"]opencode['"],\s*\[/);
    expect(text, name).not.toMatch(/\bfetch\(|https?:\/\/|node:(?:http|https|net|dgram)/);
  }
});
