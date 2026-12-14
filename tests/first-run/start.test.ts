// first-run: an agent knows how to start.
import { expect, test } from 'vitest';
import { instructionsBlock } from '../../src/process-rules.js';
import { words } from '../helpers/cli.js';
import { readme } from './setup.js';

test('the instructions say how to start a change', () => {
  const block = instructionsBlock();
  const start = block.indexOf('### Starting a change');
  expect(start).toBeGreaterThan(-1);
  expect(start).toBeLessThan(block.indexOf('### Working on a change'));
  const part = words(block.slice(start, block.indexOf('### Working on a change')));
  expect(part).toContain('no open change covers it');
  for (const phrase of ['ivk new <id> --capability <name>', 'ivk instructions elicit', 'ivk validate', 'ivk approve <id>']) {
    expect(part, phrase).toContain(phrase);
  }
  expect(part).toMatch(/then stop/);
});

test('the readme has one prompt to paste', () => {
  const blocks = [...readme().matchAll(/```text\n([\s\S]*?)```/g)].map((m) => words(m[1]));
  const prompts = blocks.filter((b) => b.startsWith('Read AGENTS.md.'));
  expect(prompts).toHaveLength(1);
  for (const phrase of ['change', 'intent', 'approval']) expect(prompts[0], phrase).toContain(phrase);
});
