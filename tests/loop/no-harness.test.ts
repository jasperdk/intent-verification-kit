import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

/** Every file under `src/`, as a path from the repository root. */
function sources(dir = 'src'): string[] {
  return readdirSync(join(REPO, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  );
}

// The product answers one question, with an exit code. Which harness asks is not its business.
const HARNESSES: Array<[string, RegExp]> = [
  ['Claude Code', /claude[ -]?code/i],
  ['Claude', /\bclaude\b/i],
  ['Codex', /\bcodex\b/i],
  ['Ralph', /\bralph\b/i],
  ['/goal', /\/goal\b/],
  ['a Stop hook', /\bstop[ -]?hook/i],
  ['a harness environment variable', /\b(CLAUDE|CODEX)_[A-Z0-9_]+/],
  ['Cursor', /\bcursor\b/i],
  ['Aider', /\baider\b/i],
];

/**
 * The named harness adapters of the hooks (process-hooks): the only files under `src/`
 * allowed to name a harness or read its environment. They translate a harness's hook
 * input, output and settings to the harness-neutral rules; nothing else may.
 */
const ADAPTERS = ['src/hooks/adapters.ts', 'src/hooks/claude-code.ts', 'src/hooks/installed.ts'];

test('the named harness adapters exist, and the rules they call are not among them', () => {
  const files = sources();
  for (const adapter of ADAPTERS) expect(files).toContain(adapter);
  expect(ADAPTERS).not.toContain('src/hooks/rules.ts');
  expect(ADAPTERS.every((path) => path.startsWith('src/hooks/'))).toBe(true);
});

test('no file under src/ names a harness or reads its environment, except the named adapters', () => {
  const files = sources().filter((file) => !ADAPTERS.includes(file));
  expect(files.length).toBeGreaterThan(20);
  expect(files).toContain('src/commands/loop.ts');
  const found: string[] = [];
  for (const file of files) {
    readFileSync(join(REPO, file), 'utf8')
      .split(/\r?\n/)
      .forEach((line, index) => {
        for (const [name, pattern] of HARNESSES) {
          if (pattern.test(line)) found.push(`${file}:${index + 1} names ${name}: ${line.trim()}`);
        }
      });
  }
  expect(found).toEqual([]);
});

test('the loop commands read no environment variable', () => {
  for (const file of sources().filter((path) => path.startsWith('src/loop/') || /src\/commands\/(loop|block)\.ts$/.test(path))) {
    expect(readFileSync(join(REPO, file), 'utf8'), file).not.toContain('process.env');
  }
});
