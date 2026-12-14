// full-rename: the move changes no byte of the project folder, and every decision made
// before it is the same after it: gates, bindings, the ledger, and what a replay finds.
import { execFileSync } from 'node:child_process';
import { renameSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { runVerify } from '../../src/commands/verify.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli, fakeTerminal } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 120_000 });

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const commit = (cwd: string, message: string) => {
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '--allow-empty', '-m', message);
};

/** The files of a folder at a commit, by path inside the folder: mode and object id. */
function tree(commit: string, folder: string): Record<string, string> {
  const out = git(REPO, 'ls-tree', '-r', '-z', commit, '--', `${folder}/`);
  return Object.fromEntries(
    out
      .split('\0')
      .filter((line) => line !== '')
      .map((line) => {
        const [meta, path] = line.split('\t');
        const [mode, , sha] = meta.split(' ');
        return [path.slice(folder.length + 1), `${mode} ${sha}`];
      }),
  );
}

test("this repository's history kept every byte", () => {
  // The commit of the move: the first to have the project under its new name.
  const added = git(REPO, 'log', '--format=%H', '--diff-filter=A', '--', 'ivk/config.yaml').split('\n').filter(Boolean);
  expect(added.length, 'the commit that moved the project folder').toBeGreaterThan(0);
  const move = added.at(-1)!;
  const before = tree(`${move}^`, 'openintend');
  expect(Object.keys(before).length).toBeGreaterThan(700);
  // The capability openintend has its new name, ivk.
  const renamed = Object.fromEntries(Object.entries(before).map(([path, id]) => [path.replace(/^intents\/openintend\//, 'intents/ivk/'), id]));
  expect(tree(move, 'ivk')).toEqual(renamed);
  expect(tree(move, 'openintend')).toEqual({});

  const ledger = cli(REPO, ['ledger', '--check']);
  expect(ledger.exitCode, ledger.stdout).toBe(0);
  expect(ledger.stdout).toContain('ledger: ok');
});

/** An intent with what high risk asks for. */
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** What a project's decisions come to: each gate, each change's state, and the ledger check. */
function decisions(root: string, changes: string[]) {
  const out: Record<string, unknown> = {};
  for (const id of changes) {
    for (const step of ['intent', 'accept', 'archive']) {
      const r = cli(root, ['gate', id, step, '--json']);
      out[`${id} ${step}`] = { exitCode: r.exitCode, gate: JSON.parse(r.stdout) };
    }
    out[`${id} status`] = JSON.parse(cli(root, ['status', id, '--json']).stdout);
  }
  const ledger = cli(root, ['ledger', '--check']);
  out.ledger = { exitCode: ledger.exitCode, said: ledger.stdout.split('\n').filter((line) => /^line \d|^ledger:/.test(line)) };
  out.validate = cli(root, ['validate']).exitCode;
  return out;
}

test('gates, bindings and the ledger are the same after the move', async () => {
  // The capability `openintend`, published by an archive; an accepted archive with a
  // verdict; an approved open change, one that waits for acceptance, and an unapproved one.
  const root = project({
    ...flow2Files('first', { capability: 'openintend' }),
    ...flow2Files('done', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED, capability: 'other' }),
    ...flow2Files('open'),
    ...flow2Files('waiting', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED, capability: 'third' }),
    ...flow2Files('fresh', { capability: 'fourth' }),
  });
  git(root, 'init', '-q', '-b', 'main');
  for (const id of ['first', 'done']) {
    approveIntentAs(root, id);
    expect(runVerify({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);
    if (id === 'done') decideAs(root, id, 'accept-with-gaps');
    expect(runArchive({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);
  }
  expect((await runVerdict({ cwd: root, change: 'done', terminal: fakeTerminal(['1']) })).exitCode).toBe(0);
  approveIntentAs(root, 'open');
  approveIntentAs(root, 'waiting');
  expect(runVerify({ cwd: root, change: 'waiting', runner: passingRunner }).exitCode).toBe(0);
  const changes = ['open', 'waiting', 'fresh'];
  const was = decisions(root, changes);
  expect(was.ledger).toEqual({ exitCode: 0, said: ['ledger: ok'] });

  // The project as the version before the move has it, then moved as the message says.
  renameSync(join(root, 'ivk'), join(root, 'openintend'));
  commit(root, 'an old project');
  git(root, 'mv', 'openintend', 'ivk');
  git(root, 'mv', 'ivk/intents/openintend', 'ivk/intents/ivk');
  commit(root, 'the move');

  expect(decisions(root, changes)).toEqual(was);
  expect(cli(root, ['show', 'ivk']).exitCode).toBe(0);
});

test('a move adds no red run to replay', () => {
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
    'version: 1\nverify:\n  test_paths:\n    - "tests/**"\n',
  );
  git(root, 'init', '-q', '-b', 'main');
  approveIntentAs(root, 'c1');
  commit(root, 'start');
  expect(runVerify({ cwd: root, change: 'c1', red: true } as Parameters<typeof runVerify>[0]).exitCode).toBe(0);
  write(root, { 'code.mjs': 'export const value = 2;\nexport const other = 1;\n' });
  commit(root, 'red run and code');
  // `main` holds the project as the version before the move has it.
  renameSync(join(root, 'ivk'), join(root, 'openintend'));
  commit(root, 'an old project');

  git(root, 'switch', '-q', '-c', 'work');
  git(root, 'mv', 'openintend', 'ivk');
  commit(root, 'the move');
  const r = runVerify({ cwd: root, replay: true, since: 'main' } as Parameters<typeof runVerify>[0]);
  expect(r.stderr).toBe('');
  expect(r.stdout).toBe('Nothing to replay: no red run that main does not have.');
  expect(r.exitCode).toBe(0);

  // A red run the branch does add is still found.
  write(root, { 'ivk/changes/c1/specs/cap/spec.md': spec.replace('It SHALL work.', 'It SHALL work well.') });
  commit(root, 'a new spec');
  runVerify({ cwd: root, change: 'c1', red: true } as Parameters<typeof runVerify>[0]);
  commit(root, 'a red run');
  expect(runVerify({ cwd: root, replay: true, since: 'main' } as Parameters<typeof runVerify>[0]).stdout).not.toContain('Nothing to replay');
});
