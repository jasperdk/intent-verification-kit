// The change intent-driven-naming gives the practice one name, intent-driven
// development, and names the workflow of `flow: 2` changes after it. These tests keep
// the old name of the workflow out of current text, keep the abbreviation "IDD" to the
// README and the pages under `docs/`, and check what the README says about the names.
// Canonical text and history (the ledger, the archive, other changes, dated documents,
// research notes, reports and eval transcripts) are outside what they read.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO, repoFile, section } from './helpers/docs.js';

/** This file: its patterns and fixtures name what they look for. */
const SELF = 'tests/naming.test.ts';

/** Files of current text at the top of the repository. */
const ROOT_FILES = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'package.json'];

/** Folders of current text, read in full except the parts named in `SKIPPED`. */
const FOLDERS = ['src', 'tests', 'docs', 'examples', 'adapters', 'scripts', 'schemas', 'evals/prompts', 'evals/tasks'];

/** History and build output inside those folders. */
const SKIPPED = new Set(['docs/superpowers', 'node_modules', 'dist']);

/** Every file of current text, repository-relative with `/`, sorted. */
function currentText(): string[] {
  const found = ROOT_FILES.filter((path) => existsSync(join(REPO, path)));
  const walk = (dir: string): void => {
    for (const entry of readdirSync(join(REPO, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (SKIPPED.has(path) || SKIPPED.has(entry.name)) continue;
      if (entry.isDirectory()) walk(path);
      else if (path !== SELF) found.push(path);
    }
  };
  for (const dir of FOLDERS) if (existsSync(join(REPO, dir))) walk(dir);
  for (const entry of readdirSync(join(REPO, 'evals'), { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.md')) found.push(`evals/${entry.name}`);
  }
  return found.sort();
}

/**
 * Identifiers that hold the old name and keep it: the capability `intent-first-workflow`,
 * the dated documents and the archived change folder, and the change ID `intent-first`
 * in backticks. The digest string is allowed only in the file that hashes it.
 */
const IDENTIFIERS = [/intent-first-workflow/g, /\d{4}-\d{2}-\d{2}-intent-first(?:-design)?/g, /`intent-first`/g];
const DIGEST = { file: 'src/change/hashes.ts', text: /'intent-first'/g };

const OLD_NAME = /intent-?first/i;
const ABBREVIATION = /\bIDD\b/;
const LABEL = /IDD's thresholds/g;

export interface TextFile {
  path: string;
  text: string;
}

/** True for the README and the pages under `docs/` outside `docs/superpowers/`. */
const isDocumentation = (path: string) => path === 'README.md' || (path.startsWith('docs/') && !path.startsWith('docs/superpowers/'));

/**
 * Every line of current text that breaks the naming rules, as `<file>:<line>: <text>`.
 * The old name is allowed in identifiers and in one README line, the one that gives the
 * earlier name; "IDD" in the README and `docs/`, and in `src/` and `tests/` only as the
 * label "IDD's thresholds".
 */
export function namingFindings(files: TextFile[]): string[] {
  const found: string[] = [];
  for (const { path, text } of files) {
    let earlierNameGiven = false;
    text.split(/\r?\n/).forEach((line, i) => {
      const at = `${path}:${i + 1}: ${line.trim()}`;
      let rest = line;
      for (const id of IDENTIFIERS) rest = rest.replace(id, '');
      if (path === DIGEST.file) rest = rest.replace(DIGEST.text, '');
      if (OLD_NAME.test(rest)) {
        if (path === 'README.md' && !earlierNameGiven) earlierNameGiven = true;
        else found.push(at);
      }
      if (!isDocumentation(path)) {
        const label = path.startsWith('src/') || path.startsWith('tests/') ? line.replace(LABEL, '') : line;
        if (ABBREVIATION.test(label)) found.push(at);
      }
    });
  }
  return found;
}

const read = (path: string): TextFile => ({ path, text: readFileSync(join(REPO, path), 'utf8') });

test('current text uses neither the old workflow name nor IDD outside the README and docs', () => {
  expect(namingFindings(currentText().map(read))).toEqual([]);
});

test('naming check: a second README line with the old name fails, naming file and line', () => {
  const readme = 'Intro.\nThe workflow was called "intent-first" before.\nAn intent-first change.\n';
  expect(namingFindings([{ path: 'README.md', text: readme }])).toEqual(['README.md:3: An intent-first change.']);
  expect(namingFindings([{ path: 'README.md', text: readme.replace('An intent-first change.', 'More.') }])).toEqual([]);
});

test('naming check: the old name outside the README fails in any capitalisation', () => {
  const files = [
    { path: 'src/a.ts', text: 'x\n// an Intent-first change\n' },
    { path: 'docs/b.md', text: 'the INTENT-FIRST format' },
    { path: 'tests/c.test.ts', text: 'function isIntentFirst() {}' },
  ];
  expect(namingFindings(files)).toEqual([
    'src/a.ts:2: // an Intent-first change',
    'docs/b.md:1: the INTENT-FIRST format',
    'tests/c.test.ts:1: function isIntentFirst() {}',
  ]);
});

test('naming check: identifiers keep the old name', () => {
  const files = [
    { path: 'docs/a.md', text: 'the capability intent-first-workflow and the change `intent-first`' },
    { path: 'docs/b.md', text: '[design](superpowers/specs/2026-11-23-intent-first-design.md), [plan](superpowers/plans/2026-11-26-intent-first.md)' },
    { path: 'src/change/hashes.ts', text: "    'intent-first'," },
  ];
  expect(namingFindings(files)).toEqual([]);
  expect(namingFindings([{ path: 'src/other.ts', text: "    'intent-first'," }])).toEqual(["src/other.ts:1: 'intent-first',"]);
});

test('naming check: IDD only in the README, docs and the label in code and tests', () => {
  expect(
    namingFindings([
      { path: 'README.md', text: 'Intent-Driven Development (IDD)' },
      { path: 'docs/commands/ledger.md', text: 'IDD publishes them' },
      { path: 'src/verdict-evidence.ts', text: "`IDD's thresholds: `" },
      { path: 'tests/verdict-evidence.test.ts', text: "test(\"named as IDD's thresholds\")" },
    ]),
  ).toEqual([]);
  expect(
    namingFindings([
      { path: 'src/a.ts', text: 'the IDD loop' },
      { path: 'tests/b.test.ts', text: "IDD's thresholds and IDD itself" },
      { path: 'CLAUDE.md', text: "IDD's thresholds" },
      { path: 'docs/superpowers/specs/x.md', text: 'IDD' },
    ]),
  ).toEqual([
    'src/a.ts:1: the IDD loop',
    "tests/b.test.ts:1: IDD's thresholds and IDD itself",
    "CLAUDE.md:1: IDD's thresholds",
    'docs/superpowers/specs/x.md:1: IDD',
  ]);
});

test('naming check: canonical text and history are not read', () => {
  const files = currentText();
  for (const prefix of ['openintend/', 'docs/superpowers/', 'research_notes/', 'reports/', 'evals/results/']) {
    expect(files.filter((path) => path.startsWith(prefix)), prefix).toEqual([]);
  }
  for (const path of ['README.md', 'CLAUDE.md', 'AGENTS.md', 'package.json', 'src/cli.ts', 'docs/workflow.md', 'schemas/change.schema.json', 'schemas/json/show.schema.json', 'evals/README.md']) {
    expect(files, path).toContain(path);
  }
});

test('the practice is written one way, and the framework by its own name with a link', () => {
  const files = currentText().map(read);
  const found: string[] = [];
  for (const { path, text } of files) {
    text.split(/\r?\n/).forEach((line, i) => {
      // "Intent Driven Development" without a hyphen is quoted once, as ArcBlock/idd writes it.
      const rest = line.replace(/"Intent Driven Development"/g, '');
      for (const m of rest.matchAll(/intent[- ]driven[- ]development(?!\.\w)/gi)) {
        const ok = ['intent-driven development', 'Intent-driven development', 'Intent-Driven Development'].includes(m[0]);
        if (!ok) found.push(`${path}:${i + 1}: ${m[0]}`);
        // The framework's name is linked to its site where it is written.
        if (m[0] === 'Intent-Driven Development' && !line.includes('intentdrivendevelopment.org')) found.push(`${path}:${i + 1}: unlinked ${m[0]}`);
      }
    });
  }
  expect(found).toEqual([]);
  expect(repoFile('README.md')).toContain('[Intent-Driven Development](https://intentdrivendevelopment.org)');
  expect(repoFile('README.md')).toMatch(/intent-driven development/);
});

/** The README's section on the workflow, where it is introduced. */
const workflowSection = () => section(repoFile('README.md'), '## The workflow in brief');

test('the README gives the earlier name once, where it introduces the intent-driven workflow', () => {
  const lines = repoFile('README.md').split('\n').filter((line) => OLD_NAME.test(line));
  expect(lines).toHaveLength(1);
  const workflow = workflowSection();
  expect(workflow).toContain(lines[0]);
  const paragraph = workflow.split('\n\n').find((p) => OLD_NAME.test(p)) ?? '';
  for (const text of ['intent-driven workflow', '"intent-first"', 'archive', 'ledger', 'dated']) {
    expect(paragraph, text).toContain(text);
  }
});

test('the documentation names the intent-driven workflow in its headings and links', () => {
  expect(repoFile('docs/earlier-workflow.md').split('\n')[0]).toBe('# Changes opened before the intent-driven workflow');
  expect(repoFile('docs/README.md')).toContain('Changes opened before the intent-driven workflow');
});

/** The README's terminology section. */
const terminology = () => section(repoFile('README.md'), '## Terminology');

test("the README maps the framework's terms to OpenIntend's", () => {
  const text = terminology();
  expect(text).toContain('https://intentdrivendevelopment.org');
  const rows = text.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('|---'));
  const row = (term: string) => rows.find((r) => r.split('|')[1].includes(term)) ?? '';
  for (const term of [
    'Intent Specification',
    'Intent',
    'Domain Context',
    'Constraints',
    'Ethical Considerations',
    'Success Criteria',
    'Validation',
    'Out of Scope',
    'Human Gate',
    'Autonomy Boundary',
    'Risk Dial',
    'Intent Fidelity',
    'Intent Hierarchy',
    'Intent Promotion',
    'Maturity Model',
    'Human Layer',
    'AI Layer',
  ]) {
    expect(row(term), term).not.toBe('');
  }
  expect(row('Intent Specification')).toContain('spec');
  expect(row('Human Gate')).toContain('gate');
  expect(row('Autonomy Boundary')).toContain('`approve`');
  expect(row('Autonomy Boundary')).toContain('force_high');
  expect(row('Risk Dial')).toMatch(/not a risk class/);
  expect(row('Risk Dial')).toMatch(/Red, Amber and Green/);
  expect(row('Intent Fidelity')).toMatch(/not a percentage/i);
  expect(row('Intent Fidelity')).toContain('verdict');
  for (const term of ['Intent Hierarchy', 'Intent Promotion', 'Maturity Model', 'Human Layer']) {
    expect(row(term), term).toMatch(/not built/i);
  }
  expect(text.toLowerCase()).not.toContain('intent evolution');
});

test('the README says which IDD it means', () => {
  const text = terminology();
  for (const name of [
    'intent-driven.dev',
    'intent-driven-development.com',
    '`intent-cli`',
    'CircleCI',
    '5 IDD architect decisions',
    'ArcBlock/idd',
    '"Intent Driven Development"',
    'intentdrivendevelopment.org',
  ]) {
    expect(text, name).toContain(name);
  }
  expect(text.replace(/\s+/g, ' ')).toContain('Intent Verification Kit follows only [intentdrivendevelopment.org]');
  expect(text).toMatch(/takes no terms? from the others/);
});

test('framework terms for what OpenIntend does not build appear only in the terminology section', () => {
  const unbuilt = /Risk Dial|\bAmber\b|Intent Hierarchy|Intent Promotion|Maturity Model|Human Layer|AI Layer|Intent Specification|Intent Fidelity/;
  // Terms of the unrelated IDDs, with their meaning there.
  const borrowed = /intent review|intent sync|\bcritique\b/i;
  const readme = repoFile('README.md').replace(terminology(), '');
  const found: string[] = [];
  for (const { path, text } of currentText().map(read)) {
    const body = path === 'README.md' ? readme : text;
    body.split(/\r?\n/).forEach((line, i) => {
      if (unbuilt.test(line) || borrowed.test(line)) found.push(`${path}:${i + 1}: ${line.trim()}`);
    });
  }
  expect(found).toEqual([]);
});

test('the identifiers keep their exact text', () => {
  expect(repoFile('src/change/hashes.ts')).toContain("'intent-first',");
  for (const path of [
    'openintend/intents/intent-first-workflow/intent.md',
    'docs/superpowers/specs/2026-11-23-intent-first-design.md',
    'docs/superpowers/plans/2026-11-26-intent-first.md',
    'openintend/changes/archive/2026-12-07-intent-first',
  ]) {
    expect(existsSync(join(REPO, path)), path).toBe(true);
  }
});
