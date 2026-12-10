import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { runOverride } from '../../src/commands/override.js';
import { approveIntentAs, cli, fakeTerminal } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const ID = 'demo';
const DIR = `openintend/changes/${ID}`;
const INTENT = 'intents/cap/intent.md';

/** An approved change and a proposed new text for its intent, outside the change. */
function setUp() {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);
  const original = readFileSync(join(root, DIR, INTENT), 'utf8');
  const proposed = original.replace('## Intent\n', '## Intent\n\nA corrected sentence.\n');
  writeFileSync(join(root, 'proposed.md'), proposed);
  return { root, original, proposed };
}

const override = (root: string, answers: string[], file = INTENT, isTTY = true) => {
  const terminal = fakeTerminal(answers, isTTY);
  return runOverride({ cwd: root, change: ID, file, from: 'proposed.md', terminal, publish: { noPr: true } }).then(
    (r) => ({ ...r, output: terminal.output() }),
  );
};

test('terminal: without an interactive terminal it exits 2 and writes nothing', async () => {
  const { root, original } = setUp();
  const r = await override(root, ['1'], INTENT, false);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/interactive terminal/);
  expect(readFileSync(join(root, DIR, INTENT), 'utf8')).toBe(original);
});

test('terminal: the built binary refuses without one', () => {
  const { root } = setUp();
  expect(cli(root, ['override', ID, INTENT, '--from', 'proposed.md']).exitCode).toBe(2);
});

test('confirm: declined writes nothing; confirmed writes the proposal and the gate closes', async () => {
  const { root, original, proposed } = setUp();
  const declined = await override(root, ['2']);
  expect(declined.exitCode).toBe(1);
  expect(readFileSync(join(root, DIR, INTENT), 'utf8')).toBe(original);
  expect(declined.output).toContain('+A corrected sentence.');

  const confirmed = await override(root, ['1']);
  expect(confirmed.exitCode).toBe(0);
  expect(readFileSync(join(root, DIR, INTENT), 'utf8')).toBe(proposed);
  expect(confirmed.output).toMatch(/intent gate/);
  expect(confirmed.stdout).toContain(`openintend approve ${ID}`);
  expect(runGate({ cwd: root, change: ID, step: 'intent' }).exitCode).toBe(1);
});

test('refuse: loop.yaml, a path outside the change, and a smuggled approval', async () => {
  const { root } = setUp();
  for (const file of ['loop.yaml', '../other/intent.md', 'specs/cap/spec.md']) {
    const r = await override(root, ['1'], file);
    expect(r.exitCode, file).not.toBe(0);
  }
  const yaml = readFileSync(join(root, DIR, 'change.yaml'), 'utf8');
  writeFileSync(join(root, 'proposed.md'), yaml.replace(/approvals:/, 'approvals:\n  - { step: intent, by: x }\n  # was:'));
  const before = readFileSync(join(root, DIR, 'change.yaml'), 'utf8');
  const r = await override(root, ['1'], 'change.yaml');
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/approval/);
  expect(readFileSync(join(root, DIR, 'change.yaml'), 'utf8')).toBe(before);
});

test('refuse: an unknown change or a missing proposal', async () => {
  const { root } = setUp();
  const terminal = fakeTerminal(['1']);
  const unknown = await runOverride({ cwd: root, change: 'nope', file: INTENT, from: 'proposed.md', terminal, publish: { noPr: true } });
  expect(unknown.exitCode).toBe(2);
  const missing = await runOverride({ cwd: root, change: ID, file: INTENT, from: 'nope.md', terminal: fakeTerminal(['1']), publish: { noPr: true } });
  expect(missing.exitCode).toBe(2);
});

test('confirm: a new file under intents/ is created, folder and all', async () => {
  const { root } = setUp();
  writeFileSync(join(root, 'proposed.md'), '# Delta: other\n');
  const r = await override(root, ['1'], 'intents/other/delta.md');
  expect(r.exitCode).toBe(0);
  expect(readFileSync(join(root, DIR, 'intents/other/delta.md'), 'utf8')).toBe('# Delta: other\n');
});
