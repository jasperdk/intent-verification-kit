import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGuard } from '../../src/commands/guard.js';
import { runLedger } from '../../src/commands/ledger.js';
import { project, snapshot, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { archive, archived, canonicalOf, commitAll, deltaChange, git, H, INTENT_FILE, LEDGER, NOW, onMain, read, ready, SPEC_FILE, U, verify, withOrigin } from './setup.js';

// Each test makes projects, some with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const adds = (id: string, capability: string) =>
  deltaChange(id, {
    capability,
    intent: `## ADDED Constraints\n### Constraint: From ${id}\nIt is ${id}.\n`,
    spec: `## ADDED Constraint Checks\n### Constraint: From ${id}\n- CHECK: \`check-${id}\`\n`,
  });

/** On `cap`: `h` and the unrelated `u`. On `cap2`: `far` and `far2`. All ready on main; `work` is the branch. */
function started(...also: Array<Record<string, string>>): string {
  const root = project(Object.assign({}, canonicalOf('cap'), canonicalOf('cap2'), H, U, adds('far', 'cap2'), adds('far2', 'cap2'), ...also));
  for (const id of ['h', 'u', 'far', 'far2']) ready(root, id);
  withOrigin(root);
  git(root, 'config', 'user.name', 'test');
  git(root, 'config', 'user.email', 'test@example.com');
  return root;
}
const archiveAndCommit = (root: string, id: string) => {
  const r = archive(root, id);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  commitAll(root, `archive ${id}`);
};
/** Merge the default branch; true when git stopped with a conflict. */
function merge(root: string): boolean {
  try {
    git(root, 'merge', '--no-edit', 'origin/main');
    return false;
  } catch {
    return true;
  }
}
/** The branch archived `h`; main archived `id` meanwhile; the merge stopped on the ledger. */
function merging(id: string, ...also: Array<Record<string, string>>): string {
  const root = started(...also);
  archiveAndCommit(root, 'h');
  onMain(root, () => archived(root, id));
  expect(merge(root)).toBe(true);
  expect(read(root, LEDGER)).toContain('<<<<<<<');
  return root;
}
const ids = (root: string) => read(root, LEDGER).trim().split('\n').map((l) => (JSON.parse(l) as { id: string }).id);
const ledgerOk = (root: string) => expect(runLedger({ cwd: root, check: true })).toMatchObject({ exitCode: 0 });
const FOLLOWED = "h: already archived; its ledger line now follows the default branch's";
/** Refused, and not one file changed. */
function refused(root: string, change = 'h'): string {
  const was = snapshot(join(root, 'openintend'));
  const r = archive(root, change);
  expect(r.stdout).toBe('');
  expect(r.exitCode).toBe(1);
  expect(snapshot(join(root, 'openintend'))).toEqual(was);
  return r.stderr;
}
/** The order the refusal prints, in the order it prints it. */
function printsTheOrder(stderr: string): void {
  const at = [
    'leave the merge',
    'git merge --abort',
    'the commit before it',
    'openintend archive h --undo',
    'commit',
    'merge origin/main',
    'openintend verify h',
    'openintend archive h',
  ].reduce<number>((from, words) => {
    const found = stderr.indexOf(words, from);
    expect(found, `"${words}" in its place in:\n${stderr}`).toBeGreaterThanOrEqual(from);
    return found + words.length;
  }, 0);
  expect(at).toBeGreaterThan(0);
}

test('during the merge the ledger line follows the default branch and the archive stands', () => {
  const root = merging('far');
  const was = snapshot(join(root, 'openintend'));
  const r = runArchive({
    cwd: root,
    change: 'h',
    now: NOW,
    runner: () => {
      throw new Error('a check was run');
    },
  });
  expect(r).toMatchObject({ exitCode: 0, stdout: FOLLOWED, stderr: '' });
  const { 'ledger.jsonl': _was, ...rest } = was;
  const { 'ledger.jsonl': ledger, ...now } = snapshot(join(root, 'openintend'));
  expect(now).toEqual(rest);
  expect(ids(root)).toEqual(['far', 'h']);
  ledgerOk(root);
  // The default branch's lines are byte for byte what they are there; of the branch's line only prev changed.
  const theirs = `${git(root, 'show', 'origin/main:openintend/ledger.jsonl')}\n`;
  expect(ledger.startsWith(theirs)).toBe(true);
  const mine = JSON.parse(git(root, 'show', 'HEAD:openintend/ledger.jsonl')) as Record<string, unknown>;
  const { prev, ...line } = JSON.parse(ledger.slice(theirs.length)) as Record<string, unknown>;
  const { prev: before, ...own } = mine;
  expect(line).toEqual(own);
  expect(before).toBeNull();
  expect(prev).toBe(createHash('sha256').update(theirs.trim()).digest('hex'));
  // Both changes are published and the guard accepts the branch.
  commitAll(root, 'merge main');
  expect(read(root, INTENT_FILE)).toContain('### Outcome: N');
  expect(read(root, 'openintend/intents/cap2/intent.md')).toContain('From far');
  expect(existsSync(join(root, 'openintend/changes/h'))).toBe(false);
  expect(runGuard({ cwd: root, base: 'origin/main', env: {} })).toMatchObject({ exitCode: 0 });
  // Asked again it has nothing to do.
  expect(archive(root, 'h')).toMatchObject({ exitCode: 0, stdout: 'h: already archived; nothing written' });
});

test('after the merge is committed with both lines kept, the line is put in order too', () => {
  for (const flip of [false, true]) {
    const root = merging('far');
    const lines = read(root, LEDGER).split('\n').filter((l) => l.startsWith('{'));
    writeFileSync(join(root, LEDGER), `${(flip ? lines.reverse() : lines).join('\n')}\n`);
    commitAll(root, 'merge main');
    expect(runLedger({ cwd: root, check: true }).exitCode).toBe(1);
    expect(archive(root, 'h')).toMatchObject({ exitCode: 0, stdout: FOLLOWED });
    expect(ids(root)).toEqual(['far', 'h']);
    ledgerOk(root);
  }
});

test('a conflict git shows with the text both sides started from is read too', () => {
  const root = started();
  archiveAndCommit(root, 'u');
  git(root, 'push', '-q', 'origin', 'work:main');
  git(root, 'fetch', '-q', 'origin');
  archiveAndCommit(root, 'h');
  git(root, 'branch', '-f', 'main', 'origin/main');
  onMain(root, () => archived(root, 'far'));
  git(root, 'config', 'merge.conflictStyle', 'diff3');
  expect(merge(root)).toBe(true);
  expect(read(root, LEDGER)).toContain('|||||||');
  expect(archive(root, 'h')).toMatchObject({ exitCode: 0, stdout: FOLLOWED });
  expect(ids(root)).toEqual(['u', 'far', 'h']);
  ledgerOk(root);
});

test('it follows as often as the default branch moves, and keeps every line of the branch', () => {
  const root = started();
  archiveAndCommit(root, 'h');
  // A second archive of the branch on the same capability: the files are those of the later line.
  archiveAndCommit(root, 'u');
  onMain(root, () => archived(root, 'far'));
  expect(merge(root)).toBe(true);
  expect(archive(root, 'h')).toMatchObject({ exitCode: 0, stdout: FOLLOWED });
  commitAll(root, 'merge main');
  expect(ids(root)).toEqual(['far', 'h', 'u']);
  onMain(root, () => archived(root, 'far2'));
  expect(merge(root)).toBe(true);
  expect(archive(root, 'u').exitCode).toBe(0);
  commitAll(root, 'merge main again');
  expect(ids(root)).toEqual(['far', 'far2', 'h', 'u']);
  ledgerOk(root);
});

test('with --json it says that the line was moved, and a refusal lists its reasons', () => {
  const root = merging('far');
  const ok = runArchive({ cwd: root, change: 'h', runner: passingRunner, json: true });
  expect(JSON.parse(ok.stdout)).toEqual({ change: 'h', archived: true, alreadyArchived: true, followed: true });
  const same = merging('u');
  const no = runArchive({ cwd: same, change: 'h', runner: passingRunner, json: true });
  expect(no.exitCode).toBe(1);
  expect(JSON.parse(no.stdout)).toMatchObject({ change: 'h', archived: true, alreadyArchived: true, refusals: [expect.stringContaining('cap')] });
});

/** Undo, commit, merge, verify, archive: the order after the merge was left. */
function startOver(root: string): void {
  expect(runArchive({ cwd: root, change: 'h', undo: true }).stderr).toBe('');
  commitAll(root, 'take back the archive of h');
  expect(merge(root)).toBe(false);
  verify(root, 'h');
  archiveAndCommit(root, 'h');
  // Both changes are in the canonical files, and the record is in order.
  expect(read(root, INTENT_FILE)).toContain('### Outcome: N');
  expect(read(root, INTENT_FILE)).toContain('### Constraint: B');
  expect(read(root, SPEC_FILE)).toContain('check-b');
  expect(read(root, SPEC_FILE)).toContain('check-n');
  expect(ids(root)).toEqual(['u', 'h']);
  ledgerOk(root);
  expect(runGuard({ cwd: root, base: 'origin/main', env: {} })).toMatchObject({ exitCode: 0 });
}

test('when both published one capability it refuses during the merge, and the printed order works', () => {
  const root = merging('u');
  const stderr = refused(root);
  expect(stderr).toContain('origin/main published cap too');
  printsTheOrder(stderr);
  // Taking the archive back first is refused while the merge is open.
  expect(runArchive({ cwd: root, change: 'h', undo: true }).exitCode).toBe(1);
  git(root, 'merge', '--abort');
  startOver(root);
});

test("when both published one capability it refuses after a merge that kept the branch's files, and the printed order works", () => {
  const root = merging('u');
  git(root, 'checkout', 'HEAD', '--', 'openintend/ledger.jsonl', 'openintend/intents');
  commitAll(root, 'merge main, keeping our files');
  // The branch's own ledger is in order and its canonical files are what it published: only main's are gone.
  expect(read(root, INTENT_FILE)).not.toContain('### Constraint: B');
  printsTheOrder(refused(root));
  git(root, 'checkout', '-q', '-b', 'again', 'HEAD^1');
  startOver(root);
});

test("when both published one capability it refuses with both lines kept and the branch's files, so main's text is not lost", () => {
  const root = merging('u');
  const lines = read(root, LEDGER).split('\n').filter((l) => l.startsWith('{'));
  git(root, 'checkout', 'HEAD', '--', 'openintend/intents');
  writeFileSync(join(root, LEDGER), `${lines.join('\n')}\n`);
  commitAll(root, 'merge main');
  const stderr = refused(root);
  expect(stderr).toContain('origin/main published cap too');
  printsTheOrder(stderr);
});

test('a line of the default branch that is missing or altered in the ledger is refused', () => {
  const root = merging('far');
  const lines = read(root, LEDGER).split('\n').filter((l) => l.startsWith('{'));
  const [own, theirs] = lines;
  expect(JSON.parse(theirs)).toMatchObject({ id: 'far' });
  writeFileSync(join(root, LEDGER), `${own}\n`);
  expect(refused(root)).toContain('1 line(s) of origin/main are missing');
  writeFileSync(join(root, LEDGER), `${own}\n${theirs.replace('"risk":"high"', '"risk":"low"')}\n`);
  expect(refused(root)).toContain('1 line(s) of origin/main are missing');
});

test('a merge of an older default branch is refused until the newest is merged', () => {
  const root = merging('far');
  const lines = read(root, LEDGER).split('\n').filter((l) => l.startsWith('{'));
  writeFileSync(join(root, LEDGER), `${lines.join('\n')}\n`);
  commitAll(root, 'merge main');
  onMain(root, () => archived(root, 'far2'));
  expect(refused(root)).toContain('merge origin/main into this branch first');
});

test('what cannot be told apart is refused: an unknown prev, a line without content, a file that is not what was published', () => {
  const kept = (edit: (own: Record<string, unknown>, theirs: Record<string, unknown>) => void, onFiles = (_root: string) => {}) => {
    const root = merging('far');
    const [own, theirs] = read(root, LEDGER).split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Record<string, unknown>);
    edit(own, theirs);
    writeFileSync(join(root, LEDGER), `${JSON.stringify(own)}\n${JSON.stringify(theirs)}\n`);
    onFiles(root);
    return refused(root);
  };
  expect(kept((own) => (own.prev = 'f'.repeat(64)))).toContain('is no line of origin/main');
  expect(kept((own) => delete own.content)).toContain('does not say what it published');
  expect(kept(() => {}, (root) => write(root, { [SPEC_FILE]: `${read(root, SPEC_FILE)}\n` }))).toContain('cap/spec.md is not what');
});

test('a line of the default branch without content is refused: what it published cannot be told', () => {
  const root = started();
  archiveAndCommit(root, 'h');
  onMain(root, () => write(root, { [LEDGER]: '{"v":2,"id":"older","date":"2026-01-01","prev":null}\n' }));
  expect(merge(root)).toBe(true);
  expect(refused(root)).toContain('older');
});

test('a verdict on the default branch publishes nothing and is followed', () => {
  const root = started();
  archiveAndCommit(root, 'far');
  git(root, 'push', '-q', 'origin', 'work:main');
  git(root, 'fetch', '-q', 'origin');
  git(root, 'branch', '-f', 'main', 'origin/main');
  archiveAndCommit(root, 'h');
  onMain(root, () => {
    const prev = createHash('sha256').update(read(root, LEDGER).trim()).digest('hex');
    write(root, { [LEDGER]: `${read(root, LEDGER)}${JSON.stringify({ v: 3, type: 'verdict', id: 'far', date: '2026-12-10', verdict: 'met', note: '', prev })}\n` });
  });
  expect(merge(root)).toBe(true);
  expect(archive(root, 'h')).toMatchObject({ exitCode: 0, stdout: FOLLOWED });
  expect(ids(root)).toEqual(['far', 'far', 'h']);
  ledgerOk(root);
});

test('an archive whose ledger is in order is left alone, as before', () => {
  const root = started();
  archiveAndCommit(root, 'h');
  const nothing = { exitCode: 0, stdout: 'h: already archived; nothing written', stderr: '' };
  expect(archive(root, 'h')).toMatchObject(nothing);
  // The default branch moved, and nobody merged it yet.
  onMain(root, () => archived(root, 'far'));
  const was = snapshot(root);
  expect(archive(root, 'h')).toMatchObject(nothing);
  expect(snapshot(join(root, 'openintend'))).toEqual(Object.fromEntries(Object.entries(was).filter(([p]) => p.startsWith('openintend/')).map(([p, t]) => [p.slice(11), t])));
  // On the default branch itself.
  git(root, 'checkout', '-q', 'main');
  expect(archive(root, 'far')).toMatchObject({ exitCode: 0, stdout: 'far: already archived; nothing written' });
});
