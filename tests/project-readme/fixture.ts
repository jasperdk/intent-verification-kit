// Shared files for the tests of the change `project-readme` (#497).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { INTENT_OK } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { context, flat, inContext } from '../contexts/fixture.js';
import { published } from '../decisions/fixture.js';
import { ruleSet } from '../inherited-rules/fixture.js';

export { copy } from '../contexts/fixture.js';

export const README = 'ivk/README.md';

/** The README module, loaded when a test first asks: before it is built, each test fails on its own. */
type ReadmeModule = typeof import('../../src/readme/render.js');
let loaded: ReadmeModule | undefined;
export async function readmeModule(): Promise<ReadmeModule> {
  loaded ??= await import('../../src/readme/render.js');
  return loaded;
}

/** The README the tool writes for the project as it is. */
export const render = async (root: string) => (await readmeModule()).renderReadme(root);

/** The purpose of the fixture project: the `## Intent` of its project rule set, two paragraphs. */
export const PURPOSE =
  'Readers buy books from small shops through one site.\nEach shop keeps its own stock.\n\n' +
  'Success is that a reader finds a book in one search.';

/** An intent whose `## Intent` section is `why`. */
export const intentWhy = (why: string) => INTENT_OK.replace('## Intent\nwhy\n', `## Intent\n${why}\n`);

/**
 * A project with each part of the overview: the project rule set with a purpose and two rules,
 * a context `billing` with its own rule set and a capability, a capability in the flat layout,
 * a current and a superseded decision of the project and a current one of the context.
 */
export function fullFiles(): Record<string, string> {
  const rules = ruleSet('rules', [
    { name: 'No new runtime dependency', body: 'The runtime dependencies stay `commander` and `yaml`. Nothing else is added.' },
    { name: 'Plain text', body: 'Every file under ivk/ is plain text.' },
  ]);
  rules['ivk/rules/intent.md'] = rules['ivk/rules/intent.md'].replace('Rules that hold for the project.', PURPOSE);
  return {
    ...rules,
    ...context('billing'),
    ...ruleSet('rules/billing', [{ name: 'Amounts in cents', body: 'Every amount is a whole number of cents.\n\nApplies to: every context' }]),
    ...inContext('billing', 'invoices', 'standard', intentWhy('Shops send an invoice for each order. The invoice names the order.')),
    ...flat('search', 'standard', intentWhy('Readers find a book by\ntitle or author, in one box. Then they buy it.')),
    ...published('Prices are integers'),
    ...published('Old search index', { supersededBy: 'New search index (change c9, 2026-12-02)' }),
    ...published('One ledger per shop', { context: 'billing' }),
  };
}

/** The README of the fixture project in format 1, as `renderReadme` writes it. */
export const FULL_FORMAT_1 = `<!-- ivk:readme format 1: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->
# Project overview

What this project is for, the rules it holds to, what it can do and how it is built.
Intent Verification Kit writes this file from the canonical files under \`ivk/\`, and each line
links to the file it comes from. It is a summary: the linked files are what counts.

## Purpose

Readers buy books from small shops through one site.
Each shop keeps its own stock.

Success is that a reader finds a book in one search.

## Rules

### [rules](rules/intent.md)

- **No new runtime dependency**: The runtime dependencies stay \`commander\` and \`yaml\`.
- **Plain text**: Every file under ivk/ is plain text.

### [rules/billing](contexts/billing/rules/intent.md)

- **Amounts in cents**: Every amount is a whole number of cents.

## Capabilities

### [billing](contexts/billing/context.md)

Everything about billing.

- [invoices](contexts/billing/intents/invoices/intent.md): Shops send an invoice for each order.

### Not in a context

- [search](intents/search/intent.md): Readers find a book by title or author, in one box.

## Decisions

- [Prices are integers](decisions/prices-are-integers.md) (project): Prices are integers, as chosen.
- [One ledger per shop](contexts/billing/decisions/one-ledger-per-shop.md) (context billing): One ledger per shop, as chosen.
`;

export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** Write the README `renderReadme` gives for the project as it is: a current one. */
export async function writeCurrent(root: string): Promise<string> {
  const text = await render(root);
  writeFileSync(join(root, README), text);
  return text;
}

/** A README in format `n` with the given body: what an older or newer tool would have written. */
export const inFormat = (n: number, body = '# Project overview\n\nWritten by another version.\n') =>
  `<!-- ivk:readme format ${n}: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->\n${body}`;

export const archive = (root: string, id = 'c1') => {
  const r = runArchive({ cwd: root, change: id, runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  return r;
};
