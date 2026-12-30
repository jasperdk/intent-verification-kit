import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { buildProgram } from '../../src/cli.js';
import { runInit } from '../../src/commands/init.js';
import { AGENT_COMMANDS, BLOCK_BEGIN, BLOCK_END, instructionsBlock, OWNER_COMMANDS } from '../../src/process-rules.js';
import { ARTEFACTS, instructionsFor } from '../../src/templates.js';
// @ts-expect-error: a plain ES module without types
import { check } from '../../adapters/claude-code/index.mjs';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, project, snapshot } from '../helpers/project.js';

const README = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');

function emptyDir(): string {
  return realpathSync(mkdtempSync(join(tmpdir(), 'ivk-init-')));
}

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** Every file and folder under `root`, with the content of each file. */
function tree(root: string, dir = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out[`${path}/`] = '';
      Object.assign(out, tree(root, path));
    } else out[path] = readFileSync(join(root, path), 'utf8');
  }
  return out;
}

describe('init creates a project', () => {
  test('a new project validates and takes a change', () => {
    const root = emptyDir();
    const r = cli(root, ['init']);
    expect(r.exitCode).toBe(0);
    for (const path of ['ivk/config.yaml', 'ivk/ledger.jsonl', 'ivk/intents/', 'ivk/changes/', 'AGENTS.md']) {
      expect(r.stdout).toContain(path);
    }
    expect(read(root, 'ivk/config.yaml')).toMatch(/^version: 1\ndefault_risk: standard\n/);
    expect(read(root, 'ivk/ledger.jsonl')).toBe('');
    expect(existsSync(join(root, 'ivk/intents'))).toBe(true);
    expect(existsSync(join(root, 'ivk/changes'))).toBe(true);
    expect(cli(root, ['validate']).exitCode).toBe(0);
    expect(cli(root, ['new', 'first', '--no-guide']).exitCode).toBe(0);
  }, 30_000);

  test('the risk option sets the default risk', () => {
    const root = emptyDir();
    expect(runInit({ cwd: root, risk: 'high' }).exitCode).toBe(0);
    expect(read(root, 'ivk/config.yaml')).toMatch(/^version: 1\ndefault_risk: high\n/);
    const other = emptyDir();
    const bad = runInit({ cwd: other, risk: 'extreme' });
    expect(bad.exitCode).toBe(2);
    expect(bad.stderr).toMatch(/low, standard or high/);
    expect(readdirSync(other)).toEqual([]);
  });

  test('inside another project', () => {
    const root = project();
    mkdirSync(join(root, 'sub'));
    const before = tree(root);
    const r = runInit({ cwd: join(root, 'sub') });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain(root);
    expect(tree(root)).toEqual(before);
  });
});

describe('init writes the instructions block', () => {
  test('the block states the rules and commands', () => {
    const root = emptyDir();
    runInit({ cwd: root });
    const text = read(root, 'AGENTS.md');
    expect(text).toBe(`${instructionsBlock()}\n`);
    expect(text.startsWith(BLOCK_BEGIN)).toBe(true);
    expect(text.trimEnd().endsWith(BLOCK_END)).toBe(true);
    expect(text).toMatch(/1\. \*\*Never record an approval, an acceptance, a review or a verdict/);
    expect(text).toMatch(/2\. \*\*Never edit the approved files of an open change/);
    expect(text).toMatch(/3\. \*\*Check the gate before implementing/);
    expect(text).toMatch(/4\. \*\*Never edit by hand/);
    for (const command of ['gate', 'validate', 'verify', 'loop', 'block', 'archive']) {
      expect(text).toContain(`ivk ${command}`);
    }
    for (const command of OWNER_COMMANDS) expect(text).toContain(`ivk ${command}`);
    expect(text).toContain('ivk instructions <artefact>');
    expect(text).toMatch(/bind only an agent that cooperates/);
  });

  test('the block names nobody', () => {
    const text = instructionsBlock();
    for (const word of ['Intent Verification Kit.git', 'Simplicit', 'Jasper', 'CLAUDE.md', 'scripts/', 'github.com', 'owner-step']) {
      expect(text).not.toContain(word);
    }
  });

  test('a CLAUDE.md that does not point to AGENTS.md', () => {
    const root = emptyDir();
    writeFileSync(join(root, 'CLAUDE.md'), '# Notes\nBe kind.\n');
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/CLAUDE\.md does not mention AGENTS\.md/);
    expect(r.stdout).toMatch(/^ {4}@AGENTS\.md$/m);
    expect(read(root, 'CLAUDE.md')).toBe('# Notes\nBe kind.\n');

    const pointed = emptyDir();
    writeFileSync(join(pointed, 'CLAUDE.md'), 'Read AGENTS.md first.\n');
    expect(runInit({ cwd: pointed }).stdout).not.toMatch(/CLAUDE\.md does not mention/);
  });

  test('instruction-file notes come from the shipped adapters', () => {
    const shipped = JSON.parse(readFileSync(new URL('../../adapters/claude-code/init.json', import.meta.url), 'utf8'));
    expect(shipped).toEqual({
      file: 'CLAUDE.md',
      note: expect.stringContaining('CLAUDE.md'),
      line: '@AGENTS.md',
      // What init says when there is no CLAUDE.md at all (first-run).
      missing: expect.stringContaining('create CLAUDE.md'),
    });
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    expect(pkg.files).toContain('adapters');

    const adapters = emptyDir();
    mkdirSync(join(adapters, 'other'));
    writeFileSync(join(adapters, 'other/init.json'), JSON.stringify({ file: 'OTHER.md', note: 'OTHER.md misses it.', line: 'see AGENTS.md' }));
    // The notes are those of the harnesses the project chose (harness-choice).
    const choice = 'version: 1\nharnesses: [other]\n';
    const root = emptyDir();
    mkdirSync(join(root, 'ivk'));
    writeFileSync(join(root, 'ivk/config.yaml'), choice);
    writeFileSync(join(root, 'OTHER.md'), 'x\n');
    writeFileSync(join(root, 'CLAUDE.md'), 'x\n');
    const r = runInit({ cwd: root, adaptersDir: adapters });
    expect(r.stdout).toMatch(/^OTHER\.md misses it\.\n {4}see AGENTS\.md$/m);
    expect(r.stdout).not.toContain('CLAUDE.md');

    writeFileSync(join(adapters, 'other/init.json'), '{ not json');
    const broken = emptyDir();
    mkdirSync(join(broken, 'ivk'));
    writeFileSync(join(broken, 'ivk/config.yaml'), choice);
    const b = runInit({ cwd: broken, adaptersDir: adapters });
    expect(b.exitCode).toBe(2);
    expect(b.stderr).toMatch(/other\/init\.json/);
    expect(readdirSync(broken)).toEqual(['ivk']);
    expect(readdirSync(join(broken, 'ivk'))).toEqual(['config.yaml']);
  });
});

describe('init is safe to run again', () => {
  test('a second run does nothing', () => {
    const root = emptyDir();
    runInit({ cwd: root });
    const before = tree(root);
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/^Nothing to do/m);
    expect(tree(root)).toEqual(before);
    expect(JSON.parse(runInit({ cwd: root, json: true }).stdout).files).toEqual([]);
  });

  test('an existing project keeps its files', () => {
    const root = project(
      {
        'ivk/ledger.jsonl': '{"v":3}\n',
        'ivk/intents/cap/intent.md': '# Cap\n',
        'ivk/changes/c1/change.yaml': 'id: c1\n',
      },
      'version: 1\nproject: mine\ndefault_risk: low\n',
    );
    const before = snapshot(root);
    const r = runInit({ cwd: root, risk: 'high' });
    expect(r.exitCode).toBe(0);
    // AGENTS.md and the project README (project-readme) are what it adds; nothing else changes.
    const { 'AGENTS.md': agents, 'ivk/README.md': readme, ...after } = snapshot(root);
    expect(after).toEqual(before);
    expect(agents).toBe(`${instructionsBlock()}\n`);
    expect(readme).toContain('- [cap](intents/cap/intent.md)');
    expect(r.stdout).toMatch(/--risk was not applied/);
    expect(r.stdout).not.toMatch(/config\.yaml \(/);
  });

  test('an outdated block is replaced and the rest is kept', () => {
    const root = emptyDir();
    const head = '# Our agents\n\nUse tabs.\n\n';
    const tail = '\n\n## Our own section\nKeep this.\n';
    writeFileSync(join(root, 'AGENTS.md'), `${head}${BLOCK_BEGIN}\nold text\n${BLOCK_END}${tail}`);
    const r = runInit({ cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/Updated AGENTS\.md: replaced the Intent Verification Kit instructions block/);
    expect(read(root, 'AGENTS.md')).toBe(`${head}${instructionsBlock()}${tail}`);
  });

  test('an AGENTS.md without a block', () => {
    const root = emptyDir();
    writeFileSync(join(root, 'AGENTS.md'), '# Ours\nNo trailing newline');
    const r = runInit({ cwd: root });
    expect(r.stdout).toMatch(/Updated AGENTS\.md: added the Intent Verification Kit instructions block/);
    expect(read(root, 'AGENTS.md')).toBe(`# Ours\nNo trailing newline\n\n${instructionsBlock()}\n`);
    expect(runInit({ cwd: root }).stdout).toMatch(/^Nothing to do/m);
  });
});

describe('init shows what it will do', () => {
  test('a dry run writes nothing', () => {
    const root = emptyDir();
    const r = runInit({ cwd: root, dryRun: true });
    expect(r.exitCode).toBe(0);
    for (const path of ['ivk/config.yaml', 'ivk/ledger.jsonl', 'ivk/intents/', 'ivk/changes/', 'AGENTS.md']) {
      expect(r.stdout).toContain(`Would create ${path}`);
    }
    expect(r.stdout).toMatch(/Nothing was written/);
    expect(readdirSync(root)).toEqual([]);
  });

  test('json lists the same files', () => {
    const root = emptyDir();
    const dry = JSON.parse(runInit({ cwd: root, dryRun: true, json: true }).stdout);
    expect(readdirSync(root)).toEqual([]);
    const wet = JSON.parse(runInit({ cwd: root, json: true }).stdout);
    expect(dry.dryRun).toBe(true);
    expect(wet.dryRun).toBe(false);
    expect(dry.files).toEqual(wet.files);
    expect(wet.files).toEqual([
      { path: 'ivk/config.yaml', action: 'create' },
      { path: 'ivk/ledger.jsonl', action: 'create' },
      { path: 'ivk/intents/', action: 'create' },
      { path: 'ivk/changes/', action: 'create' },
      { path: 'AGENTS.md', action: 'create' },
      { path: 'ivk/README.md', action: 'create' },
    ]);
    expect(existsSync(join(root, 'AGENTS.md'))).toBe(true);
    expect(dry.next).toEqual([]);
    expect(wet.next.length).toBeGreaterThan(0);
  });
});

describe('init names the next steps', () => {
  test('next steps after writing', () => {
    const root = emptyDir();
    const r = runInit({ cwd: root });
    expect(r.stdout).toMatch(/^Next:$/m);
    expect(r.stdout).toContain('ivk new <id>');
    expect(r.stdout).toMatch(/hooks/i);
    expect(runInit({ cwd: emptyDir(), dryRun: true }).stdout).not.toMatch(/^Next:$/m);
  });

  test('the hook installer is named when the CLI has one', () => {
    const r = runInit({ cwd: emptyDir(), hooksCommand: 'ivk hooks install' });
    expect(r.stdout).toContain('ivk hooks install');
    const none = runInit({ cwd: emptyDir() });
    expect(none.stdout).not.toContain('ivk hooks install');
    expect(none.stdout).toMatch(/not in this version/);
    const hasHooks = buildProgram().commands.some((c) => c.name() === 'hooks');
    expect(cli(emptyDir(), ['init']).stdout.includes('ivk hooks install')).toBe(hasHooks);
  }, 30_000);

  test('the line-ending line', () => {
    const root = emptyDir();
    const r = runInit({ cwd: root });
    expect(r.stdout).toMatch(/^ {4}ivk\/\*\* text eol=lf$/m);
    expect(r.stdout).toMatch(/approvals are hashes/i);
    expect(existsSync(join(root, '.gitattributes'))).toBe(false);

    const kept = emptyDir();
    writeFileSync(join(kept, '.gitattributes'), '# ours\nivk/** text eol=lf\n');
    const k = runInit({ cwd: kept });
    expect(k.stdout).not.toMatch(/eol=lf/);
    expect(read(kept, '.gitattributes')).toBe('# ours\nivk/** text eol=lf\n');
  });
});

describe('the block and the tool agree', () => {
  test('the block names only commands the CLI has', () => {
    const names = new Set(buildProgram().commands.map((c) => c.name()));
    const named = [...instructionsBlock().matchAll(/ivk ([a-z][a-z-]*)/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(5);
    for (const name of named) expect(names, `ivk ${name}`).toContain(name);
  });

  test('the block carries the instructions text', () => {
    const text = instructionsBlock();
    for (const rule of instructionsFor('loop').rules) expect(text).toContain(rule);
    for (const artefact of ARTEFACTS) expect(text).toContain(`\`${artefact}\``);
  });

  test('the hook agrees with the block', () => {
    const bash = (command: string) => check({ tool_name: 'Bash', tool_input: { command } }, '/repo') as string | null;
    for (const command of OWNER_COMMANDS) expect(bash(`ivk ${command} c1`), command).toMatch(/Rule 1/);
    for (const { command } of AGENT_COMMANDS) expect(bash(`ivk ${command} c1`), command).toBeNull();
  });
});

test('the hook refuses an edit to every path the block says is never edited', () => {
  const block = instructionsBlock();
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  const edit = (path: string) => check({ tool_name: 'Edit', tool_input: { file_path: `${root}/${path}` } }, root) as string | null;

  // Rule 4: the paths the block names, each with one concrete file under it.
  const neverEdited: Array<[string, string]> = [
    ['`ivk/ledger.jsonl`', 'ivk/ledger.jsonl'],
    ['`ivk/intents/**`', 'ivk/intents/cap/intent.md'],
    ['`ivk/changes/archive/**`', 'ivk/changes/archive/2026-01-01-old/change.yaml'],
    ['`loop.yaml`', 'ivk/changes/demo/loop.yaml'],
  ];
  for (const [named, path] of neverEdited) {
    expect(block, named).toContain(named);
    expect(edit(path), path).toMatch(/^Refused by Rule 4/);
  }
  // Rule 2: the approved files of a change that has an approval.
  for (const [named, path] of [
    ['`change.yaml`', 'ivk/changes/demo/change.yaml'],
    ['`intents/`', 'ivk/changes/demo/intents/cap/intent.md'],
  ]) {
    expect(block, named).toContain(named);
    expect(edit(path), path).toMatch(/^Refused by Rule 2/);
  }
  // What the block leaves to the agent passes.
  expect(edit('ivk/changes/demo/specs/cap/spec.md')).toBeNull();
}, 30_000);

describe('damaged input is left alone', () => {
  test('damaged markers', () => {
    for (const body of [`${BLOCK_BEGIN}\nx\n`, `x\n${BLOCK_END}\n`, `${BLOCK_END}\n${BLOCK_BEGIN}\n`, `${BLOCK_BEGIN}\n${BLOCK_BEGIN}\n${BLOCK_END}\n`]) {
      const root = emptyDir();
      writeFileSync(join(root, 'AGENTS.md'), body);
      const r = runInit({ cwd: root });
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toMatch(/AGENTS\.md/);
      expect(r.stderr).toMatch(/marker/);
      expect(tree(root)).toEqual({ 'AGENTS.md': body });
    }
  });

  test.skipIf(process.getuid?.() === 0)('an unreadable AGENTS.md', () => {
    const root = emptyDir();
    writeFileSync(join(root, 'AGENTS.md'), 'secret\n');
    chmodSync(join(root, 'AGENTS.md'), 0o000);
    try {
      const r = runInit({ cwd: root });
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toMatch(/^Cannot read AGENTS\.md/);
      expect(readdirSync(root)).toEqual(['AGENTS.md']);
    } finally {
      chmodSync(join(root, 'AGENTS.md'), 0o644);
    }
  });
});

/** Every command as it was registered before `init` was added: arguments, then option flags. */
const BEFORE_INIT: Record<string, [string, string]> = {
  validate: ['[path]', '--risk <class> | --json'],
  new: ['<id>', '--risk <class> | --implementer <who> | --capability <path> | --corrects <change> | --max-rounds <n> | --no-guide'],
  gate: ['<change> <step>', '--json'],
  status: ['[change]', '--json'],
  instructions: ['<artefact>', '--json'],
  show: ['<name>', '--json'],
  approve: ['[change] [step]', '--all | --no-pr'],
  verify: ['[change]', '--json | --results <path>'],
  accept: ['<change>', '--no-pr'],
  verdict: ['<change> [verdict]', '--no-pr'],
  loop: ['<change>', '--json'],
  block: ['<change>', '--reason <text> | --item <name> | --lift'],
  ledger: ['', '--json | --check'],
  archive: ['<change>', '--json | --fresh'],
};

// Every command but init is registered with the arguments and options it had. Two are gone
// with the earlier workflow: `fidelity` and the old name `review`.
test('existing commands are unchanged', () => {
  const registered: Record<string, [string, string]> = {};
  for (const command of buildProgram().commands) {
    registered[command.name()] = [
      command.registeredArguments.map((a) => (a.required ? `<${a.name()}>` : `[${a.name()}]`)).join(' '),
      command.options.map((o) => o.flags).join(' | '),
    ];
  }
  // The commands process-hooks adds are pinned on their own, so the rest stays exactly as it was.
  // decision-records adds decisions, pinned on its own below.
  const { init, guard, hook, hooks, override, archive, skills, decisions, ...others } = registered;
  // record-hardening adds verify's --list, last; pinned on its own as well.
  // red-before-green adds verify's --red, after --list, and replay-red --replay and --since after that.
  expect(others.verify[1]).toMatch(/ \| --list \| --red \| --replay \| --since <ref>$/);
  others.verify = [others.verify[0], others.verify[1].replace(/ \| --list \| --red \| --replay \| --since <ref>$/, '')];
  // verdict-sitting adds verdict's --all, before --no-pr, and makes the change optional for it; pinned on its own.
  expect(others.verdict).toEqual(['[change] [verdict]', '--all | --no-pr']);
  others.verdict = BEFORE_INIT.verdict;
  // approve-several makes approve's argument a list (one change, optionally its step, or several changes); pinned on its own.
  expect(others.approve).toEqual(['[changes]', '--all | --no-pr']);
  others.approve = BEFORE_INIT.approve;
  // owner-prompts-json adds --prompt to show, after --json (its approved intent asks for it); pinned on its own.
  expect(others.show).toEqual(['<name>', '--json | --prompt <step>']);
  others.show = BEFORE_INIT.show;
  const { archive: archiveBefore, ...before } = BEFORE_INIT;
  expect(others).toEqual(before);
  // close-in-one-pr adds --undo to archive; its other options stay as they were.
  // archive-after-merge adds --queue, --results and --no-run to archive (its approved intent and design ask for them), after --undo.
  expect(archive).toEqual([archiveBefore[0], `${archiveBefore[1]} | --undo | --queue | --results <path> | --no-run`]);
  expect(init).toEqual(['', '--risk <class> | --dry-run | --json']);
  expect({ guard, hook, hooks, override }).toEqual({
    guard: ['<base>', '--head <dir>'],
    hook: ['<harness> <event>', ''],
    hooks: ['', ''],
    override: ['<change> <file>', '--from <path> | --no-pr'],
  });
  // agent-skills adds skills, whose options are its subcommands'.
  expect(skills).toEqual(['', '']);
  expect(decisions).toEqual(['', '--context <context> | --change <change> | --all | --json']);
});

test('readme documents init', () => {
  const section = (title: string) => {
    const start = README.indexOf(`\n## ${title}\n`);
    const end = README.indexOf('\n## ', start + 1);
    return README.slice(start, end);
  };
  const install = section('Install');
  expect(install).toContain('ivk init');
  expect(install).not.toContain('mkdir -p openintend');
  expect(readFileSync(new URL('../../docs/not-built-yet.md', import.meta.url), 'utf8')).not.toMatch(/\binit\b/);
  const body = readFileSync(new URL('../../docs/commands/init.md', import.meta.url), 'utf8');
  expect(body.startsWith('# `ivk init')).toBe(true);
  for (const word of ['--risk', '--dry-run', '--json', 'AGENTS.md', 'exit']) expect(body).toContain(word);
  expect(section('Commands')).toMatch(/\| \[`init`\]\(docs\/commands\/init\.md\)/);
});

describe('the round budget in a new config (loop-rounds-default)', () => {
  const changeYamlOf = (root: string, id: string) => read(root, `ivk/changes/${id}/change.yaml`);

  test('init writes the round budget', () => {
    const root = emptyDir();
    expect(cli(root, ['init']).exitCode).toBe(0);
    const config = read(root, 'ivk/config.yaml');
    const lines = config.split('\n');
    const at = lines.indexOf('loop:');
    expect(at).toBeGreaterThan(0);
    expect(lines[at + 1]).toBe('  max_rounds: 3');
    // The comment right above says what the key sets and where else it is set.
    let start = at;
    while (start > 0 && lines[start - 1].startsWith('#')) start -= 1;
    const above = lines.slice(start, at).join('\n');
    expect(start).toBeLessThan(at);
    expect(above).toContain('round budget');
    expect(above).toContain('ivk new --max-rounds');
    expect(above).toContain('change.yaml');
    expect(cli(root, ['validate']).exitCode).toBe(0);
    expect(cli(root, ['new', 'x']).exitCode).toBe(0);
    expect(changeYamlOf(root, 'x')).toContain('loop:\n  max_rounds: 3\n');
  }, 30_000);

  test('init adds no round budget to an existing config', () => {
    for (const [config, rounds] of [
      ['version: 1\ndefault_risk: standard\n', 3],
      ['version: 1\ndefault_risk: standard\nloop:\n  max_rounds: 8\n', 8],
    ] as const) {
      const root = project({}, config);
      expect(cli(root, ['init']).exitCode).toBe(0);
      expect(read(root, 'ivk/config.yaml')).toBe(config);
      expect(cli(root, ['new', 'x']).exitCode).toBe(0);
      expect(changeYamlOf(root, 'x')).toContain(`loop:\n  max_rounds: ${rounds}\n`);
    }
  }, 30_000);
});

// ai-approver (#675): the rules an agent reads name the one way an agent's act is recorded as a decision.
test("ai-approver: the agent rules name the approver's review as the one exception", () => {
  const flat = instructionsBlock().replace(/\s+/g, ' ');
  expect(flat).toMatch(/One exception: where the owner has named an approver/);
  expect(flat).toMatch(/approver's pull request review[^.]*recorded by the repository's workflow/);
  expect(flat).toMatch(/An agent that builds[^.]*never gives that review/);
  // The block init writes into a project holds it.
  const root = emptyDir();
  expect(runInit({ cwd: root }).exitCode).toBe(0);
  expect(readFileSync(join(root, 'AGENTS.md'), 'utf8').replace(/\s+/g, ' ')).toMatch(/One exception: where the owner has named an approver/);
});
