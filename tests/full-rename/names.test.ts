// full-rename: one name wherever the tool is used. A check keeps the old name out of
// current text and code, the package gives one command, and only the variables with the
// new name are read. Nothing here is loaded that does not exist before the move, so that
// on the old code these tests fail instead of not loading.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, vi } from 'vitest';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { REPO, repoFile } from '../helpers/docs.js';
import { flow2Files, project, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

interface TextFile {
  path: string;
  text: string;
}

/** The old name, in any capitalisation. */
const OLD = /openintend/gi;
/** Where CI runs of the repository from before it moved still are. */
const OLD_RUNS = /https:\/\/github\.com\/Simplicitdk\/OpenIntend\/actions\/runs\/\d+/g;

/**
 * The short list of places where the old name stays, and why. Everything that recognises
 * the old name, to refuse it, read history or guide an old project, takes it from the one
 * file of the CLI that holds the earlier names.
 */
const ALLOWED: Record<string, string> = {
  'src/earlier-names.ts': 'where the tool recognises the old name',
  'scripts/claude-hook.mjs': 'where the hook recognises the old folder while the CLI is not built',
  'docs/old-project.md': 'the guide for an old project',
};

/** Each place in these files that uses the old name, as `<file>:<line>: <text>`. */
function oldNameFindings(files: TextFile[]): string[] {
  return files.flatMap(({ path, text }) => {
    if (path in ALLOWED) return [];
    const lines = text.split('\n');
    // Same length, so that the line numbers stay right.
    const read = text.replace(OLD_RUNS, (url) => ' '.repeat(url.length));
    const found = new Set<number>();
    for (const match of read.matchAll(OLD)) found.add(read.slice(0, match.index).split('\n').length);
    // The README gives the earlier name in one sentence, in one line.
    if (path === 'README.md') {
      const first = lines.findIndex((line) => /It was called OpenIntend\b/.test(line));
      if (first !== -1) found.delete(first + 1);
    }
    return [...found].sort((a, b) => a - b).map((n) => `${path}:${n}: ${lines[n - 1].trim()}`);
  });
}

/** Current text: files at the top, and the folders read in full. Tests, the project folder and history are not read. */
const ROOT_FILES = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'package.json', 'vitest.config.ts', '.gitattributes', '.gitignore', 'evals/README.md', 'evals/GUARDS.md'];
const FOLDERS = ['src', 'bin', 'docs', 'examples', 'adapters', 'scripts', 'schemas', 'site', '.github', 'evals/src', 'evals/prompts', 'evals/tasks'];
const HISTORY = ['docs/superpowers', 'site/node_modules'];

function currentText(): TextFile[] {
  const tracked = new Set(execFileSync('git', ['ls-files'], { cwd: REPO, encoding: 'utf8' }).split('\n'));
  const paths = ROOT_FILES.filter((path) => tracked.has(path));
  const walk = (dir: string): void => {
    for (const entry of readdirSync(join(REPO, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (HISTORY.includes(path) || entry.name === 'node_modules') continue;
      if (entry.isDirectory()) walk(path);
      else if (tracked.has(path)) paths.push(path);
    }
  };
  FOLDERS.forEach(walk);
  return paths.map((path) => ({ path, text: repoFile(path) }));
}

test('nothing current has the old name', () => {
  const files = currentText();
  const paths = files.map((file) => file.path);
  for (const path of ['README.md', 'CLAUDE.md', 'src/cli.ts', 'adapters/claude-code/index.mjs', 'site/README.md', '.github/workflows/ci.yml', 'evals/README.md']) expect(paths).toContain(path);
  expect(paths.filter((path) => /^(openintend|ivk|tests|docs\/superpowers|evals\/results)\//.test(path))).toEqual([]);
  expect(oldNameFindings(files)).toEqual([]);
});

test('a returning old name is reported with file and line', () => {
  expect(
    oldNameFindings([
      { path: 'src/a.ts', text: 'x\n// OpenIntend reads it\n' },
      { path: 'docs/b.md', text: 'Look in `openintend/config.yaml`.\nThen run `openintend\narchive <id>`.\n' },
      { path: 'src/c.ts', text: "const dir = join(root, 'openintend');\nconst v = env.OPENINTEND_CHANGE;\n" },
      { path: 'scripts/d.mjs', text: "import x from './bin/openintend.js';\n" },
      { path: 'README.md', text: '# Intent Verification Kit\n\nIt was called OpenIntend before.\nOpenIntend again.\n' },
      { path: 'docs/e.md', text: 'https://github.com/Simplicitdk/OpenIntend.git\n[run](https://github.com/Simplicitdk/OpenIntend/actions/runs/47805192197)\n' },
      { path: 'src/earlier-names.ts', text: "export const EARLIER = 'openintend';\n" },
      { path: 'docs/old-project.md', text: 'Rename `openintend/` to `ivk/`.\n' },
    ]),
  ).toEqual([
    'src/a.ts:2: // OpenIntend reads it',
    'docs/b.md:1: Look in `openintend/config.yaml`.',
    'docs/b.md:2: Then run `openintend',
    "src/c.ts:1: const dir = join(root, 'openintend');",
    'src/c.ts:2: const v = env.OPENINTEND_CHANGE;',
    "scripts/d.mjs:1: import x from './bin/openintend.js';",
    'README.md:4: OpenIntend again.',
    'docs/e.md:1: https://github.com/Simplicitdk/OpenIntend.git',
  ]);
});

test('the package gives the one command ivk', () => {
  const pkg = JSON.parse(repoFile('package.json'));
  expect(['ivk', 'intent-verification-kit']).toContain(pkg.name);
  expect(pkg.bin).toEqual({ ivk: 'bin/ivk.js' });
  expect(readdirSync(join(REPO, 'bin'))).toEqual(['ivk.js']);
  const lock = JSON.parse(repoFile('package-lock.json'));
  expect([lock.name, lock.packages[''].name]).toEqual([pkg.name, pkg.name]);
  expect(lock.packages[''].bin).toEqual(pkg.bin);
});

test('only the variables with the new name are read and set', async () => {
  // The Stop hook: the change it asks the loop about.
  const root = project(flow2Files('going'));
  approveIntentAs(root, 'going');
  const stop = (set: NodeJS.ProcessEnv) => {
    const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: root };
    for (const name of Object.keys(env)) if (/^(IVK|OPENINTEND)_/.test(name)) delete env[name];
    const r = spawnSync('node', [join(REPO, 'bin/ivk.js'), 'hook', 'claude-code', 'stop'], {
      cwd: root,
      env: { ...env, ...set },
      input: JSON.stringify({ hook_event_name: 'Stop', cwd: root }),
      encoding: 'utf8',
    });
    return r.status;
  };
  expect(stop({ IVK_CHANGE: 'going' })).toBe(2);
  expect(stop({ OPENINTEND_CHANGE: 'going' })).toBe(0);

  // The test configuration: the folder of test reports.
  const names = ['IVK_TEST_RESULTS', 'OPENINTEND_TEST_RESULTS'];
  const folder = async (set: Record<string, string>): Promise<string | undefined> => {
    const before = names.map((name) => process.env[name]);
    for (const name of names) delete process.env[name];
    Object.assign(process.env, set);
    try {
      const url = `${pathToFileURL(join(REPO, 'vitest.config.ts')).href}?${encodeURIComponent(JSON.stringify(set))}-${Date.now()}`;
      const file = (await import(/* @vite-ignore */ url)).default.test.outputFile?.json as string | undefined;
      return file?.replace(/[\\/]vitest-[^\\/]*$/, '');
    } finally {
      names.forEach((name, i) => {
        if (before[i] === undefined) delete process.env[name];
        else process.env[name] = before[i];
      });
    }
  };
  expect(await folder({ IVK_TEST_RESULTS: '/tmp/new' })).toBe('/tmp/new');
  expect(await folder({ OPENINTEND_TEST_RESULTS: '/tmp/old' })).toBeUndefined();

  // A replay's setup command: the starting checkout.
  for (const [name, works] of [['IVK_CHECKOUT', true], ['OPENINTEND_CHECKOUT', false]] as const) {
    const repo = replayable(`test -n "$${name}" && test -f "$${name}/code.mjs"`);
    const r = runVerify({ cwd: repo, change: 'c1', replay: true } as Parameters<typeof runVerify>[0]);
    expect(r.exitCode === 0, `${name}: ${r.stdout}${r.stderr}`).toBe(works);
    if (!works) expect(r.stdout + r.stderr).toMatch(/replay_setup failed/);
  }
});

/** A git repository with a change bound to red, its red run and its code, whose replay runs `setup` first. */
function replayable(setup: string): string {
  const spec =
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `node tests/s.mjs`\n' +
    '## Constraint Checks\n### Constraint: A\n- BASELINE: the code does this already\n- CHECK: `node tests/a.mjs`\n';
  const root = project(
    {
      'code.mjs': 'export const value = 1;\nexport const other = 1;\n',
      'tests/s.mjs': "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n",
      'tests/a.mjs': "import { other } from '../code.mjs';\nif (other !== 1) process.exit(1);\n",
      ...flow2Files('c1', { spec, extra: 'red: required\n' }),
    },
    `version: 1\nverify:\n  test_paths:\n    - "tests/**"\n  replay_setup: '${setup}'\n`,
  );
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'start');
  approveIntentAs(root, 'c1');
  git('add', '-A');
  git('commit', '-q', '-m', 'approve');
  runVerify({ cwd: root, change: 'c1', red: true } as Parameters<typeof runVerify>[0]);
  write(root, { 'code.mjs': 'export const value = 2;\nexport const other = 1;\n' });
  git('add', '-A');
  git('commit', '-q', '-m', 'code');
  return root;
}

test('the README gives the earlier name once and nothing more', () => {
  const lines = repoFile('README.md').split('\n');
  const named = lines.flatMap((line, i) => (/openintend/i.test(line) ? [i] : []));
  expect(named).toHaveLength(1);
  expect(named[0]).toBeLessThan(20);
  expect(lines[named[0]]).toMatch(/It was called OpenIntend\b/);
  // It promises no old command or folder.
  expect(lines[named[0]]).not.toMatch(/openintend/);
  expect(lines[named[0]]).toContain('docs/old-project.md');
});

test('the documentation says how older intents are read', () => {
  const guide = repoFile('docs/old-project.md');
  expect(guide).toMatch(/older intent or spec says `openintend`, it means what has that place now/i);
  expect(guide).toMatch(/promises that the old name keeps working/i);
  expect(repoFile('docs/README.md')).toContain('(old-project.md)');
  for (const path of ['README.md', 'CLAUDE.md']) expect(readFileSync(join(REPO, path), 'utf8'), path).toContain('ivk/');
});
