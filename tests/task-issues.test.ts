import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
// @ts-expect-error plain JavaScript, run without a build
import { issueBody, parseTasks } from '../scripts/task-issues.mjs';
import { project, write } from './helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const SCRIPT = join(import.meta.dirname, '..', 'scripts', 'task-issues.mjs');
const REPO = 'acme/widgets';
const DIR = 'openintend/changes/demo';

interface FakeIssue {
  number: number;
  title: string;
  body: string;
  state: 'OPEN' | 'CLOSED';
  labels: string[];
}

interface FakeState {
  next: number;
  issues: FakeIssue[];
  calls: string[][];
}

/**
 * A stand-in for `gh` that keeps issues in a JSON file. It knows `repo view`,
 * `issue list`, `issue create` and `issue edit`, and fails on anything else,
 * including any assignee flag.
 */
const FAKE_GH = `#!/usr/bin/env node
const { readFileSync, writeFileSync } = require('node:fs');
const file = process.env.FAKE_GH_STATE;
const state = JSON.parse(readFileSync(file, 'utf8'));
const args = process.argv.slice(2);
state.calls.push(args);
const save = () => writeFileSync(file, JSON.stringify(state));
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const all = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));
const body = () => (opt('--body-file') === '-' ? readFileSync(0, 'utf8') : opt('--body'));
if (args.some((a) => /assignee/.test(a))) { save(); console.error('assignee refused'); process.exit(9); }
const [group, verb] = args;
if (group === 'repo' && verb === 'view') {
  save(); process.stdout.write(JSON.stringify({ nameWithOwner: 'acme/widgets' }));
} else if (group === 'api' && (verb.startsWith('repos/acme/widgets/issues?') || verb.startsWith('repos/other/place/issues?'))) {
  const q = new URLSearchParams(verb.split('?')[1]);
  if (q.get('state') !== 'all') { save(); console.error('fake gh: state=all expected'); process.exit(7); }
  const per = Number(q.get('per_page') ?? 30), page = Number(q.get('page') ?? 1);
  // Newest first, with a pull request mixed in, as the REST API returns them.
  const items = [...state.issues].sort((a, b) => b.number - a.number)
    .map(({ number, title, body, state }) => ({ number, title, body, state: state.toLowerCase() }));
  items.splice(1, 0, { number: 9999, title: 'demo 1/2: a pull request', body: '', state: 'open', pull_request: {} });
  save(); process.stdout.write(JSON.stringify(items.slice((page - 1) * per, page * per)));
} else if (group === 'issue' && verb === 'create') {
  const number = state.next++;
  state.issues.push({ number, title: opt('--title'), body: body(), state: 'OPEN', labels: all('--label') });
  save(); process.stdout.write('https://github.com/acme/widgets/issues/' + number + '\\n');
} else if (group === 'issue' && verb === 'edit') {
  const issue = state.issues.find((i) => i.number === Number(args[2]));
  if (opt('--title') !== undefined) issue.title = opt('--title');
  const b = body(); if (b !== undefined) issue.body = b;
  save();
} else { save(); console.error('fake gh: unsupported ' + args.join(' ')); process.exit(8); }
`;

function fakeGh(initial: Partial<FakeState> = {}) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'fake-gh-')));
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin', 'gh'), FAKE_GH);
  chmodSync(join(dir, 'bin', 'gh'), 0o755);
  const stateFile = join(dir, 'state.json');
  writeFileSync(stateFile, JSON.stringify({ next: 1, issues: [], calls: [], ...initial }));
  return {
    env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, FAKE_GH_STATE: stateFile },
    state: (): FakeState => JSON.parse(readFileSync(stateFile, 'utf8')),
  };
}

function run(root: string, env: NodeJS.ProcessEnv, ...args: string[]) {
  const r = spawnSync('node', [SCRIPT, ...args], { cwd: root, env, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const TASKS = `# Tasks: demo

Intro text that is not a task.

## 1. Parse things

- \`parse\` in \`src/parse.ts\`.
- Tests: one per case.

\`\`\`md
## 9. Not a task, inside a fence
\`\`\`

## 2. Use the parser

- Wire it into \`validate\`.
`;

const ISSUES = `labels: [enhancement]
tasks:
  2:
    depends_on: [1]
    owns: [src/commands/validate.ts, README.md]
    note: Needs the owner for the last step.
`;

function demo(files: Record<string, string> = {}) {
  return project({ [`${DIR}/tasks.md`]: TASKS, [`${DIR}/issues.yaml`]: ISSUES, ...files });
}

test('parseTasks reads numbered sections and ignores fenced headings', () => {
  const tasks = parseTasks(TASKS);
  expect(tasks.map((t: { number: number; title: string }) => [t.number, t.title])).toEqual([
    [1, 'Parse things'],
    [2, 'Use the parser'],
  ]);
  expect(tasks[0].text).toContain('## 9. Not a task, inside a fence');
  expect(tasks[1].text).toBe('- Wire it into `validate`.');
});

test('the body links to CLAUDE.md and does not copy its rules', () => {
  const body = issueBody({
    change: 'demo',
    repo: REPO,
    task: { number: 2, title: 'Use the parser', text: '- Wire it.' },
    total: 2,
    meta: { depends_on: [1], owns: ['README.md'] },
    numbers: new Map([[1, 7]]),
  });
  expect(body).toContain('<!-- openintend-task: demo/2 -->');
  expect(body).toContain(`https://github.com/${REPO}/blob/HEAD/CLAUDE.md`);
  expect(body).toContain('#7');
  expect(body).toContain('- `README.md`');
  expect(body).toContain('edit `openintend/changes/demo/issues.yaml`');
  expect(body).not.toMatch(/edit `tasks\.md`/);
  for (const rule of ['Test-first', 'Do not edit', 'gate demo tasks', 'progress.md', 'against `main`']) {
    expect(body).not.toContain(rule);
  }
});

test('one run creates the issues of a change, a second run changes nothing', () => {
  const root = demo();
  const gh = fakeGh();
  const first = run(root, gh.env, 'demo');
  expect(first.stderr).toBe('');
  expect(first.exitCode).toBe(0);
  const after = gh.state();
  expect(after.issues.map((i) => [i.number, i.title])).toEqual([
    [1, 'demo 1/2: Parse things'],
    [2, 'demo 2/2: Use the parser'],
  ]);
  expect(after.issues[0].labels).toEqual(['enhancement']);
  const two = after.issues[1].body;
  expect(two).toContain('Depends on: #1');
  expect(two).toContain('- `src/commands/validate.ts`');
  expect(two).toContain('- `README.md`');
  expect(two).toContain('Needs the owner for the last step.');
  expect(two).toContain('- Wire it into `validate`.');

  const callsBefore = after.calls.length;
  const second = run(root, gh.env, 'demo');
  expect(second.exitCode).toBe(0);
  expect(second.stdout).toMatch(/unchanged/);
  const again = gh.state();
  expect(again.issues).toEqual(after.issues);
  const writes = again.calls.slice(callsBefore).filter(([g]) => g === 'issue');
  expect(writes).toEqual([]);
});

test('issue numbers are looked up, not computed', () => {
  const root = demo();
  // Unrelated issues come first, so task N is not issue N.
  const gh = fakeGh({
    next: 40,
    issues: [
      { number: 3, title: 'Something else', body: 'x', state: 'OPEN', labels: [] },
      { number: 31, title: 'demo 1/2: Parse things', body: 'hand-written', state: 'OPEN', labels: [] },
    ],
  });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues.find((i) => i.number === 3)?.body).toBe('x');
  expect(issues.find((i) => i.number === 31)?.body).toContain('<!-- openintend-task: demo/1 -->');
  const two = issues.find((i) => i.title === 'demo 2/2: Use the parser');
  expect(two?.number).toBe(40);
  expect(two?.body).toContain('Depends on: #31');
});

test('a re-run carries a change to existing issues', () => {
  const root = demo();
  const gh = fakeGh();
  run(root, gh.env, 'demo');
  write(root, { [`${DIR}/issues.yaml`]: ISSUES.replace('README.md', 'docs/guide.md') });
  const r = run(root, gh.env, 'demo');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/updated #2/);
  expect(gh.state().issues[1].body).toContain('- `docs/guide.md`');
});

test('closed issues are left alone and not created again', () => {
  const root = demo();
  const gh = fakeGh({
    next: 5,
    issues: [{ number: 4, title: 'demo 1/2: Parse things', body: 'old', state: 'CLOSED', labels: [] }],
  });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues).toHaveLength(2);
  expect(issues[0].body).toBe('old');
  expect(issues[1].body).toContain('Depends on: #4');
});

test('every page of issues is read, so an old issue is never created again', () => {
  const root = demo();
  // The task issues are the two oldest of 250, past the first two pages of 100.
  const filler = Array.from({ length: 248 }, (_, i) => ({
    number: i + 3, title: `Other ${i}`, body: 'x'.repeat(5000), state: 'OPEN' as const, labels: [],
  }));
  const gh = fakeGh({
    next: 251,
    issues: [
      { number: 1, title: 'demo 1/2: Parse things', body: 'old', state: 'CLOSED', labels: [] },
      { number: 2, title: 'demo 2/2: Use the parser', body: 'old', state: 'OPEN', labels: [] },
      ...filler,
    ],
  });
  const r = run(root, gh.env, 'demo');
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  const state = gh.state();
  expect(state.issues).toHaveLength(250);
  expect(state.calls.filter(([g]) => g === 'issue').map((c) => c.slice(0, 3))).toEqual([
    ['issue', 'edit', '2'],
  ]);
  expect(state.issues[1].body).toContain('Depends on: #1');
  expect(state.calls.filter(([g]) => g === 'api').map((c) => c[1])).toEqual([
    'repos/acme/widgets/issues?state=all&per_page=100&page=1',
    'repos/acme/widgets/issues?state=all&per_page=100&page=2',
    'repos/acme/widgets/issues?state=all&per_page=100&page=3',
  ]);
});

test('a pull request is never taken for a task issue', () => {
  const root = demo();
  const gh = fakeGh({ next: 1 });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  expect(gh.state().calls.some(([g, v, n]) => g === 'issue' && v === 'edit' && n === '9999')).toBe(false);
});

const header = (n: number) => `<!-- openintend-task: demo/${n} -->`;
const writesOf = (calls: string[][]) => calls.filter(([g]) => g === 'issue');

test('a marker quoted in another issue does not claim the task', () => {
  const root = demo();
  const quoted = `Bug: the generated issue says\n\n> ${header(1)}\n> Task 1 of 2\n`;
  const gh = fakeGh({
    next: 60,
    issues: [
      { number: 1, title: 'demo 1/2: Parse things', body: `${header(1)}\nold`, state: 'OPEN', labels: [] },
      { number: 50, title: 'Bug in a generated issue', body: quoted, state: 'OPEN', labels: [] },
    ],
  });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues.find((i) => i.number === 50)).toEqual({ number: 50, title: 'Bug in a generated issue', body: quoted, state: 'OPEN', labels: [] });
  expect(issues.find((i) => i.number === 1)?.body).toMatch(/^<!-- openintend-task: demo\/1 -->\nTask 1 of 2/);
});

test('a quoted marker alone does not stand in for a missing issue', () => {
  const root = demo();
  const quoted = `See:\n${header(1)}\n`;
  const gh = fakeGh({
    next: 60,
    issues: [{ number: 50, title: 'Bug in a generated issue', body: quoted, state: 'OPEN', labels: [] }],
  });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues.find((i) => i.number === 50)?.body).toBe(quoted);
  expect(issues.filter((i) => i.title.startsWith('demo ')).map((i) => i.number)).toEqual([60, 61]);
});

test('a marked issue is not taken for another task by its title', () => {
  const root = demo();
  const gh = fakeGh({
    next: 60,
    // Marked as task 2, titled like task 1: it is task 2's issue only.
    issues: [{ number: 5, title: 'demo 1/2: Parse things', body: `${header(2)}\nold`, state: 'OPEN', labels: [] }],
  });
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues.find((i) => i.number === 5)?.title).toBe('demo 2/2: Use the parser');
  expect(issues.find((i) => i.number === 60)?.title).toBe('demo 1/2: Parse things');
});

test.each([
  [
    'two issues with the same header',
    [
      { number: 1, title: 'demo 1/2: Parse things', body: `${header(1)}\na`, state: 'OPEN', labels: [] },
      { number: 7, title: 'copy', body: `${header(1)}\nb`, state: 'CLOSED', labels: [] },
    ],
    /task 1 is claimed by #7 \(header\), #1 \(header\)/,
  ],
  [
    'two unmarked issues with the task title',
    [
      { number: 3, title: 'demo 2/2: Use the parser', body: 'a', state: 'OPEN', labels: [] },
      { number: 4, title: 'demo 2/3: Use the parser', body: 'b', state: 'OPEN', labels: [] },
    ],
    /task 2 is claimed by #4 \(title\), #3 \(title\)/,
  ],
  [
    'a closed issue with the header and an open unmarked issue with the title',
    [
      { number: 2, title: 'demo 1/2: Parse things', body: `${header(1)}\nold`, state: 'CLOSED', labels: [] },
      { number: 9, title: 'demo 1/2: Parse things', body: 'hand-written', state: 'OPEN', labels: [] },
    ],
    /task 1 is claimed by #9 \(title\), #2 \(header\)/,
  ],
])('%s is refused before anything is written', (_name, issues, message) => {
  const root = demo();
  const gh = fakeGh({ next: 60, issues: issues as FakeIssue[] });
  const before = gh.state().issues;
  const r = run(root, gh.env, 'demo');
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(message as RegExp);
  expect(r.stderr).toMatch(/remove the header/);
  expect(r.stderr).toMatch(/change its title/);
  expect(writesOf(gh.state().calls)).toEqual([]);
  expect(gh.state().issues).toEqual(before);
});

test('the script never assigns an issue', () => {
  const root = demo();
  const gh = fakeGh();
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  run(root, gh.env, 'demo');
  for (const call of gh.state().calls) expect(call.join(' ')).not.toMatch(/assign/);
});

test('--dry-run reads but writes nothing', () => {
  const root = demo();
  const gh = fakeGh({
    next: 9,
    issues: [{ number: 8, title: 'demo 1/2: Parse things', body: 'old', state: 'OPEN', labels: [] }],
  });
  const r = run(root, gh.env, 'demo', '--dry-run');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/would update #8/);
  expect(r.stdout).toMatch(/would create "demo 2\/2: Use the parser"/);
  expect(r.stdout).toContain('Depends on: #8');
  const state = gh.state();
  expect(state.issues).toEqual([{ number: 8, title: 'demo 1/2: Parse things', body: 'old', state: 'OPEN', labels: [] }]);
  expect(state.calls.filter(([g]) => g === 'issue')).toEqual([]);
});

test('--repo is passed to every gh call', () => {
  const root = demo();
  const gh = fakeGh();
  expect(run(root, gh.env, 'demo', '--repo', 'other/place').exitCode).toBe(0);
  const calls = gh.state().calls;
  expect(calls.some(([g]) => g === 'repo')).toBe(false);
  for (const call of calls) {
    if (call[0] === 'api') expect(call[1]).toMatch(/^repos\/other\/place\/issues\?/);
    else expect(call.slice(call.indexOf('--repo'), call.indexOf('--repo') + 2)).toEqual(['--repo', 'other/place']);
  }
  expect(gh.state().issues[0].body).toContain('https://github.com/other/place/blob/HEAD/CLAUDE.md');
});

test('issues.yaml is optional', () => {
  const root = project({ [`${DIR}/tasks.md`]: TASKS });
  const gh = fakeGh();
  expect(run(root, gh.env, 'demo').exitCode).toBe(0);
  const issues = gh.state().issues;
  expect(issues).toHaveLength(2);
  expect(issues[0].labels).toEqual([]);
  expect(issues[1].body).not.toContain('Depends on');
});

test('a change without a tasks.md is refused as having no task list, not as missing', () => {
  const root = project({ [`${DIR}/change.yaml`]: 'id: demo\nflow: 2\nrisk: standard\n' });
  const gh = fakeGh();
  const r = run(root, gh.env, 'demo');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/change "demo" has no tasks\.md/);
  expect(r.stderr).not.toMatch(/no open change/);
  expect(gh.state().calls).toEqual([]);
});

test.each([
  ['an unknown change', {}, ['nope'], /no open change "nope"/],
  ['no change argument', {}, [], /usage/i],
  ['an unknown option', {}, ['demo', '--assignee', 'me'], /unknown option/i],
  ['issues.yaml naming a task tasks.md lacks', { [`${DIR}/issues.yaml`]: 'tasks:\n  5:\n    owns: [x]\n' }, ['demo'], /task 5/],
  ['a dependency on a task tasks.md lacks', { [`${DIR}/issues.yaml`]: 'tasks:\n  1:\n    depends_on: [7]\n' }, ['demo'], /task 7/],
  ['an unknown key in issues.yaml', { [`${DIR}/issues.yaml`]: 'tasks:\n  1:\n    assignee: me\n' }, ['demo'], /assignee/],
  ['tasks.md without tasks', { [`${DIR}/tasks.md`]: '# Tasks\n' }, ['demo'], /no tasks/],
  ['two tasks with one number', { [`${DIR}/tasks.md`]: '## 1. A\nx\n## 2. B\ny\n## 1. C\nz\n' }, ['demo'], /task 1 appears twice/],
  ['malformed YAML', { [`${DIR}/issues.yaml`]: 'tasks:\n  2: [unclosed\n' }, ['demo'], /issues\.yaml.*line \d+/s],
  ['tasks that is not a mapping', { [`${DIR}/issues.yaml`]: 'tasks: false\n' }, ['demo'], /tasks must be a mapping/],
  ['tasks given as a list', { [`${DIR}/issues.yaml`]: 'tasks: [1, 2]\n' }, ['demo'], /tasks must be a mapping/],
  ['a task entry that is not a mapping', { [`${DIR}/issues.yaml`]: 'tasks:\n  2: yes\n' }, ['demo'], /task 2 must be a mapping/],
  ['a top level that is not a mapping', { [`${DIR}/issues.yaml`]: '- a\n' }, ['demo'], /expected a mapping/],
  ['a non-integer task key', { [`${DIR}/issues.yaml`]: 'tasks:\n  "1.0":\n    owns: [x]\n' }, ['demo'], /task 1\.0 is not in tasks\.md/],
  ['owns with a non-path', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    owns: [1, null]\n' }, ['demo'], /owns must be a list of paths/],
  ['an empty owned path', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    owns: [""]\n' }, ['demo'], /owns must be a list of paths/],
  ['depends_on with a non-number', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    depends_on: [one]\n' }, ['demo'], /depends_on must be a list of task numbers/],
  ['depends_on as a mapping', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    depends_on: {a: 1}\n' }, ['demo'], /depends_on must be a list of task numbers/],
  ['a task depending on itself', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    depends_on: [2]\n' }, ['demo'], /depends on itself/],
  ['a note that is not text', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    note: [a]\n' }, ['demo'], /note must be text/],
  ['tasks: null', { [`${DIR}/issues.yaml`]: 'tasks: null\n' }, ['demo'], /tasks must be a mapping/],
  ['a bare tasks:', { [`${DIR}/issues.yaml`]: 'labels: [a]\ntasks:\n' }, ['demo'], /tasks must be a mapping/],
  ['a bare labels:', { [`${DIR}/issues.yaml`]: 'labels:\ntasks:\n  2:\n    owns: [x]\n' }, ['demo'], /labels must be a list of names/],
  ['a null task entry', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n' }, ['demo'], /task 2 must be a mapping/],
  ['a null depends_on', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    depends_on:\n    owns: [x]\n' }, ['demo'], /depends_on must be a list of task numbers/],
  ['a null owns', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    owns: null\n' }, ['demo'], /owns must be a list of paths/],
  ['a null note', { [`${DIR}/issues.yaml`]: 'tasks:\n  2:\n    note:\n' }, ['demo'], /note must be text/],
  ['an empty issues.yaml', { [`${DIR}/issues.yaml`]: '# nothing yet\n' }, ['demo'], /issues\.yaml is empty/],
  ['labels with an empty name', { [`${DIR}/issues.yaml`]: 'labels: [""]\n' }, ['demo'], /labels must be a list of names/],
  ['an archived change', { 'openintend/changes/archive/2026-11-21-demo/tasks.md': TASKS }, ['archive/2026-11-21-demo'], /not an open change/],
  ['the archive folder', { 'openintend/changes/archive/tasks.md': TASKS }, ['archive'], /not an open change/],
  ['a path outside the changes folder', { 'openintend/tasks.md': TASKS }, ['../'], /not an open change/],
  ['a nested path', { [`${DIR}/sub/tasks.md`]: TASKS }, ['demo/sub'], /not an open change/],
])('%s exits 2 without calling gh', (_name, files, args, message) => {
  const root = demo(files as Record<string, string>);
  const gh = fakeGh();
  const r = run(root, gh.env, ...(args as string[]));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(message as RegExp);
  expect(gh.state().calls).toEqual([]);
});
