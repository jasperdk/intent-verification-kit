import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { BLOCK_BEGIN, BLOCK_END, instructionsBlock } from '../../src/agent-instructions.js';
import { runInit } from '../../src/commands/init.js';
import { runNew } from '../../src/commands/new.js';
import { runValidate } from '../../src/commands/validate.js';
import { cli } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, snapshot, write } from '../helpers/project.js';

/** A temporary folder that is not a project. */
function folder(files: Record<string, string> = {}): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-init-')));
  write(root, files);
  return root;
}

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const isDir = (root: string, path: string) => statSync(join(root, path)).isDirectory();
const BLOCK = instructionsBlock();
const GITATTRIBUTES_LINE = 'openintend/** text eol=lf';

describe('init creates a project', () => {
  test('creates the project files in a folder that is not a project', () => {
    const root = folder({ 'src/app.js': 'x\n' });
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stderr).toBe('');
    expect(read(root, 'openintend/config.yaml')).toBe('version: 1\ndefault_risk: standard\n');
    expect(read(root, 'openintend/ledger.jsonl')).toBe('');
    expect(isDir(root, 'openintend/intents')).toBe(true);
    expect(isDir(root, 'openintend/changes')).toBe(true);
    for (const path of ['openintend/config.yaml', 'openintend/ledger.jsonl', 'openintend/intents/', 'openintend/changes/', 'AGENTS.md']) {
      expect(r.stdout.split('\n')).toContain(path === 'AGENTS.md' ? 'Created AGENTS.md (the instructions block)' : `Created ${path}`);
    }
    expect(read(root, 'src/app.js')).toBe('x\n');
  });

  test('validate exits 0 and new works after init', () => {
    const root = folder();
    expect(runInit({ cwd: root }).exitCode).toBe(0);
    expect(runValidate({ cwd: root }).exitCode).toBe(0);
    const created = runNew({ cwd: root, id: 'first', capabilities: ['notes'] });
    expect(created.exitCode).toBe(0);
    expect(existsSync(join(root, 'openintend/changes/first/change.yaml'))).toBe(true);
    expect(read(root, 'openintend/changes/first/change.yaml')).toContain('risk: "standard"');
  });

  test('the built CLI runs init outside a project', () => {
    const root = folder();
    const r = cli(root, ['init']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('Created openintend/config.yaml');
    expect(cli(root, ['validate']).exitCode).toBe(0);
    const again = cli(root, ['init', '--dry-run', '--json']);
    expect(again.exitCode).toBe(0);
    expect(JSON.parse(again.stdout).actions).toEqual([]);
  });

  test('init --risk sets the default risk', () => {
    const root = folder();
    expect(runInit({ cwd: root, risk: 'high' }).exitCode).toBe(0);
    expect(read(root, 'openintend/config.yaml')).toBe('version: 1\ndefault_risk: high\n');
    expect(runNew({ cwd: root, id: 'first' }).exitCode).toBe(0);
    expect(read(root, 'openintend/changes/first/change.yaml')).toContain('risk: "high"');
  });

  test('an unknown risk exits 2 and writes nothing', () => {
    const root = folder({ 'README.md': 'r\n' });
    const before = snapshot(root);
    const r = runInit({ cwd: root, risk: 'severe' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toBe('Invalid risk "severe": use low, standard, high');
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(join(root, 'openintend'))).toBe(false);
  });

  test('creates the project in the current folder, not at a git root above', () => {
    const top = folder({ '.git/HEAD': 'ref: refs/heads/main\n' });
    mkdirSync(join(top, 'packages', 'app'), { recursive: true });
    const sub = join(top, 'packages', 'app');
    const r = runInit({ cwd: sub });
    expect(r.exitCode).toBe(0);
    expect(existsSync(join(sub, 'openintend/config.yaml'))).toBe(true);
    expect(existsSync(join(sub, 'AGENTS.md'))).toBe(true);
    expect(existsSync(join(top, 'openintend'))).toBe(false);
    expect(existsSync(join(top, 'AGENTS.md'))).toBe(false);
  });

  test('refuses in a subfolder of an existing project and names it', () => {
    const root = project();
    mkdirSync(join(root, 'src', 'deep'), { recursive: true });
    const before = snapshot(root);
    const r = runInit({ cwd: join(root, 'src', 'deep') });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain(root);
    expect(r.stderr).toMatch(/already inside the OpenIntend project/);
    expect(snapshot(root)).toEqual(before);
  });
});

describe('init writes the instructions block', () => {
  test('writes the instructions block into a new AGENTS.md', () => {
    const root = folder();
    expect(runInit({ cwd: root }).exitCode).toBe(0);
    expect(read(root, 'AGENTS.md')).toBe(`${BLOCK}\n`);
    expect(BLOCK.startsWith(`${BLOCK_BEGIN}\n`)).toBe(true);
    expect(BLOCK.endsWith(`\n${BLOCK_END}`)).toBe(true);
  });

  test('adds the block to an existing AGENTS.md and keeps its text', () => {
    for (const own of ['# Agents\n\nUse tabs.\n', '# Agents\n\nNo newline at the end', '']) {
      const root = folder({ 'AGENTS.md': own });
      const r = runInit({ cwd: root });
      expect(r.exitCode).toBe(0);
      const text = read(root, 'AGENTS.md');
      expect(text.startsWith(own)).toBe(true);
      expect(text.endsWith(`${BLOCK}\n`)).toBe(true);
      expect(r.stdout.split('\n')).toContain('Updated AGENTS.md (added the instructions block)');
      // The block starts on a line of its own, after an empty line when there is text before it.
      if (own !== '') expect(text).toContain(`\n\n${BLOCK_BEGIN}\n`);
    }
  });

  test('says when CLAUDE.md does not mention AGENTS.md and does not edit it', () => {
    const root = folder({ 'CLAUDE.md': '# Project\nRun the tests.\n' });
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/CLAUDE\.md does not mention AGENTS\.md/);
    expect(r.stdout.split('\n')).toContain('  @AGENTS.md');
    expect(read(root, 'CLAUDE.md')).toBe('# Project\nRun the tests.\n');
    // AGENTS.md is the only instructions file written.
    expect(Object.keys(snapshot(root)).sort()).toEqual(['AGENTS.md', 'CLAUDE.md', 'openintend/config.yaml', 'openintend/ledger.jsonl']);
  });

  test('says nothing about a CLAUDE.md that mentions AGENTS.md', () => {
    const root = folder({ 'CLAUDE.md': '@AGENTS.md\n' });
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).not.toContain('CLAUDE.md');
    expect(runInit({ cwd: folder() }).stdout).not.toContain('CLAUDE.md');
  });
});

describe('running init again is safe', () => {
  test('a second run changes nothing and says so', () => {
    const root = folder({ '.gitattributes': `${GITATTRIBUTES_LINE}\n` });
    expect(runInit({ cwd: root }).exitCode).toBe(0);
    const before = snapshot(root);
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toBe('Nothing to do: the project files and the instructions block in AGENTS.md are current');
    expect(snapshot(root)).toEqual(before);
  });

  test('creates what is missing in an existing project and overwrites nothing', () => {
    const root = project(
      {
        'openintend/ledger.jsonl': '{"v":3,"id":"old"}\n',
        'openintend/intents/cap/intent.md': INTENT_OK,
        ...flow2Files('open'),
        'notes.txt': 'mine\n',
      },
      'version: 1\ndefault_risk: high\nverify:\n  timeout_seconds: 5\n',
    );
    const before = snapshot(root);
    const r = runInit({ cwd: root, risk: 'low' });
    expect(r.exitCode).toBe(0);
    const after = snapshot(root);
    expect(Object.keys(after).sort()).toEqual([...Object.keys(before), 'AGENTS.md'].sort());
    for (const [path, content] of Object.entries(before)) expect(after[path], path).toBe(content);
    const lines = r.stdout.split('\n');
    expect(lines).toContain('Created AGENTS.md (the instructions block)');
    expect(lines.filter((line) => line.startsWith('Created '))).toHaveLength(1);
    expect(r.stdout).toMatch(/openintend\/config\.yaml exists and is kept: --risk low was not applied/);

    // A project that lost its ledger and folders gets them back, and nothing else changes.
    const bare = folder({ 'openintend/config.yaml': 'version: 1\n', 'AGENTS.md': `${BLOCK}\n` });
    const again = runInit({ cwd: bare });
    expect(again.exitCode).toBe(0);
    expect(again.stdout.split('\n').filter((line) => line.startsWith('Created '))).toEqual([
      'Created openintend/ledger.jsonl',
      'Created openintend/intents/',
      'Created openintend/changes/',
    ]);
    expect(read(bare, 'openintend/config.yaml')).toBe('version: 1\n');
  });

  test('replaces its own block when the text differs and keeps text outside the markers', () => {
    const before = '# Agents\r\n\r\nUse tabs.\n\n';
    const after = '\n## House rules\n\n  Indented text stays.  \n';
    const old = `${BLOCK_BEGIN}\n## OpenIntend\n\nAn earlier text.\n${BLOCK_END}`;
    const root = folder({ 'AGENTS.md': `${before}${old}\n${after}` });
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(read(root, 'AGENTS.md')).toBe(`${before}${BLOCK}\n${after}`);
    expect(r.stdout.split('\n')).toContain('Updated AGENTS.md (replaced the instructions block)');
    // And then there is nothing left to do to AGENTS.md.
    expect(runInit({ cwd: root, json: true }).stdout).not.toContain('"AGENTS.md"');
  });
});

describe('init shows what it will do', () => {
  test('init --dry-run lists what it would do, shows the block and writes nothing', () => {
    const root = folder({ 'AGENTS.md': '# Agents\n' });
    const before = snapshot(root);
    const r = runInit({ cwd: root, dryRun: true });
    expect(r.exitCode).toBe(0);
    const lines = r.stdout.split('\n');
    for (const line of [
      'Would create openintend/config.yaml',
      'Would create openintend/ledger.jsonl',
      'Would create openintend/intents/',
      'Would create openintend/changes/',
      'Would update AGENTS.md (add the instructions block)',
    ]) {
      expect(lines).toContain(line);
    }
    expect(r.stdout).toContain(BLOCK);
    expect(r.stdout).not.toMatch(/^Created |^Updated /m);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(join(root, 'openintend'))).toBe(false);
    // The next steps are for after writing.
    expect(r.stdout).not.toContain('openintend new');
  });

  test('init --json prints the list as data, with and without --dry-run', () => {
    const root = folder();
    const dry = runInit({ cwd: root, dryRun: true, json: true });
    expect(dry.exitCode).toBe(0);
    expect(existsSync(join(root, 'openintend'))).toBe(false);
    const planned = JSON.parse(dry.stdout);
    expect(planned.root).toBe(root);
    expect(planned.dry_run).toBe(true);
    expect(planned.actions).toEqual([
      { path: 'openintend/config.yaml', action: 'create' },
      { path: 'openintend/ledger.jsonl', action: 'create' },
      { path: 'openintend/intents/', action: 'create' },
      { path: 'openintend/changes/', action: 'create' },
      { path: 'AGENTS.md', action: 'create', what: 'the instructions block' },
    ]);
    expect(planned.block).toBe(BLOCK);
    expect(Array.isArray(planned.notes)).toBe(true);

    const done = runInit({ cwd: root, json: true });
    expect(done.exitCode).toBe(0);
    const written = JSON.parse(done.stdout);
    expect(written.dry_run).toBe(false);
    expect(written.actions).toEqual(planned.actions);
    expect(existsSync(join(root, 'openintend/config.yaml'))).toBe(true);
    expect(written.next.join('\n')).toContain('openintend new');
    expect(planned.next).toEqual([]);
  });
});

describe('init names the next steps', () => {
  test('prints the next steps after writing: new and the hooks command', () => {
    const root = folder();
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('Next:');
    expect(r.stdout).toContain('openintend new <id>');
    expect(r.stdout).toContain('openintend hooks install');
    // It names the hooks; it does not install them.
    for (const path of ['.claude', '.github', '.git']) expect(existsSync(join(root, path))).toBe(false);
  });

  test('prints the .gitattributes line when it is missing and does not edit .gitattributes', () => {
    const none = folder();
    const r = runInit({ cwd: none });
    expect(r.stdout.split('\n')).toContain(`  ${GITATTRIBUTES_LINE}`);
    expect(r.stdout).toMatch(/approval is a hash of file content/);
    expect(existsSync(join(none, '.gitattributes'))).toBe(false);

    const other = folder({ '.gitattributes': '*.png binary\nopenintend/** text\n' });
    const s = runInit({ cwd: other });
    expect(s.stdout.split('\n')).toContain(`  ${GITATTRIBUTES_LINE}`);
    expect(read(other, '.gitattributes')).toBe('*.png binary\nopenintend/** text\n');
  });

  test('says nothing about a .gitattributes that has the line', () => {
    for (const text of [`${GITATTRIBUTES_LINE}\n`, '# rules\r\nopenintend/**   eol=lf text\r\n']) {
      const root = folder({ '.gitattributes': text });
      const r = runInit({ cwd: root });
      expect(r.exitCode).toBe(0);
      expect(r.stdout).not.toContain('.gitattributes');
    }
  });
});

describe('init loses nothing', () => {
  test('a damaged block is reported with exit 2 and nothing is written', () => {
    const damaged: Array<[string, RegExp]> = [
      [`# Agents\n${BLOCK_BEGIN}\ntext\n`, /begin marker without an end marker/],
      [`# Agents\ntext\n${BLOCK_END}\n`, /end marker without a begin marker/],
      [`${BLOCK_BEGIN}\na\n${BLOCK_BEGIN}\nb\n${BLOCK_END}\n`, /more than one begin marker/],
      [`${BLOCK_BEGIN}\na\n${BLOCK_END}\nb\n${BLOCK_END}\n`, /more than one end marker/],
      [`${BLOCK_END}\na\n${BLOCK_BEGIN}\n`, /end marker before the begin marker/],
    ];
    for (const [text, message] of damaged) {
      const root = folder({ 'AGENTS.md': text });
      const before = snapshot(root);
      for (const dryRun of [false, true]) {
        const r = runInit({ cwd: root, dryRun });
        expect(r.exitCode).toBe(2);
        expect(r.stdout).toBe('');
        expect(r.stderr).toMatch(/^AGENTS\.md: /);
        expect(r.stderr).toMatch(message);
        expect(snapshot(root)).toEqual(before);
        expect(existsSync(join(root, 'openintend'))).toBe(false);
      }
    }
  });

  test('a path it cannot read or use is reported with exit 2 and nothing is written', () => {
    const asFolder = folder({ 'AGENTS.md/keep.txt': 'x\n' });
    const r = runInit({ cwd: asFolder });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/^Cannot read AGENTS\.md: /);
    expect(existsSync(join(asFolder, 'openintend'))).toBe(false);
    expect(read(asFolder, 'AGENTS.md/keep.txt')).toBe('x\n');

    const asFile = project({ 'openintend/intents': 'not a folder\n' });
    const before = snapshot(asFile);
    const s = runInit({ cwd: asFile });
    expect(s.exitCode).toBe(2);
    expect(s.stderr).toBe('openintend/intents is a file, and init needs a folder there; it is left as it is');
    expect(snapshot(asFile)).toEqual(before);

    const ledgerDir = folder({ 'openintend/config.yaml': 'version: 1\n', 'openintend/ledger.jsonl/x': '' });
    const t = runInit({ cwd: ledgerDir });
    expect(t.exitCode).toBe(2);
    expect(t.stderr).toBe('openintend/ledger.jsonl is a folder, and init needs a file there; it is left as it is');
    expect(existsSync(join(ledgerDir, 'AGENTS.md'))).toBe(false);

    const blocked = folder({ openintend: 'a file\n' });
    const u = runInit({ cwd: blocked });
    expect(u.exitCode).toBe(2);
    expect(u.stderr).toBe('openintend is a file, and init needs a folder there; it is left as it is');
    expect(read(blocked, 'openintend')).toBe('a file\n');
  });
});

describe('project-init documentation', () => {
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
  /** The text from one heading line up to another. */
  const between = (heading: string, next: string) => {
    const start = readme.indexOf(`\n${heading}\n`);
    expect(start, heading).toBeGreaterThan(-1);
    const end = readme.indexOf(`\n${next}`, start + 1);
    expect(end, next).toBeGreaterThan(start);
    return readme.slice(start, end);
  };

  test('the README documents init', () => {
    const install = between('## Install', '## The workflow in brief');
    expect(install).toContain('openintend init');
    expect(install).not.toContain('mkdir -p openintend');
    expect(install).not.toContain('printf');
    expect(install).not.toMatch(/no\s+`init` command/);

    const entry = between('### `openintend init [--risk <class>] [--dry-run] [--json]`', '### `openintend new <id>');
    for (const word of ['--risk', '--dry-run', '--json', 'AGENTS.md', 'CLAUDE.md', '.gitattributes', 'openintend hooks install']) {
      expect(entry, word).toContain(word);
    }
    expect(entry).toContain(BLOCK_BEGIN);
    expect(entry).toMatch(/exits?\s+`1`/i);
    expect(entry).toMatch(/exits?\s+`2`/i);
    expect(entry.replace(/\s+/g, ' ')).toMatch(/bind only an agent that cooperates/);
    expect(readme).toContain('| [`init`](#openintend-init---risk-class---dry-run---json) |');

    const notBuilt = between('## Not built yet', '## Development');
    expect(notBuilt).not.toContain('`init`');
    expect(notBuilt).toMatch(/installed agent skills/i);
  });
});
