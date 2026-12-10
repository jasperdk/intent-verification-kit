// acceptance-binding: archive, the fidelity report, the ledger, verdict and status show
// whether files changed after the acceptance, and which.
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runLedger } from '../../src/commands/ledger.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { fakeTerminal, words } from '../helpers/cli.js';
import { write } from '../helpers/project.js';
import { accepted, archive, C } from './setup.js';

const ledgerLine = (root: string) =>
  JSON.parse(readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8').trimEnd().split('\n').at(-1)!);
const archivedFidelity = (root: string) => {
  const folder = readdirSync(join(root, 'openintend/changes/archive'))[0];
  return readFileSync(join(root, 'openintend/changes/archive', folder, 'fidelity.md'), 'utf8');
};
/** Change one file, add one, remove one. */
const changeFiles = (root: string) => {
  write(root, { 'src/a.ts': 'export const a = 2;\n', 'src/c.ts': 'export const c = 1;\n' });
  rmSync(join(root, 'src/b.ts'));
};

test('archive says the files are those the acceptance was made on', () => {
  const root = accepted();
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout.split('\n')).toContain('Acceptance 1: the files are those it was made on');
});

test('archive --json says the files are those the acceptance was made on', () => {
  const root = accepted();
  const r = archive(root, true);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).acceptance).toEqual({ n: 1, state: 'same', changed: 0, files: [] });
});

test('archive says files changed after the acceptance, and archives the change', () => {
  const root = accepted();
  changeFiles(root);
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout.split('\n')).toContain('Acceptance 1: 3 file(s) changed after it (1 added, 1 changed, 1 removed): see fidelity.md');
});

test('archive --json names the files changed after the acceptance', () => {
  const root = accepted();
  changeFiles(root);
  const r = archive(root, true);
  expect(JSON.parse(r.stdout).acceptance).toEqual({
    n: 1,
    state: 'changed',
    changed: 3,
    files: [
      { path: 'src/a.ts', change: 'changed' },
      { path: 'src/b.ts', change: 'removed' },
      { path: 'src/c.ts', change: 'added' },
    ],
  });
});

test('the fidelity report names each file added, changed or removed after the acceptance', () => {
  const root = accepted();
  changeFiles(root);
  expect(archive(root).exitCode).toBe(0);
  const report = archivedFidelity(root);
  expect(report).toContain(
    '## Changed after acceptance\n\nAcceptance 1: 3 file(s) changed after it (1 added, 1 changed, 1 removed)\n\n' +
      '- changed: src/a.ts\n- removed: src/b.ts\n- added: src/c.ts\n',
  );
});

test('where the files cannot be named the report says files changed and that they cannot be named', () => {
  const root = accepted();
  rmSync(join(root, C, 'reviews/01/files.txt'));
  changeFiles(root);
  const r = archive(root, true);
  expect(JSON.parse(r.stdout).acceptance).toEqual({ n: 1, state: 'changed', changed: null, files: null });
  const report = archivedFidelity(root);
  expect(report).toContain('Acceptance 1: files changed after it; they cannot be named');
  expect(report).not.toContain('the files are those it was made on');
});

test('a list that does not match the accepted state cannot name the files', () => {
  const root = accepted();
  write(root, { [`${C}/reviews/01/files.txt`]: `${'a'.repeat(64)} src/a.ts\n` });
  changeFiles(root);
  const r = archive(root, true);
  expect(JSON.parse(r.stdout).acceptance).toMatchObject({ state: 'changed', changed: null, files: null });
});

test('the archive line counts the files changed after the acceptance and ledger shows it', () => {
  const root = accepted();
  changeFiles(root);
  expect(archive(root).exitCode).toBe(0);
  expect(ledgerLine(root).review).toEqual({ decision: 'accept-with-gaps', revisions: 1, changed_after: true, changed_files: 3 });
  const shown = runLedger({ cwd: root });
  expect(shown.stdout).toContain('after acceptance 3 changed');
  const json = JSON.parse(runLedger({ cwd: root, json: true }).stdout);
  expect(json.rows[0].acceptance).toEqual({ changed: true, files: 3 });
});

test('the archive line of an unchanged acceptance says no file changed', () => {
  const root = accepted();
  expect(archive(root).exitCode).toBe(0);
  expect(ledgerLine(root).review).toEqual({ decision: 'accept-with-gaps', revisions: 1, changed_after: false, changed_files: 0 });
  expect(runLedger({ cwd: root }).stdout).toContain('after acceptance unchanged');
});

test('verdict shows the count in its summary', async () => {
  const root = accepted();
  changeFiles(root);
  expect(archive(root).exitCode).toBe(0);
  const terminal = fakeTerminal([]);
  await runVerdict({ cwd: root, change: 'c1', terminal });
  expect(words(terminal.output())).toContain('After the acceptance: 3 file(s) changed.');
}, 30_000);

test('status says the files now are the accepted ones', () => {
  const root = accepted();
  const r = runStatus({ cwd: root, change: 'c1' });
  expect(r.stdout.split('\n')).toContain('Acceptance 1: the files are those it was made on');
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).accepted_files).toEqual({
    n: 1,
    state: 'same',
    changed: 0,
    files: [],
  });
});

test('status says files changed after the acceptance, and which', () => {
  const root = accepted();
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  const r = runStatus({ cwd: root, change: 'c1' });
  expect(r.stdout.split('\n')).toContain('Acceptance 1: 1 file(s) changed after it (0 added, 1 changed, 0 removed): src/a.ts');
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).accepted_files).toEqual({
    n: 1,
    state: 'changed',
    changed: 1,
    files: [{ path: 'src/a.ts', change: 'changed' }],
  });
});
