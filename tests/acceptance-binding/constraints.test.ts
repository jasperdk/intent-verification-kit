// acceptance-binding: what must stay as it was.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates, reviewNeeded } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runLedger } from '../../src/commands/ledger.js';
import { runStatus } from '../../src/commands/status.js';
import { summarise, readLedger } from '../../src/ledger.js';
import { readRuns } from '../../src/verify/record.js';
import { write } from '../helpers/project.js';
import { accepted, archive, C, SPEC_OK, verified } from './setup.js';

const REPO = join(import.meta.dirname, '../..');
const gates = (root: string) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), readRuns(change.dir));
};
/** Take the new keys out of `change.yaml`, as an acceptance recorded before this change. */
const asOldRecord = (root: string) => {
  const file = join(root, C, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^ {4}(state|files): .*\n/gm, ''));
};
const ledgerText = (root: string) => readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8');
const archivedFolder = (root: string) => {
  const folder = readdirSync(join(root, 'ivk/changes/archive'))[0];
  return join(root, 'ivk/changes/archive', folder);
};

test('files changed after an acceptance leave the accept gate open and ask nobody again', () => {
  const root = accepted();
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  expect(gates(root).accept.open).toBe(true);
  expect(gates(root).archive.open).toBe(true);
  const next = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).next;
  expect(next.command).toBe('ivk archive c1');
});

test('a change whose files changed after its acceptance is archived with exit 0 when its checks pass', () => {
  const root = accepted();
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  expect(archive(root).exitCode).toBe(0);
});

test('an unchanged project prints what it printed, apart from the line that says the files are the accepted ones', () => {
  const root = accepted();
  const r = archive(root);
  expect(r.stdout).toBe(
    'c1: archived 1 capability(ies) (cap); verify run 1 passed earlier and no file has changed since, so no check was run again; one ledger line written\n' +
      'Acceptance 1: the files are those it was made on\n' +
      // project-readme: archive writes the project overview from the canonical files it leaves.
      'ivk/README.md rewritten from the canonical files',
  );
});

test('an acceptance recorded before this change opens the gate and is shown as having no accepted state', () => {
  const root = accepted();
  asOldRecord(root);
  expect(loadChange(root, 'c1').decisions[0].state).toBeUndefined();
  expect(gates(root).accept.open).toBe(true);
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  expect(runStatus({ cwd: root, change: 'c1' }).stdout.split('\n')).toContain('Acceptance 1: no accepted state recorded');
  const r = archive(root, true);
  expect(r.exitCode).toBe(0);
  const out = JSON.parse(r.stdout);
  expect(out.acceptance).toEqual({ n: 1, state: 'none', changed: null, files: null });
  expect(out.event.review).toEqual({ decision: 'accept-with-gaps', revisions: 1, changed_after: null, changed_files: null });
  expect(readFileSync(join(archivedFolder(root), 'fidelity.md'), 'utf8')).toContain('Acceptance 1: no accepted state recorded');
});

test('a ledger line written before the count existed shows it as unknown, not as zero', () => {
  const line = {
    v: 3, type: 'archive', id: 'old', date: '2026-12-01', risk: 'high', implementer: 'agent:x', performers: {},
    outcomes: 1, criteria: 1, checks: 1, unchecked: 1, assumptions: 0, verify_runs: 1, failed_runs: 0,
    review: { decision: 'accept-with-gaps', revisions: 1 }, corrects: [],
  };
  const { rows } = summarise(readLedger(`${JSON.stringify(line)}\n`));
  expect(rows[0].acceptance).toEqual({ changed: null, files: null });
  const below = summarise(readLedger(`${JSON.stringify({ ...line, id: 'low', review: null })}\n`));
  expect(below.rows[0].acceptance).toBeNull();
});

test('ledger shows an unknown count as "-"', () => {
  const root = verified(SPEC_OK, 'standard');
  const line = {
    v: 3, type: 'archive', id: 'old', date: '2026-12-01', risk: 'high', implementer: 'agent:x', performers: {},
    outcomes: 1, criteria: 1, checks: 1, unchecked: 1, assumptions: 0, verify_runs: 1, failed_runs: 0,
    review: { decision: 'accept-with-gaps', revisions: 1 }, corrects: [],
  };
  writeFileSync(join(root, 'ivk/ledger.jsonl'), `${JSON.stringify(line)}\n`);
  expect(runLedger({ cwd: root }).stdout).toContain('after acceptance -');
});

test('a change below high risk is archived exactly as before', () => {
  const root = verified(SPEC_OK, 'standard');
  const r = archive(root, true);
  expect(r.exitCode).toBe(0);
  const out = JSON.parse(r.stdout);
  expect(out.acceptance).toBeUndefined();
  expect(out.event.review).toBeNull();
  expect(archive(verified(SPEC_OK, 'standard')).stdout).not.toContain('Acceptance');
  expect(readFileSync(join(archivedFolder(root), 'fidelity.md'), 'utf8')).not.toContain('Changed after acceptance');
  expect(ledgerText(root)).not.toContain('changed_after');
  expect(runLedger({ cwd: root }).stdout).not.toContain('after acceptance');
});

test('a high change in which every row is checked asks no acceptance and is archived as before', () => {
  const root = verified(SPEC_OK);
  expect(reviewNeeded(loadChange(root, 'c1'))).toBe(false);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).not.toContain('Acceptance');
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).accepted_files).toBeNull();
  const r = archive(root, true);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).event.review).toBeNull();
  expect(existsSync(join(archivedFolder(root), 'reviews'))).toBe(false);
  expect(ledgerText(root)).not.toContain('changed_after');
});

test('the new fields of the ledger hold counts and name nobody', () => {
  const root = accepted();
  expect(archive(root).exitCode).toBe(0);
  const review = JSON.parse(ledgerText(root).trimEnd()).review;
  expect(Object.keys(review)).toEqual(['decision', 'revisions', 'changed_after', 'changed_files']);
  expect(ledgerText(root)).not.toContain('test:reviewer');
});

test('the runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  const source = readFileSync(join(REPO, 'src/change/accepted.ts'), 'utf8');
  const imports = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  expect(imports.every((name) => name.startsWith('node:') || name.startsWith('.'))).toBe(true);
});
