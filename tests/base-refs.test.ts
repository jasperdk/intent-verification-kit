// The change strict-base (#843): every place that takes a base, or the default branch, by
// name reads exactly the ref it means, or fails. The exact refs that could stand in for a
// base are only here; the change's public text describes them by category.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGuard } from '../src/commands/guard.js';
import { prePushText, workflowText } from '../src/hooks/installed.js';
import { BIN, REPO } from './helpers/build.js';
import { flow2Files, project } from './helpers/project.js';

const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

/** The caller's git, as the shared reader takes it: stdout on exit 0, else null. */
const gitText = (cwd: string) => (args: string[]): string | null => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
};

/** The shared reader; loaded when a test needs it, so the other tests run without it. */
const reader = async () => import('../src/guard/base-ref.js');

const BASE = 'origin/main';
/** A project config that a replay can run in: it names the test side (verify.test_paths). */
const CONFIG = (risk = 'standard') => `version: 1\ndefault_risk: ${risk}\nverify:\n  test_paths:\n    - "tests/**"\n`;

/** Every kind of ref git would read for BASE in place of, or beside, the remote-tracking branch. */
const LOOK_ALIKES = [
  { kind: 'a tag', ref: 'refs/tags/origin/main' },
  { kind: 'a local branch', ref: 'refs/heads/origin/main' },
  { kind: 'a ref directly under refs/', ref: 'refs/origin/main' },
  { kind: 'a ref outside refs/', ref: 'origin/main' },
];

interface Repo {
  root: string;
  /** The base branch's commit, where origin/main points. */
  base: string;
  /** The pull request's commit, checked out on the branch work. */
  head: string;
}

/**
 * A project on `main` (the base, also origin/main and origin/HEAD, with origin a configured
 * remote that is never fetched), and a branch `work` with one commit: with `breaks` it touches
 * the ledger, which the guard refuses.
 */
function repo({ breaks = false, files = {}, baseConfig }: { breaks?: boolean; files?: Record<string, string>; baseConfig?: string } = {}): Repo {
  const root = project(files, baseConfig ?? CONFIG());
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'base');
  const base = git(root, 'rev-parse', 'HEAD');
  git(root, 'remote', 'add', 'origin', join(root, '.no-such-remote'));
  git(root, 'update-ref', 'refs/remotes/origin/main', base);
  git(root, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  git(root, 'switch', '-q', '-c', 'work');
  if (breaks) writeFileSync(join(root, 'ivk/ledger.jsonl'), '{"type":"note","text":"not through ivk archive"}\n');
  else writeFileSync(join(root, 'notes.md'), 'A change of no rule.\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'work');
  return { root, base, head: git(root, 'rev-parse', 'HEAD') };
}

/** Plant a look-alike pointing at `commit`. */
function plant(root: string, ref: string, commit: string): void {
  if (ref.startsWith('refs/')) {
    git(root, 'update-ref', ref, commit);
    return;
  }
  const path = join(root, '.git', ref);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `${commit}\n`);
}

function unplant(root: string, ref: string): void {
  if (ref.startsWith('refs/')) git(root, 'update-ref', '-d', ref);
  else rmSync(join(root, '.git', ref));
}

const guard = (root: string, base = BASE) => runGuard({ cwd: root, base, env: {} });
const said = (r: { stdout: string; stderr: string }) => `${r.stdout}\n${r.stderr}`;
const ivk = (root: string, ...args: string[]) => spawnSync('node', [BIN, ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '' } });
const script = (root: string, name: string, args: string[], env: NodeJS.ProcessEnv = {}) =>
  spawnSync('node', [join(REPO, 'scripts', name), ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', ...env } });

// --- The guard -----------------------------------------------------------------------------

test('guard: a look-alike of the base fails the guard instead of judging against it', () => {
  const { root, head } = repo({ breaks: true });
  for (const { ref } of LOOK_ALIKES) {
    plant(root, ref, head);
    const r = guard(root);
    expect(r.exitCode, `${ref}: ${said(r)}`).toBe(2);
    expect(said(r)).not.toMatch(/ledger/);
    unplant(root, ref);
  }
  // With no look-alike the same guard judges, and finds the broken rule.
  expect(guard(root).exitCode).toBe(1);
});

test('guard: a base that does not resolve as the ref it means fails the guard', () => {
  // The remote-tracking branch is missing, and a tag of its name is there.
  const missing = repo({ breaks: true });
  git(missing.root, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  git(missing.root, 'update-ref', '-d', 'refs/remotes/origin/main');
  plant(missing.root, 'refs/tags/origin/main', missing.head);
  expect(guard(missing.root).exitCode).toBe(2);
  // The first segment is no configured remote: the name is a local branch, which does not exist.
  const unknown = repo({ breaks: true });
  git(unknown.root, 'config', '--remove-section', 'remote.origin');
  const r = guard(unknown.root);
  expect(r.exitCode, said(r)).toBe(2);
});

test('guard: a remote-tracking branch, a local branch, a full ref name and a full hash still name the base', async () => {
  const { readBase } = await reader();
  const { root, base } = repo({ breaks: true });
  for (const name of [BASE, 'main', 'refs/remotes/origin/main', base]) {
    const r = guard(root, name);
    expect(r.exitCode, `${name}: ${said(r)}`).toBe(1);
    expect(said(r)).toMatch(/ledger/);
    expect(readBase(gitText(root), name)).toMatchObject({ ok: true, commit: base });
  }
  // A pull request that breaks no rule still passes.
  expect(guard(repo().root).exitCode).toBe(0);
});

test('guard: a hash one character short of full is refused', () => {
  const { root, base } = repo({ breaks: true });
  const r = guard(root, base.slice(0, -1));
  expect(r.exitCode).toBe(2);
  expect(said(r)).toMatch(/abbreviated hash/);
  expect(said(r)).toMatch(/full hash/);
});

// --- Every other place ---------------------------------------------------------------------

test('replay since: a look-alike of the base fails the replay', () => {
  const { root, head } = repo();
  plant(root, 'refs/tags/origin/main', head);
  const r = ivk(root, 'verify', '--replay', '--since', BASE);
  expect(r.status, said(r)).toBe(2);
  expect(said(r)).toMatch(/a tag/);
});

test('replay since: a remote-tracking branch or a full hash still names the base', async () => {
  const { readBase } = await reader();
  const { root, base } = repo();
  for (const name of [BASE, base]) {
    const r = ivk(root, 'verify', '--replay', '--since', name);
    expect(r.status, `${name}: ${said(r)}`).toBe(0);
    expect(readBase(gitText(root), name)).toMatchObject({ ok: true, commit: base });
  }
});

/** The class the CI class step decides, and the line it gives for it. */
function ciClass(root: string): { kind: string; line: string } {
  const output = join(mkdtempSync(join(tmpdir(), 'ivk-base-refs-')), 'output');
  writeFileSync(output, '');
  const r = script(root, 'ci-scope.mjs', ['--event', 'pull_request', '--base', BASE], { GITHUB_OUTPUT: output, GITHUB_ENV: '', GITHUB_STEP_SUMMARY: '' });
  expect(r.status, said(r)).toBe(0);
  return { kind: /^class=(.*)$/m.exec(readFileSync(output, 'utf8'))?.[1] ?? '', line: r.stdout };
}

test('ci scope: a look-alike of the base makes the class code', () => {
  const { root, head } = repo();
  plant(root, 'refs/tags/origin/main', head);
  const { kind, line } = ciClass(root);
  expect(kind).toBe('code');
  expect(line).toMatch(/could not be read/);
});

test('ci scope: a remote-tracking branch still names the base', async () => {
  const { readBase } = await reader();
  const { root, base } = repo();
  expect(ciClass(root).line).not.toMatch(/could not be read/);
  expect(readBase(gitText(root), BASE)).toMatchObject({ ok: true, commit: base });
});

test('pending reinstall: a look-alike of the base fails the check', () => {
  const { root, head } = repo();
  plant(root, 'refs/tags/origin/main', head);
  const r = script(root, 'pending-reinstall.mjs', ['--base', BASE]);
  expect(r.status, said(r)).toBe(2);
});

test('pending reinstall: a remote-tracking branch still names the base', async () => {
  const { readBase } = await reader();
  const { root, base } = repo();
  const r = script(root, 'pending-reinstall.mjs', ['--base', BASE]);
  expect(r.status, said(r)).toBe(0);
  expect(readBase(gitText(root), BASE)).toMatchObject({ ok: true, commit: base });
});

/** The pre-push hook as `ivk hooks install --pre-push` writes it, run by this build. */
function prePush(root: string): { status: number | null; stdout: string; stderr: string } {
  const hook = join(mkdtempSync(join(tmpdir(), 'ivk-base-refs-hook-')), 'pre-push');
  writeFileSync(hook, prePushText(`node "${BIN}"`, BASE), { mode: 0o755 });
  return spawnSync('sh', [hook], { cwd: root, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '' } });
}

test('pre-push hook: a look-alike of the base stops the push', () => {
  const { root, head } = repo({ breaks: true });
  plant(root, 'refs/tags/origin/main', head);
  const r = prePush(root);
  expect(r.status, said(r)).not.toBe(0);
  expect(said(r)).not.toMatch(/ledger/);
});

test('pre-push hook: a remote-tracking branch still names the base', async () => {
  const { readBase } = await reader();
  const { root, base } = repo();
  const r = prePush(root);
  expect(r.status, said(r)).toBe(0);
  expect(readBase(gitText(root), BASE)).toMatchObject({ ok: true, commit: base });
});

test('default branch: a look-alike of the default branch stops what reads it', async () => {
  const { root, head } = repo({ files: flow2Files('demo') });
  plant(root, 'refs/tags/origin/main', head);
  for (const args of [['gate', 'demo', 'intent'], ['status', 'demo'], ['new', 'other', '--no-guide']]) {
    const r = ivk(root, ...args);
    expect(r.status, `${args.join(' ')}: ${said(r)}`).toBe(2);
    expect(said(r)).toMatch(/a tag/);
  }
  const { baseCommit } = await import('../src/hooks/intact.js');
  expect(() => baseCommit(root)).toThrow(/a tag/);
});

test('default branch: the default branch is still read from its remote-tracking branch', async () => {
  const { readDefaultBranch } = await reader();
  const { root, base } = repo({ baseConfig: CONFIG('high') });
  // The checkout's own config says otherwise: the default branch's is the one read.
  writeFileSync(join(root, 'ivk/config.yaml'), CONFIG('low'));
  git(root, 'commit', '-q', '-am', 'lower here');
  const r = ivk(root, 'new', 'other', '--no-guide');
  expect(r.status, said(r)).toBe(0);
  expect(readFileSync(join(root, 'ivk/changes/other/change.yaml'), 'utf8')).toMatch(/risk: "?high"?/);
  expect(readDefaultBranch(gitText(root))).toMatchObject({ ok: true, commit: base, name: BASE });
  const { baseCommit } = await import('../src/hooks/intact.js');
  expect(baseCommit(root)).toBe(base);
});

// --- What a refusal says -------------------------------------------------------------------

test('refusal: a look-alike is named by kind and full name with how to clear it', () => {
  const { root, head } = repo({ breaks: true });
  for (const { kind, ref } of LOOK_ALIKES) {
    plant(root, ref, head);
    const text = said(guard(root));
    expect(text).toContain(`"${BASE}"`);
    expect(text).toContain(kind);
    expect(text).toContain(ref);
    expect(text).toMatch(/delete/);
    expect(text).toMatch(/full hash/);
    unplant(root, ref);
  }
});

test('refusal: HEAD and names like it are refused with the full hash or full ref name as the fix', () => {
  const { root } = repo();
  for (const name of ['HEAD', 'ORIG_HEAD', 'FETCH_HEAD']) {
    const r = ivk(root, 'verify', '--replay', '--since', name);
    expect(r.status, `${name}: ${said(r)}`).toBe(2);
    expect(said(r)).toContain(`"${name}"`);
    expect(said(r)).toMatch(/full hash/);
    expect(said(r)).toMatch(/full ref name/);
    expect(said(r)).not.toMatch(/delete/);
  }
});

test('refusal: a base that does not resolve says so and says to fetch it', () => {
  const { root } = repo({ breaks: true });
  git(root, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  git(root, 'update-ref', '-d', 'refs/remotes/origin/main');
  const text = said(guard(root));
  expect(text).toContain(`"${BASE}"`);
  expect(text).toMatch(/does not resolve as refs\/remotes\/origin\/main/);
  expect(text).toMatch(/git fetch origin/);
});

// --- Documentation, workflows, public text, one reader -------------------------------------

test('docs: projects are told to restrict who may create, move and delete tags', () => {
  for (const page of ['README.md', 'docs/commands/guard.md']) {
    const text = readFileSync(join(REPO, page), 'utf8').replace(/\s+/g, ' ');
    expect(text, page).toMatch(/restrict who may create, move and delete tags/);
    expect(text, page).toMatch(/remote-tracking branch/);
  }
});

test('workflows: the base the workflows name still reads as the remote-tracking branch', async () => {
  const { readBase } = await reader();
  const { root, base } = repo();
  const named = [
    /guard "(origin\/\$BASE_REF)"/.exec(workflowText('npx --no-install ivk'))?.[1],
    /guard "(origin\/\$BASE_REF)"/.exec(readFileSync(join(REPO, '.github/workflows/ivk-guard.yml'), 'utf8'))?.[1],
    /--since "(origin\/\$BASE_REF)"/.exec(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8'))?.[1],
  ];
  for (const form of named) {
    expect(form).toBe('origin/$BASE_REF');
    expect(readBase(gitText(root), form!.replace('$BASE_REF', 'main'))).toMatchObject({ ok: true, commit: base, ref: 'refs/remotes/origin/main' });
  }
});

/** Every file under `dir`, by path. */
function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

/**
 * Where the change's text is under `root`: its open folder; once archived, its folder under the
 * archive and the canonical text the archive published. Found nowhere is an error, never an empty read.
 */
function changeFolders(root: string): string[] {
  const open = join(root, 'ivk/changes/strict-base');
  if (existsSync(open)) return [open];
  const archive = join(root, 'ivk/changes/archive');
  const archived = existsSync(archive) ? readdirSync(archive).filter((name) => /^\d{4}-\d{2}-\d{2}-strict-base$/.test(name)).map((name) => join(archive, name)) : [];
  if (archived.length === 0) throw new Error(`the change strict-base is neither open nor archived under ${root}`);
  const canonical = join(root, 'ivk/intents/base-refs');
  return [...archived, ...(existsSync(canonical) ? [canonical] : [])];
}

test('public text: the change is found open, and once the archive job has moved it', () => {
  const tree = mkdtempSync(join(tmpdir(), 'ivk-base-refs-tree-'));
  const put = (path: string) => {
    mkdirSync(join(tree, path, '..'), { recursive: true });
    writeFileSync(join(tree, path), 'text\n');
  };
  put('ivk/changes/strict-base/intents/base-refs/intent.md');
  put('ivk/changes/archive/2026-12-30-other/change.yaml');
  expect(changeFolders(tree)).toEqual([join(tree, 'ivk/changes/strict-base')]);
  // After the archive: the folder is under the archive with its date, and the canonical text is published.
  rmSync(join(tree, 'ivk/changes/strict-base'), { recursive: true });
  put('ivk/changes/archive/2027-01-05-strict-base/intents/base-refs/intent.md');
  put('ivk/intents/base-refs/intent.md');
  expect(changeFolders(tree)).toEqual([join(tree, 'ivk/changes/archive/2027-01-05-strict-base'), join(tree, 'ivk/intents/base-refs')]);
  // Nowhere at all is an error of the test, never an empty pass.
  rmSync(join(tree, 'ivk'), { recursive: true });
  expect(() => changeFolders(tree)).toThrow(/strict-base/);
});

test('public text: the change and the pages it edits name no planted ref', () => {
  const pages = [
    ...changeFolders(REPO).flatMap(filesUnder),
    ...['README.md', 'docs/commands/guard.md', 'docs/commands/verify.md', 'docs/ci.md'].map((page) => join(REPO, page)),
  ];
  const planted = LOOK_ALIKES.map((l) => l.ref).filter((ref) => ref.startsWith('refs/'));
  expect(planted.length).toBeGreaterThan(0);
  for (const page of pages) {
    const text = readFileSync(page, 'utf8');
    for (const ref of planted) expect(text.includes(ref), `${page} names ${ref}`).toBe(false);
  }
  // The shared reader is there, and these pages describe what it refuses.
  expect(readFileSync(join(REPO, 'docs/commands/guard.md'), 'utf8')).toMatch(/look-alike/);
});

test('one reading: every place the change alters reads its base through the shared reader', () => {
  const places: Record<string, RegExp[]> = {
    'src/commands/guard.ts': [/git\([^)]*opts\.base/],
    'src/verify/replay.ts': [/\['merge-base', ref/, /`\$\{ref\}\^\{commit\}`/],
    'scripts/ci-scope.mjs': [/\['merge-base', base/],
    'scripts/pending-reinstall.mjs': [/git\('show', `\$\{base\}:/, /git\('ls-tree', '-r', '--name-only', base,/, /`\$\{base\}\.\.\.HEAD`/],
    'src/archive/default-branch.ts': [/--abbrev-ref/],
    'src/hooks/intact.ts': [/'origin\/HEAD'/],
    'src/hooks/rules.ts': [/\['show', `\$\{ref\}:/],
  };
  for (const [file, handsTheName] of Object.entries(places)) {
    const text = readFileSync(join(REPO, file), 'utf8');
    expect(text, file).toMatch(/guard\/base-ref\.js|\.\/base-ref\.js/);
    for (const pattern of handsTheName) expect(text, `${file}: ${pattern}`).not.toMatch(pattern);
  }
});
