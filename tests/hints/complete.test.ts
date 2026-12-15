import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ISSUE_FIXES } from '../../src/hints.js';
import { REPO } from '../helpers/build.js';
import { callArguments, sources } from '../helpers/source.js';

test('the argument reader counts top-level arguments only', () => {
  const text = "f(`a, ${g(1, 2)}`, 'b, c', [1, 2], { x: 1, y: 2 })";
  expect(callArguments(text, 1)).toHaveLength(4);
  expect(callArguments("f('only')", 1)).toEqual(["'only'"]);
});

test('every Refusal and UsageError is built with a hint', () => {
  const missing: string[] = [];
  for (const { path, text } of sources()) {
    for (const m of text.matchAll(/new (Refusal|UsageError)\(/g)) {
      const args = callArguments(text, m.index! + m[0].length - 1);
      const line = text.slice(0, m.index).split('\n').length;
      if (args.length < 2 || /^(''|""|``)$/.test(args[1])) missing.push(`${path}:${line} ${m[1]}`);
    }
  }
  expect(missing).toEqual([]);
});

/**
 * Results with exit 1 or 2 that are answers naming the next step themselves, not
 * refusals: listed here so a new literal is a decision, not an accident.
 */
const ANSWERS: Record<string, string> = {
  'src/commands/loop.ts': 'the loop answer "keep working" names the next step',
  'src/commands/guard.ts': 'the findings; each finding carries its own hint',
  'adapters/claude-code/index.mjs': "exit 2 is Claude Code's refusal of a call; its text is the hook's or the loop's, with the hint",
  'adapters/codex/index.mjs': "exit 2 is Codex's refusal of a call, or its continue of a stop; its text is the hook's or the loop's, with the hint",
  'adapters/opencode/index.mjs': "exit 2 is opencode's refusal of a call, which its plugin rejects; its text is the hook's, with the hint",
  'adapters/pi/index.mjs': "exit 2 is the refusal of a call the Pi extension blocks, or its continue of a stop; its text is the hook's or the loop's, with the hint",
};

test('every exit 1 or 2 result is built by a helper that adds the hint', () => {
  const found: string[] = [];
  for (const { path, text } of sources()) {
    if (path === 'src/hints.ts' || ANSWERS[path]) continue;
    for (const m of text.matchAll(/exitCode:\s*[12]\b(?!\s*\|)/g)) {
      found.push(`${path}:${text.slice(0, m.index).split('\n').length}`);
    }
  }
  expect(found).toEqual([]);
});

/** Issue codes the sources emit: `error('code'`, `add('error', 'code'`, `code: 'code'`, hook codes. */
function emittedCodes(): Set<string> {
  const codes = new Set<string>();
  for (const { text } of sources()) {
    for (const re of [
      /\b(?:error|warning|add)\(\s*(?:'(?:error|warning)',\s*)?'([a-z][a-z0-9-]+)'/g,
      /\bcode:\s*'([a-z][a-z0-9-]+)'/g,
      /:\s*'(hooks?-[a-z-]+)'/g,
    ]) {
      for (const m of text.matchAll(re)) if (m[1].includes('-')) codes.add(m[1]);
    }
  }
  return codes;
}

test('every issue code the sources emit has a fix', () => {
  const codes = emittedCodes();
  expect(codes.size).toBeGreaterThan(40);
  expect([...codes].filter((code) => !ISSUE_FIXES[code])).toEqual([]);
  for (const [code, fix] of Object.entries(ISSUE_FIXES)) {
    expect(fix.trim(), code).not.toBe('');
    expect(fix, code).not.toMatch(/\|/);
  }
});

test("the documented issue-code table shows each code's hint", () => {
  // The table of `validate`'s codes, in the command's page linked from the README.
  const readme = readFileSync(join(REPO, 'docs/commands/validate.md'), 'utf8');
  const rows = new Map<string, string[]>();
  for (const line of readme.split('\n')) {
    const m = /^\| `([a-z0-9-]+)` \|(.*)\|$/.exec(line);
    if (m) rows.set(m[1], m[2].split(' | ').map((cell) => cell.trim()));
  }
  const missing: string[] = [];
  for (const [code, fix] of Object.entries(ISSUE_FIXES)) {
    const row = rows.get(code);
    if (!row || row.at(-1) !== fix) missing.push(code);
  }
  expect(missing).toEqual([]);
});
