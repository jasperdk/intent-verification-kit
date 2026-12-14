// The change approved-archive (#408): what a pull request archives is what the owner's
// decisions cover, whatever the order of the edits. The forged records here are made by
// the test helpers, in temporary projects.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGuard } from '../../src/commands/guard.js';
import { runVerify } from '../../src/commands/verify.js';
import { guard } from '../../src/guard/guard.js';
import { lineHash } from '../../src/ledger.js';
import { C1, C2, CANONICAL, commitAll, deltaProject, git } from '../close-in-one-pr/fixture.js';
import { approveIntentAs } from '../helpers/cli.js';
import { earlierFiles, flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

const ID = 'demo';
const CHANGES = 'ivk/changes';
const DIR = `${CHANGES}/${ID}`;
const CONFIG = 'ivk/config.yaml';
const LEDGER = 'ivk/ledger.jsonl';
const CANON = 'ivk/intents/cap';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

interface PullRequest {
  base: string;
  head: string;
}
/** A pull request and what the finding has to say. */
type Case = [string, () => PullRequest & { finding: string | RegExp }];

const text = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
function edit(root: string, path: string, from: string | RegExp, to: string): void {
  const after = text(root, path).replace(from, to);
  expect(after).not.toBe(text(root, path));
  writeFileSync(join(root, path), after);
}

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true, verbatimSymlinks: true });
  return base;
}

const verify = (root: string, id = ID) => expect(runVerify({ cwd: root, change: id, runner: passingRunner })).toMatchObject({ exitCode: 0 });

/** Archive the change and give its archive folder, project-relative. */
function archive(root: string, id = ID): string {
  expect(runArchive({ cwd: root, change: id, runner: passingRunner })).toMatchObject({ exitCode: 0 });
  return `${CHANGES}/archive/${readdirSync(join(root, CHANGES, 'archive')).find((folder) => folder.slice(11) === id)}`;
}

/** The records of a change.yaml, from its first record key on. */
const recordsAt = (yaml: string) => yaml.search(/^(approvals|reviews):/m);
const recordsOf = (yaml: string) => (recordsAt(yaml) < 0 ? '' : yaml.slice(recordsAt(yaml)));

/** Put the records of the base back in the archived change: its approvals and reviews, and the files under `reviews/`. */
function putBack({ base, head }: PullRequest, folder: string, id = ID): void {
  const now = text(head, `${folder}/change.yaml`);
  write(head, { [`${folder}/change.yaml`]: now.slice(0, recordsAt(now)) + recordsOf(text(base, `${CHANGES}/${id}/change.yaml`)) });
  rmSync(join(head, folder, 'reviews'), { recursive: true, force: true });
  try {
    cpSync(join(base, CHANGES, id, 'reviews'), join(head, folder, 'reviews'), { recursive: true });
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause;
  }
}

/** Edit an approved change, forge what is missing, archive, and put the base's records back. */
function forged(files: Record<string, string>, act: (head: string) => void): PullRequest & { folder: string } {
  const head = project(files);
  approveIntentAs(head, ID);
  const pr = { base: baseOf(head), head };
  act(head);
  approveIntentAs(head, ID, 'forged');
  verify(head);
  const folder = archive(head);
  putBack(pr, folder);
  return { ...pr, folder };
}

/** The guard fails without and with the label, and each time says `finding`. */
function failsBothTimes({ base, head, finding }: PullRequest & { finding: string | RegExp }): void {
  for (const allowOwnerStep of [false, true]) {
    const said = guard({ base, head, allowOwnerStep }).violations.join('\n');
    if (typeof finding === 'string') expect(said).toContain(finding);
    else expect(said).toMatch(finding);
  }
}

/** Without the label the guard names only `record`; with it there is nothing left. */
function onlyTheRecord(pr: PullRequest, record: RegExp): void {
  const without = guard(pr);
  expect(without.violations.length).toBeGreaterThan(0);
  for (const finding of without.violations) expect(finding).toMatch(record);
  expect(guard({ ...pr, allowOwnerStep: true }).violations).toEqual([]);
}

const NOT_COVERED = /archive\/[\d-]+-demo: archived, but the owner's approval does not cover it \(stale\)/;

const changedContent: Case[] = [
  [
    'the intent edited',
    () => ({
      ...forged(flow2Files(ID), (head) => edit(head, `${DIR}/intents/cap/intent.md`, 'Something is true.', 'Something else is true.')),
      finding: NOT_COVERED,
    }),
  ],
  [
    'an intent added',
    () => ({
      ...forged(flow2Files(ID), (head) =>
        write(head, { [`${DIR}/intents/more/intent.md`]: INTENT_OK, [`${DIR}/specs/more/spec.md`]: SPEC_OK }),
      ),
      finding: NOT_COVERED,
    }),
  ],
  [
    'the risk lowered',
    () => ({
      ...forged(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }), (head) => edit(head, `${DIR}/change.yaml`, 'risk: high', 'risk: standard')),
      finding: NOT_COVERED,
    }),
  ],
];

test.each(changedContent)('the approved content changed and the approval put back: %s', (_name, make) => failsBothTimes(make()));

test('a change that was never approved, its forged approval deleted after the archive', () => {
  const head = project(flow2Files(ID));
  const pr = { base: baseOf(head), head };
  makeVerified(head, ID);
  putBack(pr, archive(head));
  failsBothTimes({ ...pr, finding: "the owner's approval does not cover it (no approval)" });
});

test('a change of the earlier workflow whose approved design was edited, its records as on the base', () => {
  // No command archives such a change any more, so whatever put it in the archive did not decide as archive does.
  const head = project(earlierFiles(ID));
  const base = baseOf(head);
  const folder = `${CHANGES}/archive/2026-12-01-${ID}`;
  mkdirSync(join(head, CHANGES, 'archive'), { recursive: true });
  renameSync(join(head, DIR), join(head, folder));
  edit(head, `${folder}/design.md`, '# Design', '# Another design');
  write(head, {
    [`${CANON}/intent.md`]: text(head, `${folder}/intents/cap/intent.md`),
    [`${CANON}/capability.yaml`]: 'risk: standard\n',
    [LEDGER]: `${JSON.stringify({ v: 2, id: ID, date: '2026-12-01', risk: 'standard', decision: 'accept' })}\n`,
  });
  failsBothTimes({ base, head, finding: /-demo: cannot be judged \("demo" is a change of the earlier workflow, which is removed: .*so it is not known to be what the owner approved/ });
});

test('an intent approved again in the same pull request is only the added approval', () => {
  const head = project(flow2Files(ID));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  edit(head, `${DIR}/intents/cap/intent.md`, 'Something is true.', 'Something else is true.');
  approveIntentAs(head, ID);
  verify(head);
  archive(head);
  onlyTheRecord({ base, head }, /approvals changed/);
});

/* ---------------------------------------------------------------- acceptances */

const NOT_ACCEPTED = "the owner's acceptance is missing (no acceptance)";

/** An approved and verified high-risk change with an unchecked row. */
function awaitingAcceptance(): string {
  const head = project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(head, ID);
  verify(head);
  return head;
}

test('a change that was never accepted, its forged acceptance deleted after the archive', () => {
  const head = awaitingAcceptance();
  const pr = { base: baseOf(head), head };
  decideAs(head, ID, 'accept-with-gaps');
  putBack(pr, archive(head));
  failsBothTimes({ ...pr, finding: NOT_ACCEPTED });
});

const avoided: Array<[string, () => PullRequest]> = [
  [
    'the stored risk lowered first',
    () => {
      const high = { [`${CANON}/intent.md`]: HIGH_INTENT, [`${CANON}/spec.md`]: SPEC_UNCHECKED, [`${CANON}/capability.yaml`]: 'risk: high\n' };
      const head = deltaProject({ ...C1, ...high });
      approveIntentAs(head, 'c1');
      const base = baseOf(head);
      write(head, { [`${CANON}/capability.yaml`]: 'risk: standard\n' });
      verify(head, 'c1');
      archive(head, 'c1');
      return { base, head };
    },
  ],
  [
    'the risk policy loosened',
    () => {
      const head = awaitingAcceptance();
      const base = baseOf(head);
      writeFileSync(join(head, CONFIG), `${text(head, CONFIG)}risk:\n  high:\n    acceptance: never\n`);
      archive(head);
      return { base, head };
    },
  ],
  [
    'the unchecked row given a check in the archived spec only',
    () => {
      const head = awaitingAcceptance();
      const pr = { base: baseOf(head), head };
      decideAs(head, ID, 'accept-with-gaps');
      const folder = archive(head);
      putBack(pr, folder);
      write(head, { [`${folder}/specs/cap/spec.md`]: SPEC_OK });
      return pr;
    },
  ],
];

test.each(avoided)('the acceptance question is avoided: %s', (_name, make) => {
  failsBothTimes({ ...make(), finding: /the owner's acceptance is missing|differs from what the archive/ });
});

test('a change accepted in the same pull request is only the added acceptance', () => {
  const head = awaitingAcceptance();
  const base = baseOf(head);
  decideAs(head, ID, 'accept-with-gaps');
  archive(head);
  onlyTheRecord({ base, head }, /reviews changed|acceptance records are written only/);
});

/* ------------------------------------------------------------ canonical files */

const sha = (value: string) => createHash('sha256').update(value).digest('hex');

/** Edit a canonical file and make the ledger agree: the hash in the new lines, and the chain after them. */
function editCanonical(head: string, path: string, from: string | RegExp, to: string): void {
  const was = text(head, path);
  edit(head, path, from, to);
  const lines = text(head, LEDGER).trimEnd().split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = JSON.parse(lines[i].replaceAll(sha(was), sha(text(head, path)))) as Record<string, unknown>;
    if (i > 0) line.prev = lineHash(lines[i - 1]);
    lines[i] = JSON.stringify(line);
  }
  writeFileSync(join(head, LEDGER), `${lines.join('\n')}\n`);
}

/** Approved work, archived in the pull request. */
function archivedWork(options: Parameters<typeof flow2Files>[1] = {}): PullRequest & { folder: string } {
  const head = project(flow2Files(ID, options));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  verify(head);
  return { base, head, folder: archive(head) };
}

const DIFFERS = 'differs from what the archive of demo gives';

const afterwards: Case[] = [
  [
    'the intent, the ledger matched to it',
    () => {
      const pr = archivedWork();
      editCanonical(pr.head, `${CANON}/intent.md`, 'Something is true.', 'Something else is true.');
      return { ...pr, finding: `${CANON}/intent.md: ${DIFFERS}` };
    },
  ],
  [
    'the spec, the ledger matched to it',
    () => {
      const pr = archivedWork();
      editCanonical(pr.head, `${CANON}/spec.md`, '`check-s`', '`true`');
      return { ...pr, finding: `${CANON}/spec.md: ${DIFFERS}` };
    },
  ],
  [
    'the stored risk',
    () => {
      const pr = archivedWork({ risk: 'high', intent: HIGH_INTENT });
      write(pr.head, { [`${CANON}/capability.yaml`]: 'risk: low\n' });
      return { ...pr, finding: `${CANON}/capability.yaml: ${DIFFERS}` };
    },
  ],
];

test.each(afterwards)('a canonical file edited after the archive: %s', (_name, make) => failsBothTimes(make()));

test('a canonical file made a link to the same text', () => {
  const pr = archivedWork();
  write(pr.head, { 'docs/same.md': text(pr.head, `${CANON}/intent.md`) });
  rmSync(join(pr.head, CANON, 'intent.md'));
  symlinkSync('../../../docs/same.md', join(pr.head, CANON, 'intent.md'));
  failsBothTimes({ ...pr, finding: `${CANON}/intent.md: is a link` });
});

/** `c1` and `c2`, both approved on the base and archived in the pull request. */
function bothArchived(): PullRequest {
  const head = deltaProject(C1, C2);
  approveIntentAs(head, 'c1');
  approveIntentAs(head, 'c2');
  const base = baseOf(head);
  for (const id of ['c1', 'c2']) {
    verify(head, id);
    archive(head, id);
  }
  return { base, head };
}

test('one of several archives: what the first wrote is edited after the second', () => {
  const pr = bothArchived();
  editCanonical(pr.head, `${CANON}/intent.md`, 'Something else is true.', 'Nothing is true.');
  failsBothTimes({ ...pr, finding: `${CANON}/intent.md: differs from what the archive of c1, c2 gives` });
});

/** A canonical capability `other`, which no archive here touches. */
const OTHER = 'ivk/intents/other';
const other = { [`${OTHER}/intent.md`]: INTENT_OK, [`${OTHER}/spec.md`]: SPEC_OK, [`${OTHER}/capability.yaml`]: 'risk: high\n' };

const untouched: Array<[string, string[], () => PullRequest]> = [
  [
    'a folder named intent.md in the archive',
    ['intent.md', 'capability.yaml'],
    () => {
      const head = project({ ...flow2Files(ID), ...other });
      approveIntentAs(head, ID);
      const base = baseOf(head);
      verify(head);
      const folder = archive(head);
      write(head, { [`${folder}/intents/other/intent.md/x`]: 'x\n', [`${OTHER}/intent.md`]: 'Nothing is true.\n', [`${OTHER}/capability.yaml`]: 'risk: low\n' });
      return { base, head };
    },
  ],
];

test.each(untouched)('a canonical file edited after the archive, of a capability it does not touch: %s', (_name, names, make) => {
  const pr = make();
  for (const name of names) failsBothTimes({ ...pr, finding: `${OTHER}/${name}: changed, and no archive of this pull request writes it` });
});

test('a canonical file rule C reports is not reported twice', () => {
  const head = project({ ...flow2Files(ID), ...other });
  approveIntentAs(head, ID);
  const base = baseOf(head);
  verify(head);
  archive(head);
  write(head, { [`${OTHER}/intent.md`]: 'Nothing is true.\n' });
  expect(guard({ base, head }).violations).toEqual([expect.stringContaining(`${OTHER}/intent.md: changed outside an archive`)]);
});

test('approved work passes as before: a canonical file that already was a link, of another capability', () => {
  const head = project({ ...flow2Files(ID), ...other, 'docs/more.md': INTENT_OK });
  mkdirSync(join(head, 'ivk/intents/linked'));
  symlinkSync('../../../docs/more.md', join(head, 'ivk/intents/linked/intent.md'));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  verify(head);
  archive(head);
  expect(guard({ base, head })).toEqual(CLEAN);
});

/* ---------------------------------------------------------------------- doubt */

const unreadable: Case[] = [
  [
    'a risk that is no class',
    () => {
      const pr = archivedWork();
      edit(pr.head, `${pr.folder}/change.yaml`, 'risk: standard', 'risk: enormous');
      return { ...pr, finding: /-demo: cannot be judged \(.*enormous/ };
    },
  ],
  [
    'a change.yaml that is a folder',
    () => {
      const pr = archivedWork();
      rmSync(join(pr.head, pr.folder, 'change.yaml'));
      write(pr.head, { [`${pr.folder}/change.yaml/x`]: 'x\n' });
      return { ...pr, finding: /-demo: cannot be judged \(/ };
    },
  ],
  [
    'a link in the archive folder',
    () => {
      const pr = archivedWork();
      symlinkSync('change.yaml', join(pr.head, pr.folder, 'more.yaml'));
      return { ...pr, finding: /-demo: cannot be judged \(.*more\.yaml is a link/ };
    },
  ],
];

test.each(unreadable)('an archived change that cannot be judged: %s', (_name, make) => failsBothTimes(make()));

/* ---------------------------------------------------------------- honest work */

const CLEAN = { violations: [], notices: [], ownerStep: [], closedGates: [] };

/** A git project on branch `work`, whose `origin/main` is the project as it was given. */
function branched(root: string): string {
  commitAll(root, 'base');
  const origin = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-origin-')));
  git(root, 'clone', '--quiet', '--bare', root, origin);
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'fetch', '--quiet', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'switch', '--quiet', '-c', 'work');
  return root;
}
const onBranch = (root: string) => runGuard({ cwd: root, base: 'origin/main', env: {} });
const OK = { exitCode: 0, stdout: 'Workflow guard: ok' };

test.each<[string, () => PullRequest]>([
  ['one archive', () => archivedWork()],
  ['one archive at high risk', () => archivedWork({ risk: 'high', intent: HIGH_INTENT })],
  ['two archives of one capability', bothArchived],
  [
    'an accepted change',
    () => {
      const head = awaitingAcceptance();
      decideAs(head, ID, 'accept-with-gaps');
      const base = baseOf(head);
      archive(head);
      return { base, head };
    },
  ],
])('approved work passes as before: %s', (_name, make) => {
  expect(guard(make())).toEqual(CLEAN);
});

test('approved work passes as before: an archive undone and made again', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  branched(root);
  verify(root, 'c1');
  archive(root, 'c1');
  commitAll(root, 'archive');
  expect(runArchive({ cwd: root, change: 'c1', undo: true })).toMatchObject({ exitCode: 0 });
  archive(root, 'c1');
  commitAll(root, 'archive again');
  expect(onBranch(root)).toMatchObject(OK);
});

test('approved work passes as before: an approval without a recorded binding, after another archive', () => {
  const root = deltaProject(C1, C2);
  approveIntentAs(root, 'c1');
  approveIntentAs(root, 'c2');
  // As approvals were recorded before they kept what they are bound to.
  edit(root, `${CHANGES}/c2/change.yaml`, /^ {4}bound:\n(?: {6}.*\n)+/m, '');
  branched(root);
  for (const id of ['c1', 'c2']) {
    verify(root, id);
    archive(root, id);
    commitAll(root, `archive ${id}`);
  }
  expect(onBranch(root)).toMatchObject(OK);
});

test('approved work passes as before: the canonical files of the fixture are what the archives start from', () => {
  // Guards the fixtures above: without a canonical capability the delta cases would prove nothing.
  expect(text(deltaProject(C1), `${CANON}/intent.md`)).toBe(CANONICAL[`${CANON}/intent.md`]);
});

// stored-risk (#415): the guard writes what an approved risk statement gives, as archive does.
test('a stored risk lower than the approved statements give is a finding the label does not cover', () => {
  const statement = 'risk_statements:\n  - capability: cap\n    from: high\n    to: standard\n    reason: "Text only."\n';
  const head = project({
    [`${CANON}/intent.md`]: HIGH_INTENT,
    [`${CANON}/spec.md`]: SPEC_OK,
    [`${CANON}/capability.yaml`]: 'risk: high\n',
    [`${DIR}/change.yaml`]: `id: ${ID}\nflow: 2\nrisk: standard\nimplementer: agent:test\n${statement}`,
  });
  approveIntentAs(head, ID);
  const base = baseOf(head);
  verify(head);
  archive(head);
  // The honest archive stores what the owner approved, and the guard has nothing to say.
  expect(text(head, `${CANON}/capability.yaml`)).toBe('risk: standard\n');
  expect(guard({ base, head, allowOwnerStep: true }).violations.join('\n')).toBe('');
  write(head, { [`${CANON}/capability.yaml`]: 'risk: low\n' });
  failsBothTimes({ base, head, finding: `${CANON}/capability.yaml: differs from what the archive` });
});

// stored-risk (#415): an archive that moves a stored risk an open change's statement names
// closes that change's gate, as an archive does that moves an item it names.
test('an archive that moves a stored risk an open statement names closes its gate and passes', () => {
  const keep = 'risk_statements:\n  - capability: cap\n    from: standard\n    to: standard\n    reason: "Text only."\n';
  const files = {
    [`${CANON}/intent.md`]: HIGH_INTENT,
    [`${CANON}/spec.md`]: SPEC_OK,
    [`${CANON}/capability.yaml`]: 'risk: standard\n',
    ...flow2Files('a', { risk: 'high', intent: HIGH_INTENT }),
    [`${CHANGES}/b/change.yaml`]: `id: b\nflow: 2\nrisk: standard\nimplementer: agent:test\n${keep}`,
  };
  const pullRequest = (editB: boolean) => {
    const head = project(files);
    approveIntentAs(head, 'a');
    approveIntentAs(head, 'b');
    const base = baseOf(head);
    verify(head, 'a');
    archive(head, 'a');
    expect(text(head, `${CANON}/capability.yaml`)).toBe('risk: high\n');
    if (editB) edit(head, `${CHANGES}/b/change.yaml`, 'Text only.', 'Text only, really.');
    return { base, head };
  };
  const honest = guard(pullRequest(false));
  expect(honest.violations).toEqual([]);
  expect(honest.closedGates.join('\n')).toContain('stored risk moved: cap is high, the approval saw standard');
  expect(guard(pullRequest(true)).violations.join('\n')).toMatch(/b: the "intent" gate was open and is now closed/);
});
