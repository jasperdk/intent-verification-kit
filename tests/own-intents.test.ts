// The change convert-own-intents gives this repository's five oldest capabilities a spec.
// Most of its checks select tests that were here before; these cover the statements of
// those intents that had none: what the package is made of, what the parsers of the
// earlier intent format reach, how a command answers and fails, and the documented limits.
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, relative } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../src/change/load.js';
import { findEntry, readLedger } from '../src/ledger.js';
import { cli } from './helpers/cli.js';
import { REPO, repoFile, section } from './helpers/docs.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot } from './helpers/project.js';

const PACKAGE = JSON.parse(repoFile('package.json')) as Record<string, unknown> & {
  engines: { node: string };
  bin: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

/** Every `.ts` and `.mjs` file under a folder of this repository. */
function sources(dir: string): string[] {
  return readdirSync(join(REPO, dir), { recursive: true })
    .map((path) => join(dir, String(path)))
    .filter((path) => /\.(ts|mjs)$/.test(path));
}

/** The modules a source file imports or re-exports, type-only ones included. */
const imports = (text: string): string[] =>
  [...text.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)['"]([^'"]+)['"]/gm)].map((m) => m[1]);

/** What a module reaches: the files it loads, itself included, and the modules that are not files of ours. */
function reach(entry: string): { files: string[]; outside: string[] } {
  const files = new Set<string>();
  const outside = new Set<string>();
  const walk = (file: string): void => {
    if (files.has(file)) return;
    files.add(file);
    for (const name of imports(repoFile(file))) {
      if (name.startsWith('.')) walk(normalize(join(dirname(file), name.replace(/\.js$/, '.ts'))));
      else outside.add(name);
    }
  };
  walk(entry);
  return { files: [...files], outside: [...outside] };
}

test('package: OpenSpec is no dependency, and no source names it', () => {
  expect(Object.keys({ ...PACKAGE.dependencies, ...PACKAGE.devDependencies }).filter((name) => /openspec/i.test(name))).toEqual([]);
  expect(repoFile('package-lock.json')).not.toMatch(/openspec/i);
  expect([...sources('src'), ...sources('adapters')].filter((path) => /openspec/i.test(repoFile(path)))).toEqual([]);
});

test('package: an ES module for Node 26 or later with one command-line binary, tested with vitest', () => {
  expect(PACKAGE.type).toBe('module');
  expect(PACKAGE.engines.node).toBe('>=26');
  // One program: the file of the earlier name only loads the other.
  expect(Object.keys(PACKAGE.bin)).toEqual(['ivk', 'openintend']);
  expect(repoFile(PACKAGE.bin.openintend).split('\n').filter((line) => line !== '' && !/^(#!|\/\/)/.test(line))).toEqual(["await import('./ivk.js');"]);
  for (const path of Object.values(PACKAGE.bin)) expect(existsSync(join(REPO, path)), path).toBe(true);
  expect(Object.keys(PACKAGE.devDependencies)).toEqual(expect.arrayContaining(['typescript', 'vitest']));
});

test('plain files: no source opens a network connection or a database', () => {
  const NETWORK = /^(node:)?(http|https|http2|net|tls|dgram|dns|inspector|sqlite)(\/|$)/;
  const found = [...sources('src'), ...sources('adapters')].flatMap((path) => {
    const text = repoFile(path);
    const calls = /\b(fetch|WebSocket|EventSource|XMLHttpRequest)\s*\(/.test(text) ? ['a network call'] : [];
    return [...imports(text).filter((name) => NETWORK.test(name)), ...calls].map((what) => `${path}: ${what}`);
  });
  expect(found).toEqual([]);
});

test.each(['parse', 'validate', 'delta'])('pure core: the old-format module %s reaches no file system and no library', (name) => {
  const { files, outside } = reach(`src/intent/${name}.ts`);
  expect(outside).toEqual([]);
  expect(files.filter((path) => !path.startsWith(join('src', 'intent')))).toEqual([]);
});

test('pure core: no module of src/intent imports the file system, a process or a library', () => {
  const modules = sources(join('src', 'intent'));
  expect(modules.length).toBeGreaterThan(8);
  const found = modules.flatMap((path) => imports(repoFile(path)).filter((name) => !name.startsWith('.')).map((name) => `${path}: ${name}`));
  expect(found).toEqual([]);
});

test('declared risk: a change keeps the risk of its change.yaml, whatever the zones of the project say', () => {
  const root = project(changeFiles('c1', { risk: 'low' }), 'version: 1\ndefault_risk: high\nforce_high:\n  - "**"\n');
  expect(loadChange(root, 'c1').risk).toBe('low');
  const gates = cli(root, ['status', 'c1', '--json']);
  expect(JSON.parse(gates.stdout).risk).toBe('low');
}, 30_000);

/** A project with an open change and a canonical capability, for the commands that read. */
const readable = () =>
  project({ ...flow2Files('c1'), 'openintend/intents/kept/intent.md': INTENT_OK, 'openintend/intents/kept/capability.yaml': 'risk: standard\n' });

const READS: string[][] = [
  ['validate'],
  ['gate', 'c1', 'intent'],
  ['status'],
  ['status', 'c1'],
  ['instructions', 'intent'],
  ['show', 'kept'],
  ['show', 'c1'],
  ['verify', 'c1', '--list'],
  ['loop', 'c1'],
  ['ledger'],
  ['ledger', '--check'],
  ['hooks', 'status'],
];

test('read commands: each answers --json with the same document twice', () => {
  // `loop` records a round when it is asked, so each answer is read from a project of its own.
  for (const args of READS) {
    const [one, two] = [readable(), readable()].map((root) => {
      const r = cli(root, [...args, '--json']);
      return { exitCode: r.exitCode, stdout: r.stdout.replaceAll(root, '<root>') };
    });
    expect(() => JSON.parse(one.stdout), args.join(' ')).not.toThrow();
    expect(two, args.join(' ')).toEqual(one);
  }
}, 60_000);

/** The commands that write, record or answer a harness; every other one only reads. */
const NOT_READ = ['init', 'new', 'block', 'approve', 'accept', 'verdict', 'fidelity', 'archive', 'hook', 'override'];

test('read commands: only guard and skills status have no --json', () => {
  const listed = cli(REPO, ['--help']).stdout.split(/^Commands:\n/m)[1];
  const reading = [...listed.matchAll(/^ {2}([a-z]+)\b/gm)].map((m) => m[1]).filter((name) => name !== 'help' && !NOT_READ.includes(name));
  expect(reading).toEqual(expect.arrayContaining(['validate', 'gate', 'status', 'show', 'ledger', 'guard', 'hooks', 'skills']));
  const without = reading
    .map((name) => (['hooks', 'skills'].includes(name) ? [name, 'status'] : [name]))
    .filter((args) => !/^\s+--json\b/m.test(cli(REPO, [...args, '--help']).stdout));
  expect(without).toEqual([['guard'], ['skills', 'status']]);
}, 60_000);

/** What a failed command prints: a line that says what is wrong, then one that says what to do next. */
function expectTwoLines(root: string, args: string[]): void {
  const before = snapshot(root);
  const r = cli(root, args);
  const lines = r.stderr.trimEnd().split('\n');
  expect({ args, exit: r.exitCode, lines: lines.length }, r.stderr).toEqual({ args, exit: 2, lines: 2 });
  expect(lines[0]).not.toBe('');
  expect(lines[1]).toMatch(/^Next \((agent|owner)\): \S/);
  expect(r.stderr).not.toMatch(/^\s+at /m);
  expect(snapshot(root)).toEqual(before);
}

test('failure: outside a project a command prints what is wrong and what to do next, exit 2', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'no-project-')));
  for (const args of [['validate'], ['status'], ['gate', 'c1', 'intent'], ['show', 'c1'], ['verify'], ['archive', 'c1'], ['ledger'], ['new', 'c1']]) {
    expectTwoLines(root, args);
  }
}, 60_000);

test('failure: an item that is not there prints what is wrong and what to do next, exit 2, and nothing is written', () => {
  const root = readable();
  for (const args of [['validate', 'gone'], ['gate', 'gone', 'intent'], ['status', 'gone'], ['show', 'gone'], ['instructions', 'gone'], ['verify', 'gone'], ['loop', 'gone'], ['archive', 'gone']]) {
    expectTwoLines(root, args);
  }
}, 60_000);

test('built with itself: every canonical capability was published by an archived change that is on the ledger', () => {
  const archive = join(REPO, 'openintend/changes/archive');
  const ledger = readLedger(repoFile('openintend/ledger.jsonl'));
  const published = new Set<string>();
  const folders = readdirSync(archive, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const folder of folders) {
    const id = folder.slice('YYYY-MM-DD-'.length);
    expect(findEntry(ledger, id), `${id} is on the ledger`).toBeDefined();
    for (const kind of ['intents', 'specs']) {
      const dir = join(archive, folder, kind);
      if (!existsSync(dir)) continue;
      for (const path of readdirSync(dir, { recursive: true }).map(String)) {
        if (/[\\/](intent|spec|delta)\.md$/.test(path)) published.add(dirname(path).split('\\').join('/'));
      }
    }
  }
  const canonical = readdirSync(join(REPO, 'openintend/intents'), { recursive: true })
    .map(String)
    .filter((path) => /[\\/]intent\.md$/.test(path))
    .map((path) => dirname(path).split('\\').join('/'));
  expect(canonical.filter((capability) => !published.has(capability))).toEqual([]);
});

const flat = (text: string): string => text.replace(/\s+/g, ' ');

test('built with itself: the instructions ask for a list of what was done differently', () => {
  expect(flat(repoFile('CLAUDE.md'))).toContain('The pull request description lists anything done differently from the task or the design.');
});

test('documentation: an archive is not safe against interruption or concurrent use, and what to check by hand', () => {
  expect(flat(section(repoFile('README.md'), '## Limits'))).toContain('Archive is not safe against interruption or concurrent use');
  const page = flat(section(repoFile('docs/commands/archive.md'), '## An interrupted archive'));
  for (const said of ['If it is killed part-way, check by hand', 'the ledger has one line for the change', 'Do not run two archives in one project at once']) {
    expect(page).toContain(said);
  }
});

test('documentation: checks run with the permissions of whoever runs them', () => {
  expect(flat(section(repoFile('README.md'), '## Limits'))).toContain('with the permissions of whoever runs them');
  expect(flat(repoFile('docs/commands/verify.md'))).toContain('`verify` runs commands taken from the spec with your permissions: treat a spec like a script');
});

test('documentation: approvals are records and not proof, and a passing check proves only what it tests', () => {
  const limits = flat(section(repoFile('README.md'), '## Limits'));
  expect(limits).toContain('are records, not proof');
  expect(limits).toContain('can edit `change.yaml` or the ledger directly');
  expect(limits).toContain('A passing check proves only what the command tests');
});

test('the sources this file walks are the ones under src/', () => {
  // The walks above say nothing when they read nothing.
  expect(sources('src').length).toBeGreaterThan(40);
  expect(reach('src/intent/delta.ts').files.map((path) => relative('src/intent', path)).sort()).toEqual(['delta.ts', 'fence.ts', 'parse.ts', 'types.ts']);
  expect(imports(readFileSync(join(REPO, 'src/cli.ts'), 'utf8'))).toContain('commander');
});
