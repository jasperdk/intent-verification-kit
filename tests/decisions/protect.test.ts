// decision-records (#467): decision records change only through archive; the hooks, the guard and the ledger check protect them.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runLedger } from '../../src/commands/ledger.js';
import { guard } from '../../src/guard/guard.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { context, copy } from '../contexts/fixture.js';
import { archive, changeWith, decision, published, record, recordPath } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const judged = (base: string, head: string) => guard({ base, head, allowOwnerStep: true });

/** A project with a current record and an approved, verified change that supersedes it and adds a decision in billing. */
function ready(): string {
  const root = project({
    ...context('billing'),
    ...published('Old way'),
    ...changeWith('c1', [decision('New way', { supersedes: ['Old way'] }), decision('Billing way', { applies: 'context billing' })], {
      extra: 'decisions:\n  supersede: [Old way]\n',
    }),
  });
  makeVerified(root, 'c1');
  return root;
}

test('the hook refuses an edit of a decision record', () => {
  const root = project({ ...context('billing'), ...published('Old way'), ...published('Billing way', { context: 'billing' }) });
  for (const path of [recordPath('Old way'), recordPath('Billing way', 'billing'), 'ivk/decisions/new.md']) {
    expect(checkWrite(root, path, 'x'), path).toMatch(/Rule 4/);
  }
});

test('the guard refuses a decision record changed outside an archive and accepts one an archive wrote', () => {
  const base = ready();

  const archived = copy(base);
  archive(archived);
  expect(guard({ base, head: archived })).toEqual({ violations: [], notices: [], ownerStep: [], closedGates: [] });

  const edits: Array<[string, (head: string) => void, string]> = [
    ['a record edited', (head) => writeFileSync(join(head, recordPath('Old way')), 'x'), recordPath('Old way')],
    ['a record added', (head) => write(head, { [recordPath('Sneaked in')]: record('Sneaked in') }), recordPath('Sneaked in')],
    ['a record in a context added', (head) => write(head, { [recordPath('Sneaked', 'billing')]: record('Sneaked') }), recordPath('Sneaked', 'billing')],
  ];
  for (const [what, edit, path] of edits) {
    const head = copy(base);
    edit(head);
    const { violations } = judged(base, head);
    expect(violations.some((v) => v.startsWith(`${path}:`)), `${what}: ${violations.join('\n')}`).toBe(true);
  }

  // An archive whose record differs from what the change gives.
  const other = copy(archived);
  writeFileSync(join(other, recordPath('New way')), `${readFileSync(join(other, recordPath('New way')), 'utf8')}edited\n`);
  expect(judged(base, other).violations.some((v) => v.startsWith(`${recordPath('New way')}:`)), 'record differs').toBe(true);

  // A ledger line whose decisions differ from what the archive gives.
  const forged = copy(archived);
  const file = join(forged, 'ivk/ledger.jsonl');
  const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim());
  const line = JSON.parse(lines.at(-1)!) as Record<string, unknown>;
  line.decisions = { [recordPath('New way')]: '0'.repeat(64) };
  lines[lines.length - 1] = JSON.stringify(line);
  writeFileSync(file, `${lines.join('\n')}\n`);
  const { violations } = judged(base, forged);
  expect(violations.some((v) => v.startsWith('ivk/ledger.jsonl:') && v.includes('decisions')), violations.join('\n')).toBe(true);
});

test('ledger --check reports a decision record that differs from its ledger line', () => {
  const root = ready();
  archive(root);
  expect(runLedger({ cwd: root, check: true }).exitCode).toBe(0);
  for (const path of [recordPath('New way'), recordPath('Billing way', 'billing'), recordPath('Old way')]) {
    const text = readFileSync(join(root, path), 'utf8');
    writeFileSync(join(root, path), `${text}edited\n`);
    const r = runLedger({ cwd: root, check: true });
    expect(r.exitCode, path).toBe(1);
    expect(r.stdout + r.stderr, path).toContain(path);
    writeFileSync(join(root, path), text);
  }
});
