import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error plain JavaScript, run by CI without a build
import { guard } from '../scripts/ci-guard.mjs';
import { BIN } from './helpers/build.js';
import { approveAs, cli } from './helpers/cli.js';
import { changeFiles, project, write } from './helpers/project.js';
import { makeReady, reviewAs, fillReport } from './helpers/workflow.js';

const ID = 'demo';
const DIR = `openintend/changes/${ID}`;

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

function run(base: string, head: string, allowOwnerStep = false): string[] {
  return guard({ base, head, bin: BIN, allowOwnerStep }).violations;
}

function approvedProject(): string {
  const head = project(changeFiles(ID));
  approveAs(head, ID, ['intent', 'design', 'tasks']);
  return head;
}

test('ordinary implementation work passes', () => {
  const head = approvedProject();
  const base = baseOf(head);
  write(head, {
    'src/x.ts': 'export const x = 1;\n',
    [`${DIR}/progress.md`]: '- 1. do it\n',
    'README.md': '# readme\n',
  });
  expect(run(base, head)).toEqual([]);
});

test('opening a new change and editing it before any approval passes', () => {
  const head = project();
  const base = baseOf(head);
  write(head, changeFiles(ID));
  expect(run(base, head)).toEqual([]);
  const later = baseOf(head);
  write(head, { [`${DIR}/design.md`]: '# Design\nbetter\n' });
  expect(run(later, head)).toEqual([]);
});

test.each([
  ['design.md', 'design'],
  ['tasks.md', 'tasks'],
  ['intents/cap/intent.md', 'intent'],
])('editing approved %s closes the %s gate and is refused', (file, step) => {
  const head = approvedProject();
  const base = baseOf(head);
  const path = join(head, DIR, file);
  writeFileSync(path, `${readFileSync(path, 'utf8')}\nedited\n`);
  // Later gates depend on earlier files, so more than one gate may close.
  expect(run(base, head).join('\n')).toContain(`${ID}: the "${step}" gate was open and is now closed`);
});

test('recording an approval is refused', () => {
  const head = project(changeFiles(ID));
  const base = baseOf(head);
  approveAs(head, ID, ['intent']);
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`${DIR}/change.yaml: approvals changed`);
});

test('a new change that arrives already approved is refused', () => {
  const head = project();
  const base = baseOf(head);
  write(head, changeFiles(ID));
  approveAs(head, ID, ['intent']);
  expect(run(base, head).join('\n')).toContain('approvals changed');
});

test('recording a review is refused', () => {
  const head = approvedProject();
  fillReport(head, ID);
  const base = baseOf(head);
  reviewAs(head, ID);
  const text = run(base, head).join('\n');
  expect(text).toContain(`${DIR}/change.yaml: reviews changed`);
  expect(text).toContain(`${DIR}/reviews/`);
});

test('the owner-step label turns violations into notices', () => {
  const head = project(changeFiles(ID));
  const base = baseOf(head);
  approveAs(head, ID, ['intent']);
  const result = guard({ base, head, bin: BIN, allowOwnerStep: true });
  expect(result.violations).toEqual([]);
  expect(result.notices).toHaveLength(1);
});

test('a real archive passes', () => {
  const head = project(changeFiles(ID));
  makeReady(head, ID);
  const base = baseOf(head);
  expect(cli(head, ['archive', ID]).exitCode).toBe(0);
  expect(run(base, head)).toEqual([]);
});

test('hand edits to the ledger, canonical intents and the archive are refused', () => {
  const head = project(changeFiles(ID));
  makeReady(head, ID);
  expect(cli(head, ['archive', ID]).exitCode).toBe(0);
  const base = baseOf(head);

  const ledger = join(head, 'openintend/ledger.jsonl');
  writeFileSync(ledger, `${readFileSync(ledger, 'utf8')}{"v":2,"id":"made-up"}\n`);
  const intent = join(head, 'openintend/intents/cap/intent.md');
  writeFileSync(intent, `${readFileSync(intent, 'utf8')}\nedited\n`);
  write(head, { 'openintend/intents/other/intent.md': '# T\n' });
  const archived = cli(head, ['status', ID]).stdout; // archived on <date>
  expect(archived).toContain('archived');
  const date = /\d{4}-\d{2}-\d{2}/.exec(archived)![0];
  rmSync(join(head, `openintend/changes/archive/${date}-${ID}/design.md`));

  const text = run(base, head).join('\n');
  expect(text).toContain('openintend/ledger.jsonl: line for "made-up"');
  expect(text).toContain('openintend/intents/cap/intent.md: changed outside an archive');
  expect(text).toContain('openintend/intents/other/intent.md: changed outside an archive');
  expect(text).toContain(`openintend/changes/archive/${date}-${ID}/design.md: changed outside an archive`);
});

test('rewriting earlier ledger lines is refused even alongside an archive', () => {
  const head = project(changeFiles(ID));
  makeReady(head, ID);
  write(head, { 'openintend/ledger.jsonl': '{"v":2,"id":"older"}\n' });
  const base = baseOf(head);
  // The archive approval pinned the canonical base, not the ledger, so archive still runs.
  expect(cli(head, ['archive', ID]).exitCode).toBe(0);
  const ledger = join(head, 'openintend/ledger.jsonl');
  writeFileSync(ledger, readFileSync(ledger, 'utf8').replace('"older"', '"renamed"'));
  expect(run(base, head).join('\n')).toContain('openintend/ledger.jsonl: earlier lines were changed');
});
