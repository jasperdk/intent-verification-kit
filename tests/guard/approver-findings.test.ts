// The change ai-approver (#675) in the guard: who names the approvers, who writes an approver
// record, what an approver's yes covers, and the record checked against its GitHub review before
// a change is queued or archived. Base and head are folders; GitHub's answers are given by the test.
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { digestAtCommit } from '../../src/guard/approver.js';
import { guard, type GuardOptions } from '../../src/guard/guard.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../src/temp.js';
import { changeFiles, commitAll, git, reportingRunner, verifyPassing } from '../archive-after-merge/fixture.js';
import { APPROVER, APPROVER_ID, approverConfig, type ApproverRecord, recordOf, writeRecords } from '../helpers/approver.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { OWNER } from '../helpers/review-approval.js';

const NOW = new Date('2026-12-21T12:00:00Z');
const COMMIT = 'a'.repeat(40);
const read = (dir: string, path: string) => readFileSync(join(dir, path), 'utf8');

function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-approver-guard-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

/** The record of a change in a folder without git: the reviewed commit is a fixed one. */
const record = (dir: string, id: string, more: Partial<ApproverRecord> = {}) =>
  recordOf(dir, id, { review: { id: 501, url: 'https://github.com/example/project/pull/7#pullrequestreview-501', commit: COMMIT }, ...more });

/** What the guard is given beyond the two folders: GitHub's review of a record, and the digest at a commit. */
type Extra = Partial<GuardOptions> & Record<string, unknown>;
const run = (base: string, head: string, extra: Extra = {}) => guard({ base, head, ...extra } as GuardOptions);
const all = (r: { violations: string[] }) => r.violations.join('\n');

test("ai-approver: naming approvers is an owner's step", () => {
  const base = project(changeFiles('c1'), approverConfig({ approvers: [], risk: {} }));
  for (const names of [[APPROVER], ['another-approver[bot]', APPROVER]]) {
    const head = copyOf(base);
    write(head, { 'ivk/config.yaml': approverConfig({ approvers: names, risk: {} }) });
    const without = run(base, head);
    expect(all(without)).toMatch(/ivk\/config\.yaml: the names of the approvers changed/);
    expect(without.ownerStep).toEqual(without.violations);
    const withLabel = run(base, head, { allowOwnerStep: true });
    expect(withLabel.violations).toEqual([]);
    expect(withLabel.notices.join('\n')).toMatch(/the names of the approvers changed/);
  }
  // Removing one is the owner's too.
  const named = project(changeFiles('c1'), approverConfig({ risk: {} }));
  const removed = copyOf(named);
  write(removed, { 'ivk/config.yaml': approverConfig({ approvers: [], risk: {} }) });
  expect(all(run(named, removed))).toMatch(/the names of the approvers changed/);
  expect(run(named, removed, { allowOwnerStep: true }).violations).toEqual([]);
});

test('ai-approver: a pull request that writes an approver record fails', () => {
  // Adding one.
  const base = project(changeFiles('c1'), approverConfig());
  const adds = copyOf(base);
  writeRecords(adds, 'c1', [record(adds, 'c1')]);
  // Removing one, and changing one.
  const holds = project(changeFiles('c1'), approverConfig());
  writeRecords(holds, 'c1', [record(holds, 'c1', { answer: 'refused', reason: 'No.' })]);
  const removes = copyOf(holds);
  write(removes, { 'ivk/changes/c1/change.yaml': read(removes, 'ivk/changes/c1/change.yaml').replace(/^approver:[\s\S]*$/m, '') });
  const alters = copyOf(holds);
  writeRecords(alters, 'c1', [record(alters, 'c1')]);
  for (const [name, from, to] of [
    ['adds', base, adds],
    ['removes', holds, removes],
    ['alters', holds, alters],
  ] as const) {
    for (const allowOwnerStep of [false, true]) {
      const r = run(from, to, { allowOwnerStep });
      expect(all(r), `${name} ${allowOwnerStep}`).toMatch(/ivk\/changes\/c1\/change\.yaml: an approver record was (added|removed|changed)/);
    }
  }
});

test('ai-approver: queuing or archiving on a record the base does not hold fails', () => {
  /** A base whose change `c1` the approver approved, and a head that verified and queued it. */
  const queued = (onBase: (dir: string) => void = () => undefined) => {
    const base = project(changeFiles('c1'), approverConfig());
    writeRecords(base, 'c1', [record(base, 'c1')]);
    const head = copyOf(base);
    onBase(base);
    verifyPassing(head, 'c1');
    // The queue record names the commit it was made at: a queue needs git.
    git(head, 'init', '-q', '-b', 'main');
    commitAll(head, 'start');
    const queuing = runArchive({ cwd: head, change: 'c1', queue: true, now: NOW, runner: reportingRunner() });
    expect(queuing.exitCode, queuing.stdout + queuing.stderr).toBe(0);
    return { base, head };
  };
  const review = { id: 501, accountId: APPROVER_ID, state: 'APPROVED', commit: COMMIT };
  const good = (over: Record<string, unknown> = {}) => ({
    askReview: () => ({ review: { ...review, ...over } }),
    digestAt: (_id: string, _step: string, _commit: string) => record(project(changeFiles('c1'), approverConfig()), 'c1').digest,
  });
  const finding = /ivk\/changes\/c1: its (intent|accept) gate rests on an approver record/;

  // Everything fits: no finding of this kind.
  const fits = queued();
  expect(all(run(fits.base, fits.head, good()))).not.toMatch(finding);

  const cases: Array<[string, () => { base: string; head: string }, Extra, RegExp]> = [
    ['the base does not hold the record', () => queued((base) => writeRecords(base, 'c1', [])), good(), /the base branch does not hold the record/],
    ['the base no longer names the login', () => queued((base) => write(base, { 'ivk/config.yaml': approverConfig({ approvers: ['another-approver[bot]'] }) })), good(), /no longer names/],
    ['GitHub shows no such review', () => queued(), { ...good(), askReview: () => ({ none: true }) }, /GitHub shows no review 501/],
    ['another account', () => queued(), good({ accountId: 4242 }), /account id 4242/],
    ['another state', () => queued(), good({ state: 'CHANGES_REQUESTED' }), /CHANGES_REQUESTED/],
    ['another commit', () => queued(), good({ commit: 'b'.repeat(40) }), /another commit/],
    ['another digest at the commit', () => queued(), { ...good(), digestAt: () => 'c'.repeat(64) }, /digest/],
    ['GitHub cannot be asked', () => queued(), { ...good(), askReview: () => ({ unknown: 'gh api failed' }) }, /could not find out/],
    ['nothing to ask with', () => queued(), {}, /could not find out/],
  ];
  for (const [name, make, extra, says] of cases) {
    const { base, head } = make();
    for (const allowOwnerStep of [false, true]) {
      const said = all(run(base, head, { ...extra, allowOwnerStep }));
      expect(said, name).toMatch(finding);
      expect(said, name).toMatch(says);
    }
  }

  // The archive itself refuses the same: the job archives nothing on such a record.
  for (const [name, extra, says] of [
    ['no such review', { ...good(), askReview: () => ({ none: true }) }, /GitHub shows no review 501/],
    ['another account', good({ accountId: 4242 }), /account id 4242/],
    ['not known', { ...good(), askReview: () => ({ unknown: 'no token' }) }, /could not find out/],
  ] as const) {
    const root = project(changeFiles('c1'), approverConfig());
    writeRecords(root, 'c1', [record(root, 'c1')]);
    const r = runArchive({ cwd: root, change: 'c1', now: NOW, runner: reportingRunner(), ...extra } as Parameters<typeof runArchive>[0]);
    expect(r.exitCode, name).toBe(1);
    expect(r.stderr, name).toMatch(/approver record/);
    expect(r.stderr, name).toMatch(says);
    expect(read(root, 'ivk/ledger.jsonl'), name).toBe('');
  }
  // With a review that fits, it archives.
  const root = project(changeFiles('c1'), approverConfig());
  writeRecords(root, 'c1', [record(root, 'c1')]);
  const archived = runArchive({ cwd: root, change: 'c1', now: NOW, runner: reportingRunner(), ...good() } as Parameters<typeof runArchive>[0]);
  expect(archived.exitCode, archived.stderr).toBe(0);
});

test("ai-approver: dropping a change with an approver record is the owner's", () => {
  const base = project({ ...changeFiles('c1'), ...changeFiles('c2') }, approverConfig());
  writeRecords(base, 'c1', [record(base, 'c1', { answer: 'refused', reason: 'No.' })]);
  const head = copyOf(base);
  rmSync(join(head, 'ivk/changes/c1'), { recursive: true });
  const without = run(base, head);
  expect(all(without)).toMatch(/ivk\/changes\/c1: an open change that holds an approver record is dropped/);
  const withLabel = run(base, head, { allowOwnerStep: true });
  expect(withLabel.violations).toEqual([]);
  expect(withLabel.notices.join('\n')).toMatch(/holds an approver record is dropped/);
  // A change without one may go.
  const other = copyOf(base);
  rmSync(join(other, 'ivk/changes/c2'), { recursive: true });
  expect(all(run(base, other))).not.toMatch(/is dropped/);
});

test('ai-approver: handing a step to the approver is a weaker policy', () => {
  const cases: Array<[string, Parameters<typeof approverConfig>[0], Parameters<typeof approverConfig>[0], RegExp]> = [
    ['a person to the approver', { risk: { standard: { intent: 'person' } } }, { risk: { standard: { intent: 'approver' } } }, /standard: intent person -> approver/],
    ['a request to the approver', { risk: { standard: { intent: 'policy', request: 'required' } } }, { risk: { standard: { intent: 'approver' } } }, /standard: intent a request -> approver/],
    ['the approver to a request', { risk: { standard: { intent: 'approver' } } }, { risk: { standard: { intent: 'policy', request: 'required' } } }, /standard: intent approver -> policy|standard: intent approver -> a request/],
    ['the acceptance', { risk: {} }, { risk: { high: { accept_by: 'approver' } } }, /high: accept_by person -> approver/],
    ['wider', { risk: { standard: { intent: 'approver' } } }, { risk: { standard: { intent: 'approver' }, high: { intent: 'approver' } } }, /high: intent person -> approver/],
  ];
  for (const [name, before, after, says] of cases) {
    const base = project(changeFiles('c1'), approverConfig(before));
    const head = copyOf(base);
    write(head, { 'ivk/config.yaml': approverConfig(after) });
    const without = run(base, head);
    expect(all(without), name).toMatch(/the risk policy is weaker/);
    expect(all(without), name).toMatch(says);
    expect(run(base, head, { allowOwnerStep: true }).violations, name).toEqual([]);
  }
  // Back to a person is no finding.
  const base = project(changeFiles('c1'), approverConfig());
  const head = copyOf(base);
  write(head, { 'ivk/config.yaml': approverConfig({ risk: { standard: { intent: 'person' } } }) });
  expect(all(run(base, head))).not.toMatch(/the risk policy is weaker/);
});

/** The finding of this change for a protected path, whatever other rule also speaks of the path. */
const NEEDS_PERSON = /while a step is handed to the approver, .* needs a change whose intent a person approved/;
const PROTECTED: Array<[string, string]> = [
  ['the guard workflow', '.github/workflows/ivk-guard.yml'],
  ['the config', 'ivk/config.yaml'],
  ['the Claude Code settings', '.claude/settings.json'],
  ['a zone', 'src/a.ts'],
  ['the review-recording workflow', '.github/workflows/review-approval.yml'],
  ['the review-recording script', 'scripts/review-approval.mjs'],
  // The tool does not know a project's review check: the project names it as a zone, as this repository does.
  ['the review check, a zone', 'scripts/review-check.mjs'],
  ['the dependency entry', 'package.json'],
  ['the agent instruction file', 'AGENTS.md'],
];

/** A base that hands `standard` intents to the approver, with one change the approver opened and one a person approved. */
function handed(): string {
  const start = Object.fromEntries(PROTECTED.filter(([, path]) => path !== 'ivk/config.yaml').map(([, path]) => [path, path.endsWith('.json') ? '{}\n' : '# as on the base\n']));
  const base = project({ ...changeFiles('by-approver'), ...changeFiles('by-person', { risk: 'high' }), ...start }, approverConfig({ extra: 'force_high:\n  - "src/**"\n  - "scripts/review-check.mjs"\n' }));
  writeRecords(base, 'by-approver', [record(base, 'by-approver')]);
  approveIntentAs(base, 'by-person');
  return base;
}

const edit = (head: string, path: string) => write(head, { [path]: path === 'ivk/config.yaml' ? `${read(head, path)}project: renamed\n` : path.endsWith('.json') ? '{ "changed": true }\n' : '# changed\n' });
const worksOn = (head: string, id: string) => write(head, { [`ivk/changes/${id}/design.md`]: '# Design\nA line of work.\n' });

test("ai-approver: the approver's yes covers no protected path", () => {
  for (const [name, path] of PROTECTED) {
    const base = handed();
    // With no change folder, and with a change the approver approved: a person's approval is needed.
    const alone = copyOf(base);
    edit(alone, path);
    expect(all(run(base, alone)), `${name}, no change`).toMatch(NEEDS_PERSON);
    const byApprover = copyOf(base);
    edit(byApprover, path);
    worksOn(byApprover, 'by-approver');
    const without = run(base, byApprover);
    const said = all(without);
    expect(said, `${name}, the approver's change`).toMatch(NEEDS_PERSON);
    expect(said, `${name}, names the path`).toContain(path);
    // Only a named owner's label waives it, as for a zone: the approver adds no label.
    expect(without.ownerStep.join('\n'), name).toMatch(NEEDS_PERSON);
    expect(all(run(base, byApprover, { allowOwnerStep: true })), name).not.toMatch(NEEDS_PERSON);
    // With a change a person approved: a notice that names it.
    const byPerson = copyOf(base);
    edit(byPerson, path);
    worksOn(byPerson, 'by-person');
    const covered = run(base, byPerson);
    expect(all(covered), `${name}, a person's change`).not.toMatch(NEEDS_PERSON);
    expect(covered.notices.join('\n'), `${name}, the notice`).toMatch(new RegExp(`${path.replace(/[.]/g, '\\.')}.*covered by by-person, whose intent a person approved`));
  }
  // A path that is not protected needs none.
  const base = handed();
  const plain = copyOf(base);
  write(plain, { 'docs/notes.md': 'x\n' });
  worksOn(plain, 'by-approver');
  expect(all(run(base, plain))).not.toMatch(NEEDS_PERSON);
  // Where no step is handed to the approver, the rule says nothing.
  const off = project({ ...changeFiles('c1'), 'AGENTS.md': '# as on the base\n' }, approverConfig({ risk: {} }));
  const offHead = copyOf(off);
  edit(offHead, 'AGENTS.md');
  expect(all(run(off, offHead))).not.toMatch(NEEDS_PERSON);
});

test('ai-approver: another change lends no cover', () => {
  const base = handed();
  const head = copyOf(base);
  edit(head, '.github/workflows/ivk-guard.yml');
  worksOn(head, 'by-approver');
  worksOn(head, 'by-person');
  const r = run(base, head);
  expect(all(r)).toMatch(NEEDS_PERSON);
  expect(all(r)).toMatch(/carries by-approver, which the approver opened/);
  expect(r.notices.join('\n')).not.toMatch(/covered by by-person/);
});

test('ai-approver: the digest at a reviewed commit leaves no folder behind', () => {
  const root = project(changeFiles('c1'), approverConfig());
  git(root, 'init', '-q', '-b', 'main');
  const commit = commitAll(root, 'start');
  // This process's folder for temporary folders: where `digestAtCommit` makes its own.
  const probe = makeTemporaryFolder('ivk-guard-');
  const parent = dirname(probe);
  removeTemporaryFolder(probe);
  const left = () => readdirSync(parent).filter((name) => name.startsWith('ivk-guard-'));
  const before = left();
  // It finds the digest the record holds, and leaves nothing.
  expect(digestAtCommit(root, 'c1', 'intent', commit)).toBe(record(root, 'c1').digest);
  expect(left()).toEqual(before);
  // No verify run at that commit: nothing to accept, and nothing left.
  expect(digestAtCommit(root, 'c1', 'accept', commit)).toBeNull();
  // A commit git does not have, a change the commit does not hold, and a folder without git.
  expect(digestAtCommit(root, 'c1', 'intent', 'b'.repeat(40))).toBeNull();
  expect(digestAtCommit(root, 'no-such-change', 'intent', commit)).toBeNull();
  expect(digestAtCommit(project(changeFiles('c1'), approverConfig()), 'c1', 'intent', commit)).toBeNull();
  expect(left()).toEqual(before);
});

void OWNER;
