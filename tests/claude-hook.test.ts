import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { check } from '../adapters/claude-code/index.mjs';
import { approved } from '../src/hooks/rules.js';
import { approveIntentAs, cli } from './helpers/cli.js';
import { earlierFiles, flow2Files, project } from './helpers/project.js';

// Several tests run the hook as a process five or more times; under a loaded test run that takes longer than 5 s.
vi.setConfig({ testTimeout: 20_000 });

const HOOK = join(import.meta.dirname, '..', 'scripts', 'claude-hook.mjs');
const ID = 'demo';
const DIR = `ivk/changes/${ID}`;

/** Run the hook as Claude Code does: the tool call as JSON on stdin. */
function hook(root: string, tool_name: string, tool_input: Record<string, unknown>) {
  const r = spawnSync('node', [HOOK], {
    cwd: root,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: root, tool_name, tool_input }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: 'utf8',
  });
  return { exitCode: r.status, stderr: r.stderr };
}

const bash = (command: string, root = '/repo') => check({ tool_name: 'Bash', tool_input: { command } }, root);

test.each([
  'ivk approve demo intent',
  'node bin/openintend.js approve demo design',
  'npx ivk approve demo',
  'npx --yes ivk approve demo tasks',
  'cd repo && node ./bin/openintend.js approve demo',
  'yes | node bin/openintend.js approve demo',
  'FOO=1 node bin/openintend.js approve demo',
  'node /abs/path/bin/openintend.js --cwd x approve demo',
  'node dist/cli.js approve demo',
  'bash -c "node bin/openintend.js approve demo"',
  '(cd x; ivk approve demo)',
  "bash <<'EOF'\nnode bin/openintend.js approve demo\nEOF",
  "cat <<'EOF'\ntext\nEOF\nivk approve demo",
  'if true; then node bin/openintend.js approve demo; fi',
  'if [ -f x ]; then echo; else ivk approve demo; fi',
  'if ivk approve demo; then echo ok; fi',
  'while true; do ivk approve demo; done',
  '! ivk approve demo',
  '{ ivk approve demo; }',
  'if true; then bash -c "node bin/openintend.js approve demo"; fi',
  'if false; then echo; else sh -c "ivk approve demo"; fi',
  'sudo bash -c "ivk approve demo"',
  'env FOO=1 bash -lc "ivk fidelity demo --review"',
  "if true; then bash <<'EOF'\nivk approve demo\nEOF\nfi",
])('a shell command that records an approval is refused: %s', (command) => {
  const refusal = bash(command);
  expect(refusal).toMatch(/Rule 1/);
  expect(refusal).toMatch(/[Ss]top/);
});

test.each([
  'ivk fidelity demo --review',
  'node bin/openintend.js fidelity --review demo',
  'node bin/openintend.js fidelity demo --review=accept',
])('a shell command that records a review is refused: %s', (command) => {
  expect(bash(command)).toMatch(/Rule 1/);
});

test.each([
  'node bin/openintend.js archive demo',
  'node bin/openintend.js new demo',
  'ivk fidelity demo',
  'node bin/openintend.js gate demo tasks',
  'grep -n "ivk approve" README.md',
  'git commit -m "docs: when to run ivk approve; and fidelity --review"',
  'npx vitest run tests/commands/approve.test.ts',
  'echo ivk approve',
  'node bin/openintend.js status && echo approve',
  "gh pr create --body-file - <<'EOF'\nOwner runs:\nnode bin/openintend.js approve demo fidelity\nEOF\necho done",
  'cat > notes.md <<-END\n\topenintend fidelity demo --review\n\tEND',
  'if [ -f dist/cli.js ]; then node bin/openintend.js gate demo tasks; else echo "build first"; fi',
  'for f in a b; do echo "$f"; done',
  'if true; then bash -c "node bin/openintend.js gate demo tasks"; fi',
])('an ordinary shell command passes: %s', (command) => {
  expect(bash(command)).toBeNull();
});

test.each([
  'ivk/ledger.jsonl',
  'ivk/intents/cap/intent.md',
  'ivk/changes/archive/2026-11-21-x/design.md',
])('an edit to %s is refused', (path) => {
  const refusal = check({ tool_name: 'Edit', tool_input: { file_path: `/repo/${path}` } }, '/repo');
  expect(refusal).toMatch(/Rule 4/);
  expect(refusal).toMatch(/[Ss]top/);
});

test('approved files of a change with an approval are protected; others are not', () => {
  const root = project(flow2Files(ID));
  const edit = (path: string, tool_name = 'Write') =>
    check({ tool_name, tool_input: { file_path: join(root, path), content: 'id: demo\nrisk: high\n' } }, root);
  // No approval yet: the change is still being written.
  expect(edit(`${DIR}/intents/cap/intent.md`)).toBeNull();
  expect(edit(`${DIR}/change.yaml`)).toBeNull();

  approveIntentAs(root, ID);
  for (const file of ['change.yaml', 'intents/cap/intent.md', 'intents/new/delta.md']) {
    expect(edit(`${DIR}/${file}`), file).toMatch(/Rule 2/);
  }
  expect(edit(`${DIR}/intents/cap/intent.md`, 'MultiEdit')).toMatch(/Rule 2/);
  for (const file of ['design.md', 'tasks.md', 'specs/cap/spec.md']) expect(edit(`${DIR}/${file}`), file).toBeNull();
  expect(edit(`${DIR}/progress.md`)).toBeNull();
  expect(edit(`${DIR}/fidelity.md`)).toBeNull();
  expect(edit('src/x.ts')).toBeNull();
  // A relative path counts from the project folder.
  expect(check({ tool_name: 'Edit', tool_input: { file_path: `${DIR}/intents/cap/intent.md` } }, root)).toMatch(/Rule 2/);
});

test('writing approvals or reviews by hand is refused in any open change', () => {
  const entry = { approvals: 'approvals:\n  - seq: 1\n    step: intent\n', reviews: 'reviews:\n  - seq: 1\n    n: 1\n' };
  for (const flow of ['flow: 2\n', '', 'flow: 1\n']) {
    const yaml = `id: ${ID}\nrisk: low\n${flow}`;
    const root = project({ [`${DIR}/change.yaml`]: yaml });
    const write = (content: string) => check({ tool_name: 'Write', tool_input: { file_path: join(root, DIR, 'change.yaml'), content } }, root);
    expect(write(`${yaml}implementer: agent:x\n`), flow).toBeNull();
    for (const records of Object.values(entry)) expect(write(yaml + records), flow).toMatch(/Rule 1.*never write approvals or reviews/);
  }
  // With a recorded approval the whole file is protected, whatever its flow.
  const old = project(earlierFiles(ID));
  const edit = (file: string) => check({ tool_name: 'Edit', tool_input: { file_path: join(old, DIR, file) } }, old);
  expect(edit('change.yaml')).toMatch(/Rule 2/);
  expect(edit('intents/cap/intent.md')).toMatch(/Rule 2/);
});

test('a quoted approvals key protects the change, as the change loader reads it', () => {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);
  const file = join(root, DIR, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^approvals:/m, '"approvals":'));
  const edit = (path: string) => check({ tool_name: 'Edit', tool_input: { file_path: join(root, path) } }, root);
  expect(edit(`${DIR}/intents/cap/intent.md`)).toMatch(/Rule 2/);
});

test.each([
  ['approvals:\n  - seq: 1\n', true],
  ['"approvals":\n  - seq: 1\n', true],
  ["'approvals': [{seq: 1}]\n", true],
  ['approvals: [{seq: 1}]\n', true],
  ['{"approvals": [1]}\n', true],
  ['approvals: []\n', false],
  ['id: x\nrisk: low\n', false],
])('approvals in %j: %s, with and without the yaml package', (text, expected) => {
  expect(approved(text)).toBe(expected);
  expect(approved(text, null)).toBe(expected);
});

test('without the yaml package an unclear approvals key still protects', () => {
  expect(approved('approvals:\n', null)).toBe(true);
  expect(approved('approvals: &a [x\n', null)).toBe(true);
});

test('an edit through a symlinked directory is checked at its real destination', () => {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);
  mkdirSync(join(root, 'notes'));
  symlinkSync(join(root, DIR), join(root, 'notes', 'change'));
  symlinkSync(join(root, 'ivk'), join(root, 'oi'));
  const tool = (tool_name: string, path: string) =>
    check({ tool_name, tool_input: { file_path: join(root, path) } }, root);
  expect(tool('Edit', 'notes/change/intents/cap/intent.md')).toMatch(/Rule 2/);
  expect(tool('Write', 'notes/change/intents/new/delta.md')).toMatch(/Rule 2/);
  expect(tool('Write', 'oi/intents/new/intent.md')).toMatch(/Rule 4/);
  expect(tool('Edit', 'oi/ledger.jsonl')).toMatch(/Rule 4/);
  expect(tool('Edit', 'notes/change/progress.md')).toBeNull();
  // A symlinked file, too.
  symlinkSync(join(root, 'ivk', 'ledger.jsonl'), join(root, 'ledger-link'));
  expect(tool('Write', 'ledger-link')).toMatch(/Rule 4/);
});

test('the hook blocks with exit code 2 and the rule on stderr, and lets other calls through', () => {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);

  const approve = hook(root, 'Bash', { command: 'node bin/openintend.js approve demo fidelity' });
  expect(approve.exitCode).toBe(2);
  expect(approve.stderr).toMatch(/Rule 1/);

  const ledger = hook(root, 'Write', { file_path: join(root, 'ivk/ledger.jsonl'), content: '' });
  expect(ledger.exitCode).toBe(2);
  expect(ledger.stderr).toMatch(/Rule 4/);

  const intent = hook(root, 'Edit', { file_path: join(root, DIR, 'intents/cap/intent.md') });
  expect(intent.exitCode).toBe(2);
  expect(intent.stderr).toMatch(/Rule 2/);

  expect(hook(root, 'Bash', { command: 'node bin/openintend.js archive demo' }).exitCode).toBe(0);
  expect(hook(root, 'Edit', { file_path: join(root, DIR, 'progress.md') }).exitCode).toBe(0);
  expect(hook(root, 'Read', { file_path: join(root, DIR, 'intents/cap/intent.md') }).exitCode).toBe(0);
});

test('a hook input it cannot read is refused: the hook fails closed', () => {
  const r = spawnSync('node', [HOOK], { input: 'not json', encoding: 'utf8' });
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(/could not read its input/);
});

test('openintend new and archive, run as commands, still write the protected paths', () => {
  const root = project();
  expect(cli(root, ['new', ID]).exitCode).toBe(0);
  expect(hook(root, 'Bash', { command: `node bin/openintend.js new ${ID}` }).exitCode).toBe(0);
  expect(hook(root, 'Bash', { command: `node bin/openintend.js archive ${ID}` }).exitCode).toBe(0);
});

test('.claude/settings.json runs the hook before shell commands and file edits', () => {
  const settings = JSON.parse(readFileSync(join(import.meta.dirname, '..', '.claude', 'settings.json'), 'utf8'));
  const entries: { matcher: string; hooks: { type: string; command: string }[] }[] = settings.hooks.PreToolUse;
  const wired = entries.filter((e) => e.hooks.some((h) => h.command.includes('scripts/claude-hook.mjs')));
  const matched = wired.flatMap((e) => e.matcher.split('|'));
  for (const tool of ['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']) expect(matched).toContain(tool);
});

// Owner-only commands of the intent-driven workflow: `accept` (old name `review`) and `verdict`.

/** Every route the hook covers, for one call under the name `ivk` or, as a file, `bin/openintend.js`. */
const someRoutes = (call: string) => [
  `ivk ${call}`,
  `node bin/openintend.js ${call}`,
  `npx ivk ${call}`,
  `npx --yes ivk ${call}`,
  `cd repo && node ./bin/openintend.js ${call}`,
  `yes | node bin/openintend.js ${call}`,
  `FOO=1 node bin/openintend.js ${call}`,
  `node dist/cli.js ${call}`,
  `(cd x; ivk ${call})`,
  `bash -c "node bin/openintend.js ${call}"`,
  `sudo bash -c "ivk ${call}"`,
  `env FOO=1 bash -lc "ivk ${call}"`,
  `bash <<'EOF'\nnode bin/openintend.js ${call}\nEOF`,
  `cat <<'EOF'\ntext\nEOF\nivk ${call}`,
  `if true; then node bin/openintend.js ${call}; fi`,
  `if ivk ${call}; then echo ok; fi`,
  `if false; then echo; else sh -c "ivk ${call}"; fi`,
  `while true; do ivk ${call}; done`,
  `! ivk ${call}`,
  `{ ivk ${call}; }`,
  `if true; then bash <<'EOF'\nivk ${call}\nEOF\nfi`,
];

/** The same routes under every name of the CLI: the alias `openintend`, and `bin/ivk.js`. */
const routes = (call: string) => [
  ...new Set(someRoutes(call).flatMap((r) => [r, r.replaceAll('ivk ', 'openintend '), r.replaceAll('bin/openintend.js', 'bin/ivk.js')])),
];

test.each(routes('accept demo'))('a shell command that records an acceptance is refused: %s', (command) => {
  const refusal = bash(command);
  expect(refusal).toMatch(/Rule 1/);
  expect(refusal).toMatch(/ivk accept/);
  expect(refusal).toMatch(/[Ss]top/);
});

test.each(routes('review demo'))('the old name of accept is refused as before: %s', (command) => {
  const refusal = bash(command);
  expect(refusal).toMatch(/Rule 1/);
  expect(refusal).toMatch(/ivk review/);
  expect(refusal).toMatch(/[Ss]top/);
});

test.each([...routes('verdict demo met'), 'node bin/openintend.js verdict demo partly'])(
  'a shell command that records a verdict is refused: %s',
  (command) => {
    const refusal = bash(command);
    expect(refusal).toMatch(/Rule 1/);
    expect(refusal).toMatch(/ivk verdict/);
    expect(refusal).toMatch(/[Ss]top/);
  },
);

test.each([
  'node bin/openintend.js verify demo',
  'npx ivk verify demo --json',
  'node bin/openintend.js ledger',
  'node bin/openintend.js ledger demo',
  'node bin/openintend.js gate demo intent',
  'node bin/openintend.js show demo',
  'grep -n "ivk review" README.md',
  'grep -n "ivk accept" README.md',
  'git commit -m "docs: the owner runs ivk accept demo"',
  'git commit -m "docs: the owner runs ivk verdict demo met"',
  "gh pr create --body-file - <<'EOF'\nOwner runs:\nnode bin/openintend.js review demo\nEOF\necho done",
  'npx vitest run tests/commands/verdict.test.ts',
])('an ordinary shell command passes: %s', (command) => {
  expect(bash(command)).toBeNull();
});

test('a flow 2 change with an approval protects change.yaml and intents/ only', () => {
  const root = project(flow2Files(ID));
  const edit = (path: string, tool_name = 'Write') =>
    check({ tool_name, tool_input: { file_path: join(root, path) } }, root);
  expect(edit(`${DIR}/intents/cap/intent.md`)).toBeNull();

  approveIntentAs(root, ID);
  for (const file of ['change.yaml', 'intents/cap/intent.md', 'intents/new/delta.md']) {
    expect(edit(`${DIR}/${file}`), file).toMatch(/Rule 2/);
  }
  for (const file of ['specs/cap/spec.md', 'specs/new/delta.md', 'design.md', 'tasks.md', 'progress.md']) {
    expect(edit(`${DIR}/${file}`, 'Edit'), file).toBeNull();
  }
});

test('the hook blocks accept, review and verdict and lets verify through, run as Claude Code runs it', () => {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);
  for (const command of ['node bin/openintend.js accept demo', 'node bin/openintend.js review demo', 'node bin/openintend.js verdict demo met']) {
    const r = hook(root, 'Bash', { command });
    expect(r.exitCode, command).toBe(2);
    expect(r.stderr).toMatch(/Rule 1/);
  }
  expect(hook(root, 'Bash', { command: 'node bin/openintend.js verify demo' }).exitCode).toBe(0);
  expect(hook(root, 'Edit', { file_path: join(root, DIR, 'specs/cap/spec.md') }).exitCode).toBe(0);
  expect(hook(root, 'Edit', { file_path: join(root, DIR, 'intents/cap/intent.md') }).exitCode).toBe(2);
});

test('loop.yaml is not edited by hand', () => {
  const root = project({ ...flow2Files(ID), ...flow2Files('fresh') });
  approveIntentAs(root, ID);
  // With an approval and without one: the loop record is the CLI's from the first event.
  for (const id of [ID, 'fresh', 'not-there-yet']) {
    const file_path = join(root, 'ivk/changes', id, 'loop.yaml');
    for (const tool_name of ['Edit', 'Write', 'MultiEdit']) {
      const refusal = check({ tool_name, tool_input: { file_path } }, root);
      expect(refusal, `${tool_name} ${id}`).toContain('Rule 4');
      expect(refusal).toContain(`ivk/changes/${id}/loop.yaml`);
      expect(refusal).toContain('ivk loop');
    }
  }
  // A relative path is the same file.
  expect(check({ tool_name: 'Write', tool_input: { file_path: `${DIR}/loop.yaml` } }, root)).toContain('Rule 4');
  // Other files of the change that the agent writes stay writable.
  for (const name of ['specs/cap/spec.md', 'design.md', 'progress.md', 'notes/loop.yaml.md']) {
    expect(check({ tool_name: 'Write', tool_input: { file_path: join(root, DIR, name) } }, root)).toBeNull();
  }
  const r = hook(root, 'Write', { file_path: join(root, DIR, 'loop.yaml'), content: 'events: []\n' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('Rule 4');
});

test('refused.yaml is not edited by hand', () => {
  const root = project({ ...flow2Files(ID), ...flow2Files('fresh'), [`${DIR}/refused.yaml`]: 'queued_at: "abc"\n' });
  approveIntentAs(root, ID);
  // With a record and without one, with an approval and without one, and a change folder not there yet.
  for (const id of [ID, 'fresh', 'not-there-yet']) {
    for (const name of ['refused.yaml', 'Refused.yaml', 'REFUSED.YAML']) {
      const file_path = join(root, 'ivk/changes', id, name);
      for (const tool_name of ['Edit', 'Write', 'MultiEdit']) {
        const refusal = check({ tool_name, tool_input: { file_path } }, root);
        expect(refusal, `${tool_name} ${id} ${name}`).toContain('Rule 4');
        expect(refusal).toContain(`ivk/changes/${id}/${name}`);
        expect(refusal).toContain('archive job');
      }
    }
  }
  // A relative path is the same file.
  expect(check({ tool_name: 'Write', tool_input: { file_path: `${DIR}/refused.yaml` } }, root)).toContain('Rule 4');
  // Other files of the change that the agent writes stay writable.
  for (const name of ['design.md', 'notes/refused.yaml.md', 'specs/refused.yaml']) {
    expect(check({ tool_name: 'Write', tool_input: { file_path: join(root, DIR, name) } }, root)).toBeNull();
  }
  // The agent's own commands that move the record with its change folder still run.
  for (const command of [`ivk archive ${ID}`, `ivk archive ${ID} --undo`, `ivk archive ${ID} --queue`]) {
    expect(check({ tool_name: 'Bash', tool_input: { command } }, root), command).toBeNull();
  }
  const r = hook(root, 'Write', { file_path: join(root, DIR, 'refused.yaml'), content: 'reason: ""\n' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('Rule 4');
});

test('the loop and block commands are allowed', () => {
  for (const command of [
    'ivk loop demo',
    'node bin/openintend.js loop demo --json',
    'npx ivk loop demo',
    'ivk block demo --reason "A and B conflict" --item "Read only"',
    'node bin/openintend.js block demo --lift',
    'node bin/openintend.js verify demo && node bin/openintend.js loop demo',
    'if ! node bin/openintend.js loop demo; then echo continue; fi',
  ]) {
    expect(bash(command), command).toBeNull();
  }
  // A reason that quotes an owner command is text, not a command.
  expect(bash('ivk block demo --reason "the owner must run ivk approve demo"')).toBeNull();
  // The owner's commands are still refused next to them.
  expect(bash('ivk loop demo; ivk approve demo')).toContain('Rule 1');
  const root = project(flow2Files(ID));
  expect(hook(root, 'Bash', { command: 'node bin/openintend.js loop demo' }).exitCode).toBe(0);
  expect(hook(root, 'Bash', { command: 'node bin/openintend.js block demo --reason stuck' }).exitCode).toBe(0);
});

// lighter-owner-steps: approve --all is an approval, and the owner-step label is the owner's.

test('approve --all is refused', () => {
  for (const command of ['ivk approve --all', 'node bin/openintend.js approve --all', 'npx ivk approve --all --no-pr']) {
    expect(bash(command), command).toMatch(/Rule 1/);
  }
  const root = project(flow2Files(ID));
  const r = hook(root, 'Bash', { command: 'node bin/openintend.js approve --all' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/Rule 1/);
});

test('adding the owner-step label is refused', () => {
  for (const command of [
    'gh pr create --label owner-step',
    'gh pr create --title x --body y --label owner-step',
    'gh pr create --label=owner-step',
    'gh pr create -l owner-step',
    'gh pr create --label docs,owner-step',
    'gh pr edit 12 --add-label owner-step',
    'gh pr edit 12 --add-label=owner-step',
    'gh issue edit 3 --add-label "owner-step"',
    'gh api repos/o/r/issues/12/labels -f labels[]=owner-step',
    'cd repo && gh pr edit 12 --add-label owner-step',
    'bash -c "gh pr edit 12 --add-label owner-step"',
  ]) {
    expect(bash(command), command).toMatch(/Rule 1.*owner-step/);
  }
  for (const command of [
    'gh pr create --title x --body "the owner adds the label owner-step"',
    'gh pr create --label docs',
    'gh pr list --label owner-step --state open',
    'gh pr edit 12 --remove-label owner-step',
    'echo --label owner-step',
  ]) {
    expect(bash(command), command).toBeNull();
  }
  const root = project();
  const r = hook(root, 'Bash', { command: 'gh pr edit 12 --add-label owner-step' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/Rule 1/);
});
