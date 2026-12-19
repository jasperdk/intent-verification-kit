// A check narrowed with `-t "a|b"` passes when only some alternatives match, and exits
// `0` when none does, so a renamed or removed test would silently drop out of
// `ivk verify`. Every alternative of every check of the loops spec must be the
// title of a test in the file the check runs.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

/** The spec in the change, or the canonical one once the change is archived. */
const SPEC = ['ivk/changes/loop-contract/specs/loops/spec.md', 'ivk/intents/loops/spec.md'].find((path) =>
  existsSync(join(REPO, path)),
);

interface Check {
  /** The file or folder the check runs. */
  target: string;
  /** The titles of a `-t` pattern, or none when the check runs the whole target. */
  titles: string[];
}

/** The checks of a spec, each command once. */
function checks(spec: string): { read: Check[]; unread: string[] } {
  const commands = [...new Set([...spec.matchAll(/^- CHECK: `([^`]*)`$/gm)].map((match) => match[1]))];
  const read: Check[] = [];
  const unread: string[] = [];
  for (const command of commands) {
    const match = /^npx vitest run (tests\/[\w./-]+)(?: -t "([^"]+)")?$/.exec(command);
    if (match === null) unread.push(command);
    else read.push({ target: match[1], titles: (match[2] ?? '').split('|').filter((title) => title !== '') });
  }
  return { read, unread };
}

/** The titles a test file gives to `test(` or `it(`, as string literals. */
function titlesOf(source: string): string[] {
  return [...source.matchAll(/^\s*(?:test|it)(?:\.\w+)*\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/gm)].map((match) =>
    (match[1] ?? match[2] ?? match[3]).replace(/\\(.)/g, '$1'),
  );
}

/**
 * The titles of the tests a file makes from a table, `test.each(rows)('title: %j', ...)`,
 * each without the part that names the row: such a test runs under one title per row.
 */
function tableTitlesOf(source: string): string[] {
  return [...source.matchAll(/^\s*(?:test|it)\.each\([\s\S]*?\)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/gm)].map((match) =>
    (match[1] ?? match[2] ?? match[3]).replace(/\\(.)/g, '$1').replace(/:? [%$][\s\S]*$/, ''),
  );
}

/** Every title a spec names that is not a test of its file, and every target that is not there. */
function missing(spec: string, root: string): string[] {
  const found: string[] = [];
  const { read, unread } = checks(spec);
  for (const command of unread) found.push(`not a vitest check this test can read: ${command}`);
  for (const { target, titles } of read) {
    if (!existsSync(join(root, target))) {
      found.push(`${target} does not exist`);
      continue;
    }
    if (titles.length === 0) continue;
    const source = readFileSync(join(root, target), 'utf8');
    const have = [...titlesOf(source), ...tableTitlesOf(source)];
    for (const title of titles) if (!have.includes(title)) found.push(`${target}: ${title}`);
  }
  return found;
}

test('the loops spec is there, in the change or canonical', () => {
  expect(SPEC).toBeDefined();
});

test('every check of the loops spec runs a file or folder that exists, and every title it names is a test there', () => {
  const spec = readFileSync(join(REPO, SPEC!), 'utf8').replace(/\r\n/g, '\n');
  const { read } = checks(spec);
  // A floor, not a count: every archive into loops adds checks to the canonical spec.
  expect(read.length).toBeGreaterThan(0);
  expect(read.filter((check) => check.titles.length > 0).length).toBeGreaterThan(0);
  expect(missing(spec, REPO)).toEqual([]);
});

test('a check of the loops spec that names a missing file or a missing test title is caught', () => {
  const spec = readFileSync(join(REPO, SPEC!), 'utf8').replace(/\r\n/g, '\n');
  const broken = [
    spec,
    '- CHECK: `npx vitest run tests/loop/no-such-file.test.ts`',
    '- CHECK: `npx vitest run tests/loop/spec-checks.test.ts -t "no test has this title"`',
  ].join('\n');
  expect(missing(broken, REPO)).toEqual([
    'tests/loop/no-such-file.test.ts does not exist',
    'tests/loop/spec-checks.test.ts: no test has this title',
  ]);
});

test('a title that is only part of a test title, or in a comment, is named as missing', () => {
  const spec = [
    '- CHECK: `npx vitest run tests/loop/spec-checks.test.ts -t "the loops spec is there|a title that is only part"`',
    '- CHECK: `npx vitest run tests/loop/gone.test.ts`',
    '- CHECK: `node check.js`',
  ].join('\n');
  expect(missing(spec, REPO)).toEqual([
    'not a vitest check this test can read: node check.js',
    'tests/loop/spec-checks.test.ts: the loops spec is there',
    'tests/loop/spec-checks.test.ts: a title that is only part',
    'tests/loop/gone.test.ts does not exist',
  ]);
});

test('titles are read whatever their quotes', () => {
  expect(titlesOf(["test('one', () => {});", '  it("two", () => {});', 'test.skipIf(x)(`three`, () => {});', "test('it\\'s four', () => {});"].join('\n'))).toEqual([
    'one',
    'two',
    "it's four",
  ]);
});

test('a test made from a table is named by its title without the row', () => {
  const source = ["test.each(['a', 'b'])(", "  'a budget of %j is refused: %j',", '  () => {},', ');', "test.each(rows)('$id is sound', () => {});"].join('\n');
  expect(tableTitlesOf(source)).toEqual(['a budget of', '$id is sound']);
});
