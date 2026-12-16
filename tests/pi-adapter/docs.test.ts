import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

const page = (path: string) => readFileSync(join(REPO, path), 'utf8');

test('the documentation names Pi, its version and its limits', () => {
  const hooks = page('docs/hooks.md');
  expect(hooks).toContain('`pi pre-tool-use`');
  expect(hooks).toContain('`pi stop`');
  expect(hooks).toMatch(/Pi[^\n]*\b1\.\d+\.\d+/);
  expect(hooks).toContain('--approve');
  const limits = section(hooks, '## Limits of the hooks');
  expect(limits).toMatch(/Pi/);
  expect(limits).toMatch(/trust/i);
  expect(limits).toContain('--no-extensions');
  expect(limits).toMatch(/sandbox/i);
  expect(limits).toMatch(/every extension under `\.pi\/extensions\/`[^\n]*\n?[^\n]*next start/);
  for (const path of ['docs/commands/hook.md', 'docs/commands/hooks.md']) expect(page(path), path).toContain('.pi/extensions/ivk.js');
  expect(page('docs/commands/hooks.md')).toContain('.pi/settings.json');
  expect(page('docs/commands/skills.md')).toMatch(/Pi[\s\S]*\.agents\/skills\/ivk-spec\/SKILL\.md|\.agents\/skills\/ivk-spec\/SKILL\.md[\s\S]*Pi/);
});

test('the Pi tests start no Pi and use no network', () => {
  const dir = join(REPO, 'tests/pi-adapter');
  // Built from parts, so that this file does not match itself.
  const starts = new RegExp(['spawn(?:Sync)?\\(\\s*[\'"]', 'pi', '[\'"]'].join(''));
  const exec = new RegExp(['exec(?:Sync|File)?\\(\\s*[\'"`]', 'pi', '\\b'].join(''));
  const network = new RegExp(['\\bfetch\\(', 'https?:\\/\\/', ['node', 'http'].join(':'), ['node', 'net'].join(':')].join('|'));
  for (const file of readdirSync(dir)) {
    const text = readFileSync(join(dir, file), 'utf8');
    expect(text, file).not.toMatch(starts);
    expect(text, file).not.toMatch(exec);
    expect(text, file).not.toMatch(network);
  }
});
