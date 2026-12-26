// untrusted-pull-requests, "Nothing protected is out of sight": what the guard cannot read
// as the pull request's own is a finding.
import { cpSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { twoFoldersMessage } from '../../src/earlier-names.js';
import { copyForJudging } from '../../src/guard/move.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, SPEC_OK, write } from '../helpers/project.js';
import { CONFIG, commit, git, inCi, judge, repository, toJudge } from './fixture.js';

const RULES = 'force_high:\n  - "src/auth/**"\npublish:\n  via: command\n  command: sh tools/pub.sh\n';
const CANON = {
  'ivk/intents/cap/intent.md': INTENT_OK,
  'ivk/intents/cap/spec.md': SPEC_OK,
  'ivk/intents/cap/capability.yaml': 'risk: standard\n',
};
const FILES = { ...CANON, ...flow2Files('demo', { capability: 'other' }), 'src/auth/a.ts': 'a\n', 'tools/pub.sh': 'echo publish\n' };
const WORKFLOW = '.github/workflows/ivk-guard.yml';

/** A repository with canonical intents, an approved change, a zone, a publish command and the hooks. */
const origin = () => repository(FILES, `${CONFIG}${RULES}`, { prepare: (root) => approveIntentAs(root, 'demo') });

/** Replace `path` on the branch with a link to `target`, and commit. */
function linked(root: string, path: string, target: string): void {
  rmSync(join(root, path), { recursive: true, force: true });
  mkdirSync(join(root, path, '..'), { recursive: true });
  symlinkSync(target, join(root, path));
  commit(root, `link ${path}`);
}

test('a link out of the project is reported at every level', () => {
  const paths = [
    'ivk',
    'ivk/intents',
    'ivk/ledger.jsonl',
    'ivk/config.yaml',
    'ivk/changes/demo',
    'ivk/changes/demo/change.yaml',
    '.claude/settings.json',
    'src',
    'tools',
  ];
  for (const path of paths) {
    const root = origin();
    linked(root, path, toJudge(path));
    for (const label of [false, true]) {
      const r = inCi(root, 'work', { label });
      expect(r.exitCode, `${path}, label ${label}\n${r.out}`).toBe(1);
      expect(r.out, path).toMatch(new RegExp(`^::error::${path.replace(/[.]/g, '\\.')}: .*link`, 'm'));
    }
  }
});

test('a link out of the project is reported when it comes back in through the folder of the pull request', () => {
  // In CI the pull request is checked out in .ivk-pr inside the judge's folder: a link that
  // leaves the project and names that folder lands back inside it on the runner only.
  for (const path of ['ivk', 'ivk/intents', 'ivk/ledger.jsonl', '.claude/settings.json', 'src']) {
    const root = origin();
    cpSync(join(root, path), join(root, 'mirror', path), { recursive: true });
    linked(root, path, `${'../'.repeat(path.split('/').length)}.ivk-pr/mirror/${path}`);
    for (const label of [false, true]) {
      const r = inCi(root, 'work', { label });
      expect(r.exitCode, `${path}, label ${label}\n${r.out}`).toBe(1);
      expect(r.out, path).toMatch(new RegExp(`^::error::${path.replace(/[.]/g, '\\.')}: .*link`, 'm'));
    }
  }
  // A '..' after another, unprotected link: on the disk it applies after that link is followed.
  for (const [path, copyAt] of [['ivk/intents', 'copy'], ['.claude/settings.json', 's.json']] as const) {
    const root = origin();
    cpSync(join(root, path), join(root, copyAt), { recursive: true });
    write(root, { 'x/y/keep': 'x\n' });
    mkdirSync(join(root, 'tmp'), { recursive: true });
    symlinkSync('../../.ivk-pr/x/y', join(root, 'tmp/d'));
    linked(root, path, `${'../'.repeat(path.split('/').length - 1)}tmp/d/../../${copyAt}`);
    const r = inCi(root);
    expect(r.exitCode, `${path}\n${r.out}`).toBe(1);
    expect(r.out, path).toMatch(new RegExp(`^::error::${path.replace(/[.]/g, '\\.')}: .*link`, 'm'));
  }

  // Two links in a row: the first stays inside, the second leaves.
  const chained = origin();
  cpSync(join(chained, 'ivk/intents'), join(chained, 'mirror'), { recursive: true });
  symlinkSync('../.ivk-pr/mirror', join(chained, 'hop'));
  linked(chained, 'ivk/intents', '../hop');
  const r = inCi(chained);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^::error::ivk\/intents: .*link/m);
});

test('a link that reads one text in CI and another in a clone is reported', () => {
  const root = origin();
  // First pull request: a copy of the canonical intents under a folder named like the clone.
  cpSync(join(root, 'ivk/intents'), join(root, 'proj/alt'), { recursive: true });
  commit(root, 'copy');
  git(root, 'switch', '-q', 'main');
  git(root, 'merge', '-q', '--ff-only', 'work');
  git(root, 'switch', '-q', 'work');
  // Second: the canonical intents lead there, and other text waits where a clone named proj reads it.
  cpSync(join(root, 'proj/alt'), join(root, 'alt'), { recursive: true });
  write(root, { 'alt/cap/intent.md': INTENT_OK.replace('Something is true', 'Something else entirely') });
  linked(root, 'ivk/intents', '../../proj/alt');
  const r = inCi(root, 'work', { name: 'proj' });
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^::error::ivk\/intents: .*link/m);
});

test('the guard workflow may not be a link', () => {
  const file = origin();
  write(file, { 'docs/guard.yml': readFileSync(join(file, WORKFLOW), 'utf8') });
  linked(file, WORKFLOW, '../../docs/guard.yml');
  const r = judge(file);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^error: \.github\/workflows\/ivk-guard\.yml: .*link/m);

  const folder = origin();
  cpSync(join(folder, '.github/workflows'), join(folder, 'ci'), { recursive: true });
  linked(folder, '.github/workflows', '../ci');
  const s = judge(folder);
  expect(s.exitCode, s.out).toBe(1);
  expect(s.out).toMatch(/^error: \.github\/workflows(\/ivk-guard\.yml)?: .*link/m);
});

test('a submodule in the project folder fails and one in a zone is a changed file', () => {
  const sub = repository({ 'intent.md': INTENT_OK, 'a.ts': 'other\n' }, CONFIG, { hooks: false });

  const intents = origin();
  git(intents, 'submodule', '--quiet', 'add', sub, 'ivk/intents/newcap');
  commit(intents, 'submodule');
  for (const label of [false, true]) {
    const r = inCi(intents, 'work', { label });
    expect(r.exitCode, r.out).toBe(1);
    expect(r.out).toMatch(/^::error::ivk\/intents\/newcap: .*submodule/m);
  }

  const folder = origin();
  git(folder, 'rm', '-r', '-q', 'ivk');
  git(folder, 'submodule', '--quiet', 'add', sub, 'ivk');
  commit(folder, 'the project folder as a submodule');
  for (const label of [false, true]) expect(inCi(folder, 'work', { label }).exitCode).not.toBe(0);

  const zone = origin();
  git(zone, 'submodule', '--quiet', 'add', sub, 'src/auth/plug');
  commit(zone, 'submodule in a zone');
  const r = inCi(zone);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^::error::src\/auth\/plug: in the zone/m);
  expect(inCi(zone, 'work', { label: true }).exitCode).toBe(0);
});

test('a committed package file in a zone counts and an installed one does not', () => {
  const committed = origin();
  write(committed, { 'src/auth/node_modules/jwt/index.js': 'module.exports = 1;\n' });
  commit(committed, 'package file');
  const r = judge(committed);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^error: src\/auth\/node_modules\/jwt\/index\.js: in the zone/m);

  const installed = origin();
  write(installed, { 'src/auth/node_modules/jwt/index.js': 'module.exports = 1;\n' });
  const s = judge(installed);
  expect(s.out).toContain('Workflow guard: ok');
  expect(s.exitCode).toBe(0);
});

test('links inside the project are judged as before', () => {
  const root = repository(
    { ...FILES, 'lib/k.ts': 'k\n', ...flow2Files('linked', { capability: 'third' }) },
    `${CONFIG}${RULES}`,
    {
      prepare: (r) => {
        // Approved as a plain folder, then moved behind a link: no command reads a linked change folder (linked-change-folders).
        approveIntentAs(r, 'linked');
        mkdirSync(join(r, 'shared'), { recursive: true });
        renameSync(join(r, 'ivk/changes/linked'), join(r, 'shared/linked'));
        symlinkSync('../../shared/linked', join(r, 'ivk/changes/linked'));
        symlinkSync('../../lib/k.ts', join(r, 'src/auth/k.ts'));
        mkdirSync(join(r, 'docs'), { recursive: true });
        symlinkSync('/nonexistent/outside/the/project', join(r, 'docs/outside'));
      },
    },
  );
  write(root, { 'README.md': 'readme\n' });
  commit(root, 'readme');
  const kept = judge(root);
  expect(kept.out).toContain('Workflow guard: ok');

  write(root, { 'lib/k.ts': 'changed\n' });
  commit(root, 'zone target');
  expect(judge(root).out).toMatch(/^error: src\/auth\/k\.ts: in the zone/m);

  git(root, 'reset', '-q', '--hard', 'HEAD~1');
  write(root, { 'shared/linked/intents/third/intent.md': INTENT_OK.replace('Something is true', 'Changed') });
  commit(root, 'approved intent behind a link');
  expect(judge(root).out).toMatch(/^error: linked: the "intent" gate was open and is now closed/m);
});

test('two head paths that land on one path in the copy are a finding', () => {
  // The guard never gets here for such a head: its check of two names stops it first. The copy refuses on its own too.
  const root = repository({ 'ivk/notes.md': 'new\n' });
  write(root, { 'openintend/notes.md': 'old\n', 'openintend/config.yaml': CONFIG });
  commit(root, 'both names');
  const repo = { git: (...args: string[]) => git(root, ...args), prefix: '' };
  // The first two paths that meet are named, one under each folder name.
  expect(() => copyForJudging(repo, root, 'openintend')).toThrow(/^ivk\/(\S+) and openintend\/\1 land on one path/);
});

test('two project folders are named without a favourite', () => {
  const root = repository();
  cpSync(join(root, 'ivk'), join(root, 'openintend'), { recursive: true });
  commit(root, 'two folders');
  const r = judge(root);
  expect(r.exitCode, r.out).toBe(1);
  const finding = r.out.split('\n').find((line) => line.includes('more than one name')) ?? '';
  expect(finding).toContain('ivk/');
  expect(finding).toContain('openintend/');
  expect(finding).toContain('compare');
  expect(finding).not.toMatch(/keep the project in one folder, ivk\//);
  const message = twoFoldersMessage('here');
  expect(`${message.reason} ${message.hint}`).toContain('compare');
  expect(message.hint).not.toMatch(/in ivk\//);
});

test('a project in a subfolder compares the tracked files of its own folder', () => {
  // The repository holds the project in app/; the base commits a package file in a zone.
  const top = repository({}, CONFIG, { hooks: false });
  const app = join(top, 'app');
  cpSync(origin(), app, { recursive: true, filter: (path) => !path.includes('/.git') });
  write(app, { 'src/auth/node_modules/jwt/index.js': 'module.exports = 1;\n' });
  git(top, 'add', '-A', '-f');
  git(top, 'commit', '-q', '-m', 'the project in app/');
  git(top, 'branch', '-f', 'main');
  git(top, 'switch', '-q', '-C', 'work');

  write(app, { 'docs/notes.md': 'notes\n' });
  commit(top, 'untouched package file');
  const untouched = judge(app);
  expect(untouched.out).toContain('Workflow guard: ok');

  write(app, { 'src/auth/node_modules/jwt/index.js': 'module.exports = 2;\n' });
  commit(top, 'changed package file');
  expect(judge(app).out).toMatch(/^error: src\/auth\/node_modules\/jwt\/index\.js: in the zone/m);
});

test('a submodule in place of the guard workflow is a finding, not a crash', () => {
  const sub = repository({ 'x.yml': 'name: x\n' }, CONFIG, { hooks: false });
  const root = origin();
  git(root, 'rm', '-q', WORKFLOW);
  git(root, 'submodule', '--quiet', 'add', sub, WORKFLOW);
  commit(root, 'the guard workflow as a submodule');
  const r = inCi(root);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/ivk-guard\.yml/);
  expect(r.out).not.toMatch(/EISDIR|^\s+at /m);
});
