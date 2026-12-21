import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from './helpers/build.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from './helpers/project.js';

/**
 * ci-skips-unchanged-code: the class of a run (owner record, draft or code) is decided from
 * the paths a pull request or a push changes, by the base branch's script and build. These
 * tests run this repository's script, with this repository's build, on temporary repositories.
 */

const SCRIPT = join(REPO, 'scripts/ci-scope.mjs');
/** The rule of the deciding script, loaded when a test needs it. */
const rule = async (): Promise<{ selectedTests: (root: string) => string[]; otherReaches: (root: string) => string[] }> =>
  import(/* @vite-ignore */ SCRIPT);
const ID = 'sample';
const CHANGE = `ivk/changes/${ID}`;
const POLICY = 'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    intent: policy\n';

interface Repo {
  dir: string;
  git: (...args: string[]) => string;
  /** Write (a string) or remove (null) files and commit them. */
  commit: (files: Record<string, string | null>, message?: string) => string;
  read: (path: string) => string;
}

function repo(files: Record<string, string> = {}, config?: string): Repo {
  const dir = project(files, config);
  const git = (...args: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
      cwd: dir,
      encoding: 'utf8',
    });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const commit = (changes: Record<string, string | null>, message = 'change') => {
    for (const [path, text] of Object.entries(changes)) {
      if (text === null) rmSync(join(dir, path), { recursive: true, force: true });
      else {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      }
    }
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  commit({}, 'start');
  return { dir, git, commit, read: (path) => readFileSync(join(dir, path), 'utf8') };
}

/** Start a pull request: a branch off main. */
const branch = (r: Repo) => r.git('checkout', '-q', '-b', 'pr');

/** Approve the change on the current branch, as the owner's step would, and commit it. */
function approve(r: Repo, id = ID) {
  approveIntentAs(r.dir, id);
  return r.commit({}, 'approve');
}

interface Decision {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  output: Record<string, string>;
  env: Record<string, string>;
  summary: string;
}

const keyValues = (text: string) =>
  Object.fromEntries(
    text
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  );

/** Decide the class of HEAD against `base` as the workflow does, with the job's files. */
function decide(r: Repo, event: 'pull_request' | 'push' = 'pull_request', base = 'main'): Decision {
  const files = join(r.dir, '..', `${r.dir.split('/').pop()}-job`);
  mkdirSync(files, { recursive: true });
  const at = (name: string) => join(files, name);
  for (const name of ['output', 'env', 'summary']) writeFileSync(at(name), '');
  const run = spawnSync('node', [SCRIPT, '--event', event, '--base', base], {
    cwd: r.dir,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_OUTPUT: at('output'), GITHUB_ENV: at('env'), GITHUB_STEP_SUMMARY: at('summary') },
  });
  const result = {
    exitCode: run.status,
    stdout: run.stdout,
    stderr: run.stderr,
    output: keyValues(readFileSync(at('output'), 'utf8')),
    env: keyValues(readFileSync(at('env'), 'utf8')),
    summary: readFileSync(at('summary'), 'utf8'),
  };
  rmSync(files, { recursive: true, force: true });
  return result;
}

const notice = (d: Decision) => d.stdout.split('\n').find((line) => line.startsWith('::notice title=CI class::')) ?? '';

function expectClass(d: Decision, kind: 'owner-record' | 'draft' | 'code', path?: string) {
  expect(d.exitCode, d.stderr).toBe(0);
  expect(d.output.class, notice(d)).toBe(kind);
  expect(d.output.skip).toBe(kind === 'code' ? 'false' : 'true');
  if (kind === 'code') expect(d.env.IVK_CI_TESTS).toBeUndefined();
  if (path !== undefined) expect(notice(d)).toContain(path);
}

test('an approval is an owner record', () => {
  const r = repo(flow2Files(ID));
  branch(r);
  approve(r);
  expectClass(decide(r), 'owner-record');
  // Lines appended to the ledger alone are an owner record too.
  r.commit({ 'ivk/ledger.jsonl': `${r.read('ivk/ledger.jsonl')}{"type":"verdict"}\n` });
  expectClass(decide(r), 'owner-record');
});

test('a new intent draft is a draft', () => {
  const r = repo();
  branch(r);
  r.commit({ ...flow2Files(ID, { spec: null }), [`${CHANGE}/specs/cap/delta.md`]: '# Delta: cap\n' });
  expectClass(decide(r), 'draft');
});

test('any edit of a change with an open gate is code', () => {
  const r = repo(flow2Files(ID));
  approve(r);
  const edits: Array<[string, Record<string, string | null>]> = [
    [`${CHANGE}/intents/cap/intent.md`, { [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}more\n` }],
    [`${CHANGE}/specs/cap/spec.md`, { [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` }],
    [`${CHANGE}/specs/cap/spec.md`, { [`${CHANGE}/specs/cap/spec.md`]: null }],
    [`${CHANGE}/change.yaml`, { [CHANGE]: null }],
  ];
  for (const [path, edit] of edits) {
    r.git('checkout', '-q', '-B', 'pr', 'main');
    r.commit(edit);
    const d = decide(r);
    expectClass(d, 'code', path);
    expect(notice(d)).toContain('open');
  }
});

test('a change opened by policy is code', () => {
  const r = repo(flow2Files(ID), POLICY);
  for (const edit of [{ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}more\n` }, { [CHANGE]: null }]) {
    r.git('checkout', '-q', '-B', 'pr', 'main');
    r.commit(edit);
    const d = decide(r);
    expectClass(d, 'code', `change ${ID}`);
    expect(notice(d)).toMatch(/intent gate of change sample is open/);
  }
});

test('an edit of a change with a closed gate is a draft', () => {
  const r = repo(flow2Files(ID));
  approve(r);
  // An edit after the approval closes the gate on main.
  r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n` });
  branch(r);
  r.commit({ [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
  expectClass(decide(r), 'draft');
});

test('an edit that opens a gate is code', () => {
  const r = repo(flow2Files(ID));
  approve(r);
  r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n` });
  branch(r);
  r.commit({ [`${CHANGE}/intents/cap/intent.md`]: INTENT_OK });
  const d = decide(r);
  expectClass(d, 'code', `${CHANGE}/intents/cap/intent.md`);
  expect(notice(d)).toMatch(/open in the pull request/);
});

test('a gate is read from the commit, not as git exports it', () => {
  // Attributes in a change folder that change what an export holds (line ends, left-out files)
  // must not hide a gate the commit opens: the files are read as committed.
  for (const attributes of ['*.md text eol=crlf\n', 'intents/** export-ignore\n', '* export-subst\n']) {
    const r = repo(flow2Files(ID));
    approve(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n` });
    branch(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: INTENT_OK, [`${CHANGE}/.gitattributes`]: attributes });
    expectClass(decide(r), 'code');
  }
  // Attributes in a subfolder of the change, from the pull request.
  {
    const r = repo(flow2Files(ID));
    approve(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n` });
    branch(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: INTENT_OK, [`${CHANGE}/intents/.gitattributes`]: '** export-ignore\n' });
    expectClass(decide(r), 'code');
  }
  // Attributes already on the base, in the change folder or at the root: the pull request changes
  // no attributes file, so only reading the committed files finds the gate it opens.
  for (const [path, attributes] of [
    [`${CHANGE}/.gitattributes`, 'intents/** export-ignore\n'],
    ['.gitattributes', 'ivk/changes/** export-ignore\n'],
    ['.gitattributes', '*.md text eol=crlf\n'],
  ]) {
    const r = repo(flow2Files(ID));
    approve(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n`, [path]: attributes });
    branch(r);
    r.commit({ [`${CHANGE}/intents/cap/intent.md`]: INTENT_OK });
    const d = decide(r);
    expectClass(d, 'code', `${CHANGE}/intents/cap/intent.md`);
    expect(notice(d), path).toMatch(/open in the pull request/);
  }
  // An attributes file is code wherever it is.
  {
    const r = repo(flow2Files(ID));
    branch(r);
    r.commit({ [`${CHANGE}/specs/.gitattributes`]: '* text\n' });
    expectClass(decide(r), 'code', `${CHANGE}/specs/.gitattributes`);
  }
  // A link already in a change folder makes its gate one that cannot be read, which runs everything.
  {
    const r = repo(flow2Files(ID));
    spawnSync('ln', ['-s', 'intent.md', join(r.dir, CHANGE, 'intents/cap/link.md')]);
    r.commit({});
    branch(r);
    r.commit({ [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
    const d = decide(r);
    expectClass(d, 'code', `change ${ID}`);
    expect(notice(d)).toContain('could not be read');
  }
});

test('a gate that cannot be read is code', () => {
  const r = repo({ ...flow2Files(ID), [`${CHANGE}/change.yaml`]: 'id: sample\nflow: 2\nrisk: [standard\n' });
  branch(r);
  r.commit({ [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
  const d = decide(r);
  expectClass(d, 'code', `change ${ID}`);
  expect(notice(d)).toContain('could not be read');

  // An intent approval of a delta without its bound items would be read against git history,
  // which the copies the script reads have not: the gate counts as one that cannot be read.
  const files = flow2Files(ID, { intent: '# Delta: cap\n' });
  const delta = Object.fromEntries(
    Object.entries(files).map(([path, text]) => [path.replace('intents/cap/intent.md', 'intents/cap/delta.md'), text]),
  );
  const unbound = `${delta[`${CHANGE}/change.yaml`]}approvals:\n  - seq: 1\n    step: intent\n    by: test:reviewer\n    at: 2026-12-01T10:00:00.000Z\n    digest: ${'a1'.repeat(32)}\n    base: ${'b2'.repeat(32)}\n`;
  const r2 = repo({ ...delta, [`${CHANGE}/change.yaml`]: unbound });
  branch(r2);
  r2.commit({ [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
  const d2 = decide(r2);
  expectClass(d2, 'code', `change ${ID}`);
  expect(notice(d2)).toContain('an intent approval records no bound items');
});

test('an approval together with an edit is code', () => {
  const r = repo(flow2Files(ID));
  branch(r);
  approveIntentAs(r.dir, ID);
  r.commit({ [`${CHANGE}/specs/cap/spec.md`]: `${SPEC_OK}more\n` });
  expectClass(decide(r), 'code');
});

test('everything else is code', () => {
  // A change whose gate is closed, so that only the name of the file makes it code.
  const r = repo({
    ...flow2Files(ID),
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/decisions/a.md': '# Decision: a\n',
    'ivk/README.md': '# Project\n',
    'ivk/changes/archive/2026-01-01-old/change.yaml': 'id: old\n',
  });
  const paths = [
    '.github/workflows/ci.yml',
    'scripts/a.mjs',
    'package.json',
    'package-lock.json',
    'src/a.ts',
    'tests/a.test.ts',
    'adapters/a/a.js',
    'schemas/a.json',
    'docs/a.md',
    'README.md',
    'ivk/intents/cap/intent.md',
    'ivk/decisions/a.md',
    'ivk/rules/a.md',
    'ivk/changes/archive/2026-01-01-old/change.yaml',
    'ivk/config.yaml',
    'ivk/README.md',
    `${CHANGE}/queued.yaml`,
    `${CHANGE}/verify.yaml`,
    `${CHANGE}/fidelity.md`,
    `${CHANGE}/loop.yaml`,
    `${CHANGE}/refused.yaml`,
    `${CHANGE}/Verify.yaml`,
  ];
  for (const path of paths) {
    r.git('checkout', '-q', '-B', 'pr', 'main');
    r.commit({ [path]: `${path === 'ivk/config.yaml' ? 'version: 1\ndefault_risk: standard\n' : ''}# changed\n` });
    expectClass(decide(r), 'code', path);
  }
});

test('the deciding script leaves nothing in the temp folder', () => {
  const r = repo(flow2Files(ID));
  branch(r);
  approve(r);
  const temp = join(r.dir, '..', `${r.dir.split('/').pop()}-temp`);
  mkdirSync(temp);
  const run = spawnSync('node', [SCRIPT, '--event', 'pull_request', '--base', 'main'], {
    cwd: r.dir,
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: temp, TMP: temp, TEMP: temp, GITHUB_OUTPUT: '', GITHUB_ENV: '', GITHUB_STEP_SUMMARY: '' },
  });
  expect(run.stdout, run.stderr).toContain('::notice title=CI class::owner record');
  expect(readdirSync(temp)).toEqual([]);
  rmSync(temp, { recursive: true, force: true });
});

test('a rewritten ledger line is code', () => {
  const r = repo({ 'ivk/ledger.jsonl': '{"type":"a"}\n' });
  branch(r);
  r.commit({ 'ivk/ledger.jsonl': '{"type":"b"}\n' });
  expectClass(decide(r), 'code', 'ivk/ledger.jsonl');
  // A line removed, or a line appended to a ledger that does not end its last line, is code as well.
  r.git('checkout', '-q', '-B', 'pr', 'main');
  r.commit({ 'ivk/ledger.jsonl': '' });
  expectClass(decide(r), 'code', 'ivk/ledger.jsonl');
});

test('a push to main is decided against main before the push', () => {
  const r = repo(flow2Files(ID));
  const before = r.git('rev-parse', 'HEAD');
  r.commit({ 'src/a.ts': 'export {};\n' });
  approve(r);
  expectClass(decide(r, 'push', before), 'code', 'src/a.ts');

  // A merge commit that only adds an approval.
  const r2 = repo(flow2Files(ID));
  const before2 = r2.git('rev-parse', 'HEAD');
  branch(r2);
  approve(r2);
  r2.git('checkout', '-q', 'main');
  r2.git('-c', 'user.name=test', 'merge', '-q', '--no-ff', '-m', 'merge', 'pr');
  expectClass(decide(r2, 'push', before2), 'owner-record');
});

test('an unknown commit before the push is code', () => {
  const r = repo(flow2Files(ID));
  r.git('checkout', '-q', '-b', 'side');
  const side = r.commit({ 'docs/a.md': 'a\n' });
  r.git('checkout', '-q', 'main');
  approve(r);
  for (const before of ['0'.repeat(40), 'f'.repeat(40), side, '']) {
    const d = decide(r, 'push', before);
    expectClass(d, 'code');
    expect(notice(d)).toContain('the paths could not be read');
  }
});

test('the notice names the class and what was skipped', async () => {
  const r = repo(flow2Files(ID));
  branch(r);
  approve(r);
  const d = decide(r);
  expectClass(d, 'owner-record');
  for (const text of [notice(d), d.summary]) {
    expect(text).toContain('owner record');
    expect(text).toContain('skipped: the rest of the suite and the canonical verify');
  }
  expect(d.summary).toContain('### CI class: owner record');
  // The tests that read this repository are named for the test step.
  expect(d.env.IVK_CI_TESTS?.split(' ')).toEqual((await rule()).selectedTests(REPO));
});

test('code names the path that made it code', () => {
  const r = repo(flow2Files(ID));
  branch(r);
  approveIntentAs(r.dir, ID);
  r.commit({ 'src/a.ts': 'export {};\n' });
  const d = decide(r);
  expectClass(d, 'code', 'src/a.ts');
  expect(notice(d)).toMatch(/^::notice title=CI class::code: src\/a\.ts /);
  expect(d.summary).toContain('### CI class: code');
  expect(notice(d)).toContain('nothing is skipped');
});

test('unreadable paths are code', () => {
  const r = repo(flow2Files(ID));
  r.git('checkout', '-q', '--orphan', 'other');
  r.commit({ 'a.md': 'a\n' });
  r.git('checkout', '-q', 'main');
  branch(r);
  approve(r);
  for (const base of ['other', 'no-such-branch']) {
    const d = decide(r, 'pull_request', base);
    expectClass(d, 'code');
    expect(notice(d)).toContain('the paths could not be read');
  }
});

test('a skipped run answers no canonical check', () => {
  const r = repo();
  branch(r);
  r.commit(flow2Files(ID));
  const d = decide(r);
  expectClass(d, 'draft');
  expect(notice(d)).toContain('answers no canonical check; the base branch\u2019s answers stand');
  expect(d.summary).toContain('answers no canonical check; the base branch\u2019s answers stand');
  // The canonical verify reads the skip the script writes last.
  const steps = parse(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8')).jobs.verify.steps as Array<{ run?: string; if?: string }>;
  expect(steps.find((s) => s.run?.includes('ivk.js verify'))?.if).toContain("steps.scope.outputs.skip != 'true'");
});

test('a queued change is code', () => {
  const r = repo(flow2Files(ID));
  approve(r);
  r.commit({ [`${CHANGE}/intents/cap/intent.md`]: `${INTENT_OK}edited\n` });
  branch(r);
  r.commit({ [`${CHANGE}/queued.yaml`]: 'queued: true\n' });
  expectClass(decide(r), 'code', `${CHANGE}/queued.yaml`);
  // The archive job and its script stay as they are on the base branch.
  expect(readFileSync(join(REPO, '.github/workflows/archive.yml'), 'utf8')).not.toContain('ci-scope');
  expect(readFileSync(join(REPO, 'scripts/archive-job.mjs'), 'utf8')).not.toContain('ci-scope');
});

test('the workflow and the deciding script are zones', () => {
  const zones = parse(readFileSync(join(REPO, 'ivk/config.yaml'), 'utf8')).force_high as string[];
  expect(zones).toContain('.github/workflows/**');
  expect(zones).toContain('scripts/ci-scope.mjs');
});

test('a pull request cannot make itself count as changing no code', () => {
  const r = repo(flow2Files(ID));
  for (const path of ['scripts/ci-scope.mjs', '.github/workflows/ci.yml', 'vitest.config.ts', 'tests/helpers/build.ts', 'package.json']) {
    r.git('checkout', '-q', '-B', 'pr', 'main');
    approveIntentAs(r.dir, ID);
    r.commit({ [path]: '// changed\n' });
    expectClass(decide(r), 'code', path);
  }
  // A link or a file that is not a regular file in a change folder is code.
  r.git('checkout', '-q', '-B', 'pr', 'main');
  r.commit({});
  spawnSync('ln', ['-s', '../../../src', join(r.dir, CHANGE, 'specs/link')]);
  r.commit({});
  expectClass(decide(r), 'code', `${CHANGE}/specs/link`);

  // The class step is given no text of the pull request: only the base branch, the commit
  // before a push and the runner's folder.
  const step = (parse(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8')).jobs.verify.steps as Array<Record<string, unknown>>).find(
    (s) => s.id === 'scope',
  )!;
  const expressions = [...JSON.stringify(step).matchAll(/\$\{\{\s*([^}]+?)\s*\}\}/g)].map((m) => m[1]);
  expect(expressions.length).toBeGreaterThan(0);
  for (const e of expressions) expect(['github.base_ref', 'github.event.before', 'github.event_name', 'runner.temp']).toContain(e);
});

test('every test that reads the repository is selected', async () => {
  const { otherReaches, selectedTests } = await rule();
  const selected = selectedTests(REPO);
  // The rule selects files, not a list: a test of the CI workflow and of the self checks are in it.
  expect(selected).toContain('tests/ci.test.ts');
  expect(selected).toContain('tests/self.test.ts');
  expect(selected).toContain('tests/ci-scope.test.ts');
  expect(selected.every((path) => /^tests\/[A-Za-z0-9._/-]+\.test\.ts$/.test(path))).toBe(true);
  // The suite's exclude, before the selection, leaves out the invariant tests in every class.
  const steps = parse(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8')).jobs.verify.steps as Array<{ run?: string }>;
  expect(steps.some((s) => s.run === "npm test -- --exclude 'tests/invariants/**' $IVK_CI_TESTS")).toBe(true);
  // A file that reaches the root by any other form is one the rule does not see.
  expect(otherReaches(REPO)).toEqual([]);
  // The detector sees the other forms.
  const dir = project({
    'tests/a.test.ts': "import { readFileSync } from 'node:fs';\nreadFileSync('ivk/ledger.jsonl');\n",
    'tests/b.test.ts': "const here = import.meta.dirname;\n",
    'tests/c.test.ts': "import { REPO } from './helpers/root.js';\n",
    'tests/helpers/root.ts': "export const REPO = new URL('../..', import.meta.url).pathname;\n",
    'tests/d.test.ts': "import { BIN } from './helpers/root.js';\n",
    // Code inside a fixture's text is not the test's own reading.
    'tests/e.test.ts': "const fixture = \"require('node:fs').readFileSync('x.txt')\";\n",
    // A module beside tests/ that names its own location reaches the root, also through a re-export.
    'evals/src/paths.ts': "export const repoRoot = () => new URL('../..', import.meta.url).pathname;\n",
    'evals/src/task.ts': "export { repoRoot } from './paths.js';\n",
    'tests/evals/f.test.ts': "import { repoRoot } from '../../evals/src/paths.js';\n",
    'tests/evals/g.test.ts': "import { repoRoot } from '../../evals/src/task.js';\n",
    // The product takes its project folder as an argument: importing it does not reach the root.
    'src/skills.ts': "export const here = new URL('.', import.meta.url);\n",
    'tests/h.test.ts': "import { here } from '../src/skills.js';\n",
  });
  expect(otherReaches(dir)).toEqual(['tests/a.test.ts']);
  // The file's own folder, a name of the root and a module outside tests/ that names its location
  // are the rule's forms; the built program and the product alone are not.
  expect(selectedTests(dir)).toEqual(['tests/b.test.ts', 'tests/c.test.ts', 'tests/evals/f.test.ts', 'tests/evals/g.test.ts']);
});
