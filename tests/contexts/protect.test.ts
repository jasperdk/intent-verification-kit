// contexts (#465): the hooks, the guard and the ledger check protect contexts as they protect the flat layout.
import { cpSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runLedger } from '../../src/commands/ledger.js';
import { guard } from '../../src/guard/guard.js';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { checkLedger } from '../../src/ledger-check.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { archiveFolder, change, context, contextFile, copy, flat, inContext } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** A project with `old` in the flat layout and an approved, verified change that creates `billing`, moves `old` and places `invoices`. */
function ready(): string {
  const root = project({
    ...flat('old'),
    ...change('c1', 'place:\n  invoices: billing\n  old: billing\n', {
      'contexts/billing/context.md': contextFile('billing'),
      'intents/invoices/intent.md': INTENT_OK,
      'specs/invoices/spec.md': SPEC_OK.replace('# Spec: cap', '# Spec: invoices'),
    }),
  });
  makeVerified(root, 'c1');
  return root;
}

const archive = (root: string) => {
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
};
const judged = (base: string, head: string) => guard({ base, head, allowOwnerStep: true });

test('the hook refuses an edit under ivk/contexts', () => {
  const root = project({ ...context('billing'), ...inContext('billing', 'invoices') });
  for (const path of ['ivk/contexts/billing/context.md', 'ivk/contexts/billing/intents/invoices/spec.md', 'ivk/contexts/new/context.md']) {
    expect(checkWrite(root, path, 'x'), path).toMatch(/Rule 4/);
  }
  // A shell command is judged as one on the flat layout: the hook does not see what a program writes.
  expect(checkCommand('rm -rf ivk/contexts/billing')).toBe(checkCommand('rm -rf ivk/intents/invoices'));
});

test("the hook refuses an edit of an approved change's context file", () => {
  const root = project({ ...change('c1', '', { 'contexts/billing/context.md': contextFile('billing') }), ...flat('old') });
  writeFileSync(join(root, 'ivk/changes/c1/change.yaml'), `${readFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'utf8')}capabilities: [old]\n`);
  approveIntentAs(root, 'c1');
  expect(checkWrite(root, 'ivk/changes/c1/contexts/billing/context.md', 'x')).toMatch(/Rule 2/);
});

test('the guard reports context files changed outside an archive', () => {
  const base = project({ ...flat('old'), ...context('billing'), ...inContext('billing', 'invoices') });
  const edits: Array<[string, (head: string) => void, string]> = [
    ['a context file', (head) => writeFileSync(join(head, 'ivk/contexts/billing/context.md'), contextFile('billing', ['src/**'])), 'ivk/contexts/billing/context.md'],
    ['a spec in a context', (head) => writeFileSync(join(head, 'ivk/contexts/billing/intents/invoices/spec.md'), 'x'), 'ivk/contexts/billing/intents/invoices/spec.md'],
    ['a move by hand', (head) => renameSync(join(head, 'ivk/intents/old'), join(head, 'ivk/contexts/billing/intents/old')), 'ivk/contexts/billing/intents/old/intent.md'],
    ['a new context by hand', (head) => cpSync(join(head, 'ivk/contexts/billing'), join(head, 'ivk/contexts/other'), { recursive: true }), 'ivk/contexts/other/context.md'],
  ];
  for (const [what, edit, path] of edits) {
    const head = copy(base);
    edit(head);
    const { violations } = judged(base, head);
    expect(violations.some((v) => v.startsWith(`${path}:`)), `${what}: ${violations.join('\n')}`).toBe(true);
  }
});

test('the guard passes an archive that creates a context and moves a capability', () => {
  const base = ready();
  const head = copy(base);
  archive(head);
  expect(readFileSync(join(head, 'ivk/contexts/billing/intents/old/intent.md'), 'utf8')).toBe(INTENT_OK);
  expect(guard({ base, head })).toEqual({ violations: [], notices: [], ownerStep: [], closedGates: [] });
});

test('the guard reports an archive that differs from what the change gives', () => {
  const base = ready();
  const archived = copy(base);
  archive(archived);

  const other = copy(archived);
  writeFileSync(join(other, 'ivk/contexts/billing/context.md'), contextFile('billing', ['src/**']));
  expect(judged(base, other).violations.some((v) => v.startsWith('ivk/contexts/billing/context.md:')), 'context file').toBe(true);

  const kept = copy(archived);
  cpSync(join(kept, 'ivk/contexts/billing/intents/old'), join(kept, 'ivk/intents/old'), { recursive: true });
  expect(judged(base, kept).violations.some((v) => v.startsWith('ivk/intents/old/')), 'old place kept').toBe(true);

  for (const [key, value] of [['moves', { old: { from: null, to: 'elsewhere' } }], ['contexts', { billing: '0'.repeat(64) }]] as const) {
    const forged = copy(archived);
    const file = join(forged, 'ivk/ledger.jsonl');
    const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim());
    const line = JSON.parse(lines.at(-1)!) as Record<string, unknown>;
    line[key] = value;
    lines[lines.length - 1] = JSON.stringify(line);
    writeFileSync(file, `${lines.join('\n')}\n`);
    const { violations } = judged(base, forged);
    expect(violations.some((v) => v.startsWith('ivk/ledger.jsonl:') && v.includes(key)), `${key}: ${violations.join('\n')}`).toBe(true);
  }
  expect(archiveFolder(archived, 'c1')).toMatch(/-c1$/);
});

test('ledger --check reports context files and capabilities in contexts that differ', () => {
  const root = ready();
  archive(root);
  expect(runLedger({ cwd: root, check: true }).exitCode).toBe(0);
  const edits: Array<[string, () => () => void]> = [
    ['ivk/contexts/billing/context.md', () => edit(join(root, 'ivk/contexts/billing/context.md'))],
    ['ivk/contexts/billing/intents/old/spec.md', () => edit(join(root, 'ivk/contexts/billing/intents/old/spec.md'))],
    [
      'ivk/intents/old',
      () => {
        cpSync(join(root, 'ivk/contexts/billing/intents/old'), join(root, 'ivk/intents/old'), { recursive: true });
        return () => rmSync(join(root, 'ivk/intents/old'), { recursive: true });
      },
    ],
  ];
  for (const [path, make] of edits) {
    const undo = make();
    const r = runLedger({ cwd: root, check: true });
    expect(r.exitCode, path).toBe(1);
    expect(r.stdout + r.stderr, path).toContain(path);
    undo();
    expect(runLedger({ cwd: root, check: true }).exitCode, `after ${path}`).toBe(0);
  }
});

/** Add a line to a file; give back how to take it out again. */
function edit(file: string): () => void {
  const text = readFileSync(file, 'utf8');
  writeFileSync(file, `${text}\nedited\n`);
  return () => writeFileSync(file, text);
}

test('records written before contexts read as before', () => {
  const root = project(flow2Files('c1'));
  expect(changeHashes(loadChange(root, 'c1')).approval).toBe('acdb8686a65cc9ffe76d8b374dfce10a631fad73009e4e726a0b45634754bdb3');
  expect(checkLedger(REPO).problems).toEqual([]);
});

// contexts-hardening (#483): a capability has one canonical place, and the layout folders are named exactly.

/** True when the guard names a file under `folder`. */
const names = (violations: string[], folder: string) => violations.some((v) => v.startsWith(`${folder}/`));

test('the guard reports a flat copy of a capability that an archive places in a context', () => {
  const base = ready();
  const head = copy(base);
  archive(head);
  write(head, flat('invoices', 'low', INTENT_OK.replace('## Outcomes', '## Outcomes\n### Outcome: Loose\nAnything goes.\n')));
  const { violations } = guard({ base, head });
  expect(names(violations, 'ivk/intents/invoices'), violations.join('\n')).toBe(true);
});

/** A project with `invoices` in the context `billing` and an approved, verified change `c2` that alters its intent and spec without moving it. */
function living(): string {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices'),
    ...change('c2', '', {
      'intents/invoices/delta.md': '# Delta: invoices\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n',
      'specs/invoices/spec.md': SPEC_OK.replace('# Spec: cap', '# Spec: invoices').replace('It SHALL work.', 'It SHALL work, always.'),
    }),
  });
  makeVerified(root, 'c2');
  return root;
}

test('the guard reports a flat copy of a capability that lives in a context', () => {
  const base = living();
  const head = copy(base);
  const r = runArchive({ cwd: head, change: 'c2', runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  write(head, flat('invoices', 'low'));
  const { violations } = guard({ base, head });
  expect(names(violations, 'ivk/intents/invoices'), violations.join('\n')).toBe(true);
});

test('the guard reports a copy in a second context in an archiving pull request', () => {
  const placed = ready();
  const placedHead = copy(placed);
  archive(placedHead);
  write(placedHead, inContext('aaa', 'invoices', 'low'));

  const lives = living();
  const livesHead = copy(lives);
  expect(runArchive({ cwd: livesHead, change: 'c2', runner: passingRunner }).exitCode).toBe(0);
  write(livesHead, inContext('aaa', 'invoices', 'low'));

  for (const [what, base, head] of [['placed', placed, placedHead], ['lives', lives, livesHead]] as const) {
    const { violations } = guard({ base, head });
    expect(names(violations, 'ivk/contexts/aaa/intents/invoices'), `${what}: ${violations.join('\n')}`).toBe(true);
  }
});

test('the guard reports a contexts folder in another case without one on the base', () => {
  const base = project({ ...flat('old') });
  const head = copy(base);
  write(head, { 'ivk/Contexts/billing/context.md': contextFile('billing'), ...capabilityIn('ivk/Contexts/billing/intents', 'newcap') });
  const { violations } = guard({ base, head });
  expect(names(violations, 'ivk/Contexts/billing'), violations.join('\n')).toBe(true);
});

test('the guard reports an intents folder in another case without either on the base', () => {
  const base = project({});
  const head = copy(base);
  write(head, capabilityIn('ivk/Intents', 'newcap'));
  const { violations } = guard({ base, head });
  expect(names(violations, 'ivk/Intents/newcap'), violations.join('\n')).toBe(true);
});

/** The canonical files of a capability under any folder, written as given. */
const capabilityIn = (folder: string, capability: string) => ({
  [`${folder}/${capability}/intent.md`]: INTENT_OK,
  [`${folder}/${capability}/spec.md`]: SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`),
  [`${folder}/${capability}/capability.yaml`]: 'risk: standard\n',
});
