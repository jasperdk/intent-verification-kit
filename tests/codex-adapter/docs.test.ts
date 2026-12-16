import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

const page = (path: string) => readFileSync(join(REPO, path), 'utf8');

test('the documentation names Codex, its version and its limits', () => {
  const hooks = page('docs/hooks.md');
  expect(hooks).toContain('`codex pre-tool-use`');
  expect(hooks).toContain('`codex stop`');
  expect(hooks).toMatch(/Codex[^\n]*\b0\.\d+\.\d+/);
  const limits = section(hooks, '## Limits of the hooks');
  expect(limits).toMatch(/Codex/);
  expect(limits).toMatch(/crash[^\n]*time[sd]? out|time[sd]? out[^\n]*crash/i);
  expect(limits).toMatch(/trust/i);
  expect(limits).toMatch(/run no hook|runs no hook/i);
  expect(limits).not.toMatch(/Only Claude Code has a tool-call hook/);
  // The tools Codex can turn on that run code, a nested repository, the POSIX shell, and the patch tool under another harness.
  expect(limits).toContain('`js_repl`');
  expect(limits).toMatch(/code mode/i);
  expect(limits).toMatch(/nested[^\n]*repository|repository[^\n]*nested/i);
  expect(limits).toMatch(/POSIX shell/);
  expect(limits).toMatch(/only the Codex hook judges[^\n]*patch tool/i);
  for (const path of ['docs/commands/hook.md', 'docs/commands/hooks.md']) expect(page(path), path).toContain('.codex/hooks.json');
  expect(page('docs/commands/skills.md')).toContain('.agents/skills/ivk-spec/SKILL.md');
});

test('the Codex tests start no Codex and use no network', () => {
  const dir = join(REPO, 'tests/codex-adapter');
  // Built from parts, so that this file does not match itself.
  const starts = new RegExp(['spawn(?:Sync)?\\(\\s*[\'"]', 'codex', '[\'"]'].join(''));
  const exec = new RegExp(['exec(?:Sync|File)?\\(\\s*[\'"`]', 'codex', '\\b'].join(''));
  const network = new RegExp(['\\bfetch\\(', 'https?:\\/\\/', ['node', 'http'].join(':'), ['node', 'net'].join(':')].join('|'));
  for (const file of readdirSync(dir)) {
    const text = readFileSync(join(dir, file), 'utf8');
    expect(text, file).not.toMatch(starts);
    expect(text, file).not.toMatch(exec);
    expect(text, file).not.toMatch(network);
  }
});
