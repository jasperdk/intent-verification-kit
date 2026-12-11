// The change product-name: the product is called Intent Verification Kit, the command is
// `ivk`, and what was set up under the old name keeps working. The other tests start the
// CLI as `bin/openintend.js` (tests/helpers/build.ts), so the whole suite also runs the
// alias. Nothing here is loaded that does not exist before the rename, so that on the
// old code these tests fail instead of not loading.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test, vi } from 'vitest';
import { hookStates, installHooks, prePushText, readHookFiles, weakened, WORKFLOW, workflowText } from '../src/hooks/installed.js';
import { checkCommand } from '../src/hooks/rules.js';
import { BLOCK_BEGIN, BLOCK_END, OWNER_COMMANDS } from '../src/process-rules.js';
import { SPEC_SKILL } from '../src/skills.js';
import { approveIntentAs } from './helpers/cli.js';
import { REPO, repoFile } from './helpers/docs.js';
import { flow2Files, project, write } from './helpers/project.js';

// These tests start processes (git, the CLI): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const REPOSITORY = 'https://github.com/jasperdk/intent-verification-kit';

/** Run the CLI by one of its files under `bin/`. */
function run(file: 'ivk' | 'openintend', cwd: string, args: string[], env: NodeJS.ProcessEnv = process.env, input = '') {
  const r = spawnSync('node', [join(REPO, 'bin', `${file}.js`), ...args], { cwd, env, input, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

// --- Current text -----------------------------------------------------------------

interface TextFile {
  path: string;
  text: string;
}

const COMMANDS =
  'init|new|validate|show|status|instructions|verify|approve|accept|review|verdict|fidelity|archive|ledger|gate|guard|hook|hooks|skills|loop|block|override';

/** The old product name, anywhere. */
const OLD_PRODUCT = /OpenIntend/g;
/** The old command before one of its commands, a placeholder or an option, also across a line break. */
const OLD_COMMAND = new RegExp(
  `(?:(?<=\\\\n)|(?<![\\w/.\\-@#]))openintend(?:[ \\t]+|[ \\t]*\\r?\\n[ \\t]*(?:(?:\\*|//|#|>)[ \\t]+)?)(?:(?:${COMMANDS})\\b(?![-/])|<command>|--help\\b|--version\\b|\\$\\{)`,
  'g',
);
/** Where CI runs of the repository before it moved still are. */
const OLD_RUNS = /github\.com\/Simplicitdk\/OpenIntend\/actions\/runs\//g;

/** What an earlier version wrote into the files it made, by which the tool still knows them. */
const OLD_MARKS = /Written by "openintend (?:hooks|skills) install"/g;

/** Each place in these files that uses the old name, as `<file>:<line>: <text>`. */
export function oldNameFindings(files: TextFile[]): string[] {
  return files.flatMap(({ path, text }) => {
    const lines = text.split('\n');
    const lineAt = (index: number) => text.slice(0, index).split('\n').length;
    // Same length, so that the line numbers stay right.
    const read = text.replace(OLD_RUNS, (url) => ' '.repeat(url.length)).replace(OLD_MARKS, (mark) => ' '.repeat(mark.length));
    const found = new Set<number>();
    for (const pattern of [OLD_PRODUCT, OLD_COMMAND]) for (const match of read.matchAll(pattern)) found.add(lineAt(match.index));
    // An old variable is named only where the new one is named beside it.
    lines.forEach((line, i) => {
      for (const [, name] of line.matchAll(/\bOPENINTEND_([A-Z_]+)/g)) if (!line.includes(`IVK_${name}`)) found.add(i + 1);
    });
    // The README gives the earlier name in one line.
    if (path === 'README.md') {
      const first = lines.findIndex((line) => line.includes('OpenIntend'));
      if (first !== -1) found.delete(first + 1);
    }
    return [...found].sort((a, b) => a - b).map((n) => `${path}:${n}: ${lines[n - 1].trim()}`);
  });
}

/** Current text at the top of the repository, and the folders read in full. */
const ROOT_FILES = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'package.json', 'vitest.config.ts', '.github/workflows/ci.yml', 'evals/README.md', 'evals/GUARDS.md'];
const FOLDERS = ['src', 'bin', 'docs', 'examples', 'adapters', 'scripts', 'schemas', 'evals/src', 'evals/prompts', 'evals/tasks'];

function currentText(): TextFile[] {
  const paths = [...ROOT_FILES];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(join(REPO, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (path === 'docs/superpowers' || entry.name === 'node_modules') continue;
      if (entry.isDirectory()) walk(path);
      else paths.push(path);
    }
  };
  FOLDERS.forEach(walk);
  return paths.map((path) => ({ path, text: repoFile(path) }));
}

describe('current text', () => {
  test('names the product and the command by the new names', () => {
    expect(oldNameFindings(currentText())).toEqual([]);
    expect(repoFile('README.md').split('\n')[0]).toBe('# Intent Verification Kit');
  });

  test('the old name is found with its file and line, also across a line break', () => {
    expect(
      oldNameFindings([
        { path: 'src/a.ts', text: 'x\n// OpenIntend reads it\n' },
        { path: 'docs/b.md', text: 'Run `openintend verify <id>`.\nThen run `openintend\narchive <id>`.\n' },
        { path: 'src/c.ts', text: " * run openintend\n * status again\nconst c = `openintend ${command}`;\nconst d = 'x\\nopenintend loop';\n" },
        { path: 'docs/d.md', text: 'Set `OPENINTEND_CHANGE`.' },
        { path: 'README.md', text: 'It was called OpenIntend.\nOpenIntend again, and `openintend new`.\n' },
        { path: 'docs/e.md', text: 'https://github.com/Simplicitdk/OpenIntend.git' },
      ]),
    ).toEqual([
      'src/a.ts:2: // OpenIntend reads it',
      'docs/b.md:1: Run `openintend verify <id>`.',
      'docs/b.md:2: Then run `openintend',
      'src/c.ts:1: * run openintend',
      'src/c.ts:3: const c = `openintend ${command}`;',
      "src/c.ts:4: const d = 'x\\nopenintend loop';",
      'docs/d.md:1: Set `OPENINTEND_CHANGE`.',
      'README.md:2: OpenIntend again, and `openintend new`.',
      'docs/e.md:1: https://github.com/Simplicitdk/OpenIntend.git',
    ]);
  });

  test('identifiers, the alias and the old variables beside the new ones are not the old name', () => {
    expect(
      oldNameFindings([
        { path: 'docs/a.md', text: 'the folder `openintend/`, `.github/workflows/openintend-guard.yml`, the skill `openintend-spec`' },
        { path: 'src/b.ts', text: "'<!-- openintend:begin (written by \"ivk init\")', '<!-- openintend:end -->', join(root, 'openintend', 'changes')" },
        { path: 'package.json', text: '"openintend": "bin/openintend.js"' },
        { path: 'docs/c.md', text: '`node bin/openintend.js verify`; the `openintend` arm; "git add -A openintend"' },
        { path: 'src/d.ts', text: 'const change = env.IVK_CHANGE ?? env.OPENINTEND_CHANGE;' },
        { path: 'src/e.ts', text: `const EARLIER = 'Written by "openintend hooks install"';` },
        { path: 'docs/ci.md', text: '[run 1](https://github.com/Simplicitdk/OpenIntend/actions/runs/1)' },
      ]),
    ).toEqual([]);
  });

  test('canonical text, history and tests are not read', () => {
    const paths = currentText().map((file) => file.path);
    expect(paths.filter((path) => /^(openintend|tests|research_notes|reports|docs\/superpowers|evals\/results)\//.test(path))).toEqual([]);
    for (const path of ['README.md', 'CLAUDE.md', 'docs/workflow.md', 'src/cli.ts', 'adapters/claude-code/index.mjs', 'evals/README.md']) expect(paths).toContain(path);
  });
});

test('the README says once what the product was called', () => {
  const lines = repoFile('README.md').split('\n');
  const named = lines.flatMap((line, i) => (line.includes('OpenIntend') ? [i] : []));
  expect(named).toHaveLength(1);
  expect(named[0]).toBeLessThan(20);
  const start = lines.lastIndexOf('', named[0]) + 1;
  const paragraph = lines.slice(start, lines.indexOf('', named[0])).join(' ');
  expect(paragraph).toMatch(/called OpenIntend/);
  expect(paragraph).toContain('`openintend` still works');
  expect(paragraph).toContain('`ivk`');
  expect(paragraph).toContain('`openintend/`');
});

// --- The command ------------------------------------------------------------------

describe('the command', () => {
  test('ivk and openintend give the same output and exit code', () => {
    const root = project(flow2Files('demo', { risk: 'high' }));
    for (const args of [
      ['--help'], ['--version'], ['verify', '--help'], ['validate'], ['status'], ['status', 'demo', '--json'], ['show', 'demo'],
      ['gate', 'demo', 'intent'], ['instructions', 'spec'], ['ledger'], ['approve', 'demo'], ['status', 'nothing'], ['nonsense'], ['init', '--dry-run'],
    ]) {
      const ivk = run('ivk', root, args);
      expect(ivk.stdout + ivk.stderr, args.join(' ')).not.toBe('');
      expect(run('openintend', root, args), args.join(' ')).toEqual(ivk);
    }
  });

  test('help and messages name commands as ivk, whichever name started it', () => {
    const root = project(flow2Files('demo'));
    for (const name of ['ivk', 'openintend'] as const) {
      const help = run(name, root, ['--help']).stdout;
      expect(help).toMatch(/^Usage: ivk /);
      expect(help).not.toMatch(/openintend (?!\/)/);
      expect(run(name, root, ['gate', 'demo', 'intent']).stdout).toContain('Next (owner): ivk approve demo');
      expect(run(name, root, ['instructions', 'loop']).stdout).toContain('ivk loop');
    }
  });
});

test('the package is named ivk, provides both commands and points to the repository', () => {
  const pkg = JSON.parse(repoFile('package.json'));
  expect(pkg.name).toBe('ivk');
  expect(pkg.bin).toEqual({ ivk: 'bin/ivk.js', openintend: 'bin/openintend.js' });
  for (const file of Object.values<string>(pkg.bin)) expect(readFileSync(join(REPO, file), 'utf8')).toMatch(/^#!\/usr\/bin\/env node\n/);
  expect(pkg.repository).toEqual({ type: 'git', url: `git+${REPOSITORY}.git` });
  expect(pkg.bugs).toEqual({ url: `${REPOSITORY}/issues` });
  // The site's address once it serves a page; the repository until then.
  expect([`${REPOSITORY}#readme`, 'https://intentverification.dev']).toContain(pkg.homepage);
  const lock = JSON.parse(repoFile('package-lock.json'));
  expect([lock.name, lock.packages[''].name]).toEqual(['ivk', 'ivk']);
  expect(lock.packages[''].bin).toEqual(pkg.bin);
  expect(repoFile('README.md')).toContain(`git clone ${REPOSITORY}.git\ncd intent-verification-kit\n`);
});

// --- Environment variables --------------------------------------------------------

describe('environment variables', () => {
  test('IVK_CHANGE names the change of the Stop hook, OPENINTEND_CHANGE still does, and the new one wins', () => {
    // `going` keeps the agent working; on `waiting` the next step is the owner's.
    const root = project({ ...flow2Files('going'), ...flow2Files('waiting') });
    approveIntentAs(root, 'going');
    const stop = (set: NodeJS.ProcessEnv) => {
      const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: root };
      delete env.IVK_CHANGE;
      delete env.OPENINTEND_CHANGE;
      return run('openintend', root, ['hook', 'claude-code', 'stop'], { ...env, ...set }, JSON.stringify({ hook_event_name: 'Stop', cwd: root })).exitCode;
    };
    expect(stop({})).toBe(0);
    expect(stop({ IVK_CHANGE: 'going' })).toBe(2);
    expect(stop({ OPENINTEND_CHANGE: 'going' })).toBe(2);
    expect(stop({ IVK_CHANGE: 'going', OPENINTEND_CHANGE: 'waiting' })).toBe(2);
    expect(stop({ IVK_CHANGE: 'waiting', OPENINTEND_CHANGE: 'going' })).toBe(0);
  });

  test('IVK_TEST_RESULTS names the report folder, OPENINTEND_TEST_RESULTS still does, and the new one wins', async () => {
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
    expect(await folder({})).toBeUndefined();
    expect(await folder({ IVK_TEST_RESULTS: '/tmp/new' })).toBe('/tmp/new');
    expect(await folder({ OPENINTEND_TEST_RESULTS: '/tmp/old' })).toBe('/tmp/old');
    expect(await folder({ IVK_TEST_RESULTS: '/tmp/new', OPENINTEND_TEST_RESULTS: '/tmp/old' })).toBe('/tmp/new');
  });
});

// --- What an earlier version wrote ------------------------------------------------

/** A text the tool writes, in the words of the version before the rename. */
const before = (text: string) => text.replaceAll('"ivk ', '"openintend ').replaceAll('`ivk ', '`openintend ').replaceAll('Intent Verification Kit', 'OpenIntend');

describe('hooks and blocks written before the rename', () => {
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const OLD_PREFIX = 'npx --no-install openintend';

  test('the guard workflow and the pre-push hook are out of date, and one install updates them in place', () => {
    const root = project();
    git(root, 'init', '--quiet', '--initial-branch', 'main');
    installHooks(root, { command: OLD_PREFIX, prePush: true, base: 'origin/main' });
    const prePush = join(git(root, 'rev-parse', '--git-path', 'hooks/pre-push'));
    const old = { [WORKFLOW]: before(workflowText(OLD_PREFIX)), [prePush]: before(prePushText(OLD_PREFIX, 'origin/main')) };
    expect(old[WORKFLOW]).not.toBe(workflowText(OLD_PREFIX));
    write(root, old);
    const states = () => Object.fromEntries(hookStates(root).map((h) => [h.id, h.state]));
    expect(states()).toEqual({
      'claude-code pre-tool-use': 'current', 'claude-code stop': 'current', 'ci guard workflow': 'out of date', 'git pre-push': 'out of date',
    });
    const status = run('openintend', root, ['hooks', 'status']);
    expect(status.exitCode).toBe(1);
    expect(status.stdout).toContain('ivk hooks install');
    const warned = run('openintend', root, ['validate']);
    expect(warned.exitCode).toBe(0);
    expect(warned.stdout + warned.stderr).toContain('the Intent Verification Kit hook "ci guard workflow" is out of date: run "ivk hooks install"');

    const was = readHookFiles(root);
    expect(installHooks(root, { prePush: true, base: 'origin/main' }).refused).toEqual([]);
    expect(new Set(Object.values(states()))).toEqual(new Set(['current']));
    // The command the hooks run is kept, and the guard sees nothing weakened.
    expect(readFileSync(join(root, WORKFLOW), 'utf8')).toBe(workflowText(OLD_PREFIX));
    expect(readFileSync(join(root, prePush), 'utf8')).toBe(prePushText(OLD_PREFIX, 'origin/main'));
    expect(weakened(was, readHookFiles(root))).toEqual([]);
  });

  test('init replaces the instructions block in place, once', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-old-block-')));
    expect(run('openintend', root, ['init']).exitCode).toBe(0);
    const current = readFileSync(join(root, 'AGENTS.md'), 'utf8');
    expect(before(current)).not.toBe(current);
    write(root, { 'AGENTS.md': `# Ours\n\n${before(current)}\nMore of ours.\n` });
    const r = run('openintend', root, ['init']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('replaced the Intent Verification Kit instructions block');
    expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toBe(`# Ours\n\n${current}\nMore of ours.\n`);
    expect(run('openintend', root, ['init']).stdout).toContain('Nothing to do');
  });

  test('the skill file is out of date, not foreign, and skills install updates it', () => {
    const root = project();
    expect(run('openintend', root, ['skills', 'install']).exitCode).toBe(0);
    const file = join(root, '.claude/skills/openintend-spec/SKILL.md');
    const current = readFileSync(file, 'utf8');
    expect(current).toContain('Written by "ivk skills install"');
    write(root, { '.claude/skills/openintend-spec/SKILL.md': before(current) });
    const status = run('openintend', root, ['skills', 'status']);
    expect(status.exitCode).toBe(1);
    expect(status.stdout).toContain('out of date');
    const r = run('openintend', root, ['skills', 'install']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('updated');
    expect(readFileSync(file, 'utf8')).toBe(current);
  });
});

// --- The rules, identifiers and history -------------------------------------------

describe('every process rule holds under every name', () => {
  const NAMES = [
    'ivk', 'bin/ivk.js', './ivk', 'node bin/ivk.js', 'node ./bin/ivk.js', 'npx ivk', 'npx --yes ivk', 'npx --no-install ivk', 'npx -p ivk ivk', 'npm exec -- ivk',
    'npx intent-verification-kit', 'openintend', 'bin/openintend.js', 'node bin/openintend.js', 'node dist/cli.js', 'npx openintend', 'npx --no-install openintend',
  ];
  const OWNER_CALLS = [
    'approve demo', 'approve demo intent', 'approve --all', 'accept demo', 'review demo', 'verdict demo met', 'fidelity demo --review',
    'override demo intents/cap/intent.md --from /tmp/x',
  ];

  test.each(NAMES)('an owner-only command is refused: %s', (name) => {
    for (const command of OWNER_COMMANDS) expect(checkCommand(`${name} ${command} demo`), command).toMatch(/Rule 1/);
    for (const call of OWNER_CALLS) {
      expect(checkCommand(`${name} ${call}`), call).toMatch(/Rule 1/);
      expect(checkCommand(`cd x && sh -c "${name} ${call}"`), call).toMatch(/Rule 1/);
    }
    for (const call of ['verify demo', 'archive demo', 'loop demo', 'fidelity demo', 'hooks install']) expect(checkCommand(`${name} ${call}`), call).toBeNull();
  });
});

test('the folder, the markers and the other identifiers keep their exact text', () => {
  expect(BLOCK_BEGIN).toMatch(/^<!-- openintend:begin /);
  expect(BLOCK_END).toBe('<!-- openintend:end -->');
  expect(WORKFLOW).toBe('.github/workflows/openintend-guard.yml');
  expect(SPEC_SKILL.name).toBe('openintend-spec');
  for (const path of [WORKFLOW, 'openintend/config.yaml', 'openintend/ledger.jsonl', 'openintend/intents/openintend/intent.md', 'evals/prompts/openintend.md']) {
    expect(existsSync(join(REPO, path)), path).toBe(true);
  }
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-folder-')));
  expect(run('openintend', outside, ['init']).exitCode).toBe(0);
  expect(readdirSync(outside).sort()).toEqual(['AGENTS.md', 'openintend']);
  // The CLI reads no other folder.
  expect(run('openintend', join(outside, '..'), ['status']).exitCode).toBe(2);
});

test('dated documents and the links to earlier CI runs are as they were', () => {
  const digests = JSON.parse(repoFile('tests/fixtures/dated-documents.json')) as Record<string, string>;
  expect(Object.keys(digests).length).toBeGreaterThan(150);
  const now = Object.fromEntries(
    Object.keys(digests).map((path) => [path, existsSync(join(REPO, path)) ? createHash('sha256').update(repoFile(path)).digest('hex').slice(0, 16) : 'gone']),
  );
  expect(now).toEqual(digests);
  for (const run of ['47805192197', '47814675559']) expect(repoFile('docs/ci.md')).toContain(`https://github.com/Simplicitdk/OpenIntend/actions/runs/${run}`);
});
