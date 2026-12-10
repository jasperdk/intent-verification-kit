import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { describe, expect, test } from 'vitest';
import { placeCheck, selects } from '../../src/verify/selection.js';
import { REPO } from '../helpers/build.js';

describe('placeCheck', () => {
  test.each([
    ['npx vitest run', [], undefined],
    ['npx vitest run tests/loop', ['tests/loop'], undefined],
    ['npx vitest run tests/a.test.ts tests/b', ['tests/a.test.ts', 'tests/b'], undefined],
    ['npx vitest run tests/a.test.ts -t "x|y z"', ['tests/a.test.ts'], 'x|y z'],
    ["npx vitest run tests/a.test.ts -t 'x|y'", ['tests/a.test.ts'], 'x|y'],
    ['npx vitest run -t=abc tests/a.test.ts', ['tests/a.test.ts'], 'abc'],
    ['npx vitest run --testNamePattern "a b" tests/x', ['tests/x'], 'a b'],
    ['npx vitest run --testNamePattern=ab', [], 'ab'],
    ['npx vitest run tests/a.test.ts -t "say \\"hi\\" \\\\ now"', ['tests/a.test.ts'], 'say "hi" \\ now'],
    ['npx vitest run tests/a\\ b.test.ts', ['tests/a b.test.ts'], undefined],
    ['npx  vitest   run   tests/a', ['tests/a'], undefined],
    ['npx vitest run tests/a -t "^(?!project: this)(?!results: )"', ['tests/a'], '^(?!project: this)(?!results: )'],
  ])('%s is a selection', (command, filters, pattern) => {
    expect(placeCheck(command)).toEqual({ kind: 'selection', filters, pattern });
  });

  test.each([
    'node tests/invariants/support/budget.mjs',
    'node -e 0',
    'npm run build',
    'check-s',
    'echo vitests',
  ])('%s is an other check', (command) => {
    expect(placeCheck(command)).toEqual({ kind: 'other' });
  });

  test.each([
    ['npx vitest run tests/a --bail', 'option --bail'],
    ['npx vitest run tests/a.test.ts:12', 'line'],
    ['npx vitest run tests/a | cat', '|'],
    ['npx vitest run tests/a && echo', '&'],
    ['npx vitest run tests/a; echo', ';'],
    ['npx vitest run $DIR', '$'],
    ['npx vitest run "tests/$DIR"', '$'],
    ['npx vitest run "tests/`x`"', '`'],
    ['npx vitest run tests/*.test.ts', '*'],
    ['npx vitest run tests/a -t "("', 'pattern'],
    ['npx vitest run tests/a -t', 'pattern'],
    ['npx vitest run -t a -t b', 'pattern'],
    ['npx vitest run "tests/a', 'quote'],
    ['npx vitest tests/a', 'npx vitest run'],
    ['vitest run tests/a', 'npx vitest run'],
    ['FOO=1 npx vitest run tests/a', 'npx vitest run'],
    ['npm exec vitest run tests/a', 'npx vitest run'],
    ['npx vitest run tests/a\necho', 'newline'],
  ])('%s is unplaceable', (command, why) => {
    const placed = placeCheck(command);
    expect(placed.kind).toBe('unplaceable');
    expect(placed.kind === 'unplaceable' && placed.reason).toContain(why);
  });
});

describe('selects', () => {
  const sel = (filters: string[], pattern?: string) => ({ kind: 'selection' as const, filters, pattern });

  test('a file is selected when its path contains a filter, case-insensitively', () => {
    expect(selects(sel(['tests/loop']), 'tests/loop/state.test.ts', 'x')).toBe(true);
    expect(selects(sel(['tests/LOOP']), 'tests/loop/state.test.ts', 'x')).toBe(true);
    expect(selects(sel(['tests/loop']), 'tests/commands/loop.test.ts', 'x')).toBe(false);
    expect(selects(sel(['a.test', 'tests/loop']), 'tests/a.test.ts', 'x')).toBe(true);
    expect(selects(sel([]), 'tests/anything.test.ts', 'x')).toBe(true);
  });

  test('a name is selected when the pattern matches it, describe titles joined by " > "', () => {
    expect(selects(sel([], 'one command > a new'), 'tests/a.test.ts', 'A change can be started with one command > a new capability')).toBe(true);
    expect(selects(sel([], '^a new'), 'tests/a.test.ts', 'A change > a new capability')).toBe(false);
    expect(selects(sel([], 'x|capab'), 'tests/a.test.ts', 'a new capability')).toBe(true);
  });
});

/** What `vitest list` lists for some arguments: `<file> > <name>` lines. */
function vitestList(args: string[]): string[] {
  const out = join(mkdtempSync(join(tmpdir(), 'oi-list-')), 'list.json');
  const env = { ...process.env };
  delete env.IVK_TEST_RESULTS;
  delete env.OPENINTEND_TEST_RESULTS;
  const r = spawnSync('npx', ['vitest', 'list', `--json=${out}`, ...args], { cwd: REPO, env, encoding: 'utf8', shell: process.platform === 'win32' });
  expect(r.status, r.stderr).toBe(0);
  const listed = JSON.parse(readFileSync(out, 'utf8')) as Array<{ name: string; file: string }>;
  return listed.map((t) => `${relative(REPO, t.file).split(sep).join('/')} > ${t.name}`).sort();
}

test('the selection agrees with vitest on commands of this repository', () => {
  const all = vitestList([]);
  const split = (line: string) => {
    const at = line.indexOf(' > ');
    return { file: line.slice(0, at), name: line.slice(at + 3) };
  };
  const commands = [
    'npx vitest run tests/loop',
    'npx vitest run tests/commands/loop.test.ts',
    'npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts',
    'npx vitest run tests/status.test.ts -t "a spent budget stops work|a spent budget never stops a passing change|a standing block is the owner step"',
    'npx vitest run tests/commands/new.test.ts -t "one command > a new capability"',
    'npx vitest run tests/fidelity/review.test.ts tests/commands/approve.test.ts -t "no step:|other approvals accept y|review|Review|score"',
    'npx vitest run tests/COMMANDS/verify.test -t "^(?!project: this repository verifies)(?!results: )"',
  ];
  for (const command of commands) {
    const placed = placeCheck(command);
    if (placed.kind !== 'selection') throw new Error(`${command} is not a selection`);
    const args = [...placed.filters, ...(placed.pattern === undefined ? [] : ['-t', placed.pattern])];
    const mine = all.filter((line) => {
      const { file, name } = split(line);
      return selects(placed, file, name);
    });
    expect(mine.length, command).toBeGreaterThan(0);
    expect(mine, command).toEqual(vitestList(args));
  }
}, 120_000);
