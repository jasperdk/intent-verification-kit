import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { expect, test } from 'vitest';
import { parseIntentFile } from '../src/intent/intent-file.js';
import { createTerminal } from '../src/prompt.js';
import { promptWidth, wrapLine, wrapLines } from '../src/wrap.js';
import { REPO } from './helpers/build.js';

const words = (lines: string[]) => lines.join(' ').trim().split(/\s+/);
const widest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
const STATEMENT = Array.from({ length: 50 }, (_, i) => `word${i}`).join(' '); // 340 characters

test('readable-approve: wrapping widths', () => {
  expect(promptWidth({ isTTY: true, columns: 120 })).toBe(80);
  expect(promptWidth({ isTTY: true, columns: 60 })).toBe(60);
  expect(promptWidth({ isTTY: true, columns: 20 })).toBe(40);
  expect(promptWidth({ isTTY: false, columns: 120 })).toBe(80);
  expect(promptWidth({})).toBe(80);
  for (const width of [80, 60, 40]) {
    const lines = wrapLine(`    ${STATEMENT}`, width);
    expect(widest(lines)).toBeLessThanOrEqual(width);
    expect(lines.length).toBeGreaterThan(1);
    expect(words(lines)).toEqual(STATEMENT.split(' '));
    // Every line keeps the indent.
    for (const line of lines) expect(line.startsWith('    w')).toBe(true);
  }
});

test('readable-approve: a terminal reports its width at the moment it is asked', () => {
  const output = Object.assign(new PassThrough(), { isTTY: true, columns: 100 });
  const terminal = createTerminal(new PassThrough(), output);
  expect(terminal.width()).toBe(80);
  output.columns = 50;
  expect(terminal.width()).toBe(50);
  expect(createTerminal(new PassThrough(), new PassThrough()).width()).toBe(80);
});

test('readable-approve: a short line is left as it is', () => {
  expect(wrapLine('  Full text: a/b', 40)).toEqual(['  Full text: a/b']);
  expect(wrapLine('', 40)).toEqual(['']);
});

test('readable-approve: a bullet or a number gets a hanging indent', () => {
  const bullet = wrapLine(`  - cap / constraint / A: ${STATEMENT}`, 40);
  expect(bullet[0].startsWith('  - cap')).toBe(true);
  for (const line of bullet.slice(1)) expect(line).toMatch(/^ {4}\S/);
  const numbered = wrapLine(`    12. ${STATEMENT}`, 40);
  for (const line of numbered.slice(1)) expect(line).toMatch(/^ {8}\S/);
});

test('readable-approve: long words and code spans', () => {
  const path = `openintend/changes/${'x'.repeat(60)}/intents/cap/intent.md`;
  const lines = wrapLine(`    see ${path} and run \`openintend approve --all\` before the end of the day today`, 40);
  expect(lines).toContain(`    ${path}`);
  expect(lines.some((l) => l.includes('`openintend approve --all`'))).toBe(true);
  // A code span longer than the width is split at its spaces like any other text.
  const long = `\`${Array.from({ length: 12 }, () => 'abcde').join(' ')}\``;
  expect(widest(wrapLine(`    ${long}`, 40))).toBeLessThanOrEqual(40);
});

test('readable-approve: wrapLines wraps each line and keeps blank lines', () => {
  expect(wrapLines(['a', '', `  ${STATEMENT}`], 40).filter((l) => l === '')).toHaveLength(1);
});

// Only the layout changes: every statement of this repository's canonical intents,
// wrapped at any width, gives back its words in order.
test('readable-approve: only the layout changes', () => {
  const dir = join(REPO, 'openintend/intents');
  const statements: string[] = [];
  for (const capability of readdirSync(dir)) {
    let text: string;
    try {
      text = readFileSync(join(dir, capability, 'intent.md'), 'utf8');
    } catch {
      continue;
    }
    const intent = parseIntentFile(text);
    for (const item of [...intent.outcomes, ...intent.constraints]) {
      statements.push(item.body.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').trim());
    }
  }
  expect(statements.length).toBeGreaterThan(20);
  for (const statement of statements) {
    for (const width of [40, 60, 80]) {
      const lines = wrapLine(`       ${statement}`, width);
      expect(lines.map((l) => l.trim()).join(' ')).toBe(statement);
    }
  }
});
