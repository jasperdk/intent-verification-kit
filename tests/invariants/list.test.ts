import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { documentation } from '../helpers/docs.js';
import { expect, test } from 'vitest';

/**
 * `INVARIANTS.md` and the generated tests must agree: every row of the list names a
 * test file that exists and passes the row's identifier to `checkInvariant`, and every
 * identifier a file passes to `checkInvariant` has a row.
 *
 * The comparison is a function of text, so that it can be shown to fail on a list and
 * files made up here, as well as to pass on the real ones.
 */

const HERE = fileURLToPath(new URL('.', import.meta.url));

/** Files that call `checkInvariant` on toy properties: the runner's own tests, and the made-up files below. */
const TOYS = ['harness.test.ts', 'list.test.ts'];

interface Row {
  id: string;
  sentence: string;
  readme: string;
  file: string;
}

const unticked = (cell: string) => cell.replace(/^`(.*)`$/, '$1');

/** The rows of the table under `## The list`. */
function rows(markdown: string): Row[] {
  const lines = markdown.split(/\r?\n/);
  const from = lines.findIndex((line) => line.trim() === '## The list');
  if (from === -1) return [];
  const table: Row[] = [];
  for (const line of lines.slice(from + 1)) {
    if (line.startsWith('## ')) break;
    if (!line.startsWith('|')) continue;
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells[0] === 'Identifier' || cells.every((cell) => /^-+$/.test(cell))) continue;
    const [id = '', sentence = '', readme = '', file = ''] = cells;
    table.push({ id: unticked(id), sentence, readme, file: unticked(file) });
  }
  return table;
}

/** The identifiers a file passes to `checkInvariant` as string literals, and how often it calls it. */
function passed(text: string): { ids: string[]; calls: number } {
  const ids = [...text.matchAll(/\bcheckInvariant\(\s*(['"`])([^'"`]+)\1/g)].map((match) => match[2]);
  return { ids, calls: [...text.matchAll(/\bcheckInvariant\(/g)].length };
}

/** Everything in which a list and the files of the folder disagree, one sentence each. */
function disagreements(list: Row[], files: Record<string, string>): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const row of list) {
    if (seen.has(row.id)) found.push(`${row.id} is listed twice`);
    seen.add(row.id);
    if (row.sentence === '') found.push(`${row.id} has no sentence`);
    if (row.readme === '') found.push(`${row.id} does not say where the README says it`);
    if (!(row.file in files)) found.push(`${row.id} names ${row.file === '' ? 'no test file' : `${row.file}, which does not exist`}`);
    else if (!passed(files[row.file]).ids.includes(row.id)) found.push(`${row.id} names ${row.file}, which does not pass it to checkInvariant`);
  }
  for (const name of Object.keys(files).sort()) {
    const { ids, calls } = passed(files[name]);
    for (const id of new Set(ids)) if (!seen.has(id)) found.push(`${name} passes ${id} to checkInvariant, which the list does not hold`);
    if (calls > ids.length) found.push(`${name} calls checkInvariant with an identifier that is not written out`);
  }
  return found;
}

function sources(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(files, sources(path));
    else if (entry.name.endsWith('.ts')) files[relative(HERE, path).split(sep).join('/')] = readFileSync(path, 'utf8');
  }
  return files;
}

const LIST = rows(readFileSync(join(HERE, 'INVARIANTS.md'), 'utf8'));
const FILES = Object.fromEntries(Object.entries(sources(HERE)).filter(([name]) => !TOYS.includes(name)));

const row = (id: string, file: string): Row => ({ id, sentence: 'Something always holds.', readme: 'Commands: "it holds".', file });
const calling = (...ids: string[]) => ids.map((id) => `checkInvariant('${id}', property);\n`).join('');

test('the list and the test files are read', () => {
  expect(LIST.length).toBeGreaterThan(0);
  expect(LIST.map((r) => r.id)).toContain('gate-sequences');
  expect(Object.keys(FILES)).toContain('gate-sequences.test.ts');
  expect(Object.keys(FILES)).toContain('support/steps.ts');
});

test('every listed invariant names a test file that exists and passes its identifier, and every identifier passed is listed', () => {
  expect(disagreements(LIST, FILES)).toEqual([]);
});

test('every row is a sentence with an identifier in kebab case and a test file of this folder', () => {
  for (const r of LIST) {
    expect(r.id, r.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(r.sentence, r.id).toMatch(/\.$/);
    expect(r.file, r.id).toMatch(/^[a-z-]+\.test\.ts$/);
  }
});

test('a list and files that agree have no disagreement', () => {
  expect(disagreements([row('toy-rule', 'toy.test.ts')], { 'toy.test.ts': calling('toy-rule') })).toEqual([]);
});

test('a test for an unlisted invariant is named', () => {
  const files = { 'toy.test.ts': calling('toy-rule', 'toy-unlisted') };
  expect(disagreements([row('toy-rule', 'toy.test.ts')], files)).toEqual([
    'toy.test.ts passes toy-unlisted to checkInvariant, which the list does not hold',
  ]);
});

test('a listed invariant whose test file is missing is named', () => {
  expect(disagreements([row('toy-rule', 'gone.test.ts')], {})).toEqual(['toy-rule names gone.test.ts, which does not exist']);
});

test('a listed invariant whose test file only mentions it is named', () => {
  const files = { 'toy.test.ts': `// toy-rule: something always holds.\n${calling('toy-other')}` };
  expect(disagreements([row('toy-rule', 'toy.test.ts'), row('toy-other', 'toy.test.ts')], files)).toEqual([
    'toy-rule names toy.test.ts, which does not pass it to checkInvariant',
  ]);
});

test('a row listed twice, without a sentence or without its README sentence is named', () => {
  const files = { 'toy.test.ts': calling('toy-rule') };
  const list = [row('toy-rule', 'toy.test.ts'), { ...row('toy-rule', 'toy.test.ts'), sentence: '', readme: '' }];
  expect(disagreements(list, files)).toEqual([
    'toy-rule is listed twice',
    'toy-rule has no sentence',
    'toy-rule does not say where the README says it',
  ]);
});

test('an identifier that is not written out in the call is named', () => {
  const files = { 'toy.test.ts': `const id = 'toy-rule';\ncheckInvariant(id, property);\n` };
  expect(disagreements([], files)).toEqual(['toy.test.ts calls checkInvariant with an identifier that is not written out']);
});

/** Text on one line, without the asterisks of bold type. */
const flat = (text: string) => text.replace(/\*\*/g, '').replace(/\s+/g, ' ');

/**
 * The sentences a list quotes, in double quotes, that are not in what is written. A
 * quote may leave words out with " ... "; each part must be there. A full stop or a
 * comma that ends a quote may belong to the list's own sentence.
 */
function unquoted(markdown: string, written: string): string[] {
  const where = flat(written);
  return [...markdown.matchAll(/"([^"\n]+)"/g)]
    .map((match) => match[1])
    .filter((quote) => !quote.split(' ... ').every((part) => where.includes(flat(part).replace(/[.,]$/, ''))));
}

test('every sentence the list quotes is in the README or, for a convention, in CLAUDE.md', () => {
  const repo = join(HERE, '../..');
  const markdown = readFileSync(join(HERE, 'INVARIANTS.md'), 'utf8');
  expect([...markdown.matchAll(/"([^"\n]+)"/g)].length).toBeGreaterThan(LIST.length);
  // The documentation is README.md and the pages under docs/ (outside docs/superpowers/).
  expect(unquoted(markdown, documentation() + readFileSync(join(repo, 'CLAUDE.md'), 'utf8'))).toEqual([]);
});

test('a quoted sentence that is not written there is named, whatever the line breaks and bold type', () => {
  const written = 'A change\'s **effective risk** is the higher\nof the two. Parsers never throw.';
  const list = '| `a` | Rule. | "effective risk is the higher of the two."; "Parsers ... throw."; "Parsers sometimes throw." | `a.test.ts` |';
  expect(unquoted(list, written)).toEqual(['Parsers sometimes throw.']);
});

test('the table is read with its identifiers and file names out of their backticks', () => {
  const markdown = ['## The list', '', '| Identifier | Invariant | Where the README says it | Test file |', '|---|---|---|---|', '| `toy-rule` | It holds. | Commands: "it holds". | `toy.test.ts` |', '', '## The reference model', '| Rule in the model | The README sentence |'].join('\r\n');
  expect(rows(markdown)).toEqual([{ id: 'toy-rule', sentence: 'It holds.', readme: 'Commands: "it holds".', file: 'toy.test.ts' }]);
});
