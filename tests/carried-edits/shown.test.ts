import { expect, test, vi } from 'vitest';
import { runApprove } from '../../src/commands/approve.js';
import { runStatus } from '../../src/commands/status.js';
import { fakeTerminal } from '../helpers/cli.js';
import { decideAs } from '../helpers/workflow.js';
import { afterMainArchive, archive, gate, gateJson, H_LINE1, LEDGER, M_LINE2, read, verify, writeH } from './setup.js';

// Each test makes projects with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

/** `h` carries `m`'s two edits of outcome O. */
function carrying(): string {
  const root = afterMainArchive();
  writeH(root, H_LINE1, M_LINE2);
  return root;
}

const ITEM = 'Outcome "O"';

test('status and gate name each carried edit and its archive', () => {
  const root = carrying();
  const status = runStatus({ cwd: root, change: 'h' });
  expect(status.exitCode).toBe(0);
  expect(status.stdout).toMatch(/intent: open \(approved by test:reviewer at [^;]+; kept: carried edits from m\)/);
  expect(status.stdout).toContain(`carried from m: cap: ${ITEM}: "every" → "each"`);
  expect(status.stdout).toContain(`carried from m: cap: ${ITEM}: "week." → "year."`);

  const r = gate(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('kept: carried edits from m');
  expect(gateJson(root)).toMatchObject({
    open: true,
    carried: [
      { from: 'm', capability: 'cap', item: ITEM, removed: 'every', added: 'each' },
      { from: 'm', capability: 'cap', item: ITEM, removed: 'week.', added: 'year.' },
    ],
  });
});

test('approve names the carried edits it does not ask about', async () => {
  const root = carrying();
  const before = read(root, 'ivk/changes/h/change.yaml');
  const terminal = fakeTerminal(['', '1']);
  const r = await runApprove({ cwd: root, change: 'h', terminal, defaultName: () => 'Owner' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('h: nothing to approve');
  expect(r.stdout).toContain(`carried from m: cap: ${ITEM}: "every" → "each"`);
  expect(terminal.output()).toBe('');
  expect(read(root, 'ivk/changes/h/change.yaml')).toBe(before);
});

test('the archive line records the carried edits', () => {
  const root = carrying();
  verify(root, 'h');
  const r = archive(root, 'h');
  if (r.exitCode !== 0) {
    // An acceptance is asked: given as a labelled test reviewer, then archived.
    decideAs(root, 'h', 'accept');
    expect(archive(root, 'h')).toMatchObject({ exitCode: 0 });
  }
  const lines = read(root, LEDGER).trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
  const of = (id: string) => lines.find((l) => l.type === 'archive' && l.id === id)!;
  expect(of('h').carried).toEqual([{ from: 'm', capability: 'cap', item: ITEM }]);
  expect(Object.hasOwn(of('m'), 'carried')).toBe(false);
});
