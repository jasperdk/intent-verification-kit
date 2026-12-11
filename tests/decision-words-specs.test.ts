// The change decision-words-specs renames the test titles of the second decision of an
// intent-driven change, and the checks that name them. vitest exits 0 when a `-t`
// pattern matches no test, so every alternative of every title selection of the three
// specs must still match the title of a test in a file the check runs.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from 'vitest';
import { mergedCapabilities } from '../src/change/capabilities.js';
import { loadChange } from '../src/change/load.js';
import { placeCheck } from '../src/verify/selection.js';
import { REPO } from './helpers/build.js';

// This change, and intent-driven-naming, which renames a title one of these specs selects.
const CHANGES = ['decision-words-specs', 'intent-driven-naming'];
const CAPABILITIES = ['decision-prompts', 'decision-words', 'task-planning'];

/** The spec of each capability: merged with an open change that alters it, canonical once it is archived. */
function specs(): Map<string, string> {
  const found = new Map<string, string>();
  for (const change of CHANGES) {
    if (!existsSync(join(REPO, 'openintend/changes', change))) continue;
    for (const merged of mergedCapabilities(loadChange(REPO, change))) {
      if (CAPABILITIES.includes(merged.capability) && merged.spec.text !== null) found.set(merged.capability, merged.spec.text);
    }
  }
  for (const capability of CAPABILITIES) {
    if (!found.has(capability)) found.set(capability, readFileSync(join(REPO, 'openintend/intents', capability, 'spec.md'), 'utf8'));
  }
  return found;
}

/** Every `*.test.ts` file under `tests/`, project-relative. */
function testFiles(dir = join(REPO, 'tests')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'fixtures' ? [] : testFiles(path);
    return entry.name.endsWith('.test.ts') ? [relative(REPO, path).split('\\').join('/')] : [];
  });
}

const QUOTED = `\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)"|\`((?:[^\`\\\\]|\\\\.)*)\`)`;
const TITLE = new RegExp(`^\\s*(?:test|it|describe)(?:\\.(?:skipIf|runIf)\\([^\\n]*?\\)|\\.(?!each\\b)\\w+)*\\(${QUOTED}`, 'gm');
const TABLE_TITLE = new RegExp(`^\\s*(?:test|it|describe)\\.each\\(([\\s\\S]*?)\\)\\(${QUOTED}`, 'gm');

const unquote = (match: RegExpMatchArray, from = 1) => (match[from] ?? match[from + 1] ?? match[from + 2]).replace(/\\(.)/g, '$1');
const LITERAL = new RegExp(QUOTED.replace('\\s*', ''), 'g');

/** The titles a test file gives to `test(`, `it(` and `describe(`, as written. */
function titlesOf(file: string): string[] {
  return [...readFileSync(join(REPO, file), 'utf8').matchAll(TITLE)].map((match) => unquote(match));
}

interface TableTitle {
  /** The title with its placeholders. */
  title: string;
  /** The strings written in the table, when it is written in place. */
  rows: string[];
}

/** The titles of the tests a file makes from a table, `test.each(rows)('%s title', …)`. */
function tableTitlesOf(file: string): TableTitle[] {
  return [...readFileSync(join(REPO, file), 'utf8').matchAll(TABLE_TITLE)].map((match) => ({
    title: unquote(match, 2),
    rows: [...match[1].matchAll(LITERAL)].map((row) => unquote(row)),
  }));
}

const PLACEHOLDER = /%[sdijfoO#%]|\$\w+/g;

/**
 * Whether a literal alternative names a test made from a table: it is part of the
 * title's text, or it runs from the text before a placeholder, through a row value in
 * its place, into the text after it (reaching into each side that has text). The rows
 * Or it is part of a string written in the table.
 */
function namesTableTitle(alternative: string, { title, rows }: TableTitle): boolean {
  if (/[\\^$.*+?()[\]{}|]/.test(alternative)) return false;
  if (rows.some((row) => row.includes(alternative))) return true;
  const parts = title.split(PLACEHOLDER);
  if (parts.length === 1) return false;
  if (parts.some((part) => part.includes(alternative))) return true;
  for (let k = 0; k + 1 < parts.length; k++) {
    const [before, after] = [parts[k], parts[k + 1]];
    for (let head = 0; head <= alternative.length; head++) {
      for (let tail = 0; head + tail < alternative.length; tail++) {
        if ((before !== '' && head === 0) || (after !== '' && tail === 0)) continue;
        if (before.endsWith(alternative.slice(0, head)) && after.startsWith(alternative.slice(alternative.length - tail))) return true;
      }
    }
  }
  return false;
}

/** The alternatives of a pattern, split at every `|` outside brackets and parentheses. */
function alternatives(pattern: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\\') {
      part += c + (pattern[++i] ?? '');
      continue;
    }
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === '|' && depth === 0) {
      parts.push(part);
      part = '';
    } else part += c;
  }
  return [...parts, part];
}

/** Every title selection of a spec whose files select nothing, or one of whose alternatives matches no test there. */
function selectingNothing(spec: string, files: string[]): string[] {
  const found: string[] = [];
  const commands = [...new Set([...spec.matchAll(/^- CHECK: `([^`]*)`$/gm)].map((match) => match[1]))];
  for (const command of commands) {
    const placed = placeCheck(command);
    if (placed.kind === 'unplaceable') found.push(`cannot be placed: ${command}`);
    if (placed.kind !== 'selection') continue;
    const selected = files.filter(
      (file) => placed.filters.length === 0 || placed.filters.some((filter) => file.toLowerCase().includes(filter.toLowerCase())),
    );
    if (selected.length === 0) {
      found.push(`no file: ${command}`);
      continue;
    }
    if (placed.pattern === undefined) continue;
    const titles = selected.flatMap(titlesOf);
    const tables = selected.flatMap(tableTitlesOf);
    for (const alternative of alternatives(placed.pattern)) {
      const matched =
        titles.some((title) => new RegExp(alternative).test(title)) || tables.some((table) => namesTableTitle(alternative, table));
      if (!matched) found.push(`${selected.join(' ')}: ${alternative}`);
    }
  }
  return found;
}

test('every title selection of the three specs selects a test', () => {
  const files = testFiles();
  const all = specs();
  expect([...all.keys()].sort()).toEqual(CAPABILITIES);
  const found = [...all].flatMap(([capability, spec]) => selectingNothing(spec, files).map((line) => `${capability}: ${line}`));
  expect(found).toEqual([]);
});

// The change product-name rewords specs that select tests by title. Once it is archived,
// the canonical specs of the same capabilities are read: those in its archived folder.
test('every title selection of the specs the rename touches selects a test', () => {
  const id = 'product-name';
  const touched = (): string[] => {
    const archive = join(REPO, 'openintend/changes/archive');
    const folder = readdirSync(archive).find((name) => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id)!;
    return [...new Set(['intents', 'specs'].flatMap((kind) => readdirSync(join(archive, folder, kind))))].sort();
  };
  const texts = existsSync(join(REPO, 'openintend/changes', id))
    ? mergedCapabilities(loadChange(REPO, id)).map((merged) => [merged.capability, merged.spec.text ?? ''] as const)
    : touched().map((name) => [name, readFileSync(join(REPO, 'openintend/intents', name, 'spec.md'), 'utf8')] as const);
  expect(texts).toHaveLength(26);
  const files = testFiles();
  expect(texts.flatMap(([capability, spec]) => selectingNothing(spec, files).map((line) => `${capability}: ${line}`))).toEqual([]);
});

test('a title selection is read alternative by alternative', () => {
  const spec = [
    '- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "every title selection|a title that is not there"`',
    '- CHECK: `npx vitest run tests/gone.test.ts`',
    '- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "(a|b) title selection is read"`',
  ].join('\n');
  expect(selectingNothing(spec, testFiles())).toEqual([
    'tests/decision-words-specs.test.ts: a title that is not there',
    'no file: npx vitest run tests/gone.test.ts',
  ]);
});

test('a test made from a table is named by its title with a row in place of the placeholder', () => {
  expect(namesTableTitle('close: fix approves no archive', { title: 'close: %s approves no archive', rows: [] })).toBe(true);
  expect(namesTableTitle('tasks prints its template', { title: '%s prints its template', rows: [] })).toBe(true);
  expect(namesTableTitle('risk it is approved', { title: 'at %s risk it is approved, verified and archived', rows: [] })).toBe(true);
  expect(namesTableTitle('close: fix approves an archive', { title: 'close: %s approves no archive', rows: [] })).toBe(false);
  expect(namesTableTitle('something else entirely', { title: 'close: %s approves no archive', rows: [] })).toBe(false);
  expect(namesTableTitle('close: fix approves no archive', { title: 'close: fix approves no archive', rows: [] })).toBe(false);
  expect(namesTableTitle('fix without a reason', { title: 'refused: %s', rows: ['fix without a reason', 'other'] })).toBe(true);
  expect(namesTableTitle('fix without a reason', { title: 'refused: %s', rows: ['other'] })).toBe(false);
});

/** Words of the second decision before the rename, as a title would use them. `fidelity --review`, of the earlier workflow, keeps its word. */
const OLD = /\breview(?:s|ed|ing)?\b|accept-deviation|\bcorrect(?:s|ed|ion)?\b|\breopen(?:s|ed)?\b/i;

test('the accept tests are in accept.test.ts and use the new words', () => {
  const accept = 'tests/commands/accept.test.ts';
  expect(existsSync(join(REPO, accept))).toBe(true);
  expect(readFileSync(join(REPO, accept), 'utf8')).toContain("import { runAccept } from '../../src/commands/accept.js'");
  const acceptTitles = titlesOf(accept);
  for (const word of ['accept', 'accept-with-gaps', 'fix', 'revise-intent']) {
    expect(acceptTitles.some((title) => new RegExp(`\\b${word}\\b`).test(title)), word).toBe(true);
  }

  // review.test.ts holds only the tests of the old name, and does not run accept.
  const review = 'tests/commands/review.test.ts';
  expect(readFileSync(join(REPO, review), 'utf8')).not.toContain('runAccept');
  expect(titlesOf(review).filter((title) => !title.startsWith('the old word'))).toEqual([]);

  // The titles of the second decision of an intent-driven change use the new words.
  const flow2 = [
    ...acceptTitles,
    ...titlesOf('tests/change/gates.test.ts'),
    ...titlesOf('tests/commands/status.test.ts').filter((title) => title.startsWith('flow 2')),
    ...titlesOf('tests/task-planning.test.ts'),
  ];
  expect(flow2.filter((title) => OLD.test(title.replace('fidelity --review', 'fidelity')))).toEqual([]);
});
