import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error plain JavaScript, run by Claude Code without a build
import { check } from '../scripts/claude-hook.mjs';
import { approveAs, cli } from './helpers/cli.js';
import { changeFiles, project } from './helpers/project.js';

const HOOK = join(import.meta.dirname, '..', 'scripts', 'claude-hook.mjs');
const ID = 'demo';
const DIR = `openintend/changes/${ID}`;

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
  'openintend approve demo intent',
  'node bin/openintend.js approve demo design',
  'npx openintend approve demo',
  'npx --yes openintend approve demo tasks',
  'cd repo && node ./bin/openintend.js approve demo',
  'yes | node bin/openintend.js approve demo',
  'FOO=1 node bin/openintend.js approve demo',
  'node /abs/path/bin/openintend.js --cwd x approve demo',
  'node dist/cli.js approve demo',
  'bash -c "node bin/openintend.js approve demo"',
  '(cd x; openintend approve demo)',
  "bash <<'EOF'\nnode bin/openintend.js approve demo\nEOF",
  "cat <<'EOF'\ntext\nEOF\nopenintend approve demo",
  'if true; then node bin/openintend.js approve demo; fi',
  'if [ -f x ]; then echo; else openintend approve demo; fi',
  'if openintend approve demo; then echo ok; fi',
  'while true; do openintend approve demo; done',
  '! openintend approve demo',
  '{ openintend approve demo; }',
])('a shell command that records an approval is refused: %s', (command) => {
  const refusal = bash(command);
  expect(refusal).toMatch(/Rule 1/);
  expect(refusal).toMatch(/[Ss]top/);
});

test.each([
  'openintend fidelity demo --review',
  'node bin/openintend.js fidelity --review demo',
  'node bin/openintend.js fidelity demo --review=accept',
])('a shell command that records a review is refused: %s', (command) => {
  expect(bash(command)).toMatch(/Rule 1/);
});

test.each([
  'node bin/openintend.js archive demo',
  'node bin/openintend.js new demo',
  'openintend fidelity demo',
  'node bin/openintend.js gate demo tasks',
  'grep -n "openintend approve" README.md',
  'git commit -m "docs: when to run openintend approve; and fidelity --review"',
  'npx vitest run tests/commands/approve.test.ts',
  'echo openintend approve',
  'node bin/openintend.js status && echo approve',
  "gh pr create --body-file - <<'EOF'\nOwner runs:\nnode bin/openintend.js approve demo fidelity\nEOF\necho done",
  'cat > notes.md <<-END\n\topenintend fidelity demo --review\n\tEND',
  'if [ -f dist/cli.js ]; then node bin/openintend.js gate demo tasks; else echo "build first"; fi',
  'for f in a b; do echo "$f"; done',
])('an ordinary shell command passes: %s', (command) => {
  expect(bash(command)).toBeNull();
});

test.each([
  'openintend/ledger.jsonl',
  'openintend/intents/cap/intent.md',
  'openintend/changes/archive/2026-11-21-x/design.md',
])('an edit to %s is refused', (path) => {
  const refusal = check({ tool_name: 'Edit', tool_input: { file_path: `/repo/${path}` } }, '/repo');
  expect(refusal).toMatch(/Rule 4/);
  expect(refusal).toMatch(/[Ss]top/);
});

test('approved files of a change with an approval are protected; others are not', () => {
  const root = project(changeFiles(ID));
  const edit = (path: string, tool_name = 'Write') =>
    check({ tool_name, tool_input: { file_path: join(root, path) } }, root);
  // No approval yet: the change is still being written.
  expect(edit(`${DIR}/design.md`)).toBeNull();
  expect(edit(`${DIR}/change.yaml`)).toBeNull();

  approveAs(root, ID, ['intent']);
  for (const file of ['change.yaml', 'design.md', 'tasks.md', 'intents/cap/intent.md', 'intents/new/delta.md']) {
    expect(edit(`${DIR}/${file}`), file).toMatch(/Rule 2/);
  }
  expect(edit(`${DIR}/design.md`, 'MultiEdit')).toMatch(/Rule 2/);
  expect(edit(`${DIR}/progress.md`)).toBeNull();
  expect(edit(`${DIR}/fidelity.md`)).toBeNull();
  expect(edit('src/x.ts')).toBeNull();
  // A relative path counts from the project folder.
  expect(check({ tool_name: 'Edit', tool_input: { file_path: `${DIR}/tasks.md` } }, root)).toMatch(/Rule 2/);
});

test('the hook blocks with exit code 2 and the rule on stderr, and lets other calls through', () => {
  const root = project(changeFiles(ID));
  approveAs(root, ID, ['intent', 'design', 'tasks']);

  const approve = hook(root, 'Bash', { command: 'node bin/openintend.js approve demo fidelity' });
  expect(approve.exitCode).toBe(2);
  expect(approve.stderr).toMatch(/Rule 1/);

  const ledger = hook(root, 'Write', { file_path: join(root, 'openintend/ledger.jsonl'), content: '' });
  expect(ledger.exitCode).toBe(2);
  expect(ledger.stderr).toMatch(/Rule 4/);

  const design = hook(root, 'Edit', { file_path: join(root, DIR, 'design.md') });
  expect(design.exitCode).toBe(2);
  expect(design.stderr).toMatch(/Rule 2/);

  expect(hook(root, 'Bash', { command: 'node bin/openintend.js archive demo' }).exitCode).toBe(0);
  expect(hook(root, 'Edit', { file_path: join(root, DIR, 'progress.md') }).exitCode).toBe(0);
  expect(hook(root, 'Read', { file_path: join(root, DIR, 'design.md') }).exitCode).toBe(0);
});

test('a hook input it cannot read lets the call through', () => {
  const r = spawnSync('node', [HOOK], { input: 'not json', encoding: 'utf8' });
  expect(r.status).toBe(0);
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
