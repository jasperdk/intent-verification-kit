// The change archived-approvals (#398): the approvals, acceptances and reviews of a change
// the pull request archives are compared with the base, and a linked change folder is judged.
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGuard } from '../../src/commands/guard.js';
import { runVerify } from '../../src/commands/verify.js';
import { guard } from '../../src/guard/guard.js';
import { C1, commitAll, deltaProject, git } from '../close-in-one-pr/fixture.js';
import { approveIntentAs } from '../helpers/cli.js';
import { earlierFiles, flow2Files, INTENT_OK, project, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';

// Some of these tests run git several times: on a busy machine that takes longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const ID = 'demo';
const CHANGES = 'openintend/changes';
const DIR = `${CHANGES}/${ID}`;
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

interface PullRequest {
  base: string;
  head: string;
}
/** A pull request, and what its finding has to name. */
type Case = [string, () => PullRequest & { finding: string }];

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

function edit(root: string, path: string, change: (text: string) => string): void {
  const before = readFileSync(join(root, path), 'utf8');
  const after = change(before);
  expect(after).not.toBe(before);
  writeFileSync(join(root, path), after);
}

const verify = (root: string, id = ID) => expect(runVerify({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);

/** Archive the change and give its archive folder, project-relative. */
function archive(root: string, id = ID): string {
  expect(runArchive({ cwd: root, change: id, runner: passingRunner })).toMatchObject({ exitCode: 0 });
  const name = readdirSync(join(root, CHANGES, 'archive')).find((folder) => folder.slice(11) === id);
  return `${CHANGES}/archive/${name}`;
}

const standard = () => project(flow2Files(ID));
/** At high risk with a row left unchecked, so an acceptance is asked. */
const high = () => project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));

/** A change approved and accepted on the base, archived in the pull request. */
function accepted(): PullRequest & { folder: string } {
  const head = high();
  makeVerified(head, ID);
  const base = baseOf(head);
  return { base, head, folder: archive(head) };
}

/** A change approved on the base, verified and archived in the pull request. */
function approved(): PullRequest & { folder: string } {
  const head = standard();
  approveIntentAs(head, ID);
  const base = baseOf(head);
  verify(head);
  return { base, head, folder: archive(head) };
}

const added: Case[] = [
  [
    'an approval',
    () => {
      const head = standard();
      const base = baseOf(head);
      makeVerified(head, ID);
      return { base, head, finding: `${archive(head)}/change.yaml: approvals changed` };
    },
  ],
  [
    'an acceptance',
    () => {
      const head = high();
      approveIntentAs(head, ID);
      verify(head);
      const base = baseOf(head);
      decideAs(head, ID, 'accept-with-gaps');
      return { base, head, finding: `${archive(head)}/change.yaml: reviews changed` };
    },
  ],
  [
    'a review and approvals of the earlier workflow',
    () => {
      // No command archives such a change any more: the records are written as text, as a person could.
      const files = earlierFiles(ID);
      const head = project(files);
      const base = baseOf(head);
      const folder = `${CHANGES}/archive/2026-12-01-${ID}`;
      mkdirSync(join(head, CHANGES, 'archive'), { recursive: true });
      renameSync(join(head, DIR), join(head, folder));
      write(head, {
        [`${folder}/change.yaml`]: `${files[`${DIR}/change.yaml`]}  - seq: 5\n    step: archive\n    by: A Reviewer\n    at: 2026-12-01T10:00:00.000Z\n    digest: ${'b2'.repeat(32)}\nreviews:\n  - seq: 4\n    n: 1\n    decision: accept\n`,
        [`${folder}/reviews/01/fidelity.md`]: '# Fidelity\n',
        'openintend/intents/cap/intent.md': files[`${DIR}/intents/cap/intent.md`],
        'openintend/intents/cap/capability.yaml': 'risk: standard\n',
        'openintend/ledger.jsonl': `${JSON.stringify({ v: 2, id: ID, date: '2026-12-01', risk: 'standard', decision: 'accept' })}\n`,
      });
      return { base, head, finding: `${folder}/reviews/` };
    },
  ],
];

test.each(added)('added and archived: %s fails without the label and is a notice with it', (_name, make) => {
  const { base, head, finding } = make();
  const without = guard({ base, head });
  expect(without.violations.join('\n')).toContain(finding);
  expect(without.ownerStep).toEqual(without.violations);
  const withLabel = guard({ base, head, allowOwnerStep: true });
  expect(withLabel.violations).toEqual([]);
  expect(withLabel.notices).toEqual(without.violations);
});

/** The first record file under an archive folder's `reviews/`, project-relative. */
function recordFile(head: string, folder: string): string {
  const [snapshot] = readdirSync(join(head, folder, 'reviews'));
  const inside = `${folder}/reviews/${snapshot}`;
  const [file] = readdirSync(join(head, inside), { withFileTypes: true }).filter((entry) => entry.isFile());
  return `${inside}/${file.name}`;
}

const altered: Case[] = [
  [
    'an altered approval',
    () => {
      const { base, head, folder } = approved();
      edit(head, `${folder}/change.yaml`, (text) => text.replace('test:reviewer', 'someone else'));
      return { base, head, finding: `${folder}/change.yaml: approvals changed` };
    },
  ],
  [
    'an approval replaced by one for another intent',
    () => {
      const head = standard();
      const unapproved = readFileSync(join(head, DIR, 'change.yaml'), 'utf8');
      approveIntentAs(head, ID);
      const base = baseOf(head);
      write(head, { [`${DIR}/change.yaml`]: unapproved });
      edit(head, `${DIR}/intents/cap/intent.md`, (text) => text.replace('Something is true.', 'Something else is true.'));
      makeVerified(head, ID);
      return { base, head, finding: `${archive(head)}/change.yaml: approvals changed` };
    },
  ],
  [
    'a removed approval',
    () => {
      const { base, head, folder } = approved();
      edit(head, `${folder}/change.yaml`, (text) => text.slice(0, text.indexOf('approvals:')));
      return { base, head, finding: `${folder}/change.yaml: approvals changed` };
    },
  ],
  [
    'an altered acceptance',
    () => {
      const { base, head, folder } = accepted();
      edit(head, `${folder}/change.yaml`, (text) => text.replace('because', 'all is well'));
      return { base, head, finding: `${folder}/change.yaml: reviews changed` };
    },
  ],
  [
    'an altered record file',
    () => {
      const { base, head, folder } = accepted();
      const file = recordFile(head, folder);
      edit(head, file, (text) => `${text}\nedited\n`);
      return { base, head, finding: `${file}: ` };
    },
  ],
  [
    'a removed record file',
    () => {
      const { base, head, folder } = accepted();
      const file = recordFile(head, folder);
      rmSync(join(head, file));
      return { base, head, finding: `${file}: ` };
    },
  ],
];

test.each(altered)('altered or removed on the way to the archive: %s fails with and without the label', (_name, make) => {
  const { base, head, finding } = make();
  for (const allowOwnerStep of [false, true]) {
    expect(guard({ base, head, allowOwnerStep }).violations.join('\n')).toContain(finding);
  }
});

/**
 * A git project whose branch archived `c1`, undid the archive and archived again. The
 * approval is on the base branch; `between` runs after the undo.
 */
function undone(between: (root: string) => void): string {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  commitAll(root, 'base');
  const origin = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-origin-')));
  git(root, 'clone', '--quiet', '--bare', root, origin);
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'fetch', '--quiet', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'switch', '--quiet', '-c', 'work');
  verify(root, 'c1');
  archive(root, 'c1');
  commitAll(root, 'archive');
  expect(runArchive({ cwd: root, change: 'c1', undo: true })).toMatchObject({ exitCode: 0 });
  between(root);
  archive(root, 'c1');
  commitAll(root, 'archive again');
  return root;
}

const runs = (root: string) =>
  ['', '1'].map((label) => runGuard({ cwd: root, base: 'origin/main', env: { GUARD_ALLOW_OWNER_STEP: label } }));

test('an approval after an undo is reported when the change is archived again', () => {
  const [without, withLabel] = runs(undone((root) => approveIntentAs(root, 'c1', 'someone else')));
  expect(without.exitCode).toBe(1);
  expect(without.stdout).toMatch(/error: openintend\/changes\/archive\/[\d-]+-c1\/change\.yaml: approvals changed/);
  expect(withLabel.exitCode).toBe(0);
  expect(withLabel.stdout).toMatch(/notice: .*approvals changed/);
});

const unknown: Array<[string, () => PullRequest]> = [
  [
    'opened, approved and archived',
    () => {
      const head = project();
      const base = baseOf(head);
      write(head, flow2Files(ID));
      makeVerified(head, ID);
      archive(head);
      return { base, head };
    },
  ],
  [
    'renamed, approved and archived',
    () => {
      const head = standard();
      const base = baseOf(head);
      renameSync(join(head, DIR), join(head, CHANGES, 'other'));
      edit(head, `${CHANGES}/other/change.yaml`, (text) => text.replace(`id: ${ID}`, 'id: other'));
      makeVerified(head, 'other');
      archive(head, 'other');
      return { base, head };
    },
  ],
];

test.each(unknown)('a change not on the base, %s, fails with and without the label', (_name, make) => {
  const { base, head } = make();
  for (const allowOwnerStep of [false, true]) {
    expect(guard({ base, head, allowOwnerStep }).violations.join('\n')).toContain('changed outside an archive');
  }
});

test('an approval behind a link is reported, and the label covers it', () => {
  const head = standard();
  const base = baseOf(head);
  approveIntentAs(head, ID);
  mkdirSync(join(head, 'elsewhere'));
  renameSync(join(head, DIR), join(head, 'elsewhere', ID));
  symlinkSync(`../../elsewhere/${ID}`, join(head, DIR));
  const without = guard({ base, head });
  expect(without.violations).toEqual([expect.stringContaining(`${DIR}/change.yaml: approvals changed`)]);
  const withLabel = guard({ base, head, allowOwnerStep: true });
  expect(withLabel.violations).toEqual([]);
  expect(withLabel.notices).toEqual(without.violations);
});

test.each([
  ['an approved change', approved],
  ['an accepted change', accepted],
])('archiving %s whose records are on the base needs no label', (_name, make) => {
  expect(guard(make())).toEqual({ violations: [], notices: [], ownerStep: [], closedGates: [] });
});

test('archiving again after an undo needs no label', () => {
  const [without] = runs(undone(() => {}));
  expect(without).toMatchObject({ exitCode: 0, stdout: 'Workflow guard: ok' });
});
