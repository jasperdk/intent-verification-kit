import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { FLOW2_STEPS } from '../src/change/gates.js';
import { STEPS } from '../src/change/load.js';
import { REPO } from './helpers/build.js';
import { cli, words } from './helpers/cli.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const help = (command: string) => words(cli(REPO, [command, '--help']).stdout);
/** The steps a help text names after `label`, as "a, b or c". */
const stepsAfter = (text: string, label: string): string[] => {
  const match = new RegExp(`${label}: ([a-z]+(?:, [a-z]+)*(?: or [a-z]+)?)`).exec(text);
  return match === null ? [] : match[1].split(/, | or /);
};

test('gate help names the steps each workflow has, as the code knows them', () => {
  const text = help('gate');
  expect(stepsAfter(text, 'an intent-driven change')).toEqual([...FLOW2_STEPS]);
  expect(stepsAfter(text, 'a change of the earlier workflow')).toEqual([...STEPS]);
  expect(text).toContain('exit 0 open, 1 closed');
});

test('approve help: an intent-driven change approves only its intent; the earlier workflow has every step', () => {
  const text = help('approve');
  expect(stepsAfter(text, 'an intent-driven change')).toEqual(['intent']);
  expect(stepsAfter(text, 'a change of the earlier workflow')).toEqual([...STEPS]);
});

test('archive help names what opens it in each workflow', () => {
  const text = help('archive');
  expect(text).toContain('an intent-driven change once its checks pass');
  expect(text).toContain(`openintend ${FLOW2_STEPS[1]}`);
  expect(text).toContain('a change of the earlier workflow once its archive step is approved');
});

test('the package description and the program description match the workflow', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { description: string };
  expect(pkg.description).toMatch(/intent.*approve.*checks.*ledger/i);
  expect(pkg.description).not.toMatch(/risk dials|fidelity/);
  expect(words(cli(REPO, ['--help']).stdout)).toContain(pkg.description);
});
