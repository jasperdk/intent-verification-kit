import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../src/guard/guard.js';
import { SETTINGS } from '../adapters/claude-code/index.mjs';
import { installHooks, WORKFLOW } from '../src/hooks/installed.js';
import { runArchive } from '../src/commands/archive.js';
import { runBlock } from '../src/commands/block.js';
import { runLoop } from '../src/commands/loop.js';
import { runVerify } from '../src/commands/verify.js';
import { approveIntentAs, cli } from './helpers/cli.js';
import { earlierFiles, flow2Files, INTENT_OK, project, SPEC_OK, write, SPEC_UNCHECKED } from './helpers/project.js';
import { decideAs, makeVerified, passingRunner } from './helpers/workflow.js';
import { approveAndVerify, changeFiles, commitAll, mainRepo, queue } from './archive-after-merge/fixture.js';

const ID = 'demo';
const DIR = `ivk/changes/${ID}`;

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

function run(base: string, head: string, allowOwnerStep = false): string[] {
  return guard({ base, head, allowOwnerStep }).violations;
}

function approvedProject(): string {
  const head = project(flow2Files(ID));
  approveIntentAs(head, ID);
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
  write(head, flow2Files(ID));
  expect(run(base, head)).toEqual([]);
  const later = baseOf(head);
  write(head, { [`${DIR}/design.md`]: '# Design\nbetter\n' });
  expect(run(later, head)).toEqual([]);
});

test('recording an approval is refused', () => {
  const head = project(flow2Files(ID));
  const base = baseOf(head);
  approveIntentAs(head, ID);
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`${DIR}/change.yaml: approvals changed`);
});

test('an approval written into a change of the earlier workflow is refused', () => {
  const files = earlierFiles(ID);
  const yaml = `${DIR}/change.yaml`;
  const head = project({ ...files, [yaml]: files[yaml].replace(/approvals:[\s\S]*/, '') });
  const base = baseOf(head);
  write(head, { [yaml]: files[yaml] });
  expect(run(base, head).join('\n')).toContain(`${yaml}: approvals changed`);
  const reviewed = baseOf(head);
  write(head, { [yaml]: `${files[yaml]}reviews:\n  - seq: 4\n    n: 1\n    decision: accept\n` });
  expect(run(reviewed, head).join('\n')).toContain(`${yaml}: reviews changed`);
});

test('a new change that arrives already approved is refused', () => {
  const head = project();
  const base = baseOf(head);
  write(head, flow2Files(ID));
  approveIntentAs(head, ID);
  expect(run(base, head).join('\n')).toContain('approvals changed');
});

test('the owner-step label turns violations into notices', () => {
  const head = project(flow2Files(ID));
  const base = baseOf(head);
  approveIntentAs(head, ID);
  const result = guard({ base, head, allowOwnerStep: true });
  expect(result.violations).toEqual([]);
  expect(result.notices).toHaveLength(1);
});

test('a real archive passes', () => {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  expect(run(base, head)).toEqual([]);
}, 30_000);

test('hand edits to the ledger, canonical intents and the archive are refused', () => {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  const base = baseOf(head);

  const ledger = join(head, 'ivk/ledger.jsonl');
  writeFileSync(ledger, `${readFileSync(ledger, 'utf8')}{"v":2,"id":"made-up"}\n`);
  const intent = join(head, 'ivk/intents/cap/intent.md');
  writeFileSync(intent, `${readFileSync(intent, 'utf8')}\nedited\n`);
  write(head, { 'ivk/intents/other/intent.md': '# T\n' });
  const archived = cli(head, ['status', ID]).stdout; // archived on <date>
  expect(archived).toContain('archived');
  const date = /\d{4}-\d{2}-\d{2}/.exec(archived)![0];
  rmSync(join(head, `ivk/changes/archive/${date}-${ID}/design.md`));

  const text = run(base, head).join('\n');
  expect(text).toContain('ivk/ledger.jsonl: line for "made-up"');
  expect(text).toContain('ivk/intents/cap/intent.md: changed outside an archive');
  expect(text).toContain('ivk/intents/other/intent.md: changed outside an archive');
  expect(text).toContain(`ivk/changes/archive/${date}-${ID}/design.md: changed outside an archive`);
}, 30_000);

test('rewriting earlier ledger lines is refused even alongside an archive', () => {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  write(head, { 'ivk/ledger.jsonl': '{"v":2,"id":"older"}\n' });
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  const ledger = join(head, 'ivk/ledger.jsonl');
  writeFileSync(ledger, readFileSync(ledger, 'utf8').replace('"older"', '"renamed"'));
  expect(run(base, head).join('\n')).toContain('ivk/ledger.jsonl: earlier lines were changed');
}, 30_000);

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** At high risk constraint A is left unchecked, so a review is asked. */
function approvedFlow2(risk = 'standard'): string {
  const head = project(
    flow2Files(ID, risk === 'high' ? { risk, intent: HIGH_INTENT, spec: SPEC_UNCHECKED } : { risk, intent: INTENT_OK }),
  );
  approveIntentAs(head, ID);
  return head;
}

function append(root: string, path: string, text: string): void {
  const file = join(root, path);
  writeFileSync(file, `${readFileSync(file, 'utf8')}${text}`);
}

/** A project in which the flow 2 change `demo` was archived, with checks that pass. */
function archivedFlow2(): string {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  return head;
}

test.each(['specs/cap/spec.md', 'design.md', 'tasks.md'])(
  'editing %s of an approved flow 2 change passes',
  (file) => {
    const head = approvedFlow2();
    // The fixture has no tasks.md: a flow 2 change does not need one.
    write(head, { [`${DIR}/tasks.md`]: '# Tasks\n1. do it\n' });
    const base = baseOf(head);
    append(head, `${DIR}/${file}`, file.endsWith('spec.md') ? '\n' : '\nedited\n');
    expect(run(base, head)).toEqual([]);
  },
);

test('writing a spec for an approved flow 2 change passes', () => {
  const head = project(flow2Files(ID, { spec: null }));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  write(head, { [`${DIR}/specs/cap/spec.md`]: SPEC_OK });
  expect(run(base, head)).toEqual([]);
});

test('editing the intent of an approved flow 2 change closes the intent gate and is refused', () => {
  const head = approvedFlow2();
  const base = baseOf(head);
  append(head, `${DIR}/intents/cap/intent.md`, '\nedited\n');
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`${ID}: the "intent" gate was open and is now closed`);
});

test('removing flow: 2 from an approved change is refused', () => {
  const head = approvedFlow2();
  const base = baseOf(head);
  const file = join(head, DIR, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace('flow: 2\n', ''));
  expect(run(base, head).join('\n')).toContain(`${ID}: the "intent" gate was open and is now closed`);
});

test('recording the intent approval of a flow 2 change is refused', () => {
  const head = project(flow2Files(ID));
  const base = baseOf(head);
  approveIntentAs(head, ID);
  expect(run(base, head).join('\n')).toContain(`${DIR}/change.yaml: approvals changed`);
});

test('recording an acceptance on a flow 2 change is refused', () => {
  const head = approvedFlow2('high');
  expect(runVerify({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  const base = baseOf(head);
  decideAs(head, ID, 'accept-with-gaps');
  const violations = run(base, head);
  const text = violations.join('\n');
  expect(text).toContain(`${DIR}/change.yaml: reviews changed`);
  expect(text).toContain(`${DIR}/reviews/01/verify.yaml: acceptance records are written only by "ivk accept"`);
  expect(text).not.toContain('gate was open');
});

test('a real archive of a flow 2 change passes', () => {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  expect(read(head, 'ivk/intents/cap/spec.md')).toBe(SPEC_OK);
  expect(run(base, head)).toEqual([]);
});

test('hand edits to a canonical spec are refused', () => {
  const head = archivedFlow2();
  const base = baseOf(head);
  append(head, 'ivk/intents/cap/spec.md', '\nedited\n');
  write(head, { 'ivk/intents/other/spec.md': SPEC_OK });
  const text = run(base, head).join('\n');
  expect(text).toContain('ivk/intents/cap/spec.md: changed outside an archive');
  expect(text).toContain('ivk/intents/other/spec.md: changed outside an archive');
});

test('a verdict line is refused, and allowed as a notice with the owner-step label', () => {
  const head = archivedFlow2();
  const base = baseOf(head);
  append(
    head,
    'ivk/ledger.jsonl',
    `${JSON.stringify({ v: 3, type: 'verdict', id: ID, date: '2026-12-04', verdict: 'met', note: '' })}\n`,
  );
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`ivk/ledger.jsonl: a verdict on "${ID}" was added`);
  const owner = guard({ base, head, allowOwnerStep: true });
  expect(owner.violations).toEqual([]);
  expect(owner.notices).toEqual(violations);
});

test('a verdict line is refused even alongside the archive of the same change', () => {
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  append(
    head,
    'ivk/ledger.jsonl',
    `${JSON.stringify({ v: 3, type: 'verdict', id: ID, date: '2026-12-04', verdict: 'met', note: '' })}\n`,
  );
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain(`a verdict on "${ID}" was added`);
});

function read(root: string, path: string): string {
  return readFileSync(join(root, path), 'utf8');
}

const LOOP = `${DIR}/loop.yaml`;
const T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);

/** An approved flow 2 change whose loop was asked twice and blocked once. */
function loopedProject(): string {
  const head = project(flow2Files(ID));
  approveIntentAs(head, ID, 'test:reviewer', T(0));
  expect(runLoop({ cwd: head, change: ID, now: T(1) }).exitCode).toBe(1);
  expect(runLoop({ cwd: head, change: ID, now: T(2) }).exitCode).toBe(1);
  expect(runBlock({ cwd: head, change: ID, reason: 'A and B conflict', now: T(3) }).exitCode).toBe(0);
  return head;
}

test('removing or altering a loop event is a finding', () => {
  const edits: Array<[string, (text: string) => string]> = [
    ['a round removed', (text) => text.replace(/ {2}- n: 2\n(?: {4}.*\n)+/, '')],
    ['a block reworded', (text) => text.replace('A and B conflict', 'nothing much')],
    ['a round turned into a lift', (text) => text.replace('type: round', 'type: lift')],
    ['every event removed', () => 'events: []\n'],
    ['a file that no longer reads', () => 'events: [\n'],
    ['events put in another order', (text) => text.replace('n: 1', 'n: 9')],
  ];
  for (const [name, edit] of edits) {
    const head = loopedProject();
    const base = baseOf(head);
    const before = read(head, LOOP);
    const after = edit(before);
    expect(after, name).not.toBe(before);
    writeFileSync(join(head, LOOP), after);
    const violations = run(base, head);
    expect(violations, name).toHaveLength(1);
    expect(violations[0]).toContain(`${LOOP}: `);
    expect(violations[0]).toContain('ivk loop');
  }

  // Deleting the file removes every event.
  const head = loopedProject();
  const base = baseOf(head);
  rmSync(join(head, LOOP));
  expect(run(base, head)).toEqual([expect.stringContaining(`${LOOP}: `)]);
  // No owner step changes a loop record: the owner-step label does not cover it.
  expect(guard({ base, head, allowOwnerStep: true })).toMatchObject({ violations: [expect.stringContaining(LOOP)], notices: [] });
  // Seven projects, each compared through the built binary.
}, 60_000);

test('appending loop events is not a finding', () => {
  const head = loopedProject();
  const base = baseOf(head);
  expect(runBlock({ cwd: head, change: ID, lift: true, now: T(4) }).exitCode).toBe(0);
  expect(runLoop({ cwd: head, change: ID, now: T(5) }).exitCode).toBe(1);
  expect(run(base, head)).toEqual([]);

  // The first events of a change, and a change opened in the pull request with its loop.
  const fresh = project(flow2Files(ID));
  approveIntentAs(fresh, ID, 'test:reviewer', T(0));
  const freshBase = baseOf(fresh);
  expect(runLoop({ cwd: fresh, change: ID, now: T(1) }).exitCode).toBe(1);
  write(fresh, flow2Files('other'));
  expect(runLoop({ cwd: fresh, change: 'other', now: T(1) }).exitCode).toBe(0);
  expect(run(freshBase, fresh)).toEqual([]);
});

test('an archived loop.yaml is not a finding', () => {
  const head = loopedProject();
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  expect(run(base, head)).toEqual([]);
  // Once archived it is in the archive, where every hand edit is a finding already.
  const later = baseOf(head);
  const archived = cli(head, ['status', ID]).stdout.match(/archived on (\S+)/)?.[1];
  const file = `ivk/changes/archive/${archived}-${ID}/loop.yaml`;
  writeFileSync(join(head, file), read(head, file).replace('A and B conflict', 'nothing much'));
  expect(run(later, head)).toEqual([expect.stringContaining('changed outside an archive')]);
}, 30_000);

// The archive job's refusal record (refused-record-bound).

const REFUSED = `${DIR}/refused.yaml`;
const RECORD = 'queued_at: "abc"\nreason: "a check fails on the archive commit"\n';

/** The finding a refusal record at a path gets: it names the path and the archive job. */
const refusalFinding = (violations: string[], path: string) =>
  violations.find((v) => v.startsWith(`${path}: `) && v.includes('archive job'));

/** The archive folder of a change in a project. */
const archiveFolder = (root: string, id: string) =>
  `ivk/changes/archive/${readdirSync(join(root, 'ivk/changes/archive')).find((name) => name.endsWith(`-${id}`))}`;

test('a pull request that alters or removes refused.yaml is a finding the label does not cover', () => {
  // An approved change and a change without an approval, each with a record on the base.
  for (const approved of [true, false]) {
    for (const edit of ['alter', 'remove'] as const) {
      const head = project({ ...flow2Files(ID), [REFUSED]: RECORD });
      if (approved) approveIntentAs(head, ID);
      const base = baseOf(head);
      if (edit === 'alter') writeFileSync(join(head, REFUSED), RECORD.replace('a check fails', 'nothing'));
      else rmSync(join(head, REFUSED));
      for (const allowOwnerStep of [false, true]) {
        const result = guard({ base, head, allowOwnerStep });
        const name = `${edit}, approved ${approved}, label ${allowOwnerStep}`;
        expect(result.violations, name).toHaveLength(1);
        expect(refusalFinding(result.violations, REFUSED), name).toBeDefined();
        expect(result.notices, name).toEqual([]);
      }
    }
  }
  // Dropping a change folder as a whole is judged as before: the record gets no finding of its own.
  const head = project({ ...flow2Files(ID), ...flow2Files('other'), 'ivk/changes/other/refused.yaml': RECORD });
  const base = baseOf(head);
  rmSync(join(head, 'ivk/changes/other'), { recursive: true });
  expect(run(base, head)).toEqual([]);
});

test('a pull request that alters or removes refused.yaml is a finding the label does not cover: a queued change', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  queue(repo.dir, 'a');
  commitAll(repo.dir, 'queued');
  write(repo.dir, { 'ivk/changes/a/refused.yaml': RECORD });
  commitAll(repo.dir, 'archive: refused a');
  const base = baseOf(repo.dir);
  rmSync(join(repo.dir, 'ivk/changes/a/refused.yaml'));
  expect(refusalFinding(run(base, repo.dir), 'ivk/changes/a/refused.yaml')).toBeDefined();
}, 60_000);

test('a pull request that alters or removes refused.yaml is a finding the label does not cover: a change folder behind a link', () => {
  for (const edit of ['alter', 'remove'] as const) {
    const head = project({ ...flow2Files(ID), [REFUSED]: RECORD });
    approveIntentAs(head, ID);
    const base = baseOf(head);
    // The change folder moves elsewhere and a link takes its place: the CLI reads the change through it.
    mkdirSync(join(head, 'elsewhere'));
    renameSync(join(head, DIR), join(head, 'elsewhere', ID));
    const moved = join(head, 'elsewhere', ID, 'refused.yaml');
    if (edit === 'alter') writeFileSync(moved, RECORD.replace('a check fails', 'nothing'));
    else rmSync(moved);
    symlinkSync(join('..', '..', 'elsewhere', ID), join(head, DIR));
    for (const allowOwnerStep of [false, true]) {
      const { violations } = guard({ base, head, allowOwnerStep });
      expect(refusalFinding(violations, REFUSED), `${edit}, label ${allowOwnerStep}: ${violations.join('\n')}`).toBeDefined();
    }
  }
});

/** A base copy that keeps each link as written, so that it leads where it leads in the head's tree. */
function linkedBaseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(head, base, { recursive: true, verbatimSymlinks: true });
  return base;
}

/** A project whose change folder is a link to a folder outside ivk/changes, with or without a record. */
function linkedChange(record: boolean): string {
  const head = project({ ...flow2Files(ID), ...(record ? { [REFUSED]: RECORD } : {}) });
  approveIntentAs(head, ID);
  mkdirSync(join(head, 'elsewhere'));
  renameSync(join(head, DIR), join(head, 'elsewhere', ID));
  symlinkSync(join('..', '..', 'elsewhere', ID), join(head, DIR));
  return head;
}

test('a pull request that alters or removes refused.yaml is a finding the label does not cover: behind a link the base holds', () => {
  for (const edit of ['alter', 'remove'] as const) {
    const head = linkedChange(true);
    const base = linkedBaseOf(head);
    expect(run(base, head)).toEqual([]);
    const behind = join(head, 'elsewhere', ID, 'refused.yaml');
    if (edit === 'alter') writeFileSync(behind, RECORD.replace('a check fails', 'nothing'));
    else rmSync(behind);
    for (const allowOwnerStep of [false, true]) {
      const { violations } = guard({ base, head, allowOwnerStep });
      expect(refusalFinding(violations, REFUSED), `${edit}, label ${allowOwnerStep}: ${violations.join('\n')}`).toBeDefined();
    }
  }
});

test('a pull request that adds refused.yaml is a finding: a change folder behind a link', () => {
  // The pull request puts the link in place with a record behind it.
  const head = project(flow2Files(ID));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  mkdirSync(join(head, 'elsewhere'));
  renameSync(join(head, DIR), join(head, 'elsewhere', ID));
  writeFileSync(join(head, 'elsewhere', ID, 'refused.yaml'), RECORD);
  symlinkSync(join('..', '..', 'elsewhere', ID), join(head, DIR));
  expect(refusalFinding(guard({ base, head, allowOwnerStep: true }).violations, REFUSED)).toBeDefined();
  // The base holds the link already, and the pull request adds the record behind it.
  const linked = linkedChange(false);
  const linkedBase = linkedBaseOf(linked);
  writeFileSync(join(linked, 'elsewhere', ID, 'refused.yaml'), RECORD);
  expect(refusalFinding(run(linkedBase, linked), REFUSED)).toBeDefined();
});

/** Each way a pull request edits a record in place: from a base with a record or without one. */
const inPlace: Array<[string, boolean, (path: string) => void]> = [
  ['add', false, (path) => writeFileSync(path, RECORD)],
  ['alter', true, (path) => writeFileSync(path, RECORD.replace('a check fails', 'nothing'))],
  ['remove', true, (path) => rmSync(path)],
];

test('a pull request that alters or removes refused.yaml is a finding the label does not cover: with an alias of the change folder elsewhere', () => {
  // A link to the change folder in another change's folder or a new one, under names that are read before
  // and after the change's own: the order a disk lists them in decides nothing.
  for (const [edit, onBase, apply] of inPlace) {
    for (const approved of [true, false]) {
      for (const alias of ['aaa/specs/x', '0/x', 'zzz/x', 'demo-2/x']) {
        const head = project({ ...flow2Files(ID), ...flow2Files('aaa'), ...(onBase ? { [REFUSED]: RECORD } : {}) });
        if (approved) approveIntentAs(head, ID);
        const base = baseOf(head);
        apply(join(head, REFUSED));
        const at = join(head, 'ivk/changes', alias);
        mkdirSync(join(at, '..'), { recursive: true });
        symlinkSync(join(...alias.split('/').slice(1).map(() => '..'), ID), at);
        for (const allowOwnerStep of [false, true]) {
          const { violations } = guard({ base, head, allowOwnerStep });
          const name = `${edit}, approved ${approved}, alias ${alias}, label ${allowOwnerStep}`;
          expect(refusalFinding(violations, REFUSED), `${name}: ${violations.join('\n')}`).toBeDefined();
        }
      }
    }
  }
});

test('a pull request that adds refused.yaml is a finding', () => {
  // To a change with no record on the base, approved or not.
  for (const approved of [true, false]) {
    const head = project(flow2Files(ID));
    if (approved) approveIntentAs(head, ID);
    const base = baseOf(head);
    write(head, { [REFUSED]: RECORD });
    const violations = run(base, head);
    expect(violations, `approved ${approved}`).toHaveLength(1);
    expect(refusalFinding(violations, REFUSED)).toBeDefined();
    expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual(violations);
  }
  // To a change folder the pull request adds.
  const head = project();
  const base = baseOf(head);
  write(head, { ...flow2Files(ID), [REFUSED]: RECORD });
  expect(refusalFinding(run(base, head), REFUSED)).toBeDefined();
});

test('refused.yaml under a look-alike name is a finding', () => {
  // Other letter case, and another Unicode spelling that folds to the same name.
  for (const name of ['Refused.yaml', 'REFUSED.YAML', 'refu\u017Fed.yaml']) {
    const path = `${DIR}/${name}`;
    const head = project(flow2Files(ID));
    const base = baseOf(head);
    write(head, { [path]: RECORD });
    expect(refusalFinding(guard({ base, head, allowOwnerStep: true }).violations, path), name).toBeDefined();
    // One the base already holds is the record too: altering it is a finding.
    const later = baseOf(head);
    writeFileSync(join(head, path), RECORD.replace('a check fails', 'nothing'));
    expect(refusalFinding(run(later, head), path), name).toBeDefined();
  }
});

test('refused.yaml moved unchanged by archive passes', () => {
  const head = project({ ...flow2Files(ID), [REFUSED]: RECORD });
  makeVerified(head, ID);
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  expect(readFileSync(join(head, archiveFolder(head, ID), 'refused.yaml'), 'utf8')).toBe(RECORD);
  expect(run(base, head)).toEqual([]);
}, 30_000);

test('refused.yaml left by a re-queue passes', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  queue(repo.dir, 'a');
  commitAll(repo.dir, 'queued');
  write(repo.dir, { 'ivk/changes/a/refused.yaml': RECORD });
  commitAll(repo.dir, 'archive: refused a');
  const base = baseOf(repo.dir);
  commitAll(repo.dir, 'a correction');
  const before = readFileSync(join(repo.dir, 'ivk/changes/a/queued.yaml'), 'utf8');
  queue(repo.dir, 'a');
  expect(readFileSync(join(repo.dir, 'ivk/changes/a/queued.yaml'), 'utf8')).not.toBe(before);
  expect(run(base, repo.dir)).toEqual([]);
}, 60_000);

test('an archive that alters or adds refused.yaml is a finding', () => {
  const edits: Array<[string, string | null, (path: string) => void]> = [
    ['altered', RECORD, (path) => writeFileSync(path, RECORD.replace('a check fails', 'nothing'))],
    ['dropped', RECORD, (path) => rmSync(path)],
    ['added', null, (path) => writeFileSync(path, RECORD)],
  ];
  for (const [name, onBase, edit] of edits) {
    const head = project({ ...flow2Files(ID), ...(onBase === null ? {} : { [REFUSED]: onBase }) });
    makeVerified(head, ID);
    const base = baseOf(head);
    expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
    const path = `${archiveFolder(head, ID)}/refused.yaml`;
    edit(join(head, path));
    for (const allowOwnerStep of [false, true]) {
      const { violations } = guard({ base, head, allowOwnerStep });
      expect(violations, name).toHaveLength(1);
      expect(refusalFinding(violations, path), name).toBeDefined();
    }
  }
  // A look-alike name in the archive folder counts too.
  const head = project(flow2Files(ID));
  makeVerified(head, ID);
  const base = baseOf(head);
  expect(runArchive({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
  const path = `${archiveFolder(head, ID)}/Refused.yaml`;
  write(head, { [path]: RECORD });
  expect(refusalFinding(run(base, head), path)).toBeDefined();
}, 90_000);

// E. The hooks themselves (process-hooks).

test('hook: removing the Stop entry or editing the workflow is a finding; installing them is not', () => {
  const bare = project();
  const base = baseOf(bare);
  installHooks(bare, {});
  expect(run(base, bare)).toEqual([]);

  const head = project();
  installHooks(head, {});
  const installed = baseOf(head);
  const settings = JSON.parse(readFileSync(join(head, SETTINGS), 'utf8'));
  delete settings.hooks.Stop;
  writeFileSync(join(head, SETTINGS), JSON.stringify(settings, null, 2));
  writeFileSync(join(head, WORKFLOW), readFileSync(join(head, WORKFLOW), 'utf8').replace('npm ci', 'npm install'));
  const found = run(installed, head);
  expect(found).toHaveLength(2);
  expect(found.join('\n')).toContain('claude-code stop');
  expect(found.join('\n')).toContain('ci guard workflow');
}, 30_000);

test('hook: turning hooks off is a finding, also with the owner-step label', () => {
  const head = project();
  installHooks(head, {});
  const base = baseOf(head);
  write(head, { '.claude/settings.local.json': '{"disableAllHooks": true}' });
  expect(run(base, head).join('\n')).toMatch(/claude-code pre-tool-use/);
  expect(guard({ base, head, allowOwnerStep: true }).violations.join('\n')).toMatch(/claude-code pre-tool-use/);
}, 30_000);

test('hook: a branch that changes only the guard workflow\'s command is a finding', () => {
  const head = project();
  installHooks(head, {});
  const base = baseOf(head);
  writeFileSync(join(head, WORKFLOW), readFileSync(join(head, WORKFLOW), 'utf8').replace('npx --no-install ivk guard', 'echo guard'));
  expect(run(base, head).join('\n')).toContain('ci guard workflow');
}, 30_000);

// approve-by-review: the route setting and the review-approval job are the owner's.
const ROUTE_ON = 'version: 1\ndefault_risk: standard\napprove_by_review: true\nowners: [the-owner]\n';
const ROUTE_OFF = 'version: 1\ndefault_risk: standard\nowners: [the-owner]\n';

test('turning the review route on is an owner step', () => {
  const head = project({}, ROUTE_OFF);
  const base = baseOf(head);
  write(head, { 'ivk/config.yaml': ROUTE_ON });
  const without = guard({ base, head });
  const finding = without.violations.find((v) => v.includes('approve_by_review'));
  expect(finding, without.violations.join('\n')).toBeDefined();
  expect(finding).toMatch(/false -> true/);
  expect(finding).toContain('owner-step');
  const labelled = guard({ base, head, allowOwnerStep: true });
  expect(labelled.violations.filter((v) => v.includes('approve_by_review'))).toEqual([]);
  expect(labelled.notices.some((n) => n.includes('approve_by_review'))).toBe(true);
  // The same value written another way is no change.
  const same = baseOf(head);
  write(head, { 'ivk/config.yaml': ROUTE_ON.replace('approve_by_review: true', 'approve_by_review: True') });
  expect(guard({ base: same, head }).violations.filter((v) => v.includes('approve_by_review'))).toEqual([]);
});

test('a pull request that changes the review-approval workflow or its script fails', () => {
  const files = { '.github/workflows/review-approval.yml': 'name: Approve by review\n', 'scripts/review-approval.mjs': '// the job\n' };
  for (const path of Object.keys(files)) {
    const head = project(files);
    const base = baseOf(head);
    write(head, { [path]: `${files[path as keyof typeof files]}// changed\n` });
    const changed = guard({ base, head, allowOwnerStep: true }).violations;
    expect(changed.some((v) => v.startsWith(`${path}: the review-approval job was changed`)), changed.join('\n')).toBe(true);
    const gone = baseOf(head);
    rmSync(join(head, path));
    const removed = guard({ base: gone, head, allowOwnerStep: true }).violations;
    expect(removed.some((v) => v.startsWith(`${path}: the review-approval job was removed`)), removed.join('\n')).toBe(true);
  }
});

test('an added approval is still a finding with the review route on', () => {
  const head = project(flow2Files(ID), ROUTE_ON);
  const base = baseOf(head);
  approveIntentAs(head, ID);
  const violations = run(base, head);
  expect(violations.some((v) => v.includes(`${DIR}/change.yaml: approvals changed`)), violations.join('\n')).toBe(true);
});

// override-with-spec-edits: an owner's override may share its pull request with the change's companion files.
const INTENT_TWO = `${INTENT_OK}`.replace('## Constraints', '### Outcome: P\nSomething else is true.\n## Constraints');
const SPEC_TWO = SPEC_OK.replace(
  '## Constraint Checks',
  '### Criterion: D\nServes: P\nIt SHALL hold.\n#### Scenario: T\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-t`\n## Constraint Checks',
);
const INTENT_FILE = `${DIR}/intents/cap/intent.md`;
const SPEC_FILE = `${DIR}/specs/cap/spec.md`;

/** An approved change whose spec has a criterion serving outcome P; the base, and the head with the override removing P. */
function overrideWithSpec(): { base: string; head: string } {
  const head = project(flow2Files(ID, { intent: INTENT_TWO, spec: SPEC_TWO }));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  write(head, { [INTENT_FILE]: INTENT_OK, [SPEC_FILE]: SPEC_OK });
  return { base, head };
}

const closedGate = expect.stringContaining(`${ID}: the "intent" gate was open and is now closed`);

test('an override with a spec edit beside it is an owner step', () => {
  const { base, head } = overrideWithSpec();
  expect(cli(head, ['validate']).exitCode).toBe(0);
  const owner = guard({ base, head, allowOwnerStep: true });
  expect(owner.violations).toEqual([]);
  expect(owner.notices).toEqual([closedGate]);
  // A design and a task list are companions too.
  write(head, { [`${DIR}/design.md`]: '# Design\nnew\n', [`${DIR}/tasks.md`]: '# Tasks\n1. do it\n' });
  expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual([]);
  // Without the label the closed gate fails as today.
  expect(run(base, head)).toEqual([closedGate]);
});

test('two approved files beside a spec edit are no owner step', () => {
  const { base, head } = overrideWithSpec();
  const yaml = `${DIR}/change.yaml`;
  write(head, { [yaml]: readFileSync(join(head, yaml), 'utf8').replace('implementer: agent:test', 'implementer: agent:other') });
  expect(run(base, head, true)).toEqual([closedGate]);
});

test('a companion edit that closes the gate on its own is no owner step', () => {
  // A spec for another capability changes the capabilities the change touches, and so what its risk is read from.
  const { base, head } = overrideWithSpec();
  write(head, { [`${DIR}/specs/other/spec.md`]: SPEC_OK.replace('# Spec: cap', '# Spec: other') });
  expect(run(base, head, true)).toEqual([closedGate]);
  // A spec moved to another capability too.
  const second = overrideWithSpec();
  rmSync(join(second.head, `${DIR}/specs/cap`), { recursive: true });
  write(second.head, { [`${DIR}/specs/other/spec.md`]: SPEC_OK.replace('# Spec: cap', '# Spec: other') });
  expect(run(second.base, second.head, true)).toEqual([closedGate]);
});

test('a file beyond the companions beside an override is no owner step', () => {
  const { base, head } = overrideWithSpec();
  write(head, { [`${DIR}/progress.md`]: '- 1. do it\n' });
  expect(run(base, head, true)).toEqual([closedGate]);
});

// approve-several: the pull request of one approve run over several changes is judged
// change by change, as the single approvals are.
test('approve several: approvals of several changes are judged as the single approvals', () => {
  const several = () => {
    const head = project({ ...flow2Files('one'), ...flow2Files('two'), 'ivk/intents/kept/intent.md': INTENT_OK });
    const base = baseOf(head);
    approveIntentAs(head, 'one');
    approveIntentAs(head, 'two');
    return { head, base };
  };
  // With the owner's label: a notice per approval, no finding.
  const labelled = several();
  const withLabel = guard({ base: labelled.base, head: labelled.head, allowOwnerStep: true });
  expect(withLabel.violations).toEqual([]);
  expect(withLabel.notices).toHaveLength(2);
  expect(withLabel.notices.join('\n')).toContain('ivk/changes/one/change.yaml');
  expect(withLabel.notices.join('\n')).toContain('ivk/changes/two/change.yaml');

  // Without it: a finding per approval.
  const plain = guard({ base: labelled.base, head: labelled.head, allowOwnerStep: false });
  expect(plain.violations).toHaveLength(2);
  for (const id of ['one', 'two']) {
    expect(plain.violations.filter((v) => v.includes(`ivk/changes/${id}/change.yaml`) && v.includes('approvals changed'))).toHaveLength(1);
  }

  // With the label and an edit to a canonical intent: it fails on that edit, as the same edit beside one approval fails.
  const edited = several();
  write(edited.head, { 'ivk/intents/kept/intent.md': `${INTENT_OK}\nedited\n` });
  const both = guard({ base: edited.base, head: edited.head, allowOwnerStep: true });
  expect(both.notices).toHaveLength(2);

  const single = project({ ...flow2Files('one'), ...flow2Files('two'), 'ivk/intents/kept/intent.md': INTENT_OK });
  const singleBase = baseOf(single);
  approveIntentAs(single, 'one');
  write(single, { 'ivk/intents/kept/intent.md': `${INTENT_OK}\nedited\n` });
  const alone = guard({ base: singleBase, head: single, allowOwnerStep: true });
  expect(alone.notices).toHaveLength(1);
  expect(alone.violations.join('\n')).toContain('ivk/intents/kept/intent.md: changed outside an archive');
  expect(both.violations).toEqual(alone.violations);
}, 30_000);
