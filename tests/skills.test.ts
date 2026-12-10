// agent-skills: `openintend skills install` and `skills status`, through the built CLI,
// so every test fails (and does not merely fail to load) while the commands do not exist.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { REPO } from './helpers/build.js';
import { cli } from './helpers/cli.js';
import { documentation, links, repoFile, section } from './helpers/docs.js';
import { flow2Files, project, snapshot, write } from './helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

const SKILL = '.claude/skills/openintend-spec/SKILL.md';
const MARK = 'Written by "openintend skills install"';
const FOREIGN = '---\nname: openintend-spec\ndescription: ours\n---\n\nOur own words.\n';
const STALE = `---\nname: openintend-spec\n---\n\n<!-- ${MARK} -->\n\nAn older text.\n`;

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});
function tempDir(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-skills-')));
  temp.push(dir);
  return dir;
}
function fresh(files: Record<string, string> = {}): string {
  const root = project(files);
  temp.push(root);
  return root;
}
const read = (root: string, path = SKILL): string => readFileSync(join(root, path), 'utf8');
const install = (cwd: string, ...args: string[]) => cli(cwd, ['skills', 'install', ...args]);
const status = (cwd: string) => cli(cwd, ['skills', 'status']);

/** A project with the skill installed, and the file's text. */
function installed(files: Record<string, string> = {}): { root: string; text: string } {
  const root = fresh(files);
  const r = install(root);
  expect(r.exitCode, r.stderr).toBe(0);
  return { root, text: read(root) };
}

/** An adapter module that wires no hook; with `place`, it reads skills at `<place>/<name>.md`. */
function adapterSource(name: string, place?: string): string {
  return (
    `export const name = ${JSON.stringify(name)};\nexport const events = {};\nexport const files = [];\nexport const dirs = [];\n` +
    'export const seen = () => [];\nexport const install = () => ({ writes: {}, lines: [], notes: [], refused: [] });\n' +
    (place === undefined ? '' : `export const skillFile = (skill, mark) => ({ path: \`${place}/\${skill.name}.md\`, text: \`\${mark}\\n\${skill.description}\\n\${skill.body}\` });\n`)
  );
}

/** The CLI of a copy of the package whose `adapters/` holds only these. */
function packageWith(adapters: Record<string, string>) {
  const dir = tempDir();
  for (const path of ['bin', 'dist', 'package.json']) cpSync(join(REPO, path), join(dir, path), { recursive: true });
  symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'dir');
  for (const [name, text] of Object.entries(adapters)) write(dir, { [`adapters/${name}/index.mjs`]: text });
  return (cwd: string, args: string[]) => {
    const r = spawnSync('node', [join(dir, 'bin/openintend.js'), ...args], { cwd, encoding: 'utf8' });
    return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
  };
}

describe('skills install', () => {
  test('install adds the skill file at the project root', () => {
    const root = fresh();
    mkdirSync(join(root, 'deep/er'), { recursive: true });
    const r = install(join(root, 'deep/er'));
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout.trim().split('\n')).toEqual([`${SKILL}: added claude-code openintend-spec`]);
    expect(r.stderr).toBe('');
    expect(read(root)).toContain(MARK);
    expect(existsSync(join(root, 'deep/er/.claude'))).toBe(false);
  });

  test('install run again writes nothing', () => {
    const { root, text } = installed();
    const then = new Date('2026-01-01T00:00:00Z');
    utimesSync(join(root, SKILL), then, then);
    const r = install(root);
    expect(r.exitCode).toBe(0);
    expect(r.stdout.trim()).toBe(`${SKILL}: unchanged claude-code openintend-spec`);
    expect(read(root)).toBe(text);
    expect(statSync(join(root, SKILL)).mtimeMs).toBe(then.getTime());
  });

  test('install updates a file with the marker', () => {
    const root = fresh({ [SKILL]: STALE });
    const r = install(root);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout.trim()).toBe(`${SKILL}: updated claude-code openintend-spec`);
    expect(read(root)).toBe(installed().text);
  });

  test('Windows line endings read as current', () => {
    const { root, text } = installed();
    const crlf = text.replace(/\n/g, '\r\n');
    write(root, { [SKILL]: crlf });
    expect(install(root).stdout.trim()).toBe(`${SKILL}: unchanged claude-code openintend-spec`);
    expect(read(root)).toBe(crlf);
    expect(status(root)).toMatchObject({ exitCode: 0 });
  });

  test('a dry run says what would be written and writes nothing', () => {
    const current = installed().root;
    for (const [root, says] of [[fresh(), 'would add'], [fresh({ [SKILL]: STALE }), 'would update'], [current, 'unchanged']] as const) {
      const before = snapshot(root);
      const folders = readdirSync(root);
      const r = install(root, '--dry-run');
      expect(r.exitCode, r.stderr).toBe(0);
      expect(r.stdout.trim()).toBe(`${SKILL}: ${says} claude-code openintend-spec`);
      expect(snapshot(root)).toEqual(before);
      expect(readdirSync(root)).toEqual(folders);
    }
  });

  test('every harness with a place for skills gets its file', () => {
    const run = packageWith({ one: adapterSource('one', '.one/skills'), two: adapterSource('two', '.two'), plain: adapterSource('plain') });
    const root = fresh();
    const r = run(root, ['skills', 'install']);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout.trim().split('\n')).toEqual(['.one/skills/openintend-spec.md: added one openintend-spec', '.two/openintend-spec.md: added two openintend-spec']);
    expect(read(root, '.one/skills/openintend-spec.md')).toBe(read(root, '.two/openintend-spec.md'));
    const s = run(root, ['skills', 'status']);
    expect(s.exitCode, s.stderr).toBe(0);
    expect(s.stdout.trim().split('\n')).toHaveLength(2);
    expect(`${r.stdout}${s.stdout}`).not.toContain('plain');
  });

  test('no harness with a place for skills', () => {
    const run = packageWith({ plain: adapterSource('plain') });
    const root = fresh();
    const before = snapshot(root);
    for (const command of ['install', 'status']) {
      const r = run(root, ['skills', command]);
      expect(r.exitCode, r.stderr).toBe(0);
      expect(r.stdout).toMatch(/no harness .* has a place for skills/i);
    }
    expect(snapshot(root)).toEqual(before);
  });

  test('outside a project both commands are wrong usage', () => {
    const dir = tempDir();
    for (const r of [install(dir), install(dir, '--dry-run'), status(dir)]) {
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toContain('No OpenIntend project found');
    }
    expect(readdirSync(dir)).toEqual([]);
  });

  test('init and hooks install neither write nor mention the skill', () => {
    const root = tempDir();
    for (const args of [['init'], ['hooks', 'install']]) {
      const r = cli(root, args);
      expect(r.exitCode, r.stderr).toBe(0);
      expect(`${r.stdout}${r.stderr}`, args.join(' ')).not.toMatch(/skill/i);
    }
    expect(Object.keys(snapshot(root)).filter((path) => /skill/i.test(path))).toEqual([]);
    expect(read(root, 'AGENTS.md')).not.toMatch(/skill/i);
  });
});

describe('only its own file', () => {
  test('install changes no other file', () => {
    const others = { '.claude/settings.json': '{}\n', '.claude/skills/theirs/SKILL.md': FOREIGN, '.claude/skills/openintend-spec/notes.md': 'mine\n', 'AGENTS.md': 'rules\n' };
    const root = fresh(others);
    const before = snapshot(root);
    expect(install(root).exitCode).toBe(0);
    const after = snapshot(root);
    expect(Object.keys(after).filter((path) => !(path in before))).toEqual([SKILL]);
    delete after[SKILL];
    expect(after).toEqual(before);
  });

  test('a file without the marker is named and left alone', () => {
    const root = fresh({ [SKILL]: FOREIGN });
    const before = snapshot(root);
    for (const args of [[], ['--dry-run']]) {
      const r = install(root, ...args);
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toContain(`${SKILL}: not OpenIntend's; left as it is`);
      expect(r.stderr).toMatch(/\nNext \((agent|owner)\): /);
      expect(r.stdout).toBe('');
      expect(snapshot(root)).toEqual(before);
    }
  });

  test('a place that is not a readable file', () => {
    const folder = fresh({ [`${SKILL}/inside.txt`]: 'x\n' });
    const blocked = fresh({ '.claude/skills': 'a file where the folder belongs\n' });
    for (const root of [folder, blocked]) {
      const before = snapshot(root);
      for (const r of [install(root), install(root, '--dry-run'), status(root)]) {
        expect(r.exitCode).toBe(2);
        const lines = r.stderr.trim().split('\n');
        expect(lines).toHaveLength(2);
        expect(lines[0]).toMatch(new RegExp(`^Cannot read ${SKILL.replace(/\./g, '\\.')}: .+`));
        expect(lines[1]).toMatch(/^Next \(/);
      }
      expect(snapshot(root)).toEqual(before);
    }
  });
});

/** The skill as Claude Code reads one: YAML frontmatter from line 1, then the text. */
function skillOf(text: string): { name: string; description: string; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  expect(m, 'frontmatter on line 1').not.toBeNull();
  const { name, description } = parse(m![1]) as { name: string; description: string };
  return { name, description, body: m![2] };
}

describe('the skill', () => {
  test('the skill file is one Claude Code can offer', () => {
    const { text } = installed();
    const skill = skillOf(text);
    expect(skill.name).toBe('openintend-spec');
    // the moment to take it up: writing or changing a spec of a change; the listing cuts a description at 1536 characters
    expect(skill.description).toMatch(/before (you )?writ/i);
    expect(skill.description).toMatch(/spec/);
    expect(skill.description).toContain('openintend/changes/');
    expect(skill.description).not.toMatch(/[<>]/);
    expect(skill.description.length).toBeLessThan(500);
    expect(skill.body.trimStart()).toMatch(/^<!-- Written by "openintend skills install"[^\n]*-->\n/);
    // a command run while the skill is read makes the whole skill fail when the command does
    expect(text).not.toMatch(/!`|^```!/m);
  });

  test('the skill points to the instructions and copies none of them', () => {
    const { root, text } = installed({
      ...flow2Files('add-x'),
      'openintend/templates/spec.md': '# Spec: <capability>\n\n## Criteria\n\n<!-- OUR-TEMPLATE -->\n\n## Constraint Checks\n\n## Assumptions\n',
      'openintend/instructions/spec.md': 'OUR-RULE: name the ward in every scenario.\n',
    });
    const { body } = skillOf(text);
    const order = ['openintend gate ', 'openintend instructions spec', 'Write the spec', 'openintend validate'].map((words) => body.indexOf(words));
    expect(order.every((at) => at >= 0), String(order)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const printed = cli(root, ['instructions', 'spec']);
    expect(printed.exitCode, printed.stderr).toBe(0);
    expect(printed.stdout).toContain('OUR-RULE');
    expect(printed.stdout).toContain('OUR-TEMPLATE');
    const lines = printed.stdout.split('\n').map((line) => line.replace(/^[-\s]+/, '').trim()).filter((line) => line.length > 25);
    expect(lines.length).toBeGreaterThan(10);
    const flat = text.replace(/\s+/g, ' ');
    expect(lines.filter((line) => flat.includes(line))).toEqual([]);
  });

  test('the skill names no command of the owner', () => {
    const { text } = installed();
    expect(text).not.toMatch(/\b(approve|accept|verdict|override|fidelity|review)\b/i);
  });

  test('the package holds one skill', () => {
    const { root } = installed();
    expect(readdirSync(join(root, '.claude/skills'))).toEqual(['openintend-spec']);
  });
});

describe('skills status', () => {
  test('status shows each state and exits 1 unless current', () => {
    const cases = [
      [installed().root, 'current', 0],
      [fresh({ [SKILL]: STALE }), 'out of date', 1],
      [fresh(), 'missing', 1],
      [fresh({ [SKILL]: FOREIGN }), "not OpenIntend's", 1],
    ] as const;
    for (const [root, state, exitCode] of cases) {
      const before = snapshot(root);
      const r = status(root);
      expect(r.exitCode, state).toBe(exitCode);
      expect(r.stdout.split('\n')[0]).toBe(`claude-code openintend-spec  ${state}  (${SKILL})`);
      expect(snapshot(root)).toEqual(before);
      expect(r.stdout.includes('openintend skills install'), state).toBe(state === 'out of date' || state === 'missing');
    }
  });

  test('status exits 1 when one harness of two is not current', () => {
    const run = packageWith({ one: adapterSource('one', '.one'), two: adapterSource('two', '.two') });
    const root = fresh();
    expect(run(root, ['skills', 'install']).exitCode).toBe(0);
    rmSync(join(root, '.two'), { recursive: true });
    const r = run(root, ['skills', 'status']);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/one openintend-spec +current/);
    expect(r.stdout).toMatch(/two openintend-spec +missing/);
  });

  test('validate says nothing about skills', () => {
    for (const files of [{}, { [SKILL]: STALE }, { [SKILL]: FOREIGN }]) {
      const r = cli(fresh(files), ['validate']);
      expect(r.exitCode, r.stdout).toBe(0);
      expect(`${r.stdout}${r.stderr}`).not.toMatch(/skill/i);
    }
  });
});

describe('what stays as it was', () => {
  test('no other command reads a skill file', () => {
    const root = fresh(flow2Files('add-x'));
    const commands = [
      ['validate', '--json'], ['status', 'add-x'], ['gate', 'add-x', 'intent'], ['show', 'add-x'], ['verify', 'add-x', '--list'],
      ['loop', 'nothing'], ['instructions', 'spec'], ['hooks', 'status'], ['init', '--dry-run'], ['ledger', '--check'],
    ];
    const answers = () => commands.map((args) => cli(root, args));
    const without = answers();
    for (const text of [STALE, FOREIGN, '']) {
      mkdirSync(dirname(join(root, SKILL)), { recursive: true });
      write(root, { [SKILL]: text });
      expect(answers()).toEqual(without);
    }
    // nothing under src/ but the skill's own modules, their registration and the adapter interface knows of skills
    const names: string[] = [];
    const walk = (dir: string): void => {
      for (const e of readdirSync(join(REPO, dir), { withFileTypes: true })) {
        if (e.isDirectory()) walk(`${dir}/${e.name}`);
        else if (/\bskills?\b/i.test(repoFile(`${dir}/${e.name}`))) names.push(`${dir}/${e.name}`);
      }
    };
    walk('src');
    const own = ['src/cli.ts', 'src/commands/skills.ts', 'src/hooks/harness.ts', 'src/skills.ts'];
    expect(names.filter((name) => !own.includes(name))).toEqual([]);
  });

  test('the runtime dependencies are commander and yaml', () => {
    const pkg = JSON.parse(repoFile('package.json')) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  });
});

test('the documentation says what the skill is and what it is not', () => {
  const page = 'docs/commands/skills.md';
  expect(existsSync(join(REPO, page)), page).toBe(true);
  const text = repoFile(page);
  const flat = text.replace(/\s+/g, ' ');
  for (const words of ['openintend skills install', 'openintend skills status', '--dry-run', 'Claude Code', SKILL, 'openintend instructions spec', 'current', 'out of date', 'missing', "not OpenIntend's"]) {
    expect(flat, words).toContain(words);
  }
  expect(flat).toMatch(/Exit `?0`?.*`1`.*`2`/);
  expect(flat).toMatch(/not (been )?measured yet/);
  expect(flat).toMatch(/binds only an agent that cooperates/);
  // the page prints the skill as it is installed, so a reader sees it before asking for it
  expect(text).toContain(skillOf(installed().text).body.trim().split('\n').slice(1).join('\n').trim());
  // both command tables and the index lead to the page
  for (const [file, target] of [['README.md', page], ['docs/commands.md', 'commands/skills.md'], ['docs/README.md', 'commands/skills.md']]) {
    expect(links(repoFile(file)).map((l) => l.target.split('#')[0]), file).toContain(target);
  }
  const left = section(repoFile('docs/not-built-yet.md'), '# Not built yet').replace(/\s+/g, ' ');
  expect(left).toMatch(/skills for the other steps/i);
  expect(left).toMatch(/result of the `spec-skill` (evals|comparison)/);
  expect(documentation()).not.toMatch(/\*\*Installed agent skills\*\*/);
});
