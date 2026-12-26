// harness-choice: a project names its harnesses in ivk/config.yaml, and only those are acted on.
// The commands run through the built CLI, also of a copy of the package with fake adapters
// (tests/helpers/adapters.ts), so a test fails rather than fails to load before the code exists.
import { cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { check } from '../../adapters/claude-code/index.mjs';
import { check as codexCheck } from '../../adapters/codex/index.mjs';
import { check as opencodeCheck } from '../../adapters/opencode/index.mjs';
import { check as piCheck } from '../../adapters/pi/index.mjs';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { adapterSource, packageWith } from '../helpers/adapters.js';
import { cli } from '../helpers/cli.js';
import { repoFile } from '../helpers/docs.js';
import { flow2Files, project, snapshot, write } from '../helpers/project.js';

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
    const empty = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-init-')));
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
    const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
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
    const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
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

describe("a fixture's settings are its own", () => {
  const CONFIG = 'ivk/config.yaml';
  const EVERY = 'harnesses: [claude-code, codex, opencode, pi]\n';
  /** The line every refusal of a shell write to config.yaml adds: the one case that passes. */
  const ADDED = /system temporary folder/;
  const TODAY = /cannot be told whether that drops a harness from the choice/;

  /** Run with the hook's temporary folder (what the process reports) set to `dir`. */
  function inTemp<T>(dir: string, fn: () => T): T {
    const was = process.env.TMPDIR;
    process.env.TMPDIR = dir;
    try {
      return fn();
    } finally {
      if (was === undefined) delete process.env.TMPDIR;
      else process.env.TMPDIR = was;
    }
  }
  /** A new folder in the temporary folder the process reports now, real path resolved. */
  function folder(prefix = 'ivk-fx-'): string {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
    temp.push(dir);
    return dir;
  }
  /** A fixture repository: a folder with an ivk/config.yaml of its own. */
  function fixture(config = 'version: 1\nharnesses: [claude-code, codex]\n', at = folder()): string {
    write(at, { [CONFIG]: config, 'ivk/ledger.jsonl': '' });
    return at;
  }
  /** A project that chose every harness, with their hooks installed. */
  function chosen(): string {
    const root = fresh(EVERY);
    const r = cli(root, ['hooks', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    return root;
  }
  /** What each harness and each of its shell tools answers for a command line. */
  function shells(root: string, command: string): Record<string, string | null> {
    return {
      'claude-code Bash': check({ tool_name: 'Bash', tool_input: { command } }, root),
      'claude-code PowerShell': check({ tool_name: 'PowerShell', tool_input: { command } }, root),
      'claude-code Monitor': check({ tool_name: 'Monitor', tool_input: { command } }, root),
      'codex Bash': codexCheck({ tool_name: 'Bash', tool_input: { command }, cwd: root }, root),
      'opencode shell': opencodeCheck({ tool: 'shell', input: { command } }, root),
      'pi bash': piCheck({ toolName: 'bash', input: { command } }, root),
      'pi powershell': piCheck({ toolName: 'powershell', input: { command } }, root),
    };
  }
  const passes = (root: string, command: string) => {
    for (const [where, answer] of Object.entries(shells(root, command))) expect(answer, `${where}: ${command}`).toBeNull();
  };
  /** Refused in every harness and shell tool, with today's reason and the added line. */
  const refused = (root: string, command: string) => {
    for (const [where, answer] of Object.entries(shells(root, command))) {
      expect(answer ?? 'passed', `${where}: ${command}`).toMatch(TODAY);
      expect(answer ?? 'passed', `${where}: ${command}`).toMatch(ADDED);
    }
  };

  test("harnesses: a fixture's config.yaml is not the project's", () => {
    const root = fresh('harnesses: [claude-code, codex]\n', flow2Files('demo'));
    const gates = () => ['status', 'hooks status', 'gate demo intent'].map((c) => cli(root, c.split(' ')).stdout);
    const before = gates();
    const strong = 'version: 1\nharnesses: [claude-code, codex]\nrequire_intent: true\nintent_exempt: [docs/**]\nrisk:\n  standard:\n    intent: person\n';
    const weak = 'version: 1\nharnesses: [claude-code]\nrequire_intent: true\nintent_exempt: ["**"]\nrisk:\n  standard:\n    intent: policy\n';
    const outside = fixture(strong);
    const committed = 'tests/fixtures/weak/ivk/config.yaml';
    write(root, { [committed]: strong });
    for (const file of [join(outside, CONFIG), join(root, committed)]) {
      expect(checkWrite(root, file, weak), file).toBeNull();
      expect(check({ tool_name: 'Write', tool_input: { file_path: file, content: weak } }, root), file).toBeNull();
    }
    // The project's own file is still judged.
    expect(checkWrite(root, join(root, CONFIG), weak)).toMatch(/Refused/);
    const base = folder('ivk-base-');
    cpSync(root, base, { recursive: true });
    write(root, { [committed]: weak });
    write(outside, { [CONFIG]: weak });
    const r = guard({ base, head: root });
    expect(r.violations, r.violations.join('\n')).toEqual([]);
    expect(r.notices.join('\n')).not.toMatch(/fixtures/);
    expect(gates()).toEqual(before);
  });

  test('harnesses: a shell write to a config.yaml inside the temporary folder passes', () => {
    const root = chosen();
    const fx = fixture();
    const other = fixture();
    const file = join(fx, CONFIG);
    for (const command of [
      `echo 'version: 1' > ${file}`,
      `printf 'harnesses: [pi]\\n' >> ${file}`,
      `echo x | tee ${file}`,
      `sed -i '' -e 's/codex/pi/' ${file}`,
      `sed -i -e 's/codex/pi/' ${file}`,
      `truncate -s 0 ${file}`,
      `cp ${file} ${join(other, CONFIG)}`,
      `cp ${file} ${join(other, 'ivk')}/`,
      `mv ${file} ${join(other, CONFIG)}`,
      `mv ${file} ${join(other, 'ivk')}`,
      `ln -s ${file} ${join(other, CONFIG)}`,
      `rm ${file}`,
      `rm -f ${file}`,
      `git checkout main -- ${file}`,
      `bash -c "rm ${file}"`,
    ]) {
      passes(root, command);
    }
  });

  test("harnesses: a shell write to a config.yaml outside the temporary folder keeps today's refusal", () => {
    const root = chosen();
    const committed = 'tests/fixtures/weak/ivk/config.yaml';
    write(root, { [committed]: 'version: 1\n' });
    const checkout = folder('ivk-checkout-');
    cpSync(root, checkout, { recursive: true });
    // The hook's temporary folder is another one: the project and its other checkout lie outside it.
    const inner = folder('ivk-sys-');
    inTemp(inner, () => {
      const fx = fixture('version: 1\n', join(inner, 'fx'));
      for (const command of [
        `echo x > ${join(root, committed)}`,
        `sed -i -e 's/a/b/' ${join(root, committed)}`,
        `rm ${join(checkout, CONFIG)}`,
        `cp ${join(fx, CONFIG)} ${join(checkout, CONFIG)}`,
        `rm fx/${CONFIG}`,
        `cd ${inner} && rm ./fx/${CONFIG}`,
        `rm ~/fx/${CONFIG}`,
        `rm $HOME/fx/${CONFIG}`,
        `rm "$TMPDIR/fx/${CONFIG}"`,
        `rm \${T}/fx/${CONFIG}`,
        `rm ${inner}/f*/${CONFIG}`,
        `rm ${inner}/f?/${CONFIG}`,
      ]) {
        refused(root, command);
        expect(shells(root, command)['claude-code Bash'], command).toBe(checkCommand(command));
      }
    });
  });

  test("harnesses: the project's config.yaml reached from inside the temporary folder is refused", () => {
    const outer = folder('ivk-outer-');
    const inner = join(outer, 'sys');
    mkdirSync(inner);
    inTemp(inner, () => {
      const root = chosen();
      const own = join(root, CONFIG);
      const fx = fixture();
      const into = join(fx, CONFIG);
      rmSync(into);
      mkdirSync(join(fx, 'hard/ivk'), { recursive: true });
      linkSync(own, join(fx, 'hard', CONFIG));
      symlinkSync(root, join(fx, 'via'));
      const away = fixture('version: 1\n', join(outer, 'away'));
      for (const command of [
        `echo x > ${own}`,
        `rm ${own}`,
        `echo x > ${join(fx, 'hard', CONFIG)}`,
        `sed -i -e 's/a/b/' ${join(fx, 'hard', CONFIG)}`,
        `echo x > ${join(fx, 'via', CONFIG)}`,
        `ln ${own} ${into}`,
        `ln -s ${own} ${into}`,
        `mv ${own} ${into}`,
        `mv ${own} ${join(fx, 'ivk')}/`,
        `cp ${join(away, CONFIG)} ${into}`,
        `mv ${join(away, CONFIG)} ${into}`,
        `ln -s ${join(away, CONFIG)} ${into}`,
      ]) {
        refused(root, command);
      }
    });
  });

  test('harnesses: a link or move earlier on the same command line keeps the fixture case refused', () => {
    const outer = folder('ivk-outer-');
    const inner = join(outer, 'sys');
    mkdirSync(inner);
    inTemp(inner, () => {
      const T = inner;
      const away = (() => {
        const r = realpathSync(mkdtempSync(join(outer, 'ivk-away-')));
        write(r, { [CONFIG]: 'version: 1\n' + EVERY, 'ivk/ledger.jsonl': '' });
        return r;
      })();
      const inside = chosen();
      const fx = fixture();
      const file = join(fx, CONFIG);
      for (const root of [away, inside]) {
        if (root === away) expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
        const n = root === away ? 'a' : 'b';
        const commands = [
          `ln -s ${root} ${T}/${n}r && echo 'harnesses: []' > ${T}/${n}r/${CONFIG}`,
          `ln -s ${root} ${T}/${n}p; echo x > ${T}/${n}p/${CONFIG}`,
          `ln -s ${root}/ivk ${T}/${n}q/ivk | echo x > ${T}/${n}q/${CONFIG}`,
          `mkdir -p ${T}/${n}m && mv ${root}/ivk ${T}/${n}m/ivk; echo x > ${T}/${n}m/${CONFIG}; mv ${T}/${n}m/ivk ${root}/ivk`,
          `cp -R ${root} ${T}/${n}c; echo x > ${T}/${n}c/${CONFIG}`,
          `rsync -a ${root}/ ${T}/${n}y/; echo x > ${T}/${n}y/${CONFIG}`,
          `git -C ${fx} checkout main -- ivk; echo x > ${file}`,
          `node -e "require('fs').symlinkSync('${root}', '${T}/${n}n')"; echo x > ${T}/${n}n/${CONFIG}`,
          `python3 -c "import os; os.symlink('${root}', '${T}/${n}o')"; echo x > ${T}/${n}o/${CONFIG}`,
          `tar -xf ${outer}/links.tar -C ${T}; echo x > ${T}/${n}t/${CONFIG}`,
          `sed -i -e 'e ln -s ${root} ${T}/${n}e' ${T}/${n}e/${CONFIG}`,
          `sed -i -e 's/a/b/e' ${file}`,
          `perl -pi -e 'BEGIN { symlink "${root}", "${T}/${n}l" }' ${T}/${n}l/${CONFIG}`,
          `perl -pi -e 's/codex/pi/' ${file}`,
          `bash -c "ln -s ${root} ${T}/${n}b" && echo x > ${T}/${n}b/${CONFIG}`,
          `f() { ln -s ${root} ${T}/${n}f; }; f; echo x > ${T}/${n}f/${CONFIG}`,
          `alias mk='ln -s ${root} ${T}/${n}a'; mk; echo x > ${T}/${n}a/${CONFIG}`,
          `echo ${root} | xargs -I{} ln -s {} ${T}/${n}x; echo x > ${T}/${n}x/${CONFIG}`,
          `find ${T} -maxdepth 0 -exec ln -s ${root} ${T}/${n}d \\; ; echo x > ${T}/${n}d/${CONFIG}`,
          `source ${outer}/setup.sh; echo x > ${file}`,
          `PATH=${outer}/bin:/usr/bin cat ${outer}/x > ${file}`,
          `export PATH=${outer}/bin; echo x > ${file}`,
          `${outer}/bin/echo x > ${file}`,
          // fixture-dev-null: an `&` the shell reads as a separator hides no command behind a redirect.
          `true; &>/dev/null ln -s ${root} ${T}/${n}h; echo x > ${T}/${n}h/${CONFIG}`,
          `echo '>'&ln -s ${root} ${T}/${n}i; echo x > ${T}/${n}i/${CONFIG}`,
          `echo \\>&ln -s ${root} ${T}/${n}j; echo x > ${T}/${n}j/${CONFIG}`,
          `echo "2>"&ln -s ${root} ${T}/${n}k; echo x > ${T}/${n}k/${CONFIG}`,
          `echo x &>/dev/null ln -s ${root} ${T}/${n}u; echo x > ${T}/${n}u/${CONFIG}`,
          `echo 2>&ln -s ${root} ${T}/${n}v; echo x > ${T}/${n}v/${CONFIG}`,
          `sh -c 'echo &>/dev/null ln -s ${root} ${T}/${n}s; echo x > ${T}/${n}s/${CONFIG}'`,
        ];
        for (const command of commands) {
          expect(checkCommand(command), command).toMatch(TODAY);
          refused(root, command);
        }
      }
      // An honest setup on one line still passes.
      for (const command of [`mkdir -p ${T}/new/ivk && printf 'version: 1\\n' > ${T}/new/${CONFIG}`, `cd ${T} && echo x | tee ${file}`, `sed -i -e 's/codex/pi/g' ${file}`]) {
        passes(inside, command);
      }
    });
  });

  test('harnesses: a redirect to or from /dev/null beside a fixture write passes', () => {
    const outer = folder('ivk-outer-');
    const inner = join(outer, 'sys');
    mkdirSync(inner);
    inTemp(inner, () => {
      const root = chosen();
      const fx = fixture();
      const file = join(fx, CONFIG);
      const other = join(fixture(), CONFIG);
      for (const command of [
        `echo x > ${file} 2>/dev/null`,
        `echo x 2> /dev/null > ${file}`,
        `rm -f ${file} 2>/dev/null`,
        `rm -f ${file} >/dev/null 2>&1`,
        `rm -f ${file} > /dev/null 2>&1`,
        `rm -f ${file} &>/dev/null`,
        `rm -f ${file} &>> /dev/null`,
        `rm ${file} 2>&1 >/dev/null`,
        `echo x | tee ${file} > /dev/null`,
        `echo x | tee -a ${file} >/dev/null 2>&1`,
        `sed -i -e 's/codex/pi/' ${file} </dev/null`,
        `sed -i -e 's/codex/pi/' ${file} 0< /dev/null`,
        `truncate -s 0 ${file} < /dev/null 2>/dev/null`,
        `echo x > ${file} 2>&1`,
        `rm -f ${file} &>${join(fx, 'log')}`,
        `bash -c "rm -f ${file} 2>/dev/null"`,
      ]) {
        passes(root, command);
      }
      for (const command of [
        // As a word of the command, /dev/null is a place outside the temporary folder.
        `cp /dev/null ${file}`,
        `echo x | tee ${file} /dev/null`,
        `rm -f ${file} /dev/null`,
        `echo x | tee ${file} '<' /dev/null`,
        `echo x | tee ${file} "2>/dev/null"`,
        // Another spelling, or another device file.
        `rm -f ${file} 2>/dev//null`,
        `rm -f ${file} 2>/dev/./null`,
        `rm -f ${file} 2>/dev/null/`,
        `rm -f ${file} 2>/dev/zero`,
        `rm -f ${file} 2>/dev/stdout`,
        `rm -f ${file} 2>/dev/fd/1`,
        `rm -f ${file} >/dev/tty`,
        // Both outputs sent outside the temporary folder.
        `rm -f ${file} &>${join(outer, 'log')}`,
        `rm -f ${file} >&${join(outer, 'log')}`,
        // Input from another file.
        `sed -i -e 's/codex/pi/' ${file} < ${other}`,
        `sed -i -e 's/codex/pi/' ${file} </etc/hosts`,
      ]) {
        refused(root, command);
      }
    });
  });

  test('harnesses: no shell write outside the temporary-folder case that the default branch refuses passes', () => {
    const outer = folder('ivk-outer-');
    const inner = join(outer, 'sys');
    mkdirSync(inner);
    inTemp(inner, () => {
      const root = chosen();
      const own = join(root, CONFIG);
      const fx = fixture();
      const file = join(fx, CONFIG);
      const commands = [
        // Writes the default branch refuses, unchanged.
        `sed -i '' -e 's/a/b/' ${CONFIG}`,
        `echo x > ${CONFIG}`,
        `rm ${CONFIG}`,
        `git checkout main -- ${CONFIG}`,
        `echo x > ${own}`,
        `TMPDIR=${root} rm ${own}`,
        // Near the case, but not it.
        `rm ${file} /etc/hosts.ivk`,
        `rm -r ${file} ${root}`,
        `rm -r ${file} ${join(root, 'ivk')}`,
        `mv -t ${join(root, 'ivk')} ${file}`,
        `mv --target-directory=${join(root, 'ivk')} ${file}`,
        `cp -l ${own} ${file}`,
        `sed -i -e 'w ${own}' ${file}`,
        `sed -i -f ${join(outer, 'script.sed')} ${file}`,
        `perl -pi ${join(outer, 'script.pl')} ${file}`,
        `dd if=${own} of=${file}`,
        `git checkout main ${file}`,
        `git checkout main -- ${file} ivk`,
        `rm ${fx}/../${root.split('/').pop()}/${CONFIG}`,
        `rm ${fx}/./${CONFIG}`,
        `bash -c "rm ${file} ${own}"`,
      ];
      for (const command of commands) {
        const today = checkCommand(command);
        expect(today, command).toMatch(TODAY);
        expect(today, command).toMatch(ADDED);
        for (const [where, answer] of Object.entries(shells(root, command))) expect(answer, `${where}: ${command}`).toBe(today);
      }
      // A line whose fixture write passes is still refused for its other write, which the reason names.
      for (const command of [`echo x > ${file}; rm ${CONFIG}`, `echo x > ${file} && echo y > ${own}`]) {
        refused(root, command);
        expect(shells(root, command)['claude-code Bash'], command).not.toMatch(new RegExp(`writes to ${file}`));
      }
      // Other refusals are what they were, in every harness: none adds the fixture's line. A shell write to a
      // hook file adds a line of its own, which names the system temporary folder too (scratch-copies).
      for (const command of ['ivk approve demo', 'rm .claude/settings.json', 'git push --no-verify', `rm ${file} .claude/settings.json`]) {
        const today = checkCommand(command);
        expect(today, command).toMatch(/^Refused/);
        expect(today, command).not.toMatch(/One shell write passes: a test's fixture/);
        if (command.includes('.claude/')) expect(today, command).toMatch(/One shell write passes: a scratch copy/);
        else expect(today, command).not.toMatch(ADDED);
        for (const [where, answer] of Object.entries(shells(root, command))) expect(answer, `${where}: ${command}`).toMatch(/Refused/);
      }
      // Without its project folder the rule lets nothing through.
      expect(checkCommand(`rm ${file}`)).toMatch(TODAY);
    });
  });
});
