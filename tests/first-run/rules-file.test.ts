// first-run: Claude Code finds the rules.
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error: a plain ES module without types
import { check } from '../../adapters/claude-code/index.mjs';
import { runInit } from '../../src/commands/init.js';
import { project } from '../helpers/project.js';

test('init points claude code to agents.md without a claude.md', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-first-run-')));
  const r = runInit({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('Claude Code reads CLAUDE.md');
  expect(r.stdout).toMatch(/create CLAUDE\.md with this line:\n {4}@AGENTS\.md/);
});

test('a refusal names a rules file that exists', () => {
  const ledgerEdit = (root: string) =>
    check({ tool_name: 'Edit', tool_input: { file_path: join(root, 'ivk/ledger.jsonl'), old_string: 'a', new_string: 'b' } }, root);

  const withBlock = project();
  runInit({ cwd: withBlock });
  writeFileSync(join(withBlock, 'CLAUDE.md'), '# Ours\n');
  expect(ledgerEdit(withBlock)).toMatch(/Refused by Rule 4 in AGENTS\.md/);

  const onlyClaude = project({ 'CLAUDE.md': '# Rules\n', 'AGENTS.md': '# No block here\n' });
  expect(ledgerEdit(onlyClaude)).toMatch(/Refused by Rule 4 in CLAUDE\.md/);

  const neither = project();
  expect(ledgerEdit(neither)).toMatch(/Refused by Rule 4 in the rules that "ivk init" writes into AGENTS\.md/);
});
