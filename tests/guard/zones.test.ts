import { expect, test } from 'vitest';
import { covers, inZone, matchingFiles, zonesOf } from '../../src/guard/zones.js';
import { project } from '../helpers/project.js';

test('reading force_high: a list gives its patterns', () => {
  expect(zonesOf(['src/guard/**', 'scripts/ci-guard.mjs'])).toEqual({
    patterns: ['src/guard/**', 'scripts/ci-guard.mjs'],
    issues: [],
  });
});

test.each([
  ['no key', undefined],
  ['an empty value', null],
  ['an empty list', []],
])('reading force_high: %s gives no zones', (_name, value) => {
  expect(zonesOf(value)).toEqual({ patterns: [], issues: [] });
});

test.each([
  ['a string', 'src/**', 'a list of path patterns'],
  ['a map', { a: 'src' }, 'a list of path patterns'],
  ['a number entry', [3], 'not a path pattern'],
  ['an empty string', [''], 'not a path pattern'],
  ['an absolute path', ['/etc/x'], 'starts with "/"'],
  ['a backslash', ['src\\x'], 'backslash'],
  ['an empty segment', ['a//b'], 'empty segment'],
  ['a dot segment', ['a/./b'], '"." or ".."'],
  ['a dot-dot segment', ['a/../b'], '"." or ".."'],
])('reading force_high: %s is an issue and gives no zone for it', (_name, value, message) => {
  const { patterns, issues } = zonesOf(value);
  expect(patterns).toEqual([]);
  expect(issues).toHaveLength(1);
  expect(issues[0]).toContain(message);
});

test('reading force_high: valid entries are kept beside an invalid one', () => {
  expect(zonesOf(['src/**', 7]).patterns).toEqual(['src/**']);
});

test.each([
  ['src/*.ts', 'src/a.ts', true],
  ['src/*.ts', 'src/a/b.ts', false],
  ['src/?.ts', 'src/a.ts', true],
  ['src/?.ts', 'src/ab.ts', false],
  ['src/**', 'src/a/b/c.ts', true],
  ['src/**', 'srcx/a.ts', false],
  ['src/**/gate.ts', 'src/gate.ts', true],
  ['src/**/gate.ts', 'src/a/b/gate.ts', true],
  ['src/**/gate.ts', 'src/a/gates.ts', false],
  ['**/settings.json', 'settings.json', true],
  ['**/settings.json', '.claude/settings.json', true],
  ['src/guard', 'src/guard/guard.ts', true],
  ['src/guard', 'src/guard', true],
  ['src/guard', 'src/guardian.ts', false],
  ['scripts/ci-guard.mjs', 'scripts/ci-guard.mjs', true],
  ['scripts/ci-guard.mjs', 'scripts/ci-guard.mjsx', false],
  ['a.b', 'axb', false],
  ['Src/**', 'src/a.ts', false],
  ['src/a**', 'src/ab/c.ts', true],
])('matching: %s against %s is %s', (pattern, path, expected) => {
  expect(inZone([pattern], path)).toBe(expected ? pattern : undefined);
  // The same path and patterns always give the same answer.
  expect(inZone([pattern], path)).toBe(expected ? pattern : undefined);
});

test('matching: the first zone that matches is named', () => {
  expect(inZone(['docs/**', 'src/**', 'src/guard/**'], 'src/guard/guard.ts')).toBe('src/**');
});

test('matching: files of a project under a pattern, skipping .git and node_modules', () => {
  const root = project({
    'src/guard/guard.ts': 'x',
    'src/guard/deep/a.ts': 'x',
    'src/other.ts': 'x',
    'node_modules/src/guard/x.ts': 'x',
    '.git/src/guard/y.ts': 'x',
  });
  expect(matchingFiles(root, 'src/guard/**').sort()).toEqual(['src/guard/deep/a.ts', 'src/guard/guard.ts']);
  expect(matchingFiles(root, '**/guard/*.ts')).toEqual(['src/guard/guard.ts']);
  expect(matchingFiles(root, 'src/nothing/**')).toEqual([]);
});

test.each([
  ['src/**', 'src/**'],
  ['src/**', 'src/a/**'],
  ['src/**', 'src/*.ts'],
  ['src/**', 'src/a/b.ts'],
  ['src', 'src/a/**'],
  ['src', 'src/a.ts'],
  ['src/a', 'src/a/**'],
  ['src/*', 'src/a.ts'],
  ['src/*.ts', 'src/a.ts'],
  ['src/*.ts', 'src/?.ts'],
  ['src/*', 'src/a*'],
  ['**', 'anything/at/all'],
  ['**/x.ts', 'x.ts'],
  ['**/x.ts', 'a/**/x.ts'],
  ['src/**/x.ts', 'src/x.ts'],
  ['scripts', 'scripts/ci-guard.mjs'],
])('covers: %s covers %s', (wider, narrower) => {
  expect(covers(wider, narrower)).toBe(true);
});

test.each([
  ['src/a/**', 'src/**'],
  ['src/*', 'src/**'],
  ['src/*.ts', 'src/*'],
  ['src/?.ts', 'src/*.ts'],
  ['src/a.ts', 'src/*.ts'],
  ['src/a', 'src'],
  ['src/x.ts', 'src/**/x.ts'],
  ['scripts/ci-guard.mjs', 'scripts/claude-hook.mjs'],
  ['src/**', 'src'],
])('covers: %s does not cover %s', (wider, narrower) => {
  expect(covers(wider, narrower)).toBe(false);
});
