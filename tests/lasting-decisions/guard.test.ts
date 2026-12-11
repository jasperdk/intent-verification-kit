import { symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { runGuard } from '../../src/commands/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { archive, archived, canonicalOf, commitAll, criterion, deltaChange, H, INTENT, INTENT_FILE, M, projectWith, read, ready, SPEC, SPEC_FILE, withOrigin } from './setup.js';

// Each test makes projects, some with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const guard = (root: string, env: NodeJS.ProcessEnv = {}) => runGuard({ cwd: root, base: 'origin/main', env });
const NOTICE = 'notice: h: archiving m in this pull request closed its "intent" gate (canonical changed: cap: Outcome "O" altered by another archive)';

/** Archive a change that is ready on main, with the decisions made there: the branch adds none of its own. */
function archiveReady(root: string, id: string): void {
  expect(archive(root, id)).toMatchObject({ exitCode: 0, stderr: '' });
}

/** `h` approved and `m` ready on main; on the branch `m` is archived, which closes the gate of `h`. */
function closing(files: Record<string, string> = {}): string {
  const root = projectWith(H, M, files);
  approveIntentAs(root, 'h');
  ready(root, 'm');
  withOrigin(root);
  archiveReady(root, 'm');
  commitAll(root, 'archive m');
  return root;
}

test('an archive that closes the gate of another change passes with a notice naming both', () => {
  const root = closing();
  const r = guard(root);
  expect(r.stdout).toContain(NOTICE);
  expect(r.stdout).not.toContain('error:');
  expect(r.stdout).toContain('Workflow guard: ok');
  expect(r.exitCode).toBe(0);
  // The other change is closed all the same, until a person approves it.
  expect(runGate({ cwd: root, change: 'h', step: 'intent' }).exitCode).toBe(1);
  approveIntentAs(root, 'h');
  expect(runGate({ cwd: root, change: 'h', step: 'intent' }).exitCode).toBe(0);
});

test('the notice is printed with the label too and is not counted as covered by it', () => {
  const r = guard(closing(), { GUARD_ALLOW_OWNER_STEP: '1' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain(NOTICE);
  expect(r.stdout).not.toContain('The label "owner-step" covered');
});

test('in GitHub Actions the notice is an annotation', () => {
  expect(guard(closing(), { GITHUB_ACTIONS: 'true' }).stdout).toContain(`::${NOTICE.replace('notice: ', 'notice::')}`);
});

/** The pull request passes as it is, and fails once `act` was done on it too. */
function failsAfter(act: (root: string) => void, files: Record<string, string> = {}, env: NodeJS.ProcessEnv = {}): string {
  const root = closing(files);
  expect(guard(root, env).exitCode).toBe(0);
  act(root);
  const r = guard(root, env);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('error: h: the "intent" gate was open and is now closed');
  expect(r.stdout).not.toContain(NOTICE);
  return r.stdout;
}

test('a changed file of the other change makes the closed gate a finding again', () => {
  failsAfter((root) => write(root, { 'openintend/changes/h/intents/cap/delta.md': `${read(root, 'openintend/changes/h/intents/cap/delta.md')}\n` }));
  failsAfter((root) => write(root, { 'openintend/changes/h/design.md': '# Design\n' }));
  failsAfter((root) => symlinkSync('change.yaml', join(root, 'openintend/changes/h/link')));
});

test('a file of the other change that differs only in bytes that are not text makes it a finding again', () => {
  const root = projectWith(H, M);
  approveIntentAs(root, 'h');
  ready(root, 'm');
  writeFileSync(join(root, 'openintend/changes/h/notes.bin'), Buffer.from([0xff, 0x00]));
  withOrigin(root);
  archiveReady(root, 'm');
  expect(guard(root).exitCode).toBe(0);
  writeFileSync(join(root, 'openintend/changes/h/notes.bin'), Buffer.from([0xfe, 0x00]));
  expect(guard(root).exitCode).toBe(1);
});

test('canonical text the archive did not write makes the closed gate a finding again', () => {
  // The guard lets a canonical file of an archived capability change; here the text is not what the archive gives.
  failsAfter((root) => write(root, { [INTENT_FILE]: read(root, INTENT_FILE).replace('Something is always true.', 'Nothing is true.') }));
  failsAfter((root) => write(root, { [INTENT_FILE]: read(root, INTENT_FILE).replace('It is fast.', 'It is slow.') }));
});

test('an intent that was altered before it was archived makes the closed gate a finding again', () => {
  failsAfter((root) => {
    const delta = 'openintend/changes/archive/2026-12-10-m/intents/cap/delta.md';
    write(root, {
      [delta]: read(root, delta).replace('Something is always true.', 'Nothing is true.'),
      [INTENT_FILE]: read(root, INTENT_FILE).replace('Something is always true.', 'Nothing is true.'),
    });
  });
});

test('an edit of a canonical file outside the archive keeps its own finding beside the closed gate', () => {
  const root = projectWith(H, M, deltaChange('k', { capability: 'cap', intent: '## MODIFIED Outcomes\n### Outcome: O\nkk\n' }), canonicalOf('cap2'));
  approveIntentAs(root, 'h');
  withOrigin(root);
  write(root, { [INTENT_FILE]: read(root, INTENT_FILE).replace('Something is true.', 'Something is false.') });
  const r = guard(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('error: h: the "intent" gate was open and is now closed');
  expect(r.stdout).toContain(`${INTENT_FILE}: changed outside an archive`);
});

test('the label does not turn an edited change into a notice', () => {
  failsAfter(
    (root) => {
      write(root, { 'openintend/changes/h/intents/cap/delta.md': `${read(root, 'openintend/changes/h/intents/cap/delta.md')}\n` });
      write(root, { 'openintend/changes/h/design.md': '# Design\n' });
    },
    {},
    { GUARD_ALLOW_OWNER_STEP: '1' },
  );
});

test('two archives in one pull request, one on top of the other, still give the notice', () => {
  const m2 = deltaChange('m2', {
    intent: '## MODIFIED Outcomes\n### Outcome: O\nSomething is never false.\n',
    spec: `## MODIFIED Criteria\n${criterion('C', 'O', 'It SHALL never fail.', 'check-s')}`,
  });
  const root = projectWith(H, M, m2);
  approveIntentAs(root, 'h');
  ready(root, 'm');
  withOrigin(root);
  archiveReady(root, 'm');
  // m2 names the item m altered, so it is approved once m is archived: by the owner, in their own pull request.
  approveIntentAs(root, 'm2');
  archived(root, 'm2');
  const r = guard(root);
  expect(r.stdout).toContain('notice: h: archiving m, m2 in this pull request closed its "intent" gate');
  expect(r.stdout).not.toContain('error: h:');
});

test('a change bound to a whole canonical intent is reported with the capability that moved', () => {
  const dir = 'openintend/changes/whole';
  const { [`${dir}/intents/cap/delta.md`]: _i, [`${dir}/specs/cap/delta.md`]: _s, ...rest } = deltaChange('whole', { intent: 'x', spec: 'x' });
  const root = project({
    ...canonicalOf('cap'),
    ...M,
    ...rest,
    [`${dir}/intents/cap/intent.md`]: INTENT,
    [`${dir}/specs/cap/spec.md`]: SPEC,
  });
  approveIntentAs(root, 'whole');
  ready(root, 'm');
  withOrigin(root);
  archiveReady(root, 'm');
  const r = guard(root);
  expect(r.stdout).toContain('notice: whole: archiving m in this pull request closed its "intent" gate (canonical changed: cap: the canonical intent changed)');
  expect(r.exitCode).toBe(0);
  expect(read(root, SPEC_FILE)).toContain('It SHALL always work.');
});
