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
const rule = async (): Promise<{
  selectedTests: (root: string) => string[];
  reachingTests: (root: string) => string[];
  otherReaches: (root: string) => string[];
}> => import(/* @vite-ignore */ SCRIPT);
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

/** Merge the pull request's branch into main with a merge commit, as GitHub does. */
const mergePr = (r: Repo) => {
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-ff', '-m', 'merge', 'pr');
};

// ci-main-full-run: a push to main is code, whatever it changes.
const PUSH = 'a push to main is always code';

test('a push to main is always code', () => {
  // A merge commit that only adds an approval.
  const record = repo(flow2Files(ID));
  const beforeRecord = record.git('rev-parse', 'HEAD');
  branch(record);
  approve(record);
  mergePr(record);
  // A merge commit that only adds an intent draft.
  const draft = repo();
  const beforeDraft = draft.git('rev-parse', 'HEAD');
  branch(draft);
  draft.commit(flow2Files(ID));
  mergePr(draft);
  // Two commits: a change under src/, then an added approval.
  const code = repo(flow2Files(ID));
  const beforeCode = code.git('rev-parse', 'HEAD');
  code.commit({ 'src/a.ts': 'export {};\n' });
  approve(code);
  for (const [r, before] of [[record, beforeRecord], [draft, beforeDraft], [code, beforeCode]] as const) {
    // The same commits as a pull request are no code: only the push makes them code.
    const d = decide(r, 'push', before);
    expectClass(d, 'code');
    expect(notice(d)).toContain(PUSH);
    expect(notice(d)).toContain('nothing is skipped');
    expect(d.summary).toContain('### CI class: code');
  }
  expectClass(decide(record, 'pull_request', beforeRecord), 'owner-record');
  expectClass(decide(draft, 'pull_request', beforeDraft), 'draft');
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
    expect(notice(d)).toContain(PUSH);
  }
});

test('a replaced run on main is covered by a later full run', () => {
  // A run on main is never cancelled once it runs; a waiting one may be replaced by a newer push.
  const workflow = parse(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8')) as {
    on: { push: { branches: string[] } };
    concurrency: { group: string; 'cancel-in-progress': string };
  };
  expect(workflow.on.push.branches).toEqual(['main']);
  expect(workflow.concurrency['cancel-in-progress']).toBe("${{ github.event_name == 'pull_request' }}");
  // The replaced run's commit changes code; the later push, which only adds an approval, is code
  // too, and its full run checks a tree that holds the replaced commit.
  const r = repo(flow2Files(ID));
  const replaced = r.commit({ 'src/a.ts': 'export {};\n' });
  approve(r);
  const d = decide(r, 'push', replaced);
  expectClass(d, 'code');
  expect(notice(d)).toContain(PUSH);
  r.git('merge-base', '--is-ancestor', replaced, 'HEAD');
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
    'tests/b.test.ts': "export const above = readdirSync(join(import.meta.dirname, '..'));\n",
    'tests/c.test.ts': "import { REPO } from './helpers/root.js';\nexport const all = readdirSync(REPO);\n",
    'tests/helpers/root.ts': "export const REPO = new URL('../..', import.meta.url).pathname;\n",
    'tests/d.test.ts': "import { BIN } from './helpers/root.js';\n",
    // Code inside a fixture's text is not the test's own reading.
    'tests/e.test.ts': "const fixture = \"require('node:fs').readFileSync('x.txt')\";\n",
    // A module beside tests/ that names its own location reaches the root, also through a re-export.
    'evals/src/paths.ts': "export const repoRoot = () => new URL('../..', import.meta.url).pathname;\n",
    'evals/src/task.ts': "export { repoRoot } from './paths.js';\n",
    'tests/evals/f.test.ts': "import { repoRoot } from '../../evals/src/paths.js';\nexport const all = readdirSync(repoRoot());\n",
    'tests/evals/g.test.ts': "import { repoRoot } from '../../evals/src/task.js';\nexport const all = readdirSync(repoRoot());\n",
    // The product takes its project folder as an argument: importing it does not reach the root.
    'src/skills.ts': "export const here = new URL('.', import.meta.url);\n",
    'tests/h.test.ts': "import { here } from '../src/skills.js';\n",
  });
  expect(otherReaches(dir)).toEqual(['tests/a.test.ts']);
  // The file's own folder, a name of the root and a module outside tests/ that names its location
  // are the rule's forms; the built program and the product alone are not. A relative read of
  // ivk/ is selected as well (ci-main-full-run), though the detector above still reports it.
  expect(selectedTests(dir)).toEqual(['tests/a.test.ts', 'tests/b.test.ts', 'tests/c.test.ts', 'tests/evals/f.test.ts', 'tests/evals/g.test.ts']);
});

// ci-main-full-run: of the tests that reach the root, only those that can read ivk/ run.

/** The helpers the fixtures of the rule share. */
const HELPERS = {
  'tests/helpers/root.ts':
    "import { fileURLToPath } from 'node:url';\n" +
    "export const REPO = fileURLToPath(new URL('../..', import.meta.url));\n" +
    "export const BIN = fileURLToPath(new URL('../../bin/ivk.js', import.meta.url));\n",
  // One function reads only outside ivk/, the other any path it is given.
  'tests/helpers/pages.ts':
    "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\nimport { REPO } from './root.js';\n" +
    "export function guide(): string {\n  return readFileSync(join(REPO, 'docs', 'ci.md'), 'utf8');\n}\n" +
    "export function anyFile(path: string): string {\n  return readFileSync(join(REPO, path), 'utf8');\n}\n",
  // Loading it reads the ledger.
  'tests/helpers/ledger.ts':
    "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\nimport { REPO } from './root.js';\n" +
    "export const LEDGER = readFileSync(join(REPO, 'ivk/ledger.jsonl'), 'utf8');\nexport const two = 2;\n",
  'evals/src/paths.ts':
    "import { dirname } from 'node:path';\nimport { fileURLToPath } from 'node:url';\n" +
    "export function repoRoot(): string {\n  return dirname(dirname(dirname(fileURLToPath(import.meta.url))));\n}\n",
  'evals/src/prompts.ts':
    "import { join } from 'node:path';\nimport { repoRoot } from './paths.js';\n" +
    "export const promptsDir = (): string => join(repoRoot(), 'evals', 'prompts');\n",
};

const fs = "import { readdirSync, readFileSync } from 'node:fs';\nimport { join } from 'node:path';\n";

test('a test that reads only outside ivk/ is left out', async () => {
  const { selectedTests, reachingTests, otherReaches } = await rule();
  const outside = {
    'tests/out-docs.test.ts': `${fs}import { REPO } from './helpers/root.js';\nexport const page = readFileSync(join(REPO, 'docs/ci.md'), 'utf8');\n`,
    'tests/out-url.test.ts': `${fs}export const page = readFileSync(new URL('../docs/ci.md', import.meta.url), 'utf8');\n`,
    'tests/out-script.test.ts': `${fs}import { REPO } from './helpers/root.js';\nconst SCRIPT = join(REPO, 'scripts', 'ci-scope.mjs');\nexport const script = () => SCRIPT;\n`,
    'tests/out-named.test.ts': `${fs}import { REPO } from './helpers/root.js';\nconst DOCS = join(REPO, 'docs');\nexport const pages = readdirSync(DOCS).map(() => readFileSync(join(DOCS, 'ci.md'), 'utf8'));\n`,
    'tests/out-beside.test.ts': `${fs}export const fixture = readFileSync(join(import.meta.dirname, 'fixtures', 'a.txt'), 'utf8');\n`,
    'tests/out-bin.test.ts': "import { spawnSync } from 'node:child_process';\nimport { BIN } from './helpers/root.js';\nexport const help = (dir: string) => spawnSync('node', [BIN, '--help'], { cwd: dir });\n",
    'tests/evals/out-prompts.test.ts': "import { promptsDir } from '../../evals/src/prompts.js';\nexport const prompts = promptsDir();\n",
    'tests/out-helper.test.ts': "import { guide } from './helpers/pages.js';\nexport const text = guide();\n",
  };
  const dir = project({ ...HELPERS, ...outside });
  // Each of them reaches the root by the earlier rule's forms; none can read ivk/.
  expect(reachingTests(dir)).toEqual(expect.arrayContaining(Object.keys(outside).filter((f) => f !== 'tests/out-bin.test.ts')));
  expect(selectedTests(dir)).toEqual([]);
  expect(otherReaches(dir)).toEqual([]);
});

test('a test that can read ivk/ is selected', async () => {
  const { selectedTests, otherReaches } = await rule();
  const reading = {
    'tests/keep-ivk.test.ts': `${fs}import { REPO } from './helpers/root.js';\nexport const ledger = readFileSync(join(REPO, 'ivk/ledger.jsonl'), 'utf8');\n`,
    'tests/keep-root.test.ts': "import { spawnSync } from 'node:child_process';\nimport { BIN, REPO } from './helpers/root.js';\nexport const run = () => spawnSync('node', [BIN, 'validate'], { cwd: REPO });\n",
    'tests/keep-value.test.ts': `${fs}import { REPO } from './helpers/root.js';\nexport const read = (name: string) => readFileSync(join(REPO, name), 'utf8');\n`,
    'tests/keep-climb.test.ts': `${fs}import { REPO } from './helpers/root.js';\nconst DOCS = join(REPO, 'docs');\nexport const ledger = readFileSync(join(DOCS, '..', 'ivk', 'ledger.jsonl'), 'utf8');\n`,
    'tests/keep-leave.test.ts': `${fs}export const above = readdirSync(new URL('../..', import.meta.url));\n`,
    'tests/keep-stored.test.ts': "import { REPO } from './helpers/root.js';\nexport const folders = { root: REPO };\n",
    'tests/keep-cwd.test.ts': `${fs}export const here = readdirSync(process.cwd());\n`,
    'tests/keep-started.test.ts': "import { spawnSync } from 'node:child_process';\nimport { BIN } from './helpers/root.js';\nexport const run = () => spawnSync('node', [BIN, 'validate'], { encoding: 'utf8' });\n",
    'tests/keep-function.test.ts': "import { anyFile } from './helpers/pages.js';\nexport const text = anyFile('docs/ci.md');\n",
    'tests/keep-load.test.ts': "import { two } from './helpers/ledger.js';\nexport const four = two * 2;\n",
    'tests/evals/keep-root.test.ts': "import { repoRoot } from '../../evals/src/paths.js';\nexport const all = readdirSync(repoRoot());\n",
    // A URL built from a value, and a read relative to the working folder beside a bounded path.
    'tests/keep-url.test.ts': `${fs}export const read = (path: string) => readFileSync(new URL(\`../\${path}\`, import.meta.url), 'utf8');\n`,
    'tests/keep-relative.test.ts': `${fs}import { REPO } from './helpers/root.js';\nexport const page = readFileSync(join(REPO, 'docs/ci.md'), 'utf8');\nexport const ledger = readFileSync('ivk/ledger.jsonl', 'utf8');\n`,
    // A program started by a member call without a working folder, or in a folder of the repository.
    'tests/keep-member.test.ts': "import cp from 'node:child_process';\nexport const run = () => cp.spawnSync('node', ['x.js']);\n",
    'tests/keep-subfolder.test.ts': "import { spawnSync } from 'node:child_process';\nimport { join } from 'node:path';\nimport { BIN, REPO } from './helpers/root.js';\nexport const run = () => spawnSync('node', [BIN, 'validate'], { cwd: join(REPO, 'src') });\n",
    // A function that can read ivk/, passed on by a helper with `export { name }` or `export *`.
    'tests/keep-reexport.test.ts': "import { anyFile } from './helpers/again.js';\nexport const text = anyFile('docs/ci.md');\n",
    'tests/keep-star.test.ts': "import { anyFile } from './helpers/all.js';\nexport const text = anyFile('docs/ci.md');\n",
  };
  const dir = project({
    ...HELPERS,
    'tests/helpers/again.ts': "import { anyFile } from './pages.js';\nexport { anyFile };\n",
    'tests/helpers/all.ts': "export * from './pages.js';\n",
    ...reading,
  });
  expect(selectedTests(dir)).toEqual(Object.keys(reading).sort());
  expect(otherReaches(dir)).toEqual([]);
});

test('the narrow run leaves out the tests that read nothing under ivk/', async () => {
  const { selectedTests, reachingTests } = await rule();
  const selected = selectedTests(REPO);
  // The tests of the CI workflow, the deciding script, the ledger and the self checks read ivk/.
  for (const file of ['tests/ci.test.ts', 'tests/ci-scope.test.ts', 'tests/ledger-check.test.ts', 'tests/self.test.ts']) {
    expect(selected, file).toContain(file);
  }
  // A test of the documentation's pages and one of the evals' statistics read nothing there.
  const reaching = reachingTests(REPO);
  for (const file of ['tests/intent-coverage.test.ts', 'tests/evals/stats.test.ts']) {
    expect(reaching, file).toContain(file);
    expect(selected, file).not.toContain(file);
  }
  expect(selected.length).toBeLessThan(reaching.length);
});
