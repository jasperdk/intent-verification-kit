// harness-choice: a project names its harnesses in ivk/config.yaml, and only those are acted on.
// The commands run through the built CLI, also of a copy of the package with fake adapters
// (tests/helpers/adapters.ts), so a test fails rather than fails to load before the code exists.
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { check } from '../../adapters/claude-code/index.mjs';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { adapterSource, packageWith } from '../helpers/adapters.js';
import { cli } from '../helpers/cli.js';
import { repoFile } from '../helpers/docs.js';
import { project, snapshot, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/** A project whose config.yaml holds these lines after `version: 1`. */
function fresh(config = '', files: Record<string, string> = {}): string {
  const root = project(files, `version: 1\n${config}`);
  temp.push(root);
  return root;
}
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const pkg = (adapters: Record<string, string>) => packageWith(adapters, temp);
const CHOSEN_LINE = (names: string) =>
  `Harnesses chosen in ivk/config.yaml: ${names}. An agent of any other harness is checked only by the pre-push hook and the CI guard.`;

describe('a project names its harnesses', () => {
  test('harnesses: the adapters named in config.yaml are the ones acted on', () => {
    const run = pkg({
      one: adapterSource('one', { hookFile: '.one/hooks.json', byDefault: true }),
      two: adapterSource('two', { hookFile: '.two/hooks.json' }),
    });
    const root = fresh('harnesses:\n  - two\n');
    const r = run(root, ['hooks', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).toContain('.two/hooks.json: added two hook');
    expect(r.stdout).not.toContain('one hook');
    expect(existsSync(join(root, '.one/hooks.json'))).toBe(false);
  });

  test('harnesses: validate reports a name the package has no adapter for', () => {
    const root = fresh('harnesses: [claude-code, nosuch]\n');
    const r = cli(root, ['validate']);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/^ivk\/config\.yaml:2 error config-invalid-value .*"nosuch".*claude-code/m);
    const good = cli(fresh('harnesses: [claude-code]\n'), ['validate']);
    expect(good.exitCode, good.stdout).toBe(0);
    expect(good.stdout).not.toMatch(/harnesses/);
  });

  test('harnesses: validate refuses a value that is not a list of names', () => {
    for (const value of ['claude-code', '{ a: 1 }', '[1]', '[""]']) {
      const r = cli(fresh(`harnesses: ${value}\n`), ['validate']);
      expect(r.exitCode, value).toBe(1);
      expect(r.stdout, value).toMatch(/^ivk\/config\.yaml:2 error config-invalid-value .*harnesses/m);
    }
  });

  test('harnesses: a command that acts on the choice refuses one it cannot read and writes nothing', () => {
    const root = fresh('harnesses: [nosuch]\n');
    const before = snapshot(root);
    for (const args of [['hooks', 'install'], ['hooks', 'status'], ['skills', 'install'], ['skills', 'status']]) {
      const r = cli(root, args);
      expect(r.exitCode, args.join(' ')).toBe(2);
      expect(r.stderr, args.join(' ')).toMatch(/"nosuch"/);
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe('only chosen harnesses are acted on', () => {
  const adapters = () =>
    pkg({
      one: adapterSource('one', { hookFile: '.one/hooks.json', skill: '.one/skills', byDefault: true }),
      two: adapterSource('two', { hookFile: '.two/hooks.json', skill: '.two/skills' }),
    });

  test('harnesses: hooks status lists the hooks of chosen harnesses only', () => {
    const run = adapters();
    const root = fresh('harnesses: [two]\n');
    const s = run(root, ['hooks', 'status']);
    expect(s.stdout).toMatch(/^two hook +missing/m);
    expect(s.stdout).not.toContain('one hook');
    const j = JSON.parse(run(root, ['hooks', 'status', '--json']).stdout) as { hooks: Array<{ id: string }> };
    expect(j.hooks.map((h) => h.id)).not.toContain('one hook');
  });

  test('harnesses: skills install and status cover chosen harnesses only', () => {
    const run = adapters();
    const root = fresh('harnesses: [two]\n');
    const r = run(root, ['skills', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout.trim()).toBe('.two/skills/ivk-spec.md: added two ivk-spec');
    expect(existsSync(join(root, '.one'))).toBe(false);
    const s = run(root, ['skills', 'status']);
    expect(s.exitCode, s.stdout).toBe(0);
    expect(s.stdout).not.toContain('one ivk-spec');
  });

  test('harnesses: hooks status names the chosen harnesses and what the others rely on', () => {
    const root = fresh('harnesses: [claude-code]\n');
    expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
    const s = cli(root, ['hooks', 'status']);
    expect(s.exitCode, s.stdout).toBe(0);
    expect(s.stdout.split('\n')).toContain(CHOSEN_LINE('claude-code'));
    const j = JSON.parse(cli(root, ['hooks', 'status', '--json']).stdout) as { harnesses?: string[] };
    expect(j.harnesses).toEqual(['claude-code']);
  });

  test('harnesses: validate warns about the hooks of chosen harnesses only', () => {
    const run = adapters();
    const root = fresh('harnesses: [two]\n');
    expect(run(root, ['hooks', 'install']).exitCode).toBe(0);
    // The harness that is not chosen has no hook: nothing to warn about.
    rmSync(join(root, '.one'), { recursive: true, force: true });
    const r = run(root, ['validate']);
    expect(r.exitCode, r.stdout).toBe(0);
    expect(r.stdout).not.toMatch(/hook-missing/);
    rmSync(join(root, '.two/hooks.json'));
    expect(run(root, ['validate']).stdout).toMatch(/^\.two\/hooks\.json warning hook-missing .*"two hook"/m);
  });

  test('harnesses: init notes only the instruction files of chosen harnesses', () => {
    // Claude Code is the one shipped adapter with notes: chosen away, init says nothing of CLAUDE.md.
    const r = cli(fresh('harnesses: [two]\n'), ['init']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).not.toMatch(/CLAUDE\.md/);
    const chosen = cli(fresh('harnesses: [claude-code]\n'), ['init']);
    expect(chosen.stdout).toMatch(/There is no CLAUDE\.md/);
  });
});

describe('no choice means what a project has today', () => {
  test('harnesses: the default comes from the adapters', () => {
    const adapter = readFileSync(join(import.meta.dirname, '../../adapters/claude-code/index.mjs'), 'utf8');
    expect(adapter).toMatch(/^export const byDefault = true;$/m);
    const run = pkg({
      one: adapterSource('one', { hookFile: '.one/hooks.json' }),
      two: adapterSource('two', { hookFile: '.two/hooks.json', byDefault: true }),
    });
    const root = fresh();
    const r = run(root, ['hooks', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).toContain('two hook');
    expect(r.stdout).not.toContain('one hook');
  });

  test('harnesses: an empty list is no choice', () => {
    for (const config of ['harnesses: []\n', 'harnesses:\n']) {
      const root = fresh(config);
      const v = cli(root, ['validate']);
      expect(v.exitCode, v.stdout).toBe(0);
      expect(v.stdout).not.toMatch(/harnesses/);
      const r = cli(root, ['hooks', 'install']);
      expect(r.exitCode, r.stderr).toBe(0);
      expect(r.stdout).toContain('claude-code pre-tool-use');
      expect(cli(root, ['hooks', 'status']).stdout).not.toContain('Harnesses chosen');
    }
  });

  test('harnesses: without a choice the hooks, skill and notes are those of today', () => {
    const root = fresh();
    const i = cli(root, ['hooks', 'install']);
    expect(i.exitCode, i.stderr).toBe(0);
    expect(i.stdout).toMatch(/^\.claude\/settings\.json: added claude-code pre-tool-use/m);
    const s = cli(root, ['hooks', 'status']);
    expect(s.exitCode, s.stdout).toBe(0);
    expect(s.stdout).toMatch(/^claude-code pre-tool-use +current/m);
    expect(s.stdout).not.toMatch(/Harnesses chosen/);
    expect(Object.keys(JSON.parse(cli(root, ['hooks', 'status', '--json']).stdout))).toEqual(['hooks', 'localOnly']);
    expect(cli(root, ['skills', 'install']).stdout.trim()).toBe('.claude/skills/ivk-spec/SKILL.md: added claude-code ivk-spec');
    const empty = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-init-')));
    temp.push(empty);
    expect(cli(empty, ['init']).stdout).toMatch(/There is no CLAUDE\.md/);
  });
});

describe('a file two harnesses share is written once', () => {
  test('harnesses: a hook file two chosen harnesses share holds the hooks of both', () => {
    const run = pkg({
      one: adapterSource('one', { hookFile: '.shared/hooks.json' }),
      two: adapterSource('two', { hookFile: '.shared/hooks.json' }),
    });
    const root = fresh('harnesses: [one, two]\n');
    const r = run(root, ['hooks', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(JSON.parse(read(root, '.shared/hooks.json'))).toEqual(['one', 'two']);
    const s = run(root, ['hooks', 'status']);
    expect(s.stdout).toMatch(/^one hook +current/m);
    expect(s.stdout).toMatch(/^two hook +current/m);
  });

  test('harnesses: a skill file two chosen harnesses share is written once and listed once', () => {
    const run = pkg({
      one: adapterSource('one', { skill: '.agents/skills' }),
      two: adapterSource('two', { skill: '.agents/skills' }),
      three: adapterSource('three', { skill: '.three' }),
    });
    const root = fresh('harnesses: [two, one, three]\n');
    const r = run(root, ['skills', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout.trim().split('\n')).toEqual(['.agents/skills/ivk-spec.md: added two, one ivk-spec', '.three/ivk-spec.md: added three ivk-spec']);
    const s = run(root, ['skills', 'status']);
    expect(s.exitCode, s.stdout).toBe(0);
    expect(s.stdout.trim().split('\n')).toHaveLength(2);
    expect(s.stdout).toMatch(/^two, one ivk-spec +current +\(\.agents\/skills\/ivk-spec\.md\)$/m);
  });

  test('harnesses: two chosen harnesses that disagree on a shared skill file are refused and nothing is written', () => {
    const run = pkg({
      one: adapterSource('one', { skill: '.agents/skills' }),
      two: adapterSource('two', { skill: '.agents/skills', skillPrefix: 'other\n' }),
    });
    const root = fresh('harnesses: [one, two]\n');
    const before = snapshot(root);
    for (const command of ['install', 'status']) {
      const r = run(root, ['skills', command]);
      expect(r.exitCode, command).toBe(2);
      expect(r.stderr).toMatch(/\.agents\/skills\/ivk-spec\.md/);
      expect(r.stderr).toMatch(/one/);
      expect(r.stderr).toMatch(/two/);
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe('dropping a harness is never quiet', () => {
  const CONFIG = 'ivk/config.yaml';
  const edit = (root: string, after: string) => checkWrite(root, join(root, CONFIG), after);

  test('harnesses: the hook refuses an edit that drops a chosen harness', () => {
    const root = fresh('harnesses: [claude-code, codex]\n');
    expect(edit(root, 'version: 1\nharnesses: [claude-code]\n')).toMatch(/codex/);
    expect(edit(root, 'version: 1\n')).toMatch(/codex/);
    expect(edit(root, 'version: 1\nharnesses: [codex, claude-code, pi]\n')).toBeNull();
    expect(edit(root, 'version: 1\nharnesses: [codex, claude-code]\ndefault_risk: high\n')).toBeNull();
    // No choice is the default: naming another harness alone drops it.
    const plain = fresh();
    expect(edit(plain, 'version: 1\nharnesses: [codex]\n')).toMatch(/claude-code/);
    expect(edit(plain, 'version: 1\nharnesses: [claude-code, codex]\n')).toBeNull();
    expect(edit(plain, 'version: 1\ndefault_risk: high\n')).toBeNull();
    // Through the harness's own hook input, under the folder's other name too.
    expect(check({ tool_name: 'Write', tool_input: { file_path: join(root, CONFIG), content: 'version: 1\n' } }, root)).toMatch(/codex/);
  });

  test('harnesses: the hook fails closed on a config.yaml edit it cannot read', () => {
    const root = fresh('harnesses: [claude-code]\n');
    expect(edit(root, 'version: 1\nharnesses: [claude-code\n')).toMatch(/Refused/);
    expect(checkWrite(root, join(root, CONFIG), undefined)).toMatch(/Refused/);
    for (const command of [`sed -i '' -e 's/a/b/' ${CONFIG}`, `echo x > ${CONFIG}`, `rm ${CONFIG}`, `git checkout main -- ${CONFIG}`]) {
      expect(checkCommand(command), command).toMatch(/config\.yaml/);
    }
    expect(checkCommand(`cat ${CONFIG}`)).toBeNull();
    expect(checkCommand('ivk init')).toBeNull();
  });

  test('harnesses: the guard reports a branch that drops a chosen harness', () => {
    const head = fresh('harnesses: [claude-code, codex]\n');
    const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
    temp.push(base);
    cpSync(head, base, { recursive: true });
    write(head, { [CONFIG]: 'version: 1\nharnesses: [claude-code]\n' });
    const r = guard({ base, head });
    expect(r.violations.join('\n')).toMatch(/ivk\/config\.yaml: the harness "codex" was dropped/);
    // The owner's label turns it into a notice.
    const owned = guard({ base, head, allowOwnerStep: true });
    expect(owned.violations.join('\n')).not.toMatch(/dropped/);
    expect(owned.notices.join('\n')).toMatch(/dropped/);
    // Adding one is no finding.
    write(head, { [CONFIG]: 'version: 1\nharnesses: [claude-code, codex, pi]\n' });
    expect(guard({ base, head }).violations).toEqual([]);
  });

  test('harnesses: the files of a harness that is not chosen stay protected', () => {
    const root = fresh();
    expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
    const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
    temp.push(base);
    write(root, { [CONFIG]: 'version: 1\nharnesses: [other]\n' });
    cpSync(root, base, { recursive: true });
    const settings = '.claude/settings.json';
    expect(checkWrite(root, join(root, settings), '{}\n')).toMatch(/Refused/);
    expect(checkCommand(`rm ${settings}`)).toMatch(/Refused/);
    write(root, { [settings]: '{}\n' });
    expect(guard({ base, head: root }).violations.join('\n')).toMatch(/claude-code pre-tool-use/);
  });
});

describe('install never deletes', () => {
  test('harnesses: install leaves the files of a harness that is no longer chosen', () => {
    const run = pkg({
      one: adapterSource('one', { hookFile: '.one/hooks.json', skill: '.one/skills' }),
      two: adapterSource('two', { hookFile: '.two/hooks.json', skill: '.two/skills' }),
    });
    const root = fresh('harnesses: [one, two]\n');
    expect(run(root, ['hooks', 'install']).exitCode).toBe(0);
    expect(run(root, ['skills', 'install']).exitCode).toBe(0);
    const kept = { hooks: read(root, '.one/hooks.json'), skill: read(root, '.one/skills/ivk-spec.md') };
    write(root, { 'ivk/config.yaml': 'version: 1\nharnesses: [two]\n' });
    expect(run(root, ['hooks', 'install']).exitCode).toBe(0);
    expect(run(root, ['skills', 'install']).exitCode).toBe(0);
    expect({ hooks: read(root, '.one/hooks.json'), skill: read(root, '.one/skills/ivk-spec.md') }).toEqual(kept);
  });
});

describe('the documentation says how to choose', () => {
  test('harnesses: the hooks page, the command pages and the file formats describe the choice', () => {
    for (const page of ['docs/hooks.md', 'docs/commands/hooks.md', 'docs/commands/skills.md', 'docs/commands/init.md', 'docs/commands/validate.md', 'docs/file-formats.md', 'README.md']) {
      expect(repoFile(page), page).toMatch(/`harnesses`/);
    }
    const hooks = repoFile('docs/hooks.md');
    expect(hooks).toMatch(/no choice|names no harness/i);
    expect(hooks).toMatch(/pre-push hook and the CI guard/);
    expect(repoFile('docs/file-formats.md')).toMatch(/\| `harnesses` \|/);
  });
});
