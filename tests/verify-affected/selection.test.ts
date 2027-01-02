import { expect, test } from 'vitest';
import { type AffectedRule, selectAffected } from '../../src/verify/affected.js';
import { VITEST } from '../../src/verify/selection.js';

const A = 'npx vitest run tests/a.test.ts -t "one"';
const B = 'npx vitest run tests/b.test.ts -t "two"';
const PLAIN = 'plain-check';
const COMMANDS = [A, B, PLAIN];
const RULES: AffectedRule[] = [
  { paths: ['src/**'], tests: ['tests/a.test.ts'] },
  { paths: ['lib/**'], tests: ['tests/b.test.ts'] },
  { paths: ['docs/**'], tests: [] },
  { paths: ['tests/**'], tests: [] },
];
const select = (changed: string[], rules = RULES, commands = COMMANDS) => selectAffected(commands, changed, rules, [VITEST]);

test('a rule leaves out the checks it names', () => {
  const s = select(['docs/guide.md']);
  expect(s.every).toBeUndefined();
  expect([...s.by]).toEqual([[PLAIN, 'no rule names it']]);
  expect(s.left).toEqual([A, B]);
});

test('a matching rule selects its checks', () => {
  const s = select(['src/x.ts', 'docs/guide.md']);
  expect(s.by.get(A)).toBe('selected by src/x.ts');
  expect(s.by.get(PLAIN)).toBe('no rule names it');
  expect(s.left).toEqual([B]);
});

test('a file no rule matches selects every check', () => {
  for (const changed of [['other/x.ts'], ['src/x.ts', 'other/x.ts']]) {
    const s = select(changed);
    expect(s.every).toBe('other/x.ts matches no affected rule');
    expect(s.left).toEqual([]);
    expect([...s.by.keys()].sort()).toEqual([...COMMANDS].sort());
    expect(s.by.get(A)).toBe('every check runs');
  }
});

test('config, manifest or lockfile selects every check', () => {
  const all: AffectedRule[] = [{ paths: ['**'], tests: ['tests/**'] }];
  for (const file of ['ivk/config.yaml', 'package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb']) {
    const s = select([file], all);
    expect(s.every).toBe(`${file} changed`);
    expect(s.left).toEqual([]);
  }
  // Just outside: a file of the same name below the root is an ordinary file.
  expect(select(['sub/package.json'], all).every).toBeUndefined();
});

test('no rule is a full selection', () => {
  const s = select(['docs/guide.md'], []);
  expect(s.every).toBe('the project declares no affected rule');
  expect(s.left).toEqual([]);
});

test('only a selection with filters can be named', () => {
  const whole = 'npx vitest run';
  const odd = 'npx vitest run tests/a.test.ts --watch';
  const all: AffectedRule[] = [
    { paths: ['src/**'], tests: ['**'] },
    { paths: ['docs/**'], tests: [] },
  ];
  const s = select(['docs/guide.md'], all, [A, PLAIN, whole, odd]);
  expect(s.left).toEqual([A]);
  for (const c of [PLAIN, whole, odd]) expect(s.by.get(c)).toBe('no rule names it');
});

test('a changed test file runs its own checks', () => {
  const s = select(['tests/a.test.ts', 'docs/guide.md']);
  expect(s.by.get(A)).toBe('its test file tests/a.test.ts changed');
  expect(s.left).toEqual([B]);
  // A filter is read as the runner reads it: case-insensitively, as a part of the path.
  const s2 = select(['TESTS/A.test.ts', 'docs/guide.md'], [...RULES, { paths: ['TESTS/**'], tests: [] }]);
  expect(s2.by.get(A)).toBe('its test file TESTS/A.test.ts changed');
});

test('nothing changed selects nothing', () => {
  const s = select([]);
  expect(s.every).toBeUndefined();
  expect(s.by.size).toBe(0);
  expect(s.left).toEqual(COMMANDS);
});
