// The change ai-approver (#675): a project hands a person step to an approver, an app's account
// that answers by pull request review; the review-approval job records the answer under
// `approver:`. Everything runs in temporary projects: records are written there by the recording
// step or by the helpers, never in this repository.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runLedger } from '../src/commands/ledger.js';
import { runStatus } from '../src/commands/status.js';
import { CANONICAL_CAP, changeFiles, deltaFiles, git, ivk, REPO, verifyPassing } from './archive-after-merge/fixture.js';
import { approveIntentAs, cli } from './helpers/cli.js';
import {
  APPROVER,
  APPROVER_ID,
  approverConfig,
  approverGithub,
  approverRepo,
  type ApproverReview,
  type FakePull,
  recordApprover,
  recordOf,
  recordsIn,
  tool,
  writeRecords,
} from './helpers/approver.js';
import { write } from './helpers/project.js';
import { AFTER_MERGE, branch, type Merge, merge, onMain, OWNER, route, type RouteRepo, routeConfig, routeRepo, SCRIPT_FILE, WORKFLOW_FILE } from './helpers/review-approval.js';
import { decideAs, passingRunner } from './helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

const ID = 'c1';
const NOW = new Date('2026-12-21T12:00:00Z');
const gate = (dir: string, id = ID, step = 'intent') => ivk(dir, 'gate', id, step);
const said = (r: { stdout: string; stderr: string }) => `${r.stdout}\n${r.stderr}`;
const read = (dir: string, path: string) => readFileSync(join(dir, path), 'utf8');
const intentPath = (id: string, cap = `cap-${id}`) => `ivk/changes/${id}/intents/${cap}/intent.md`;
/** The paths a pull request that adds or rewords the intent of a change shows. */
const intentFilesOf = (id: string) => [`ivk/changes/${id}/change.yaml`, intentPath(id)];
/** An approver's yes for the intent of a change, at a commit. */
const yes = (commit: string, id = ID, more: Partial<ApproverReview> = {}): ApproverReview => ({ commit, body: `Approve intent: ${id}`, ...more });
/** An approver's refusal of the intent of a change, at a commit. */
const no = (commit: string, reason: string, id = ID, more: Partial<ApproverReview> = {}): ApproverReview => ({
  commit,
  state: 'CHANGES_REQUESTED',
  body: `Refuse intent: ${id}\n\n${reason}`,
  ...more,
});
/** GitHub as the archive asks it about an approver record: it shows the review the record names, as recorded. */
const githubShows = {
  askReview: (record: { account_id: number; answer: string; review: { id: number; commit: string } }) => ({
    review: { id: record.review.id, accountId: record.account_id, state: record.answer === 'approved' ? 'APPROVED' : 'CHANGES_REQUESTED', commit: record.review.commit },
  }),
};
/** The merged pull request of a merge, with its reviews. */
const merged = (m: Merge, reviews: ApproverReview[], more: Partial<FakePull> = {}): FakePull => ({ number: 7, merge: m.sha, files: intentFilesOf(ID), reviews, ...more });

/** A project whose pull request adds a change; the approver reviews at the branch's head. */
function added(config: Parameters<typeof approverConfig>[0] = {}, files: Record<string, string> = changeFiles(ID), start: Record<string, string> = {}) {
  const repo = approverRepo(start, config);
  const [head] = branch(repo, 'pr', [(d) => write(d, files)]);
  const m = merge(repo, 'pr');
  return { repo, head, m };
}

/** A pull request on a project that rewords the intent of a change already on `main`. */
function reworded(repo: RouteRepo, id: string, name = `reword-${id}`) {
  const [head] = branch(repo, name, [(d) => write(d, { [intentPath(id)]: `${read(d, intentPath(id))}\nReworded.\n` })]);
  return head;
}

/** A project whose default branch holds change `c1` with the approver's yes on record. */
function approvedOnMain(config = approverConfig()) {
  const repo = approverRepo(changeFiles(ID), config);
  onMain(repo, (dir) => writeRecords(dir, ID, [recordOf(dir, ID)]));
  return repo;
}

test('ai-approver: the setting without names is an error', () => {
  for (const [missing, config] of [
    ['approvers', approverConfig({ approvers: [] })],
    ['owners', approverConfig({ owners: [] })],
  ] as const) {
    const repo = approvedOnMain(config);
    const validate = ivk(repo.dir, 'validate');
    expect(validate.exitCode, missing).toBe(1);
    expect(said(validate)).toMatch(new RegExp(`ivk/config\\.yaml:\\d+ error approver-without-names .*${missing}`));
    // The step stays a person's: the record opens nothing, and a person's approval does.
    const closed = gate(repo.dir);
    expect(closed.exitCode, missing).toBe(1);
    expect(said(closed)).toMatch(/ivk approve c1/);
    approveIntentAs(repo.dir, ID);
    expect(gate(repo.dir).exitCode, missing).toBe(0);
  }
  // With both named the setting is no error.
  const named = approverRepo(changeFiles(ID));
  expect(said(ivk(named.dir, 'validate'))).not.toMatch(/approver-without-names/);
});

test('ai-approver: a record of another shape is an error', () => {
  const repo = approverRepo({ ...changeFiles('c1'), ...changeFiles('c2'), ...changeFiles('c3'), ...changeFiles('c4') });
  const { login: _login, ...noLogin } = recordOf(repo.dir, 'c1');
  writeRecords(repo.dir, 'c1', [noLogin]);
  writeRecords(repo.dir, 'c2', [recordOf(repo.dir, 'c2'), recordOf(repo.dir, 'c2', { answer: 'refused', reason: 'no' })]);
  writeRecords(repo.dir, 'c3', [recordOf(repo.dir, 'c3')]);
  write(repo.dir, {
    'ivk/changes/c3/change.yaml': `${read(repo.dir, 'ivk/changes/c3/change.yaml')}policy:\n  - { step: intent, key: risk.standard.intent, value: policy, commit: null }\n`,
  });
  // A well-formed record is no error.
  writeRecords(repo.dir, 'c4', [recordOf(repo.dir, 'c4')]);
  const r = ivk(repo.dir, 'validate');
  expect(r.exitCode).toBe(1);
  const out = said(r);
  expect(out).toMatch(/ivk\/changes\/c1\/change\.yaml:\d+ error approver-record-invalid .*no "login"/);
  expect(out).toMatch(/ivk\/changes\/c2\/change\.yaml:\d+ error approver-record-invalid .*repeats the step "intent"/);
  expect(out).toMatch(/ivk\/changes\/c3\/change\.yaml:\d+ error approver-record-invalid .*policy: and approver:/);
  expect(out).not.toMatch(/changes\/c4\/change\.yaml.*approver-record-invalid/);
});

test('ai-approver: a review not recorded opens nothing', () => {
  // The record is only in the pull request's checkout: the default branch does not hold it.
  const repo = approverRepo(changeFiles(ID));
  git(repo.dir, 'checkout', '-q', '-b', 'pr');
  writeRecords(repo.dir, ID, [recordOf(repo.dir, ID)]);
  const r = gate(repo.dir);
  expect(r.exitCode).toBe(1);
  expect(said(r)).toMatch(/the approver's answer is not on the default branch/);
  // Without any record the gate says the same.
  const none = approverRepo(changeFiles(ID));
  const waiting = gate(none.dir);
  expect(waiting.exitCode).toBe(1);
  expect(said(waiting)).toMatch(/the approver's answer is not on the default branch/);
});

test('ai-approver: removing the login closes the gates it opened', () => {
  const repo = approvedOnMain();
  const open = gate(repo.dir);
  expect(open.exitCode, said(open)).toBe(0);
  expect(said(open)).toContain(APPROVER);
  // The owner names another approver on the default branch.
  onMain(repo, (dir) => write(dir, { 'ivk/config.yaml': approverConfig({ approvers: ['another-approver[bot]'] }) }));
  const closed = gate(repo.dir);
  expect(closed.exitCode).toBe(1);
  expect(said(closed)).toMatch(/no longer names/);
  expect(said(closed)).toMatch(/ivk approve c1/);
  // A person's approval still opens it.
  approveIntentAs(repo.dir, ID);
  expect(gate(repo.dir).exitCode).toBe(0);
});

test('ai-approver: a person opens the gate after a refusal', () => {
  const repo = approverRepo(changeFiles(ID));
  onMain(repo, (dir) => writeRecords(dir, ID, [recordOf(dir, ID, { answer: 'refused', reason: 'The outcome cannot be checked.' })]));
  const refused = gate(repo.dir);
  expect(refused.exitCode).toBe(1);
  expect(said(refused)).toMatch(/refused by approver the-approver\[bot\]: The outcome cannot be checked\./);
  approveIntentAs(repo.dir, ID);
  const open = gate(repo.dir);
  expect(open.exitCode, said(open)).toBe(0);
  expect(said(open)).not.toContain(APPROVER);
});


// ---------------------------------------------------------------------------------------------
// The recording step.

test('ai-approver: a recorded review opens the gate', async () => {
  const { repo, head, m } = added();
  expect(gate(repo.dir).exitCode).toBe(1);
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(head)])] }));
  expect(r.recorded, r.log).toEqual([ID]);
  const [record] = recordsIn(repo.dir, ID);
  expect(record).toMatchObject({ step: 'intent', answer: 'approved', login: APPROVER, account_id: APPROVER_ID, reason: null });
  expect(record.review.commit).toBe(head);
  const open = gate(repo.dir);
  expect(open.exitCode, said(open)).toBe(0);
  expect(said(open)).toContain(`approved by approver ${APPROVER}`);
  // No person's approval was written for it.
  expect(read(repo.dir, `ivk/changes/${ID}/change.yaml`)).not.toMatch(/^approvals:\s*\n\s+-/m);
});

test('ai-approver: an edit after the review records nothing', async () => {
  const repo = approverRepo();
  const [reviewed] = branch(repo, 'pr', [(d) => write(d, changeFiles(ID)), (d) => write(d, { [intentPath(ID)]: `${read(d, intentPath(ID))}\nOne more sentence.\n` })]);
  const m = merge(repo, 'pr');
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(reviewed)])] }));
  expect(r.recorded).toEqual([]);
  expect(r.log).toMatch(/given on other text/);
  expect(recordsIn(repo.dir, ID)).toEqual([]);
  expect(gate(repo.dir).exitCode).toBe(1);
});

test('ai-approver: the acceptance by the approver', async () => {
  const config = { risk: { high: { accept_by: 'approver' } } };
  /** A high-risk change with an unchecked row, its intent approved by a person, on `main`. */
  const start = () => {
    const repo = approverRepo(changeFiles(ID, { risk: 'high', unchecked: true }), config);
    onMain(repo, (dir) => approveIntentAs(dir, ID));
    return repo;
  };
  const closing = [`ivk/changes/${ID}/verify.yaml`, `ivk/changes/${ID}/fidelity.md`];
  const accepts = (commit: string): ApproverReview => ({ commit, body: `Accept change: ${ID}` });

  // The closing pull request is merged with the verify run as reviewed.
  const repo = start();
  const [head] = branch(repo, 'close', [(d) => verifyPassing(d, ID)]);
  const m = merge(repo, 'close');
  expect(gate(repo.dir, ID, 'archive').exitCode).toBe(1);
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [accepts(head)], { files: closing })] }));
  expect(r.recorded, r.log).toEqual([ID]);
  expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'accept', answer: 'approved', login: APPROVER }]);
  const open = gate(repo.dir, ID, 'archive');
  expect(open.exitCode, said(open)).toBe(0);
  expect(said(ivk(repo.dir, 'gate', ID, 'accept'))).toContain(`accepted by approver ${APPROVER}`);

  // The verify run changed after the review: nothing is recorded.
  const later = start();
  const [reviewed] = branch(later, 'close', [(d) => verifyPassing(d, ID), (d) => verifyPassing(d, ID)]);
  const m2 = merge(later, 'close');
  const r2 = await recordApprover(later, m2, approverGithub({ pulls: [merged(m2, [accepts(reviewed)], { files: closing })] }));
  expect(r2.recorded).toEqual([]);
  expect(r2.log).toMatch(/verify run/);
  expect(gate(later.dir, ID, 'archive').exitCode).toBe(1);
});

test('ai-approver: high only where named', async () => {
  const high = changeFiles(ID, { risk: 'high' });
  // `standard` goes to the approver, `high` is not named: nothing is recorded for a high change.
  const first = added({ risk: { standard: { intent: 'approver' } } }, high);
  const r1 = await recordApprover(first.repo, first.m, approverGithub({ pulls: [merged(first.m, [yes(first.head)])] }));
  expect(r1.recorded).toEqual([]);
  expect(r1.log).toMatch(/risk\.high\.intent/);

  // `high` is named: the yes is recorded.
  const named = { risk: { standard: { intent: 'approver' }, high: { intent: 'approver' } } };
  const second = added(named, high);
  const r2 = await recordApprover(second.repo, second.m, approverGithub({ pulls: [merged(second.m, [yes(second.head)])] }));
  expect(r2.recorded, r2.log).toEqual([ID]);

  // A standard change whose pull request touches a zone is raised to high by the zone: a person's.
  const zoned = added({ ...named, extra: 'force_high:\n  - "src/**"\n' }, { ...changeFiles(ID), 'src/a.ts': 'export {};\n' });
  const r3 = await recordApprover(zoned.repo, zoned.m, approverGithub({ pulls: [merged(zoned.m, [yes(zoned.head)], { files: [...intentFilesOf(ID), 'src/a.ts'] })] }));
  expect(r3.recorded).toEqual([]);
  expect(r3.log).toMatch(/zone/);
});

test('ai-approver: the record and the ledger line name the approver', async () => {
  const { repo, head, m } = added();
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(head)])] }));
  expect(r.recorded, r.log).toEqual([ID]);
  const yaml = read(repo.dir, `ivk/changes/${ID}/change.yaml`);
  expect(yaml).toMatch(/^approver:/m);
  expect(yaml).toContain(APPROVER);
  expect(yaml).not.toMatch(/^approvals:\s*\n\s+-/m);
  expect(yaml).not.toMatch(/^reviews:/m);
  const archived = runArchive({ cwd: repo.dir, change: ID, now: NOW, runner: passingRunner, ...githubShows } as Parameters<typeof runArchive>[0]);
  expect(archived.exitCode, archived.stderr).toBe(0);
  const line = JSON.parse(read(repo.dir, 'ivk/ledger.jsonl').trim().split('\n').at(-1)!);
  expect(line.approver).toMatchObject([{ step: 'intent', answer: 'approved', login: APPROVER }]);
  expect(line.policy).toBeUndefined();
  expect(JSON.stringify(line)).not.toContain('test:reviewer');
});

test('ai-approver: the ledger counts the approver apart and lists refusals', async () => {
  const config = { risk: { low: { intent: 'policy' }, standard: { intent: 'approver' } }, defaultRisk: 'low' };
  const repo = approverRepo({ ...changeFiles('by-person', { risk: 'high' }), ...changeFiles('by-policy'), ...changeFiles('refused') }, config);
  // The policy's class here is `low`; a low change is opened by it.
  write(repo.dir, { 'ivk/changes/by-policy/change.yaml': read(repo.dir, 'ivk/changes/by-policy/change.yaml').replace('risk: standard', 'risk: low') });
  onMain(repo, (dir) => {
    approveIntentAs(dir, 'by-person');
    writeRecords(dir, 'refused', [recordOf(dir, 'refused', { answer: 'refused', reason: 'The outcome cannot be checked.' })]);
  });
  const [head] = branch(repo, 'pr', [(d) => write(d, changeFiles('by-approver'))]);
  const m = merge(repo, 'pr');
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(head, 'by-approver')], { files: intentFilesOf('by-approver') })] }));
  expect(r.recorded, r.log).toEqual(['by-approver']);
  for (const id of ['by-person', 'by-policy', 'by-approver']) {
    const archived = runArchive({ cwd: repo.dir, change: id, now: NOW, runner: passingRunner, ...githubShows } as Parameters<typeof runArchive>[0]);
    expect(archived.exitCode, `${id}: ${archived.stderr}`).toBe(0);
  }
  const ledger = runLedger({ cwd: repo.dir }).stdout;
  const row = (id: string) => ledger.split('\n').find((l) => l.startsWith(`${id}  `))!;
  expect(row('by-approver')).toContain(`by approver ${APPROVER}`);
  expect(row('by-policy')).toContain('by policy');
  expect(row('by-person')).not.toMatch(/by approver|by policy/);
  expect(ledger).toContain('by policy 1');
  expect(ledger).toContain('by approver 1');
  expect(ledger).toContain('Verdicts of changes an approver passed, per risk class');
  const json = JSON.parse(runLedger({ cwd: repo.dir, json: true }).stdout);
  expect(json.rows.find((x: { id: string }) => x.id === 'by-approver').approver).toBe(APPROVER);
  expect(json.byApprover).toBe(1);

  expect(json.refusedByApprover).toMatchObject([{ change: 'refused', step: 'intent', login: APPROVER }]);
  expect(ledger).toMatch(/Refused by an approver:\n\s+refused\s+intent: .*The outcome cannot be checked\./);
  const overview = runStatus({ cwd: repo.dir }).stdout;
  expect(overview).toMatch(/Refused by an approver:\n\s+refused\s+intent: .*The outcome cannot be checked\./);
});

test('ai-approver: a refusal goes to the owner', async () => {
  // The change is on `main`; a pull request rewords its intent, the approver refuses, and it is closed unmerged.
  const repo = approverRepo(changeFiles(ID));
  const head = reworded(repo, ID);
  const refusal: FakePull = { number: 7, state: 'CLOSED', files: intentFilesOf(ID), reviews: [no(head, 'The outcome cannot be checked.')] };
  // The next merge into the default branch is another pull request's.
  branch(repo, 'other', [(d) => write(d, { 'README.md': 'x\n' })]);
  const m = merge(repo, 'other');
  const r = await recordApprover(repo, m, approverGithub({ pulls: [refusal, { number: 8, merge: m.sha, files: ['README.md'] }] }));
  expect(r.recorded, r.log).toEqual([ID]);
  expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'intent', answer: 'refused', login: APPROVER }]);
  const reason = /refused by approver the-approver\[bot\]: .*The outcome cannot be checked\./;
  const status = ivk(repo.dir, 'status', ID);
  expect(said(status)).toMatch(reason);
  expect(said(status)).toMatch(/ivk approve c1/);
  const closed = gate(repo.dir);
  expect(closed.exitCode).toBe(1);
  expect(said(closed)).toMatch(reason);
  expect(said(closed)).toMatch(/ivk approve c1/);
  const loop = ivk(repo.dir, 'loop', ID);
  expect(loop.exitCode, said(loop)).toBe(0);
  expect(said(loop)).toMatch(reason);
  expect(said(loop)).toMatch(/ivk approve c1/);
});

test('ai-approver: a refusal anywhere blocks a later yes', async () => {
  for (const state of ['CHANGES_REQUESTED', 'DISMISSED'] as const) {
    // The approver refused the intent on one pull request; a second, reworded, gets its yes.
    const repo = approverRepo(changeFiles(ID));
    const first = reworded(repo, ID, 'first');
    const second = reworded(repo, ID, 'second');
    const m = merge(repo, 'second');
    const earlier: FakePull = { number: 6, state: 'OPEN', files: intentFilesOf(ID), reviews: [no(first, 'Not checkable.', ID, { state })] };
    const r = await recordApprover(repo, m, approverGithub({ pulls: [earlier, merged(m, [yes(second)], { number: 9 })] }));
    expect(r.recorded, state).toEqual([]);
    expect(r.log, state).toMatch(/pull\/6/);
    expect(r.log, state).toMatch(/refus/);
    expect(gate(repo.dir).exitCode, state).toBe(1);
  }
  // An owner's review that asks for changes, beside the approver's yes.
  const { repo, head, m } = added();
  const r = await recordApprover(
    repo,
    m,
    approverGithub({ pulls: [merged(m, [yes(head), { commit: head, login: OWNER, state: 'CHANGES_REQUESTED', body: 'Not like this.' }])] }),
  );
  expect(r.recorded).toEqual([]);
  expect(r.log).toMatch(new RegExp(`${OWNER}.*asks for changes`));

  // A refusal that names the change on a pull request outside the change's folder: once it is on record,
  // a yes on the change's own pull request is not recorded, and the refusal stays.
  {
    const repo = approverRepo(changeFiles(ID));
    const [code] = branch(repo, 'code', [(d) => write(d, { 'src/x.ts': 'x\n' })]);
    const m1 = merge(repo, 'code');
    const elsewhere: FakePull = { number: 5, merge: m1.sha, files: ['src/x.ts'], reviews: [no(code, 'Not checkable.')] };
    const first = await recordApprover(repo, m1, approverGithub({ pulls: [elsewhere] }));
    expect(first.recorded, first.log).toEqual([ID]);
    expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'intent', answer: 'refused' }]);
    const head = reworded(repo, ID);
    const m2 = merge(repo, `reword-${ID}`);
    const later = await recordApprover(repo, m2, approverGithub({ pulls: [elsewhere, merged(m2, [yes(head)], { number: 9 })] }));
    expect(later.recorded, later.log).toEqual([]);
    expect(later.log).toMatch(/refus/);
    expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'intent', answer: 'refused' }]);
    expect(gate(repo.dir).exitCode).toBe(1);
    // The recording itself keeps a refusal too: a plan that holds a yes for the step is not written over it.
    const { applyPlan } = await tool();
    const forced = applyPlan(repo.dir, { records: [], approver: { records: [{ change: ID, ...recordOf(repo.dir, ID) }], reasons: [] } } as never);
    expect(forced.recorded).toEqual([]);
    expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'intent', answer: 'refused' }]);
  }
  // The same refusal on a pull request that is still open, so not on record yet: GitHub shows it.
  {
    const repo = approverRepo(changeFiles(ID));
    const head = reworded(repo, ID);
    const m = merge(repo, `reword-${ID}`);
    const open: FakePull = { number: 5, state: 'OPEN', files: ['src/x.ts'], reviews: [no(head, 'Not checkable.')] };
    const r2 = await recordApprover(repo, m, approverGithub({ pulls: [open, merged(m, [yes(head)], { number: 9 })] }));
    expect(r2.recorded, r2.log).toEqual([]);
    expect(r2.log).toMatch(/pull\/5/);
    expect(r2.log).toMatch(/refus/);
    expect(gate(repo.dir).exitCode).toBe(1);
  }
});

test('ai-approver: without the setting nothing changes', async () => {
  // Approvers are named, but no class hands a step to one: the job records nothing, with the owner's route on or off.
  for (const on of [true, null] as const) {
    const repo = routeRepo({}, `${routeConfig({ on })}approvers:\n  - "${APPROVER}"\n`);
    const [head] = branch(repo, 'pr', [(d) => write(d, changeFiles(ID))]);
    const m = merge(repo, 'pr');
    const before = said(gate(repo.dir));
    const r = await route(repo, m, approverGithub({ pulls: [merged(m, [yes(head)])] }).api as never);
    expect(r.records, r.log).toBe(0);
    expect(recordsIn(repo.dir, ID)).toEqual([]);
    expect(git(repo.dir, 'rev-parse', 'HEAD')).toBe(m.sha);
    expect(said(gate(repo.dir))).toBe(before);
    expect(gate(repo.dir).exitCode).toBe(1);
    expect(said(ivk(repo.dir, 'status', ID))).not.toMatch(/approver/i);
  }
});

test("ai-approver: steps that stay a person's", async () => {
  const config = { risk: { low: { intent: 'approver' }, standard: { intent: 'approver' }, high: { intent: 'approver' } } };
  // A risk statement.
  const stated = deltaFiles('stated', 'Something new is true.');
  stated['ivk/changes/stated/change.yaml'] += 'risk_statements:\n  - { capability: cap, from: standard, to: standard, reason: "a rewording" }\n';
  const one = added(config, stated, CANONICAL_CAP);
  const r1 = await recordApprover(
    one.repo,
    one.m,
    approverGithub({ pulls: [merged(one.m, [yes(one.head, 'stated')], { files: ['ivk/changes/stated/change.yaml', 'ivk/changes/stated/intents/cap/delta.md'] })] }),
  );
  expect(r1.recorded).toEqual([]);
  expect(r1.log).toMatch(/risk statement/);

  // A risk below default_risk.
  const low = changeFiles(ID);
  low[`ivk/changes/${ID}/change.yaml`] = low[`ivk/changes/${ID}/change.yaml`].replace('risk: standard', 'risk: low');
  const two = added(config, low);
  const r2 = await recordApprover(two.repo, two.m, approverGithub({ pulls: [merged(two.m, [yes(two.head)])] }));
  expect(r2.recorded).toEqual([]);
  expect(r2.log).toMatch(/below default_risk/);

  // A person's revise-intent answer.
  const repo = approverRepo(changeFiles(ID, { risk: 'high', unchecked: true }), config);
  onMain(repo, (dir) => {
    approveIntentAs(dir, ID);
    verifyPassing(dir, ID);
    decideAs(dir, ID, 'revise-intent');
  });
  const head = reworded(repo, ID);
  const m = merge(repo, `reword-${ID}`);
  const r3 = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(head)])] }));
  expect(r3.recorded).toEqual([]);
  expect(r3.log).toMatch(/revise-intent/);
});

test('ai-approver: approver reviews are recorded by the one review-recording workflow', async () => {
  // The script the workflow runs records the approver's answer: the same two steps, the same push.
  const repo = approverRepo();
  const [head] = branch(repo, 'pr', [(d) => write(d, changeFiles(ID))]);
  const m = merge(repo, 'pr');
  const r = await route(repo, m, approverGithub({ pulls: [merged(m, [yes(head)])] }).api as never);
  expect(r.code, r.log).toBe(0);
  expect(r.records).toBe(1);
  expect(recordsIn(repo.dir, ID)).toMatchObject([{ step: 'intent', answer: 'approved', login: APPROVER }]);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(git(repo.dir, 'rev-parse', 'HEAD'));
  expect(git(repo.dir, 'rev-parse', 'HEAD^')).toBe(m.sha);
  expect(gate(repo.dir).exitCode).toBe(0);

  // No second recorder: only that script reaches the recording module, and only its workflow runs it.
  const scripts = readdirSync(join(REPO, 'scripts')).filter((name) => /planApprover|applyPlan/.test(read(REPO, `scripts/${name}`)));
  expect(scripts).toEqual([SCRIPT_FILE.replace('scripts/', '')]);
  const workflows = readdirSync(join(REPO, '.github/workflows')).filter((name) => read(REPO, `.github/workflows/${name}`).includes('review-approval.mjs'));
  expect(workflows).toEqual([WORKFLOW_FILE.replace('.github/workflows/', '')]);
  const commands = readdirSync(join(REPO, 'src/commands')).filter((name) => /review-approval\//.test(read(REPO, `src/commands/${name}`)));
  expect(commands).toEqual([]);
});

// ---------------------------------------------------------------------------------------------
// Who the approver is.

test('ai-approver: an owner is no approver', async () => {
  const { repo, head, m } = added({ approvers: [OWNER] });
  const validate = ivk(repo.dir, 'validate');
  expect(validate.exitCode).toBe(1);
  expect(said(validate)).toMatch(new RegExp(`ivk/config\\.yaml:\\d+ error approver-is-owner .*${OWNER}`));
  const r = await recordApprover(repo, m, approverGithub({ pulls: [merged(m, [yes(head, ID, { login: OWNER })])] }));
  expect(r.recorded).toEqual([]);
  expect(recordsIn(repo.dir, ID)).toEqual([]);
});

test('ai-approver: approvers are matched by account id', async () => {
  // The review's author has another account id than the login has now.
  const one = added();
  const r1 = await recordApprover(one.repo, one.m, approverGithub({ pulls: [merged(one.m, [yes(one.head, ID, { authorId: 4242 })])] }));
  expect(r1.recorded).toEqual([]);
  expect(r1.log).toMatch(/account id/);

  // An earlier record of the login is from one account; GitHub now gives another id for the login.
  const repo = approverRepo(changeFiles('earlier'));
  onMain(repo, (dir) => writeRecords(dir, 'earlier', [recordOf(dir, 'earlier')]));
  const [head] = branch(repo, 'pr', [(d) => write(d, changeFiles(ID))]);
  const m = merge(repo, 'pr');
  const r2 = await recordApprover(repo, m, approverGithub({ accounts: { [APPROVER]: { id: 9999, type: 'Bot' } }, pulls: [merged(m, [yes(head)])] }));
  expect(r2.recorded).toEqual([]);
  expect(r2.log).toMatch(/account id 9999.*9001|9001.*9999/);
});

test("ai-approver: only a named approver's latest review counts", async () => {
  const run = async (reviews: (head: string) => ApproverReview[]) => {
    const { repo, head, m } = added();
    const r = await recordApprover(repo, m, approverGithub({ accounts: { 'someone-else[bot]': { id: 55, type: 'Bot' } }, pulls: [merged(m, reviews(head))] }));
    return { r, records: recordsIn(repo.dir, ID) };
  };
  // A login that is not named.
  const unnamed = await run((head) => [yes(head, ID, { login: 'someone-else[bot]' })]);
  expect(unnamed.records).toEqual([]);
  // A named approver who later asked for changes: the refusal is recorded.
  const later = await run((head) => [yes(head, ID, { at: '2026-12-20T10:00:00Z' }), no(head, 'On second thought, no.', ID, { at: '2026-12-20T10:30:00Z' })]);
  expect(later.records).toMatchObject([{ step: 'intent', answer: 'refused' }]);
  expect(later.records[0].reason).toContain('On second thought, no.');
  // A review that was dismissed.
  const dismissed = await run((head) => [yes(head, ID, { state: 'DISMISSED' })]);
  expect(dismissed.records).toEqual([]);
  // A review given only after the merge.
  const late = await run((head) => [yes(head, ID, { at: AFTER_MERGE })]);
  expect(late.records).toEqual([]);
  // The same review, in time, is recorded.
  const counted = await run((head) => [yes(head)]);
  expect(counted.records).toMatchObject([{ answer: 'approved' }]);
});

test('ai-approver: an approver that built anything is refused', async () => {
  const { repo, head, m } = added();
  const opened: FakePull = { number: 3, state: 'CLOSED', author: APPROVER, files: ['README.md'] };
  const r = await recordApprover(repo, m, approverGithub({ pulls: [opened, merged(m, [yes(head)])] }));
  expect(r.recorded).toEqual([]);
  expect(r.log).toMatch(/the-approver\[bot\].*opened .*pull\/3/);
  expect(recordsIn(repo.dir, ID)).toEqual([]);
});

test('ai-approver: a direct push counts and a forged author fails safe', async () => {
  const pushed = added();
  const r1 = await recordApprover(pushed.repo, pushed.m, approverGithub({ pushed: [APPROVER], pulls: [merged(pushed.m, [yes(pushed.head)])] }));
  expect(r1.recorded).toEqual([]);
  expect(r1.log).toMatch(/the-approver\[bot\].*pushed/);

  // A builder's commit names the approver as its author: it stops the record, it never passes one.
  const forged = added();
  const r2 = await recordApprover(forged.repo, forged.m, approverGithub({ pulls: [merged(forged.m, [yes(forged.head)], { commitAuthors: [APPROVER] })] }));
  expect(r2.recorded).toEqual([]);
  expect(r2.log).toMatch(/the-approver\[bot\].*authored a commit/);
  const onDefault = added();
  const r3 = await recordApprover(onDefault.repo, onDefault.m, approverGithub({ authored: [APPROVER], pulls: [merged(onDefault.m, [yes(onDefault.head)])] }));
  expect(r3.recorded).toEqual([]);
  expect(r3.log).toMatch(/authored a commit/);
});

test('ai-approver: the workflow account and a shared identity are refused', async () => {
  const actions = 'github-actions[bot]';
  const one = added({ approvers: [actions] });
  const r1 = await recordApprover(
    one.repo,
    one.m,
    approverGithub({ accounts: { [actions]: { id: 41898282, type: 'Bot' } }, pulls: [merged(one.m, [yes(one.head, ID, { login: actions })])] }),
  );
  expect(r1.recorded).toEqual([]);
  expect(r1.log).toMatch(/the account the repository's workflows act as/);

  // Builders and approver are one app account: it opened the pull request it approves.
  const shared = added();
  const r2 = await recordApprover(shared.repo, shared.m, approverGithub({ pulls: [merged(shared.m, [yes(shared.head)], { author: APPROVER, commitAuthors: [APPROVER] })] }));
  expect(r2.recorded).toEqual([]);
  expect(r2.log).toMatch(/opened .*pull\/7/);
});

test('ai-approver: a user account is no approver', async () => {
  const { repo, head, m } = added({ approvers: ['a-person'] });
  const r = await recordApprover(repo, m, approverGithub({ accounts: { 'a-person': { id: 77, type: 'User' } }, pulls: [merged(m, [yes(head, ID, { login: 'a-person' })])] }));
  expect(r.recorded).toEqual([]);
  expect(r.log).toMatch(/a-person is no app/);
});

test('ai-approver: not knowing records nothing', async () => {
  const cases: Array<[string, Parameters<typeof approverGithub>[0] extends infer W ? Partial<W> : never, RegExp]> = [
    ['GitHub fails', { fails: (method) => method === 'POST' }, /could not find out .*pull requests/],
    ['the account is not answered', { fails: (_m, path) => path.startsWith('/users/') }, /could not find out .*account/],
    ['no answer about the kind', { accounts: { [APPROVER]: { id: APPROVER_ID, type: null } } }, /could not find out .*kind/],
    ['the pushes are not answered', { fails: (_m, path) => path.includes('/activity') }, /could not find out .*pushed/],
    ['a list GitHub cuts short', { cutShort: true }, /could not find out .*cut short/],
  ];
  for (const [name, world, says] of cases) {
    const { repo, head, m } = added();
    const r = await recordApprover(repo, m, approverGithub({ ...world, pulls: [merged(m, [yes(head)])] }));
    expect(r.recorded, name).toEqual([]);
    expect(r.log, name).toMatch(says);
    expect(recordsIn(repo.dir, ID), name).toEqual([]);
  }
});

test("ai-approver: no command records an approver's answer", () => {
  // A project that hands a step to the approver is a valid project, with a change that waits for the approver.
  const repo = approverRepo(changeFiles(ID));
  const validate = ivk(repo.dir, 'validate');
  expect(validate.exitCode, said(validate)).toBe(0);
  expect(said(gate(repo.dir))).toMatch(/the approver's answer is not on the default branch/);
  // Without a terminal no owner command records anything, and none writes approver:.
  for (const command of ['approve', 'accept', 'verdict']) {
    const before = read(repo.dir, `ivk/changes/${ID}/change.yaml`);
    const r = cli(repo.dir, [command, ID], 'y\n');
    expect(r.exitCode, command).toBe(2);
    expect(read(repo.dir, `ivk/changes/${ID}/change.yaml`), command).toBe(before);
  }
  // A person's approval at a terminal is a person's: it writes approvals:, never approver:.
  approveIntentAs(repo.dir, ID);
  expect(read(repo.dir, `ivk/changes/${ID}/change.yaml`)).not.toMatch(/^approver:/m);
  // In the tool, only the recording module writes the key, and no command reaches that module.
  const writers = sourceFiles(join(REPO, 'src')).filter((file) => /\.set\('approver'/.test(readFileSync(file, 'utf8')));
  expect(writers.map((file) => file.slice(REPO.length).replace(/^\//, ''))).toEqual(['src/review-approval/approver.ts']);
  const reaching = sourceFiles(join(REPO, 'src/commands')).concat(join(REPO, 'src/cli.ts')).filter((file) => /review-approval\//.test(readFileSync(file, 'utf8')));
  expect(reaching).toEqual([]);
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : entry.name.endsWith('.ts') ? [join(dir, entry.name)] : [],
  );
}
