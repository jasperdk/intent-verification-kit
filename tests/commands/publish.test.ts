import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { loadChange } from '../../src/change/load.js';
import { runApprove, runApproveAll } from '../../src/commands/approve.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { runAccept } from '../../src/commands/accept.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { runVerify } from '../../src/commands/verify.js';
import { runOverride } from '../../src/commands/override.js';
import { OwnerStep } from '../../src/owner-step.js';
import { lineHash } from '../../src/ledger.js';
import { BIN } from '../helpers/build.js';
import { approveAs, approveIntentAs, fakeTerminal, words } from '../helpers/cli.js';
import { changeFiles, flow2Files, HIGH_OK, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';
import { fillReport, passingRunner } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';

// Owner steps publish their record (lighter-owner-steps): a branch cut from the default
// branch of `origin`, one commit with only what the step wrote, a push, and a pull
// request labelled owner-step, through a `gh` stub that records its arguments.

/** The programs the tests' PATH holds, besides the `gh` stub: nothing else, so a `gh` installed on the machine is never found. */
const TOOLS = Object.fromEntries(
  ['git', 'cat', 'tr'].map((tool) => [tool, execFileSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).trim()]),
);
const NAME = 'Ada Lovelace';

/** The environment git and the `gh` stub run in: no user or system git config, a fixed identity. */
function environment(base: string, withGh = true): NodeJS.ProcessEnv {
  const bin = join(base, 'bin');
  mkdirSync(bin, { recursive: true });
  for (const [tool, path] of Object.entries(TOOLS)) if (!existsSync(join(bin, tool))) symlinkSync(path, join(bin, tool));
  if (withGh) {
    writeFileSync(
      join(bin, 'gh'),
      [
        '#!/bin/sh',
        // One line per call: newlines inside an argument (the body) are folded.
        'printf "%s" "$*" | tr "\\n" " " >> "$GH_LOG"; echo >> "$GH_LOG"',
        'case "$1 $2" in',
        '  "auth status") exit "${GH_AUTH_EXIT:-0}" ;;',
        '  "pr list") if [ -f "$GH_PRS" ]; then cat "$GH_PRS"; else echo "[]"; fi ;;',
        '  "pr create") if [ -f "$GH_ON_CREATE" ]; then /bin/sh "$GH_ON_CREATE"; fi; echo "https://github.com/o/r/pull/7" ;;',
        'esac',
        '',
      ].join('\n'),
    );
    chmodSync(join(bin, 'gh'), 0o755);
  }
  return {
    PATH: bin,
    HOME: base,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
    GH_LOG: join(base, 'gh.log'),
    GH_PRS: join(base, 'prs.json'),
    GH_ON_CREATE: join(base, 'on-create.sh'),
  };
}

interface Repo {
  base: string;
  bare: string;
  clone: string;
  /** The project root inside the clone. */
  root: string;
  env: NodeJS.ProcessEnv;
  git: (cwd: string, ...args: string[]) => string;
  ghCalls: () => string[];
}

/**
 * A bare repository `remote.git` whose `main` holds the project files, and a clone of
 * it. `folder` puts the project in a subfolder of the repository.
 */
function repo(files: Record<string, string>, options: { folder?: string; withGh?: boolean; remote?: boolean } = {}): Repo {
  const { folder = '', withGh = true, remote = true } = options;
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-publish-')));
  const env = environment(base, withGh);
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const bare = join(base, 'remote.git');
  const clone = join(base, 'clone');
  const seed = remote ? join(base, 'seed') : clone;
  mkdirSync(seed);
  git(seed, 'init', '-q', '-b', 'main');
  const prefixed = Object.fromEntries(
    Object.entries({ 'openintend/config.yaml': 'version: 1\ndefault_risk: standard\n', 'openintend/ledger.jsonl': '', ...files }).map(
      ([path, text]) => [folder ? `${folder}/${path}` : path, text],
    ),
  );
  write(seed, { 'README.md': 'a project\n', ...prefixed });
  git(seed, 'add', '-A');
  git(seed, 'commit', '-qm', 'start');
  if (remote) {
    git(base, 'init', '-q', '--bare', '-b', 'main', bare);
    git(seed, 'push', '-q', bare, 'main');
    git(base, 'clone', '-q', bare, clone);
  }
  return {
    base,
    bare,
    clone,
    root: folder ? join(clone, folder) : clone,
    env,
    git,
    ghCalls: () => (existsSync(join(base, 'gh.log')) ? readFileSync(join(base, 'gh.log'), 'utf8').trimEnd().split('\n') : []),
  };
}

/** Commit files in the clone and push them to `main`, as if merged there earlier. */
function onMain(r: Repo, files: Record<string, string>, message = 'on main'): void {
  write(r.root, files);
  r.git(r.clone, 'add', '-A');
  r.git(r.clone, 'commit', '-qm', message);
  r.git(r.clone, 'push', '-q', 'origin', 'main');
}

/** Make a commit on `main` of the remote from a second clone; the first clone falls behind. */
function advanceMain(r: Repo, files: Record<string, string>): void {
  const other = join(r.base, 'other');
  r.git(r.base, 'clone', '-q', r.bare, other);
  const root = r.root === r.clone ? other : join(other, r.root.slice(r.clone.length + 1));
  write(root, files);
  r.git(other, 'add', '-A');
  r.git(other, 'commit', '-qm', 'meanwhile');
  r.git(other, 'push', '-q', 'origin', 'main');
}

/** What the clone looks like to git: branch, HEAD, index and every file's status. */
function checkoutState(r: Repo) {
  return {
    branch: r.git(r.clone, 'rev-parse', '--abbrev-ref', 'HEAD'),
    head: r.git(r.clone, 'rev-parse', 'HEAD'),
    staged: r.git(r.clone, 'diff', '--cached', '--name-only'),
    status: r.git(r.clone, 'status', '--porcelain', '--untracked-files=all'),
  };
}

/** The files changed by each commit on a branch of the remote, oldest first, beyond `main`. */
function commitsOn(r: Repo, branch: string): string[][] {
  const log = r.git(r.bare, 'log', '--reverse', '--format=%x00%s', '--name-only', `main..${branch}`);
  return log
    .split('\0')
    .filter((part) => part.trim() !== '')
    .map((part) => part.trim().split('\n').slice(1).filter((line) => line !== ''));
}
const subjectOf = (r: Repo, branch: string) => r.git(r.bare, 'log', '-1', '--format=%s', branch);
const showOn = (r: Repo, branch: string, path: string) => r.git(r.bare, 'show', `${branch}:${path}`);
const branchesOf = (r: Repo, cwd: string) => r.git(cwd, 'branch', '--list', 'owner-step/*', '--format=%(refname:short)');

const yamlOf = (root: string, id = 'c1') => readFileSync(join(root, `openintend/changes/${id}/change.yaml`), 'utf8');

function approve(r: Repo, answers = ['', '1'], id = 'c1', extra: { noPr?: boolean } = {}) {
  const terminal = fakeTerminal(answers);
  return runApprove({ cwd: r.root, change: id, terminal, defaultName: () => NAME, publish: { env: r.env, ...extra } }).then(
    (result) => ({ ...result, shown: terminal.output() }),
  );
}

test('publish: an approval is committed on a new branch and opened as a labelled pull request', async () => {
  const r = repo(flow2Files('c1'));
  const before = { ...checkoutState(r), yaml: yamlOf(r.root) };
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain(`c1 intent: approved by ${NAME}`);
  expect(result.stdout).toContain('Opened the pull request https://github.com/o/r/pull/7 (label owner-step).');

  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([['openintend/changes/c1/change.yaml']]);
  expect(subjectOf(r, 'owner-step/c1-intent')).toBe('change: approve c1');
  const committed = parse(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/change.yaml'));
  expect(committed.approvals).toEqual([expect.objectContaining({ seq: 1, step: 'intent', by: NAME })]);

  const create = r.ghCalls().filter((call) => call.startsWith('pr create'));
  expect(create).toHaveLength(1);
  expect(create[0]).toContain('--base main --head owner-step/c1-intent --title change: approve c1');
  expect(create[0]).toMatch(/--label owner-step$/);
  expect(r.ghCalls().some((call) => /merge/.test(call))).toBe(false);

  // The checkout is as it was: the record arrives with the merge.
  expect({ ...checkoutState(r), yaml: yamlOf(r.root) }).toEqual(before);
  expect(result.stdout).toContain('Your checkout is as it was before the step');
});

test('publish: a written file changed since is not restored', async () => {
  const r = repo(flow2Files('c1'));
  const file = join(r.root, 'openintend/changes/c1/change.yaml');
  writeFileSync(join(r.base, 'on-create.sh'), `printf '# edited after the step\\n' >> '${file}'\n`);
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(yamlOf(r.root)).toContain('# edited after the step');
  expect(yamlOf(r.root)).toContain(`by: ${NAME}`);
  expect(result.stdout).toContain(
    'Left as it is, because it changed after the step wrote it: openintend/changes/c1/change.yaml. To put it back as it was before the step:',
  );
  const restore = result.stdout.split('\n').find((line) => line.trim().startsWith('cp '))!;
  expect(restore).toMatch(/^ {2}cp \S+ openintend\/changes\/c1\/change\.yaml$/);
  // No other file is touched.
  expect(r.git(r.clone, 'status', '--porcelain', '--untracked-files=all')).toBe('M openintend/changes/c1/change.yaml');
  // The command puts back the file as it was before the step.
  execFileSync('sh', ['-c', restore.trim()], { cwd: r.root });
  expect(r.git(r.clone, 'status', '--porcelain')).toBe('');
});

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const UNCHECKED_SPEC = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by hand)');
const ARCHIVE_LINE = (id: string) =>
  `${JSON.stringify({
    v: 3, type: 'archive', id, date: '2026-12-01', risk: 'standard', implementer: 'agent:claude',
    performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
    outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, verify_runs: 1, failed_runs: 0, review: null, corrects: [],
  })}\n`;

/** A clone whose main holds a verified high change `c1` with an unchecked row: an acceptance is asked. */
function reviewable(extra: Record<string, string> = {}): Repo {
  const r = repo({ ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: UNCHECKED_SPEC }), ...extra });
  approveIntentAs(r.root, 'c1');
  expect(runVerify({ cwd: r.root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  onMain(r, {});
  return r;
}

test("publish: accept, verdict and fidelity --review each publish the files they wrote", async () => {
  // An acceptance: change.yaml and the snapshot files.
  const reviewed = reviewable();
  const before = checkoutState(reviewed);
  const terminal = fakeTerminal(['', '1', '1']);
  const review = await runAccept({ cwd: reviewed.root, change: 'c1', terminal, defaultName: () => NAME, publish: { env: reviewed.env } });
  expect(review.exitCode).toBe(0);
  expect(commitsOn(reviewed, 'owner-step/c1-accept')).toEqual([
    ['openintend/changes/c1/change.yaml', 'openintend/changes/c1/reviews/01/fidelity.md', 'openintend/changes/c1/reviews/01/files.txt', 'openintend/changes/c1/reviews/01/verify.yaml'],
  ]);
  expect(subjectOf(reviewed, 'owner-step/c1-accept')).toBe('change: accept c1');
  expect(checkoutState(reviewed)).toEqual(before);
  expect(existsSync(join(reviewed.root, 'openintend/changes/c1/reviews'))).toBe(false);

  // A verdict: the ledger line only.
  const judged = repo({ 'openintend/ledger.jsonl': ARCHIVE_LINE('a') });
  const ledgerBefore = readFileSync(join(judged.root, 'openintend/ledger.jsonl'), 'utf8');
  const verdict = await runVerdict({ cwd: judged.root, change: 'a', terminal: fakeTerminal(['1']), publish: { env: judged.env } });
  expect(verdict.exitCode).toBe(0);
  expect(commitsOn(judged, 'owner-step/a-verdict')).toEqual([['openintend/ledger.jsonl']]);
  expect(subjectOf(judged, 'owner-step/a-verdict')).toBe('change: verdict a');
  const lines = showOn(judged, 'owner-step/a-verdict', 'openintend/ledger.jsonl').split('\n');
  expect(lines).toHaveLength(2);
  expect(JSON.parse(lines[1])).toMatchObject({ v: 3, type: 'verdict', id: 'a', verdict: 'met' });
  expect(readFileSync(join(judged.root, 'openintend/ledger.jsonl'), 'utf8')).toBe(ledgerBefore);

  // An earlier-workflow fidelity --review: change.yaml, fidelity.md and the review's snapshot.
  const closed = repo(changeFiles('c1', { risk: 'high', intent: HIGH_OK }));
  approveAs(closed.root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(closed.root, 'c1');
  onMain(closed, {});
  const fidelity = await runFidelity({
    cwd: closed.root, change: 'c1', review: true, terminal: fakeTerminal(['', '1']), defaultName: () => NAME, publish: { env: closed.env },
  });
  expect(fidelity.exitCode).toBe(0);
  const [files] = commitsOn(closed, 'owner-step/c1-fidelity');
  expect(files).toContain('openintend/changes/c1/change.yaml');
  expect(files).toContain('openintend/changes/c1/fidelity.md');
  expect(files.filter((f) => !f.startsWith('openintend/changes/c1/reviews/01/'))).toEqual([
    'openintend/changes/c1/change.yaml',
    'openintend/changes/c1/fidelity.md',
  ]);
  expect(subjectOf(closed, 'owner-step/c1-fidelity')).toBe('change: fidelity review c1');
  const committed = parse(showOn(closed, 'owner-step/c1-fidelity', 'openintend/changes/c1/change.yaml'));
  expect(committed.approvals.map((a: { step: string }) => a.step)).toEqual(['intent', 'design', 'tasks', 'fidelity', 'archive']);
  expect(closed.git(closed.clone, 'status', '--porcelain', '--untracked-files=all')).toBe('');
});

test('publish: approve --all publishes its approvals in one pull request', async () => {
  const r = repo({ ...flow2Files('a'), ...flow2Files('b'), ...flow2Files('c') }, { folder: 'proj' });
  const terminal = fakeTerminal(['', '1', '2', '1']);
  const result = await runApproveAll({ cwd: r.root, terminal, defaultName: () => NAME, publish: { env: r.env } });
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/approve-all')).toEqual([
    ['proj/openintend/changes/a/change.yaml', 'proj/openintend/changes/c/change.yaml'],
  ]);
  expect(subjectOf(r, 'owner-step/approve-all')).toBe('change: approve 2 intents');
  expect(r.git(r.bare, 'log', '-1', '--format=%b', 'owner-step/approve-all')).toContain('- `a`\n- `c`');
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toHaveLength(1);
  expect(r.git(r.clone, 'status', '--porcelain')).toBe('');

  // A run that records nothing publishes nothing.
  const none = repo({ ...flow2Files('a') });
  const skipped = await runApproveAll({ cwd: none.root, terminal: fakeTerminal(['', '2']), defaultName: () => NAME, publish: { env: none.env } });
  expect(skipped.exitCode).toBe(0);
  expect(none.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
  expect(r.git(none.bare, 'branch', '--list', 'owner-step/*')).toBe('');
});

test('publish: unrelated edits, staged files and the current branch are untouched', async () => {
  const r = repo({ ...flow2Files('c1'), 'notes.md': 'notes\n', 'other.md': 'other\n' });
  r.git(r.clone, 'switch', '-q', '-c', 'feature');
  write(r.clone, { 'notes.md': 'notes, edited\n', 'other.md': 'other, staged\n', 'new.md': 'untracked\n' });
  r.git(r.clone, 'add', 'other.md');
  const before = { ...checkoutState(r), notes: readFileSync(join(r.clone, 'notes.md'), 'utf8') };
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([['openintend/changes/c1/change.yaml']]);
  expect(showOn(r, 'owner-step/c1-intent', 'other.md')).toBe('other');
  expect({ ...checkoutState(r), notes: readFileSync(join(r.clone, 'notes.md'), 'utf8') }).toEqual(before);
  expect(before.branch).toBe('feature');
  expect(r.git(r.clone, 'stash', 'list')).toBe('');
});

test("publish: the record is laid onto the default branch's version of the file", async () => {
  // The default branch has since gained an approval of another step and a ledger line.
  const r = repo({ ...flow2Files('c1'), 'openintend/ledger.jsonl': ARCHIVE_LINE('a') });
  const there = `${yamlOf(r.root)}approvals:\n  - seq: 1\n    step: archive\n    by: someone\n    at: 2026-12-01T00:00:00.000Z\n    digest: abc\n`;
  advanceMain(r, {
    'openintend/changes/c1/change.yaml': there,
    'openintend/ledger.jsonl': `${ARCHIVE_LINE('a')}${ARCHIVE_LINE('b')}`,
  });

  const approved = await approve(r);
  expect(approved.exitCode).toBe(0);
  const committed = parse(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/change.yaml'));
  expect(committed.approvals).toEqual([
    expect.objectContaining({ seq: 1, step: 'archive', by: 'someone', digest: 'abc' }),
    expect.objectContaining({ seq: 2, step: 'intent', by: NAME }),
  ]);
  expect(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/change.yaml').startsWith(there.trimEnd().split('approvals:')[0])).toBe(true);

  const judged = await runVerdict({ cwd: r.root, change: 'a', terminal: fakeTerminal(['1']), publish: { env: r.env } });
  expect(judged.exitCode).toBe(0);
  const ledger = showOn(r, 'owner-step/a-verdict', 'openintend/ledger.jsonl').split('\n');
  expect(ledger.slice(0, 2)).toEqual([ARCHIVE_LINE('a').trim(), ARCHIVE_LINE('b').trim()]);
  expect(JSON.parse(ledger[2])).toMatchObject({ type: 'verdict', id: 'a', verdict: 'met' });
  expect(ledger).toHaveLength(3);
});

test("publish: a verdict laid onto a moved ledger is chained to the default branch's last line", async () => {
  const r = repo({ 'openintend/ledger.jsonl': ARCHIVE_LINE('a') });
  advanceMain(r, { 'openintend/ledger.jsonl': `${ARCHIVE_LINE('a')}${ARCHIVE_LINE('b')}` });
  const judged = await runVerdict({ cwd: r.root, change: 'a', terminal: fakeTerminal(['1']), publish: { env: r.env } });
  expect(judged.exitCode).toBe(0);
  const ledger = showOn(r, 'owner-step/a-verdict', 'openintend/ledger.jsonl').trimEnd().split('\n');
  expect(ledger).toHaveLength(3);
  expect(JSON.parse(ledger[2]).prev).toBe(lineHash(ledger[1]));
});

test('publish: an open owner-step pull request on the same files stops the next step before it asks', async () => {
  const r = reviewable();
  write(r.root, flow2Files('c2'));
  onMain(r, {});
  writeFileSync(
    join(r.base, 'prs.json'),
    JSON.stringify([{ number: 5, url: 'https://github.com/o/r/pull/5', files: [{ path: 'openintend/changes/c1/change.yaml' }] }]),
  );
  const before = checkoutState(r);

  const terminal = fakeTerminal(['', '1', '1']);
  const review = await runAccept({ cwd: r.root, change: 'c1', terminal, defaultName: () => NAME, publish: { env: r.env } });
  expect(review.exitCode).toBe(1);
  expect(withoutHint(review.stderr)).toBe(
    'c1: the open owner-step pull request #5 (https://github.com/o/r/pull/5) changes openintend/changes/c1/change.yaml: ' +
      'merge it first, then run "openintend accept c1" again. Nothing was recorded.',
  );
  expect(terminal.output()).toBe('');
  expect(checkoutState(r)).toEqual(before);

  // approve --all: c1 waits for approval again after a reopen would; here a fresh c3 is waiting with c1's PR open.
  const s = repo({ ...flow2Files('c1'), ...flow2Files('c3') });
  writeFileSync(
    join(s.base, 'prs.json'),
    JSON.stringify([{ number: 5, url: 'https://github.com/o/r/pull/5', files: [{ path: 'openintend/changes/c1/change.yaml' }] }]),
  );
  const all = fakeTerminal(['', '1']);
  const result = await runApproveAll({ cwd: s.root, terminal: all, defaultName: () => NAME, publish: { env: s.env } });
  expect(result.exitCode).toBe(0);
  expect(words(all.output())).toContain(
    'c1: skipped, the open owner-step pull request #5 (https://github.com/o/r/pull/5) changes openintend/changes/c1/change.yaml: merge it first',
  );
  expect(all.output()).toContain('[1/1] "c3"');
  expect(loadChange(s.root, 'c1').approvals).toEqual([]);
  expect(commitsOn(s, 'owner-step/approve-all')).toEqual([['openintend/changes/c3/change.yaml']]);

  // A single approve of c1 is refused the same way.
  const single = await approve(s);
  expect(single.exitCode).toBe(1);
  expect(single.stderr).toContain('merge it first, then run "openintend approve c1" again');
  expect(single.shown).toBe('');
});

test('publish: a decision on files that differ from the default branch is not published', async () => {
  const r = repo(flow2Files('c1'));
  advanceMain(r, { 'openintend/changes/c1/intents/cap/intent.md': `${INTENT_OK}\nEdited on main.\n` });
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(result.stdout).toContain('Not published: openintend/changes/c1/intents/cap/intent.md is not the same on the default branch');
  expect(result.stdout).toContain('git switch -c owner-step/c1-intent origin/main');
  expect(r.git(r.bare, 'branch', '--list', 'owner-step/*')).toBe('');
  expect(branchesOf(r, r.clone)).toBe('');
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
  expect(r.git(r.clone, 'status', '--porcelain')).toBe('M openintend/changes/c1/change.yaml');

  // Only the canonical intent the approval is bound to differs on the tip: an approval
  // and an acceptance made on the old canonical text are not published either.
  const canon = repo({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  advanceMain(canon, { 'openintend/intents/cap/intent.md': `${INTENT_OK}\nRewritten by another change.\n` });
  const approved = await approve(canon);
  expect(approved.exitCode).toBe(0);
  expect(loadChange(canon.root, 'c1').approvals).toHaveLength(1);
  expect(approved.stdout).toContain('Not published: openintend/intents/cap/intent.md is not the same on the default branch');
  expect(canon.git(canon.bare, 'branch', '--list', 'owner-step/*')).toBe('');

  const accepted = reviewable({ 'openintend/intents/cap/intent.md': HIGH_INTENT, 'openintend/intents/cap/capability.yaml': 'risk: high\n' });
  advanceMain(accepted, {
    'openintend/intents/cap/intent.md': `${HIGH_INTENT}\nRewritten by another change.\n`,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  const answered = await runAccept({
    cwd: accepted.root, change: 'c1', terminal: fakeTerminal(['', '1', '1']), defaultName: () => NAME, publish: { env: accepted.env },
  });
  expect(answered.exitCode).toBe(0);
  expect(answered.stdout).toContain('openintend/intents/cap/intent.md is not the same on the default branch');
  expect(accepted.git(accepted.bare, 'branch', '--list', 'owner-step/*')).toBe('');
  expect(accepted.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
});

test('publish: outside a git repository only the files are named', async () => {
  const root = project(flow2Files('c1'));
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-nogit-')));
  const env = environment(base);
  const terminal = fakeTerminal(['', '1']);
  const result = await runApprove({ cwd: root, change: 'c1', terminal, defaultName: () => NAME, publish: { env } });
  expect(result.exitCode).toBe(0);
  expect(result.stdout.split('\n').slice(1)).toEqual(['Written: openintend/changes/c1/change.yaml']);
  expect(loadChange(root, 'c1').approvals).toHaveLength(1);
  expect(existsSync(env.GH_LOG!)).toBe(false);
});

test('publish: without a remote, without gh, or with --no-pr the commands are printed', async () => {
  const cases: Array<{ name: string; r: Repo; noPr?: boolean; why: string; from: string }> = [
    { name: 'no remote', r: repo(flow2Files('c1'), { remote: false }), why: 'git has no remote "origin"', from: 'git switch -c owner-step/c1-intent\n' },
    { name: 'no gh', r: repo(flow2Files('c1'), { withGh: false }), why: 'gh is not installed', from: 'git switch -c owner-step/c1-intent origin/main' },
    { name: '--no-pr', r: repo(flow2Files('c1')), noPr: true, why: '--no-pr was given', from: 'git switch -c owner-step/c1-intent origin/main' },
  ];
  for (const { name, r, noPr, why, from } of cases) {
    const before = checkoutState(r);
    const result = await approve(r, ['', '1'], 'c1', { noPr });
    expect(result.exitCode, name).toBe(0);
    expect(loadChange(r.root, 'c1').approvals, name).toHaveLength(1);
    expect(result.stdout, name).toContain(`Not published: ${why}. To publish it:`);
    expect(result.stdout, name).toContain(from);
    expect(result.stdout, name).toContain('  git add -- openintend/changes/c1/change.yaml');
    expect(result.stdout, name).toContain("  git commit -m 'change: approve c1' -m ");
    expect(result.stdout, name).toContain('  git push -u origin owner-step/c1-intent');
    expect(result.stdout, name).toMatch(/ {2}gh pr create --base main --head owner-step\/c1-intent --title 'change: approve c1' --body '[\s\S]+' --label owner-step/);
    expect(checkoutState(r).head, name).toBe(before.head);
    expect(checkoutState(r).branch, name).toBe(before.branch);
    expect(r.git(r.clone, 'status', '--porcelain'), name).toBe('M openintend/changes/c1/change.yaml');
    expect(branchesOf(r, r.clone), name).toBe('');
    expect(r.ghCalls().filter((call) => call.startsWith('pr ')), name).toEqual([]);
  }
  // gh installed but not logged in.
  const r = repo(flow2Files('c1'));
  const result = await approve({ ...r, env: { ...r.env, GH_AUTH_EXIT: '1' } });
  expect(result.stdout).toContain('Not published: gh is not logged in ("gh auth login"). To publish it:');
});

test('publish: a failed push says what was done and prints the rest', async () => {
  const r = repo(flow2Files('c1'));
  writeFileSync(join(r.bare, 'hooks', 'pre-receive'), '#!/bin/sh\necho "refused by the remote" >&2\nexit 1\n');
  chmodSync(join(r.bare, 'hooks', 'pre-receive'), 0o755);
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(result.stdout).toMatch(/Committed [0-9a-f]{12} on the branch owner-step\/c1-intent, cut from origin\/main\./);
  expect(result.stdout).toContain('The push failed:');
  expect(result.stdout).toContain('  git push -u origin owner-step/c1-intent');
  expect(result.stdout).toContain('--label owner-step');
  expect(result.stdout).not.toContain('git switch');
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
  expect(r.git(r.clone, 'status', '--porcelain')).toBe('M openintend/changes/c1/change.yaml');
  expect(branchesOf(r, r.clone)).toBe('owner-step/c1-intent');
});

test('publish: a branch name that is taken gets a number', async () => {
  const r = repo({ ...flow2Files('c1') });
  r.git(r.clone, 'push', '-q', 'origin', 'main:owner-step/c1-intent');
  expect((await approve(r)).exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-intent-2')).toEqual([['openintend/changes/c1/change.yaml']]);
});

test('publish: without a terminal nothing is published', () => {
  const r = repo(flow2Files('c1'));
  const before = checkoutState(r);
  const piped = spawnSync(process.execPath, [BIN, 'approve', 'c1'], { cwd: r.root, env: r.env, input: '\n1\n', encoding: 'utf8' });
  expect(piped.status).toBe(2);
  expect(piped.stderr).toContain('interactive terminal');
  for (const args of [['approve', '--all'], ['accept', 'c1'], ['verdict', 'c1', 'met'], ['fidelity', 'c1', '--review']]) {
    expect(spawnSync(process.execPath, [BIN, ...args], { cwd: r.root, env: r.env, input: '\n1\n', encoding: 'utf8' }).status).toBe(2);
  }
  expect(r.ghCalls()).toEqual([]);
  expect(r.git(r.bare, 'branch', '--list', 'owner-step/*')).toBe('');
  expect(checkoutState(r)).toEqual(before);
  expect(yamlOf(r.root)).not.toContain('approvals');
});

// publish-new-change: a change whose folder is not on the default branch is published
// together with its approval: change.yaml and every file under intents/, nothing else.

/** A clone whose `main` does not hold the change: its files are only in the checkout, untracked. */
function newChange(files: Record<string, string>, options: { folder?: string } = {}): Repo {
  const r = repo({}, options);
  write(r.root, files);
  return r;
}
const onlyApproved = (id: string) => {
  const { [`openintend/changes/${id}/specs/cap/spec.md`]: _spec, [`openintend/changes/${id}/design.md`]: _design, ...rest } = flow2Files(id);
  return rest;
};

/** The printed `git switch`, `git add` and `git commit` lines, run as printed in the project root. */
function runPrinted(r: Repo, stdout: string): void {
  const lines = stdout.split('\n');
  const from = lines.findIndex((line) => line.startsWith('  git switch '));
  const to = lines.findIndex((line) => line.startsWith('  git push '));
  expect(from).toBeGreaterThan(-1);
  expect(to).toBeGreaterThan(from);
  execFileSync('/bin/sh', ['-ec', lines.slice(from, to).join('\n')], { cwd: r.root, env: r.env });
}
const filesOfHead = (r: Repo) => r.git(r.clone, 'show', '--format=', '--name-only', 'HEAD').split('\n').filter((l) => l !== '');

test('publish-new-change: a change absent from the default branch is published with its approved files', async () => {
  const r = newChange(onlyApproved('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([
    ['openintend/changes/c1/change.yaml', 'openintend/changes/c1/intents/cap/intent.md'],
  ]);
  expect(r.git(r.bare, 'diff', '--name-status', 'main', 'owner-step/c1-intent')).toBe(
    'A\topenintend/changes/c1/change.yaml\nA\topenintend/changes/c1/intents/cap/intent.md',
  );
  expect(subjectOf(r, 'owner-step/c1-intent')).toBe('change: approve c1');
  const committed = parse(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/change.yaml'));
  expect(committed.approvals).toEqual([expect.objectContaining({ seq: 1, step: 'intent', by: NAME })]);
  expect(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/intents/cap/intent.md')).toBe(INTENT_OK.trim());

  const create = r.ghCalls().filter((call) => call.startsWith('pr create'));
  expect(create).toHaveLength(1);
  expect(create[0]).toMatch(/--label owner-step$/);
  expect(create[0]).toContain('opens the change `c1`');
  expect(r.git(r.bare, 'log', '-1', '--format=%b', 'owner-step/c1-intent')).toContain('opens the change `c1`');
  expect(result.stdout).toContain('Opened the pull request https://github.com/o/r/pull/7 (label owner-step).');
  // The published files leave the checkout: they arrive with the merge.
  expect(existsSync(join(r.root, 'openintend/changes/c1'))).toBe(false);
});

test('publish-new-change: files the approval does not cover are left and named', async () => {
  const r = newChange(flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  const [files] = commitsOn(r, 'owner-step/c1-intent');
  expect(files).toEqual(['openintend/changes/c1/change.yaml', 'openintend/changes/c1/intents/cap/intent.md']);
  expect(r.ghCalls().filter((call) => call.startsWith('pr create') && call.endsWith('--label owner-step'))).toHaveLength(1);
  expect(existsSync(join(r.root, 'openintend/changes/c1/specs/cap/spec.md'))).toBe(true);
  expect(existsSync(join(r.root, 'openintend/changes/c1/design.md'))).toBe(true);
  expect(result.stdout).toContain(
    'Not published, as the approval does not cover them; they stay in your checkout: ' +
      'openintend/changes/c1/design.md, openintend/changes/c1/specs/cap/spec.md',
  );
});

test('publish-new-change: approve --all publishes a new change beside a known one', async () => {
  const r = repo(flow2Files('a'), { folder: 'proj' });
  write(r.root, flow2Files('b'));
  const result = await runApproveAll({ cwd: r.root, terminal: fakeTerminal(['', '1', '1']), defaultName: () => NAME, publish: { env: r.env } });
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/approve-all')).toEqual([
    ['proj/openintend/changes/a/change.yaml', 'proj/openintend/changes/b/change.yaml', 'proj/openintend/changes/b/intents/cap/intent.md'],
  ]);
  expect(r.git(r.bare, 'diff', '--name-status', 'main', 'owner-step/approve-all')).toBe(
    [
      'M\tproj/openintend/changes/a/change.yaml',
      'A\tproj/openintend/changes/b/change.yaml',
      'A\tproj/openintend/changes/b/intents/cap/intent.md',
    ].join('\n'),
  );
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toHaveLength(1);
});

test('publish-new-change: the prompt and the record are those of any approval', async () => {
  const known = repo(onlyApproved('c1'));
  const fresh = newChange(onlyApproved('c1'));
  const a = await approve(known);
  const b = await approve(fresh);
  expect(a.exitCode).toBe(0);
  expect(b.exitCode).toBe(0);
  expect(b.shown.split('\n')).toEqual(a.shown.split('\n'));
  const record = (r: Repo) =>
    parse(showOn(r, 'owner-step/c1-intent', 'openintend/changes/c1/change.yaml')).approvals.map(
      ({ at: _at, base: _base, ...rest }: Record<string, unknown>) => rest,
    );
  expect(record(fresh)).toEqual(record(known));
});

test('publish-new-change: a change on the default branch still commits only its record', async () => {
  const r = repo(flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(r.git(r.bare, 'diff', '--name-status', 'main', 'owner-step/c1-intent')).toBe('M\topenintend/changes/c1/change.yaml');
  expect(result.stdout).not.toContain('opens the change');
  expect(result.stdout).not.toContain('the approval does not cover');
  expect(r.ghCalls().find((call) => call.startsWith('pr create'))).not.toContain('opens the change');
});

test('publish-new-change: a change partly on the default branch is not published', async () => {
  const files = onlyApproved('c1');
  const r = repo({ 'openintend/changes/c1/change.yaml': files['openintend/changes/c1/change.yaml'] });
  write(r.root, files);
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(result.stdout).toContain('Not published: openintend/changes/c1/intents/cap/intent.md is not the same on the default branch');
  expect(result.stdout).toContain('  git switch -c owner-step/c1-intent origin/main');
  expect(r.git(r.bare, 'branch', '--list', 'owner-step/*')).toBe('');
  expect(branchesOf(r, r.clone)).toBe('');
  expect(r.ghCalls().filter((call) => call.startsWith('pr create'))).toEqual([]);
});

test('publish-new-change: the printed commands leave other staged files out of the commit', async () => {
  const r = repo(flow2Files('c1'));
  write(r.clone, { 'unrelated.md': 'staged, not for this commit\n' });
  r.git(r.clone, 'add', 'unrelated.md');
  const result = await approve(r, ['', '1'], 'c1', { noPr: true });
  expect(result.exitCode).toBe(0);
  runPrinted(r, result.stdout);
  expect(filesOfHead(r)).toEqual(['openintend/changes/c1/change.yaml']);
  expect(r.git(r.clone, 'diff', '--cached', '--name-only')).toBe('unrelated.md');
  expect(r.git(r.clone, 'log', '--all', '--format=%H', '--', 'unrelated.md')).toBe('');
});

test('publish-new-change: the printed commands name the approved files of a new change', async () => {
  const r = newChange(flow2Files('c1'));
  const result = await approve(r, ['', '1'], 'c1', { noPr: true });
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('  git add -- openintend/changes/c1/change.yaml openintend/changes/c1/intents/cap/intent.md');
  runPrinted(r, result.stdout);
  expect(r.git(r.clone, 'show', '--format=', '--name-status', 'HEAD')).toBe(
    'A\topenintend/changes/c1/change.yaml\nA\topenintend/changes/c1/intents/cap/intent.md',
  );
  expect(parse(r.git(r.clone, 'show', 'HEAD:openintend/changes/c1/change.yaml')).approvals).toEqual([
    expect.objectContaining({ step: 'intent', by: NAME }),
  ]);
  expect(r.git(r.clone, 'log', '-1', '--format=%B')).toContain('opens the change `c1`');
});

test('publish-new-change: the README describes a new change and shows the printed commands', async () => {
  const id = 'shift-handover';
  const r = newChange(flow2Files(id, { capability: 'handover', spec: null }));
  const terminal = fakeTerminal(['', '1']);
  const result = await runApprove({ cwd: r.root, change: id, terminal, defaultName: () => 'A. Reviewer', publish: { env: r.env, noPr: true } });
  expect(result.exitCode).toBe(0);
  const printed = result.stdout.split('\n').slice(result.stdout.split('\n').findIndex((l) => l.startsWith('Not published: --no-pr')));
  const readme = readFileSync(join(__dirname, '../../docs/commands.md'), 'utf8');
  const section = readme.slice(readme.indexOf('\n## An owner step opens its own pull request\n'));
  const end = section.indexOf('\n## ', 5);
  expect(section.slice(0, end === -1 ? undefined : end)).toContain(printed.join('\n'));
  expect(words(section)).toContain('new to the default branch');
  expect(words(section)).toContain('partly on the default branch');
});

test('publish-new-change: the checkout takes the merge of the pull request', async () => {
  const r = newChange(flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain(
    'Removed from your checkout, as the pull request adds them and they arrive with its merge: ' +
      'openintend/changes/c1/change.yaml, openintend/changes/c1/intents/cap/intent.md',
  );
  expect(result.stdout).not.toContain('Your checkout is as it was before the step');
  // Files the approval does not cover stay.
  expect(existsSync(join(r.root, 'openintend/changes/c1/design.md'))).toBe(true);
  expect(existsSync(join(r.root, 'openintend/changes/c1/specs/cap/spec.md'))).toBe(true);
  // The merge of the pull request is pulled without touching a file by hand.
  r.git(r.clone, 'fetch', '-q', 'origin');
  r.git(r.clone, 'merge', '-q', '--ff-only', 'origin/owner-step/c1-intent');
  expect(loadChange(r.root, 'c1').approvals).toEqual([expect.objectContaining({ step: 'intent', by: NAME })]);
  expect(readFileSync(join(r.root, 'openintend/changes/c1/intents/cap/intent.md'), 'utf8')).toBe(INTENT_OK);

  // A published file edited after the step is left, with the command that removes it.
  const s = newChange(flow2Files('c1'));
  const intent = join(s.root, 'openintend/changes/c1/intents/cap/intent.md');
  writeFileSync(join(s.base, 'on-create.sh'), `printf 'edited after the step\\n' >> '${intent}'\n`);
  const edited = await approve(s);
  expect(edited.stdout).toContain(
    'Left as it is, because it changed after the step wrote it: openintend/changes/c1/intents/cap/intent.md.',
  );
  expect(edited.stdout).toContain('  rm -- openintend/changes/c1/intents/cap/intent.md');
  expect(existsSync(intent)).toBe(true);
});

test('publish-new-change: only the files the approval hashes are published from intents/', async () => {
  const r = newChange({
    ...flow2Files('c1', { spec: null }),
    'openintend/changes/c1/intents/cap/notes.md': 'not shown\n',
    'openintend/changes/c1/intents/cap/capability.yaml': 'risk: low\n',
    'openintend/changes/c1/intents/run.sh': 'echo not approved\n',
  });
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([
    ['openintend/changes/c1/change.yaml', 'openintend/changes/c1/intents/cap/intent.md'],
  ]);
  expect(result.stdout).toContain(
    'Not published, as the approval does not cover them; they stay in your checkout: ' +
      'openintend/changes/c1/design.md, openintend/changes/c1/intents/cap/capability.yaml, ' +
      'openintend/changes/c1/intents/cap/notes.md, openintend/changes/c1/intents/run.sh',
  );
  for (const file of ['intents/cap/notes.md', 'intents/cap/capability.yaml', 'intents/run.sh']) {
    expect(existsSync(join(r.root, 'openintend/changes/c1', file)), file).toBe(true);
  }

  // The printed commands name the same files.
  const printed = newChange({ ...flow2Files('c1', { spec: null }), 'openintend/changes/c1/intents/cap/notes.md': 'not shown\n' });
  const shown = await approve(printed, ['', '1'], 'c1', { noPr: true });
  expect(shown.stdout).toContain('  git add -- openintend/changes/c1/change.yaml openintend/changes/c1/intents/cap/intent.md\n');
});

// override-change-yaml: an override's pull request holds the owner's edit, of
// change.yaml as of any other approved file; no owner step opens an empty pull request.

/** A clone whose main holds `c1` with its intent approved. */
function approvedOnMain(): Repo {
  const r = repo(flow2Files('c1'));
  approveIntentAs(r.root, 'c1');
  onMain(r, {});
  return r;
}

function override(r: Repo, file: string, proposed: string) {
  const from = join(r.base, 'proposed.txt');
  writeFileSync(from, proposed);
  return runOverride({ cwd: r.root, change: 'c1', file, from, terminal: fakeTerminal(['1']), publish: { env: r.env } });
}

const remoteBranches = (r: Repo) => r.git(r.bare, 'branch', '--list', 'owner-step/*', '--format=%(refname:short)');

test('override: a change.yaml edit is published', async () => {
  const r = approvedOnMain();
  const was = yamlOf(r.root);
  const proposed = was.replace('risk: standard', 'risk: high');
  expect(proposed).not.toBe(was);
  const result = await override(r, 'change.yaml', proposed);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('Opened the pull request https://github.com/o/r/pull/7 (label owner-step).');
  expect(commitsOn(r, 'owner-step/c1-override')).toEqual([['openintend/changes/c1/change.yaml']]);
  expect(`${showOn(r, 'owner-step/c1-override', 'openintend/changes/c1/change.yaml')}\n`).toBe(proposed);
  // The checkout is put back once the pull request holds the edit.
  expect(yamlOf(r.root)).toBe(was);
});

test('override: a change.yaml edit of no fact is published', async () => {
  const r = approvedOnMain();
  const proposed = `# risk was weighed by the owner\n${yamlOf(r.root)}`;
  const result = await override(r, 'change.yaml', proposed);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-override')).toEqual([['openintend/changes/c1/change.yaml']]);
  expect(r.git(r.bare, 'cat-file', 'blob', 'owner-step/c1-override:openintend/changes/c1/change.yaml') + '\n').toBe(proposed);
});

test('override: an intent edit is published', async () => {
  const r = approvedOnMain();
  const path = 'openintend/changes/c1/intents/cap/intent.md';
  const proposed = `${readFileSync(join(r.root, path), 'utf8')}\nA corrected line.\n`;
  const result = await override(r, 'intents/cap/intent.md', proposed);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-override')).toEqual([[path]]);
  expect(`${showOn(r, 'owner-step/c1-override', path)}\n`).toBe(proposed);
});

test('override: a file changed on the default branch is not published', async () => {
  const r = approvedOnMain();
  advanceMain(r, { 'openintend/changes/c1/change.yaml': `${yamlOf(r.root)}# changed meanwhile\n` });
  const proposed = yamlOf(r.root).replace('risk: standard', 'risk: high');
  const result = await override(r, 'change.yaml', proposed);
  expect(result.exitCode).toBe(0);
  expect(r.ghCalls().some((call) => call.startsWith('pr create'))).toBe(false);
  expect(remoteBranches(r)).toBe('');
  expect(yamlOf(r.root)).toBe(proposed);
  expect(result.stdout).toContain('Not published: openintend/changes/c1/change.yaml is not the same on the default branch');
  expect(result.stdout).toContain('  git commit -m');
  expect(result.stdout).toContain('--label owner-step');
});

test('publish: a commit with no changes opens no pull request', async () => {
  // A step that rewrote change.yaml's records but added none: laid onto the tip, it is the tip's file.
  const r = approvedOnMain();
  const path = 'openintend/changes/c1/change.yaml';
  const step = new OwnerStep(r.root, { env: r.env });
  expect(step.publishing).toBe(true);
  const before = step.watch([path]);
  const written = yamlOf(r.root).replace(/approvals:[\s\S]*$/, 'approvals: []\n');
  expect(written).not.toBe(yamlOf(r.root));
  writeFileSync(join(r.root, path), written);
  const head = r.git(r.clone, 'rev-parse', 'HEAD');
  const lines = step.finish({ before, madeOn: [], branch: 'c1-empty', subject: 'change: nothing', body: 'nothing' });
  expect(lines.join('\n')).toContain('Nothing published: the commit would change nothing on origin/main.');
  expect(r.ghCalls().some((call) => call.startsWith('pr create'))).toBe(false);
  expect(branchesOf(r, r.clone)).toBe('');
  expect(remoteBranches(r)).toBe('');
  expect(r.git(r.clone, 'rev-parse', 'HEAD')).toBe(head);
  expect(yamlOf(r.root)).toBe(written);
});
