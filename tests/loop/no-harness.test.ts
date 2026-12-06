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

test('no file under src/ names a harness or reads its environment', () => {
  const files = sources();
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
