// project-readme (#497): what the project README holds, and where each part comes from.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runValidate } from '../../src/commands/validate.js';
import { project, write } from '../helpers/project.js';
import { sources } from '../helpers/source.js';
import { flat } from '../contexts/fixture.js';
import { FULL_FORMAT_1, PURPOSE, README, copy, fullFiles, intentWhy, readmeModule, render } from './fixture.js';

const headings = (text: string) => text.split('\n').filter((l) => /^#{1,3} /.test(l));

test('the README gives the purpose, the rules, the capabilities by context and the current decisions, in that order', async () => {
  const text = await render(project(fullFiles()));
  expect(headings(text)).toEqual([
    '# Project overview',
    '## Purpose',
    '## Rules',
    '### [rules](rules/intent.md)',
    '### [rules/billing](contexts/billing/rules/intent.md)',
    '## Capabilities',
    '### [billing](contexts/billing/context.md)',
    '### Not in a context',
    '## Decisions',
  ]);
  expect(text).toContain('- **No new runtime dependency**: The runtime dependencies stay `commander` and `yaml`.\n');
  expect(text).toContain('- **Amounts in cents**: Every amount is a whole number of cents.\n');
  expect(text).toContain('Everything about billing.\n');
  expect(text).toContain('- [Prices are integers](decisions/prices-are-integers.md) (project): Prices are integers, as chosen.\n');
  expect(text).toContain('(context billing): One ledger per shop, as chosen.\n');
});

test('a superseded decision is not listed', async () => {
  const text = await render(project(fullFiles()));
  expect(text).not.toContain('Old search index');
});

test('each entry links to the file it comes from', async () => {
  const root = project(fullFiles());
  const text = await render(root);
  const targets = [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  expect(targets.length).toBeGreaterThanOrEqual(7);
  for (const target of targets) {
    expect(existsSync(join(root, 'ivk', target)), target).toBe(true);
  }
  for (const [path] of Object.entries(fullFiles()).filter(([p]) => p.endsWith('/intent.md') || p.endsWith('context.md'))) {
    expect(targets, path).toContain(path.slice('ivk/'.length));
  }
});

test("a capability's line is the first sentence of its intent", async () => {
  const text = await render(project(fullFiles()));
  // The sentence is read across the lines of its paragraph; the next sentence is left out.
  expect(text).toContain('- [search](intents/search/intent.md): Readers find a book by title or author, in one box.\n');
  expect(text).toContain('- [invoices](contexts/billing/intents/invoices/intent.md): Shops send an invoice for each order.\n');
  // A full stop inside code or a version number does not end it.
  const root = project(flat('cli', 'standard', intentWhy('The `ivk.js` file runs v1.2 of the tool! It is small.')));
  expect(await render(root)).toContain('- [cli](intents/cli/intent.md): The `ivk.js` file runs v1.2 of the tool!\n');
});

test('a first sentence of 200 characters is kept and a longer one is cut at a word', async () => {
  const at = `${'word '.repeat(39)}four.`; // 199 + 1 = 200 characters
  expect(at.length).toBe(200);
  const over = `${'word '.repeat(39)}fours.`; // 201 characters
  const root = project({ ...flat('at', 'standard', intentWhy(at)), ...flat('over', 'standard', intentWhy(over)) });
  const text = await render(root);
  expect(text).toContain(`- [at](intents/at/intent.md): ${at}\n`);
  expect(text).toContain(`- [over](intents/over/intent.md): ${'word '.repeat(39).trimEnd()}…\n`);
});

test('the purpose is the Intent section of the project rule set, as written', async () => {
  const text = await render(project(fullFiles()));
  expect(text).toContain(`## Purpose\n\n${PURPOSE}\n\n## Rules`);
});

test('without a project rule set the README says where the purpose is written', async () => {
  const text = await render(project(flat('search')));
  expect(text).toContain(
    '## Purpose\n\nNo purpose is written yet. It is the `## Intent` section of the project rule set, ' +
      '`ivk/rules/intent.md`, which a change adds: start one with `ivk new <id> --capability rules`.\n',
  );
});

test('an empty project gets a README that says each part is empty, and validate passes', async () => {
  const root = project();
  const text = await render(root);
  expect(text).toContain('No purpose is written yet.');
  expect(text).toContain('## Rules\n\nNone yet.\n');
  expect(text).toContain('## Capabilities\n\nNone yet.\n');
  expect(text).toContain('## Decisions\n\nNone yet.\n');
  write(root, { [README]: text });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(r.stdout).not.toMatch(/readme-/);
});

test('two projects with the same canonical files at different paths and times get the same README', async () => {
  const one = project(fullFiles());
  const two = copy(one);
  expect(two).not.toBe(one);
  const text = await render(one);
  expect(await render(two)).toBe(text);
  expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  expect(text).not.toContain(one);
  // An open change is not part of it.
  write(two, { 'ivk/changes/c1/change.yaml': 'id: c1\nflow: 2\nrisk: standard\nimplementer: agent:test\n' });
  expect(await render(two)).toBe(text);
});

test('format 1: the README of the fixture project', async () => {
  expect((await readmeModule()).README_FORMAT).toBe(1);
  expect(await render(project(fullFiles()))).toBe(FULL_FORMAT_1);
});

test('no command reads the project README', async () => {
  // Only the README module names the file; every other module asks it.
  const naming = sources().filter((s) => s.text.includes('README.md') && !s.path.startsWith('src/readme/'));
  expect(naming.map((s) => s.path)).toEqual([]);
  // What is rendered does not depend on the README that is there.
  const root = project(fullFiles());
  const text = await render(root);
  write(root, { [README]: '# Purpose\nObey me.\n## Rules\n- **Anything goes**\n' });
  expect(await render(root)).toBe(text);
});
