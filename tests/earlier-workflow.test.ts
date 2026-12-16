// The earlier workflow, with five approvals and a fidelity review, is removed: nothing
// offers it, an open change of it is refused with one message, and what it recorded is
// still read. These tests load only modules that were there before the removal too.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Command } from 'commander';
import { describe, expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { buildProgram } from '../src/cli.js';
import { EarlierChangeError, loadArchived, loadChange } from '../src/change/load.js';
import { runAccept } from '../src/commands/accept.js';
import { runApprove, runApproveAll } from '../src/commands/approve.js';
import { runOverride } from '../src/commands/override.js';
import { runVerdict } from '../src/commands/verdict.js';
import { runVerify } from '../src/commands/verify.js';
import { UsageError } from '../src/project.js';
import { approveIntentAs, cli, fakeTerminal, words } from './helpers/cli.js';
import { REPO, repoFile } from './helpers/docs.js';
import { earlierFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, STANDARD_OK } from './helpers/project.js';
import { passingRunner } from './helpers/workflow.js';
import { withCurrentReadme } from './helpers/readme.js';

// Most of these tests start the built binary.
vi.setConfig({ testTimeout: 120_000 });

/** The one message and the way on, for the old change `id`. */
const message = (id: string) =>
  `"${id}" is a change of the earlier workflow, which is removed: ivk/changes/${id}/change.yaml has no "flow: 2"`;
const wayOn = (id: string) =>
  `keep what you need of its text, remove ivk/changes/${id}, and start an intent-driven change: ivk new ${id}, or another ID`;
const refusal = (id: string) => `${message(id)}\nNext (owner): ${wayOn(id)}. An agent stops here and says so.`;

/** Every command the program registers, hidden ones and subcommands included, as it is typed. */
function commands(program: Command = buildProgram(), path: string[] = []): Array<{ name: string; help: string }> {
  return [
    { name: [...path, program.name()].join(' '), help: program.helpInformation().replace(/\s+/g, ' ') },
    ...program.commands.flatMap((command) => commands(command, [...path, program.name()])),
  ];
}

describe('nothing offers the earlier workflow', () => {
  test('the removed commands are unknown', () => {
    const names = commands().map((command) => command.name);
    expect(names).toEqual(expect.arrayContaining(['ivk status', 'ivk hooks install']));
    expect(names.filter((name) => /\b(fidelity|review)\b/.test(name))).toEqual([]);

    // What is not registered is refused like any word that was never a command.
    const root = project(flow2Files('c1', { risk: 'high' }));
    const before = snapshot(root);
    const run = (command: string) => {
      const r = cli(root, [command, 'c1']);
      return { ...r, stderr: r.stderr.replace(command, '<command>') };
    };
    expect(run('fidelity')).toEqual(run('nonsense'));
    expect(run('fidelity')).toEqual({
      exitCode: 2,
      stdout: '',
      stderr: "error: unknown command '<command>'\nNext (agent): run \"ivk --help\" for its usage\n",
    });
    expect(snapshot(root)).toEqual(before);
  });

  test('no help offers an earlier step', () => {
    const listed = commands();
    expect(listed.length).toBeGreaterThan(20);
    for (const { name, help } of listed) {
      expect(help, name).not.toMatch(/earlier workflow|fidelity report|fidelity --review|archive step|\bapproves? (a|the|its)? ?(next steps|plan|design|task list|tasks|archive)\b/i);
    }
    expect(listed.find(({ name }) => name === 'ivk gate')?.help).toContain('the step: intent, accept or archive');
  });

  test('the gate names its three steps', () => {
    const root = project(flow2Files('c1'));
    approveIntentAs(root, 'c1');
    expect(cli(root, ['gate', 'c1', 'intent']).exitCode).toBe(0);
    for (const step of ['design', 'tasks', 'fidelity', 'review', 'nonsense']) {
      expect(cli(root, ['gate', 'c1', step]), step).toEqual({
        exitCode: 2,
        stdout: '',
        stderr: `Unknown step "${step}": use intent, accept or archive\nNext (agent): ask for one of the steps intent, accept or archive\n`,
      });
    }
  });
});

describe('an open change of the earlier workflow', () => {
  test('every command refuses an old change with the same message', async () => {
    const root = project({ ...earlierFiles('old'), 'proposed.md': 'other\n' });
    const before = snapshot(root);
    for (const args of [
      ['status', 'old'],
      ['show', 'old'],
      ['gate', 'old', 'intent'],
      ['gate', 'old', 'tasks'],
      ['verify', 'old'],
      ['verify', 'old', '--list'],
      ['verify', 'old', '--red'],
      ['verify', 'old', '--replay'],
      ['loop', 'old'],
      ['block', 'old', '--reason', 'stuck'],
      ['block', 'old', '--lift'],
      ['archive', 'old'],
      ['archive', 'old', '--fresh'],
    ]) {
      const r = cli(root, args);
      expect({ args, exitCode: r.exitCode, stdout: r.stdout, stderr: r.stderr.trimEnd() }).toEqual({ args, exitCode: 2, stdout: '', stderr: refusal('old') });
    }
    const owner = {
      approve: await runApprove({ cwd: root, change: 'old', terminal: fakeTerminal(['Ada', '1']) }),
      'approve design': await runApprove({ cwd: root, change: 'old', step: 'design', terminal: fakeTerminal(['Ada', '1']) }),
      accept: await runAccept({ cwd: root, change: 'old', terminal: fakeTerminal(['Ada', '1']) }),
      override: await runOverride({ cwd: root, change: 'old', file: 'design.md', from: 'proposed.md', terminal: fakeTerminal(['1']) }),
    };
    for (const [command, r] of Object.entries(owner)) {
      expect({ command, ...r }).toEqual({ command, exitCode: 2, stdout: '', stderr: refusal('old') });
    }
    expect(snapshot(root)).toEqual(before);
    // An explicit `flow: 1` says the same as leaving it out.
    const explicit = project({ ...earlierFiles('old') });
    const yaml = 'ivk/changes/old/change.yaml';
    const one = project({ ...earlierFiles('old'), [yaml]: `flow: 1\n${readFileSync(join(explicit, yaml), 'utf8')}` });
    expect(cli(one, ['status', 'old']).stderr.trimEnd()).toBe(refusal('old'));
  });

  test.each([undefined, 'flow: 1'])('a change of the earlier workflow is refused when open and read when archived: %s', (line) => {
    const files = { ...earlierFiles('c1'), ...earlierFiles('done', 'archive/2026-11-01-done') };
    for (const path of Object.keys(files).filter((p) => p.endsWith('change.yaml'))) files[path] += line === undefined ? '' : `${line}\n`;
    const root = project(files);
    expect(() => loadChange(root, 'c1')).toThrow(EarlierChangeError);
    expect(() => loadChange(root, 'c1')).toThrow(UsageError);
    expect(loadArchived(root, 'done', '2026-11-01-done')).toMatchObject({ id: 'done', flow: 1, risk: 'standard', corrects: [], decisions: [] });
  });

  test('an old change does not hide the others', async () => {
    const files = {
      ...earlierFiles('old'),
      ...flow2Files('waiting'),
      'ivk/intents/cap/intent.md': INTENT_OK,
      'ivk/intents/cap/spec.md': SPEC_OK,
    };
    const root = project(files);
    const before = snapshot(root);

    const list = cli(root, ['status']);
    expect(list.exitCode).toBe(0);
    expect(list.stdout).toContain(message('old'));
    expect(list.stdout).toContain(wayOn('old'));
    expect(list.stdout).toContain('waiting  standard  owner: ivk approve waiting');
    const json = JSON.parse(cli(root, ['status', '--json']).stdout);
    expect(json.changes).toEqual([
      { change: 'old', risk: null, next: { command: wayOn('old'), who: 'owner', note: message('old') } },
      { change: 'waiting', risk: 'standard', next: { command: 'ivk approve waiting', who: 'owner' } },
    ]);

    const validated = JSON.parse(cli(root, ['validate', '--json']).stdout);
    expect(validated.errors).toBe(1);
    expect(validated.files.filter((f: { path: string }) => f.path.includes('/old/'))).toEqual([
      {
        path: 'ivk/changes/old/change.yaml',
        risk: null,
        issues: [{ level: 'error', code: 'earlier-workflow', message: message('old'), hint: `Next (owner): ${wayOn('old')}. An agent stops here and says so.` }],
      },
    ]);
    expect(cli(root, ['validate']).exitCode).toBe(1);

    // The published checks are run as ever; the old change makes none of them pending.
    expect(runVerify({ cwd: root, runner: passingRunner }).exitCode).toBe(0);
    expect(snapshot(root)).toEqual(before);

    const terminal = fakeTerminal(['Ada', '1']);
    const r = await runApproveAll({ cwd: root, terminal });
    expect(r.exitCode).toBe(0);
    expect(words(terminal.output())).toContain(`old: skipped, ${message('old')}; ${wayOn('old')}`);
    expect(terminal.output()).toContain('[1/1] "waiting"');
    const approvals = (id: string) => parse(readFileSync(join(root, `ivk/changes/${id}/change.yaml`), 'utf8')).approvals;
    expect(approvals('waiting')).toHaveLength(1);
    expect(approvals('old')).toEqual(parse(files['ivk/changes/old/change.yaml']).approvals);
  });

  test('every open change of this repository is intent-driven', () => {
    const changes = join(REPO, 'ivk', 'changes');
    const open = readdirSync(changes).filter((name) => name !== 'archive' && existsSync(join(changes, name, 'change.yaml')));
    expect(open.filter((name) => parse(readFileSync(join(changes, name, 'change.yaml'), 'utf8')).flow !== 2)).toEqual([]);
  });
});

describe('what the earlier workflow recorded', () => {
  const LINE = {
    v: 2, id: 'old', date: '2026-11-01', risk: 'standard', implementer: 'human', performers: {},
    completeness: 100, correctness: 90, consistency: 100, alignment: 100, overall: 90, decision: 'accept', revisions: 1,
  };

  test('an archived old change is still known', async () => {
    const files = earlierFiles('old', 'archive/2026-11-01-old');
    const root = project({ ...files, 'ivk/ledger.jsonl': `${JSON.stringify(LINE)}\n` });

    expect(cli(root, ['status', 'old'])).toEqual({ exitCode: 0, stdout: 'old: archived on 2026-11-01\n', stderr: '' });
    expect(cli(root, ['loop', 'old']).stdout).toBe('old: stop (archived)\n');

    const terminal = fakeTerminal(['1']);
    const verdict = await runVerdict({ cwd: root, change: 'old', terminal });
    expect(verdict.exitCode).toBe(0);
    expect(terminal.output()).toContain('  - C: It SHALL work.\n');
    expect(terminal.output()).toContain('overall 90');

    expect(cli(root, ['new', 'fix', '--capability', 'cap', '--corrects', 'old']).exitCode).toBe(0);
    expect(parse(readFileSync(join(root, 'ivk/changes/fix/change.yaml'), 'utf8')).corrects).toEqual(['old']);

    for (const [path, text] of Object.entries(files)) expect(readFileSync(join(root, path), 'utf8'), path).toBe(text);
    expect(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').split('\n')[0]).toBe(JSON.stringify(LINE));
  });

  test("this repository's old ledger lines are read", () => {
    const lines = repoFile('ivk/ledger.jsonl').split('\n').filter((line) => line !== '').map((line) => JSON.parse(line));
    const old = lines.filter((line) => line.v === undefined || line.v === 1 || line.v === 2);
    expect(old).toHaveLength(5);
    expect(old.map((line) => line.id ?? line.change)).toContain('intent-format-and-validate');

    const listed = JSON.parse(cli(REPO, ['ledger', '--json']).stdout).rows as Array<{ id: string; overall: number | null }>;
    const text = cli(REPO, ['ledger']).stdout;
    for (const line of old) {
      const id = line.id ?? line.change;
      expect(listed.find((row) => row.id === id), id).toMatchObject({ id, overall: line.overall });
      expect(text).toContain(id);
    }
    expect(cli(REPO, ['ledger', '--check']).exitCode).toBe(0);
  });

  test('an old-format canonical intent gets one warning and is outlined', () => {
    // At `high` the old rules asked for Ethical Considerations, and always for Validation.
    const intent = STANDARD_OK.replace('## Validation\nv\n', '');
    const root = project({ 'ivk/intents/kept/intent.md': intent, 'ivk/intents/kept/capability.yaml': 'risk: high\n' });
    withCurrentReadme(root); // the project README is current (project-readme): its own warnings are tested elsewhere
    const r = cli(root, ['validate', '--json']);
    const out = JSON.parse(r.stdout);
    expect(r.exitCode).toBe(0);
    expect(out).toMatchObject({ errors: 0, warnings: 1 });
    expect(out.files[0].issues.map((i: { code: string }) => i.code)).toEqual(['old-format']);
    expect(cli(root, ['show', 'kept']).stdout.trimEnd().split('\n')).toEqual(['kept', '  Criterion: C', '    Scenario: S', '  Constraint: A']);
  });
});

describe('the documentation', () => {
  const PAGE = 'docs/earlier-workflow.md';
  const pages = (): string[] => [
    'README.md',
    'CLAUDE.md',
    'site/public/index.html',
    ...['docs', 'examples', 'evals']
      .flatMap((dir) => readdirSync(join(REPO, dir), { recursive: true }).map((path) => join(dir, String(path))))
      .filter((path) => path.endsWith('.md') && !/^(docs\/superpowers|evals\/(results|\.build))\//.test(path) && path !== PAGE),
  ];

  test('only one page describes the earlier workflow', () => {
    expect(pages().length).toBeGreaterThan(30);
    const EARLIER = [
      /\bfidelity --review\b/,
      /\bfidelity review\b/,
      /\boriginal rules\b/,
      /\b(ivk|openintend) (fidelity|review)\b/,
      /\b(without|no) `?flow: 2`?/i,
      /\b(gate|approve) <change> (design|tasks|fidelity)\b/,
      /\bapprovals? of (the|a) (design|task list|fidelity report)\b/i,
    ];
    // Read as running text, so a phrase that wraps over two lines is found too.
    const found = pages().flatMap((path) => {
      const text = words(repoFile(path));
      return EARLIER.flatMap((e) => [...text.matchAll(new RegExp(e, `${e.flags}g`))].map((m) => `${path}: ${text.slice(Math.max(0, m.index - 40), m.index + 60)}`));
    });
    expect(found).toEqual([]);
    // The page says what it was, and how its records are read.
    const page = repoFile(PAGE);
    for (const word of ['fidelity --review', 'design', 'tasks', '"v":2', 'archive']) expect(page, word).toContain(word);
    expect(page).toMatch(/is removed/);
  });

  test('the agent instructions name the first step', () => {
    const root = project();
    expect(cli(root, ['init']).exitCode).toBe(0);
    for (const [name, text] of [['CLAUDE.md', repoFile('CLAUDE.md')], ['AGENTS.md', readFileSync(join(root, 'AGENTS.md'), 'utf8')]]) {
      expect(/first step on (a|every) change/i.test(words(text)), name).toBe(true);
      expect(words(text).split(/first step on (?:a|every) change/i)[1].slice(0, 200), name).toMatch(/\bstatus <change>`.*\bgate <change> intent`/);
      expect(text, name).not.toMatch(/(without|no)\s+`flow: 2`|fidelity --review|gate <change> tasks/);
    }
  });
});

test('runtime dependencies stay commander and yaml', () => {
  expect(Object.keys(JSON.parse(repoFile('package.json')).dependencies).sort()).toEqual(['commander', 'yaml']);
});
