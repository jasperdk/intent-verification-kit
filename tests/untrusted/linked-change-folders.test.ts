// linked-change-folders (untrusted-pull-requests): a change folder is a plain folder, and
// nothing in the project folder is a link a pull request adds.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { openChangeIds } from '../../src/change/load.js';
import { requestHolders } from '../../src/change/request.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import * as guardModule from '../../src/guard/guard.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';
import { withCurrentReadme } from '../helpers/readme.js';
import { commit, judge, repository } from './fixture.js';

// These tests start processes (git, the CLI): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 120_000 });

const CHANGES = 'ivk/changes';
const LINK = /is a link/;
const errorAt = (path: string) => new RegExp(`^::error::${path.replace(/[.]/g, '\\.')}: .*is a link`, 'm');

/** Move `path` to `to` inside the project and put a relative link to it in its place. */
function linkTo(root: string, path: string, to: string): void {
  mkdirSync(dirname(join(root, to)), { recursive: true });
  renameSync(join(root, path), join(root, to));
  symlinkSync(`${'../'.repeat(path.split('/').length - 1)}${to}`, join(root, path));
}

/** Canonical capabilities whose one check fails, each touched by one change: `plain` a folder, `linked` a link. */
function twoChanges(): string {
  const canonical = (capability: string) => ({
    [`ivk/intents/${capability}/intent.md`]: INTENT_OK,
    [`ivk/intents/${capability}/spec.md`]: SPEC_OK,
    [`ivk/intents/${capability}/capability.yaml`]: 'risk: standard\n',
  });
  const root = project({
    ...canonical('cap'),
    ...canonical('other'),
    ...flow2Files('plain', { capability: 'cap', extra: 'request: 11\n' }),
    ...flow2Files('linked', { capability: 'other', extra: 'request: 12\n' }),
  });
  approveIntentAs(root, 'plain');
  approveIntentAs(root, 'linked');
  linkTo(root, `${CHANGES}/linked`, 'elsewhere/linked');
  return root;
}

test('every list leaves out a linked change folder', () => {
  const root = twoChanges();
  // The one list every command reads.
  expect(openChangeIds(root)).toEqual(['plain']);
  // status
  const status = JSON.parse(runStatus({ cwd: root, json: true }).stdout) as { changes: Array<{ change: string }> };
  expect(status.changes.map((c) => c.change)).toEqual(['plain']);
  // verify: a failing canonical check is pending only for the capability an approved open change touches.
  const verify = runVerify({ cwd: root, runner: (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'fails' }) });
  const lines = (verify.stdout + verify.stderr).split('\n');
  expect(lines.some((line) => /pending/.test(line) && /plain/.test(line)), verify.stdout + verify.stderr).toBe(true);
  expect(lines.some((line) => /pending/.test(line) && /linked/.test(line)), verify.stdout + verify.stderr).toBe(false);
  // The request check.
  expect(requestHolders(root).map((holder) => holder.id)).toEqual(['plain']);
  // The guard.
  const guardList = (guardModule as unknown as { openChanges?: (root: string) => string[] }).openChanges;
  expect(guardList?.(root)).toEqual(['plain']);
  // validate reports the link as an error, and validates the plain change only.
  withCurrentReadme(root);
  const validate = runValidate({ cwd: root, json: true });
  expect(validate.exitCode).toBe(1);
  const files = (JSON.parse(validate.stdout) as { files: Array<{ path: string; issues: Array<{ level: string; code: string; message: string }> }> }).files;
  const link = files.find((file) => file.path === `${CHANGES}/linked`);
  expect(link?.issues).toEqual([expect.objectContaining({ level: 'error', code: 'change-folder-link' })]);
  expect(link?.issues[0].message).toMatch(LINK);
  expect(files.filter((file) => file.path.startsWith(`${CHANGES}/linked/`))).toEqual([]);
  expect(files.some((file) => file.path.startsWith(`${CHANGES}/plain/`))).toBe(true);
  const human = runValidate({ cwd: root });
  expect(human.exitCode).toBe(1);
  expect(human.stdout + human.stderr).toMatch(/ivk\/changes\/linked.*is a link/);
});

test('a command that names a linked change folder exits 2', () => {
  const root = twoChanges();
  // A link that leads nowhere, and one that leads to a folder that is no change, are links all the same.
  symlinkSync('../../nowhere', join(root, CHANGES, 'dangling'));
  for (const id of ['linked', 'dangling']) {
    const commands = [
      ['status', id],
      ['gate', id, 'intent'],
      ['verify', id],
      ['loop', id],
      ['block', id, '--reason', 'stuck'],
      ['archive', id],
    ];
    for (const args of commands) {
      const r = cli(root, args);
      const shown = `ivk ${args.join(' ')}\n${r.stdout}${r.stderr}`;
      expect(r.exitCode, shown).toBe(2);
      expect(r.stderr, shown).toContain(`the change folder ${CHANGES}/${id} is a link`);
      expect(r.stderr, shown).toContain('put the folder itself there');
    }
  }
  // Nothing was written behind the link.
  expect(() => readFileSync(join(root, 'elsewhere/linked/loop.yaml'))).toThrow();
  // The plain change is read as before.
  expect(cli(root, ['gate', 'plain', 'intent']).exitCode).toBe(0);
});

test('a change folder replaced by a link inside the project is a finding', () => {
  for (const approved of [false, true]) {
    const root = repository(flow2Files('demo'), undefined, { prepare: (r) => (approved ? approveIntentAs(r, 'demo') : undefined) });
    const before = readFileSync(join(root, CHANGES, 'demo/change.yaml'), 'utf8');
    linkTo(root, `${CHANGES}/demo`, 'elsewhere/demo');
    // No file was changed: the link leads to the same contents.
    expect(readFileSync(join(root, CHANGES, 'demo/change.yaml'), 'utf8')).toBe(before);
    commit(root, 'link the change folder');
    for (const label of [false, true]) {
      const r = judge(root, { label, actions: true });
      expect(r.exitCode, `approved ${approved}, label ${label}\n${r.out}`).toBe(1);
      expect(r.out, `approved ${approved}, label ${label}`).toMatch(errorAt(`${CHANGES}/demo`));
      expect(r.out).toContain('put the folder or file itself there');
    }
  }
});

test('a link inside the project is reported at every level of the project folder', () => {
  const files = {
    ...flow2Files('demo', { capability: 'other' }),
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: standard\n',
  };
  const levels: Array<[string, string]> = [
    ['ivk', 'kept'],
    ['ivk/changes', 'kept/changes'],
    ['ivk/intents/cap', 'kept/cap'],
    ['ivk/changes/demo/design.md', 'kept/design.md'],
    // A link to a place inside the project folder itself.
    ['ivk/changes/demo/specs', 'ivk/kept-specs'],
  ];
  for (const [path, to] of levels) {
    const root = repository(files, undefined, { prepare: (r) => approveIntentAs(r, 'demo') });
    linkTo(root, path, to);
    commit(root, `link ${path}`);
    for (const label of [false, true]) {
      const r = judge(root, { label, actions: true });
      expect(r.exitCode, `${path}, label ${label}\n${r.out}`).toBe(1);
      expect(r.out, `${path}, label ${label}`).toMatch(errorAt(path));
    }
  }
  // A link outside the project folder that stays within the project stays allowed.
  const root = repository({ ...files, 'docs/real.md': 'text\n' }, undefined, { prepare: (r) => approveIntentAs(r, 'demo') });
  symlinkSync('real.md', join(root, 'docs/alias.md'));
  commit(root, 'a link outside the project folder');
  const r = judge(root, { actions: true });
  expect(r.exitCode, r.out).toBe(0);
});

const LOOP = 'events:\n  - at: 2026-12-01T10:00:00.000Z\n    type: round\n    run: null\n';
const REFUSED = 'at: 2026-12-01T10:00:00.000Z\nreason: a check fails\n';
/** Each edit behind the link, and the finding it gets today. */
const EDITS: Array<[string, (dir: string) => void, RegExp]> = [
  [
    'an approved file',
    (dir) => writeFileSync(join(dir, 'intents/cap/intent.md'), INTENT_OK.replace('why', 'another reason')),
    /^::error::demo: the "intent" gate was open and is now closed/m,
  ],
  [
    'loop.yaml',
    (dir) => writeFileSync(join(dir, 'loop.yaml'), LOOP.replace('round', 'blocked')),
    /^::error::ivk\/changes\/demo\/loop\.yaml: an event recorded earlier was removed or changed/m,
  ],
  [
    'refused.yaml',
    (dir) => writeFileSync(join(dir, 'refused.yaml'), REFUSED),
    /^::error::ivk\/changes\/demo\/refused\.yaml: added, altered or removed/m,
  ],
];

/** An approved change `demo` with a loop record, whose folder the pull request turns into a link and edits behind it. */
function linkedAndEdited(edit: (dir: string) => void): string {
  const root = repository({ ...flow2Files('demo'), [`${CHANGES}/demo/loop.yaml`]: LOOP }, undefined, { prepare: (r) => approveIntentAs(r, 'demo') });
  linkTo(root, `${CHANGES}/demo`, 'elsewhere/demo');
  edit(join(root, 'elsewhere/demo'));
  commit(root, 'link and edit');
  return root;
}

/** A repository whose base already holds the change folder `demo` as a link inside the project. */
const linkedOnBase = (more: Record<string, string> = {}) =>
  repository({ ...flow2Files('demo'), ...more }, undefined, {
    prepare: (r) => {
      approveIntentAs(r, 'demo');
      linkTo(r, `${CHANGES}/demo`, 'elsewhere/demo');
    },
  });

test('a link beside an edit behind it: both are findings, and the label covers neither the link nor a record', () => {
  for (const [name, edit, finding] of EDITS) {
    const made = linkedAndEdited(edit);
    const both = judge(made, { actions: true });
    expect(both.exitCode, `${name}\n${both.out}`).toBe(1);
    expect(both.out, name).toMatch(finding);
    expect(both.out, name).toMatch(errorAt(`${CHANGES}/demo`));
    const labelled = judge(made, { label: true, actions: true });
    expect(labelled.exitCode, `${name}, label\n${labelled.out}`).toBe(1);
    expect(labelled.out, name).toMatch(errorAt(`${CHANGES}/demo`));
    if (name !== 'an approved file') expect(labelled.out, name).toMatch(finding);
  }
});

test('a link the base already holds is left to validate', () => {
  const root = linkedOnBase();
  write(root, { 'notes.md': 'a file elsewhere\n' });
  commit(root, 'a file elsewhere');
  for (const label of [false, true]) {
    const r = judge(root, { label, actions: true });
    expect(r.out, `label ${label}`).not.toMatch(LINK);
    expect(r.exitCode, `label ${label}\n${r.out}`).toBe(0);
  }
  withCurrentReadme(root);
  const validate = runValidate({ cwd: root });
  expect(validate.exitCode).toBe(1);
  expect(validate.stdout + validate.stderr).toMatch(/ivk\/changes\/demo.*is a link/);
});

test('findings behind a linked change folder stay', () => {
  // A baseline: each of these is a finding before linked-change-folders too. That the link is reported
  // beside it is the test "a change folder replaced by a link inside the project is a finding".
  expect(INTENT_OK).toContain('why');
  for (const [name, edit, finding] of EDITS) {
    // The pull request makes the link and edits behind it.
    const made = linkedAndEdited(edit);
    const both = judge(made, { actions: true });
    expect(both.exitCode, `${name}\n${both.out}`).toBe(1);
    expect(both.out, name).toMatch(finding);
    // The label does not cover an edit of a record.
    if (name !== 'an approved file') expect(judge(made, { label: true, actions: true }).out, name).toMatch(finding);

    // The base holds the link already: the edit behind it is the finding it was.
    const held = linkedOnBase({ [`${CHANGES}/demo/loop.yaml`]: LOOP });
    edit(join(held, 'elsewhere/demo'));
    commit(held, `edit ${name} behind the link`);
    const r = judge(held, { actions: true });
    expect(r.exitCode, `${name}, link on the base\n${r.out}`).toBe(1);
    expect(r.out, `${name}, link on the base`).toMatch(finding);
  }
  // Removing the file through the link is a finding too.
  const root = linkedOnBase({ [`${CHANGES}/demo/refused.yaml`]: REFUSED });
  rmSync(join(root, 'elsewhere/demo/refused.yaml'));
  commit(root, 'remove the record');
  expect(judge(root, { actions: true }).out).toMatch(EDITS[2][2]);
});

/** A copy of `root` that keeps each link as written, so that it leads where it leads in the copy. */
function linkedCopy(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-linked-head-')));
  cpSync(root, copy, { recursive: true, verbatimSymlinks: true });
  return copy;
}

test('a request behind a link the base holds is still judged, and the linked folder covers nothing', () => {
  // The review of #770: rule T left a linked change folder out, while the zone and coverage rules still
  // took its intent gate, which the policy opens as soon as change.yaml names a request.
  const config =
    'version: 1\ndefault_risk: standard\nowners: ["owner-one"]\nforce_high:\n  - "src/**"\n' +
    'risk:\n  high:\n    intent: policy\n    request: required\n';
  const intent = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
  const base = project({ ...flow2Files('x', { risk: 'high', intent }), 'src/a.ts': 'a\n' }, config);
  linkTo(base, `${CHANGES}/x`, 'elsewhere/x');
  const head = linkedCopy(base);
  // Behind the link, the pull request names a request; beside it, it edits code in the zone.
  const yaml = join(head, 'elsewhere/x/change.yaml');
  writeFileSync(yaml, `${readFileSync(yaml, 'utf8')}request: 12\n`);
  write(head, { 'src/a.ts': 'changed\n' });
  // GitHub answers with an issue whose title names another change: the request does not count.
  const notCounting = () => ({
    kind: 'Issue' as const,
    repository: 'acme/tool',
    baseRepository: 'acme/tool',
    title: 'other: something else',
    createdAt: '2026-12-20T10:00:00Z',
    state: 'OPEN' as const,
    stateReason: null,
    labels: ['ivk-request'],
    label: { createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:00:00Z' },
    events: [{ type: 'labeled' as const, label: 'ivk-request', actor: 'owner-one', at: '2026-12-20T10:00:10Z' }],
    edits: [],
  });
  const r = guardModule.guard({ base, head, askRequest: notCounting } as Parameters<typeof guardModule.guard>[0]);
  const all = r.violations.join('\n');
  // The request finding the guard gave before this change.
  expect(all).toMatch(/ivk\/changes\/x\/change\.yaml: request #12 does not count for "x"/);
  // A folder that is a link is no change: it covers no work in the zone.
  expect(all).toMatch(/^src\/a\.ts: in the zone "src\/\*\*"/m);
});
