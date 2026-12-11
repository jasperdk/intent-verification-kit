import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { buildProgram } from '../src/cli.js';
import { FLOW2_STEPS } from '../src/change/gates.js';
import { REPO } from './helpers/build.js';
import { cli, words } from './helpers/cli.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const help = (command: string) => words(buildProgram().commands.find((c) => c.name() === command)!.helpInformation());
/** The steps a help text names after `label`, as "a, b or c". */
const stepsAfter = (text: string, label: string): string[] => {
  const match = new RegExp(`${label}: ([a-z]+(?:, [a-z]+)*(?: or [a-z]+)?)`).exec(text);
  return match === null ? [] : match[1].split(/, | or /);
};

test('gate help names the steps, as the code knows them', () => {
  const text = help('gate');
  expect(stepsAfter(text, 'the step')).toEqual([...FLOW2_STEPS]);
  expect(text).toContain('exit 0 open, 1 closed');
});

test('approve help names the intent as the one step', () => {
  const text = help('approve');
  expect(stepsAfter(text, 'the step')).toEqual(['intent']);
  expect(text).not.toContain('earlier workflow');
});

test('new and approve help speak of an intent-driven change', () => {
  for (const command of ['new', 'approve']) expect(help(command), command).toContain('intent-driven change');
});

test('archive help names what opens it', () => {
  const text = help('archive');
  expect(text).toContain('Publish a change once its checks pass');
  expect(text).toContain(`where "ivk ${FLOW2_STEPS[1]}" is asked, the owner accepted it`);
  expect(text).not.toContain('earlier workflow');
});

test('the package description and the program description match the workflow', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { description: string };
  expect(pkg.description).toMatch(/intent.*approve.*checks.*ledger/i);
  expect(pkg.description).not.toMatch(/risk dials|fidelity/);
  expect(words(cli(REPO, ['--help']).stdout)).toContain(pkg.description);
});
