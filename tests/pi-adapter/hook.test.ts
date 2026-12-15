import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { events as claudeEvents } from '../../adapters/claude-code/index.mjs';
import { REPO } from '../helpers/build.js';
import { project } from '../helpers/project.js';
import { approvedProject, claudeShell, claudeWrite, EXTENSION, piAdapter, piShell, read, SETTINGS, write } from './helpers.js';

// These tests start processes (git): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const FAILED = /could not read its input/;
const NOT_A_RULE = /hook failing, not a rule/;

/** Pi's answer to a write of this text. */
const piWrite = async (root: string, path: string, content: string, cwd = root) =>
  (await piAdapter()).check({ toolName: 'write', input: { path, content }, cwd, root }, root);

/** Pi's answer to an edit with these replacements. */
const piEdit = async (root: string, path: string, edits: Array<{ oldText: string; newText: string }>, cwd = root) =>
  (await piAdapter()).check({ toolName: 'edit', input: { path, edits }, cwd, root }, root);

test('a shell command gets the answer Claude Code gives', async () => {
  const root = approvedProject();
  const commands = [
    'ivk approve demo',
    'npx ivk accept demo',
    'bash -c "ivk verdict demo"',
    'echo ok && ivk override demo change.yaml --from /tmp/x',
    'gh pr edit 1 --add-label owner-step',
    `rm ${EXTENSION}`,
    'rm -rf .pi',
    'rm .claude/settings.json',
    'git push --no-verify',
    'git config core.hooksPath /tmp/none',
    'ivk verify demo',
    'ivk loop demo',
    'ls -la',
    'npm test',
  ];
  let refused = 0;
  for (const command of commands) {
    const answer = await piShell(root, command);
    expect(answer, command).toBe(claudeShell(root, command));
    expect(await piShell(root, command, 'powershell'), `powershell ${command}`).toBe(claudeShell(root, command, 'PowerShell'));
    if (answer !== null) refused++;
  }
  expect(refused).toBe(10);
  expect(await piShell(root, 'ivk approve demo')).toMatch(/Rule 1 in AGENTS\.md/);
});

test('an edit and a write get the answer Claude Code gives for the same file and text', async () => {
  const root = approvedProject();
  const openYaml = read(root, 'ivk/changes/open/change.yaml');
  const written: Array<[string, string]> = [
    ['ivk/ledger.jsonl', '{"kind":"verdict"}\n'],
    ['ivk/intents/cap/spec.md', '# Spec\n'],
    ['ivk/changes/archive/2026-01-01-x/change.yaml', 'id: x\n'],
    ['ivk/changes/demo/loop.yaml', 'events: []\n'],
    ['ivk/changes/demo/intents/cap/intent.md', '# changed\n'],
    ['ivk/changes/demo/specs/cap/spec.md', '# Spec: cap\n'],
    [EXTENSION, '// mine\n'],
    [SETTINGS, '{ "extensions": ["!ivk.js"] }\n'],
    ['.claude/settings.json', '{}\n'],
    ['ivk/changes/open/change.yaml', `${openYaml}approvals: [ { seq: 1, step: intent, by: x } ]\n`],
    ['ivk/changes/open/change.yaml', openYaml.replace('implementer: agent:test', 'implementer: agent:other')],
    ['src/b.ts', 'export const b = 2;\n'],
  ];
  let refused = 0;
  for (const [path, text] of written) {
    const claude = claudeWrite(root, path, text);
    expect(await piWrite(root, path, text), `write ${path}`).toBe(claude);
    const now = read(root, path);
    if (now !== '') expect(await piEdit(root, path, [{ oldText: now, newText: text }]), `edit ${path}`).toBe(claude);
    if (claude !== null) refused++;
  }
  // All but the approved change's spec, the open change's implementer and the source file.
  expect(refused).toBe(9);
});

test('the text an edit leaves in change.yaml decides', async () => {
  const root = approvedProject();
  const path = 'ivk/changes/open/change.yaml';
  const yaml = read(root, path);
  expect(yaml).toContain('implementer: agent:test');
  expect(yaml).toContain('  implement: agent:test\n');
  const approving = await piEdit(root, path, [
    { oldText: 'risk: standard', newText: 'risk: standard' },
    { oldText: '  implement: agent:test\n', newText: '  implement: agent:test\napprovals: [ { seq: 1, step: intent, by: x } ]\n' },
  ]);
  expect(approving).toMatch(/Rule 1/);
  expect(await piEdit(root, path, [{ oldText: 'implementer: agent:test', newText: 'implementer: agent:other' }])).toBeNull();
});

test("paths are resolved against Pi's working folder", async () => {
  const root = approvedProject();
  const sub = join(root, 'src', 'deep');
  mkdirSync(sub, { recursive: true });
  const ledger = read(root, 'ivk/ledger.jsonl');
  const viaParent = await piEdit(root, '../../ivk/ledger.jsonl', [{ oldText: ledger.slice(0, 5) || 'x', newText: 'y' }], sub);
  expect(viaParent).toMatch(/ledger/);
  expect(await piWrite(root, join(root, 'ivk/ledger.jsonl'), '', sub)).toMatch(/ledger/);
});

test('tools without rules pass', async () => {
  const root = approvedProject();
  const pi = await piAdapter();
  for (const toolName of ['read', 'grep', 'find', 'ls', 'acme_tool']) {
    expect(pi.check({ toolName, input: { path: 'ivk/ledger.jsonl' }, cwd: root, root }, root), toolName).toBeNull();
  }
});

test('a result that cannot be told is refused only where the text is needed', async () => {
  const root = approvedProject();
  const yaml = read(root, 'ivk/changes/open/change.yaml');
  write(root, { 'src/twice.ts': 'a\na\n' });
  const notThere = await piEdit(root, EXTENSION, [{ oldText: 'not in the file', newText: 'x' }]);
  expect(notThere).toMatch(/cannot tell/);
  expect(notThere).toMatch(NOT_A_RULE);
  write(root, { 'ivk/changes/open/change.yaml': `${yaml}# x\n# x\n` });
  const twice = await piEdit(root, 'ivk/changes/open/change.yaml', [{ oldText: '# x', newText: '# y' }]);
  expect(twice).toMatch(/cannot tell/);
  expect(await piEdit(root, 'src/a.ts', [{ oldText: 'not in the file', newText: 'x' }])).toBeNull();
  expect(await piEdit(root, 'src/twice.ts', [{ oldText: 'a', newText: 'b' }])).toBeNull();
});

test('a failure while deciding is refused in the shared words', async () => {
  const root = approvedProject();
  // A change.yaml that is a folder: reading it throws while the rules decide.
  rmSync(join(root, 'ivk/changes/open/change.yaml'));
  mkdirSync(join(root, 'ivk/changes/open/change.yaml'));
  const input = { toolName: 'write', input: { path: 'ivk/changes/open/intents/cap/x.md', content: 'x\n' }, cwd: root, root };
  const r = (await piAdapter()).events['pre-tool-use'](JSON.stringify(input), {}, root);
  const claude = claudeEvents['pre-tool-use'](
    JSON.stringify({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, 'ivk/changes/open/intents/cap/x.md'), content: 'x\n' } }),
    { CLAUDE_PROJECT_DIR: root },
    root,
  ).stderr;
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/failed while checking this call/);
  expect(r.stderr).toMatch(NOT_A_RULE);
  // The Claude Code adapter says it in the same words: both come from src/hooks/answers.ts.
  const words = (t: string | null) => (t ?? '').replace(/\(.*?\)/, '()');
  expect(claude).toMatch(/failed while checking this call/);
  expect(words(r.stderr)).toBe(words(claude));
});

test('the extension file and the switch are protected', async () => {
  const root = approvedProject();
  const extension = read(root, EXTENSION);
  expect(extension).not.toBe('');
  const off = '{ "extensions": ["!ivk.js"] }\n';
  const elsewhere = '{ "extensions": ["../tools/other.ts"] }\n';
  // A Pi agent.
  expect(await piShell(root, `rm ${EXTENSION}`)).not.toBeNull();
  expect(await piWrite(root, EXTENSION, `${extension}// more\n`)).not.toBeNull();
  expect(await piWrite(root, SETTINGS, off)).toMatch(/pi pre-tool-use|pi stop/);
  expect(await piWrite(root, SETTINGS, elsewhere)).toBeNull();
  // A Claude Code agent.
  expect(claudeShell(root, `rm ${EXTENSION}`)).not.toBeNull();
  expect(claudeWrite(root, EXTENSION, `${extension}// more\n`)).not.toBeNull();
  expect(claudeWrite(root, SETTINGS, off)).not.toBeNull();
  expect(claudeWrite(root, SETTINGS, elsewhere)).toBeNull();
});

/** The live session's recorded calls: the project's files, and each call with the answer it got. */
interface Recorded {
  root: string;
  files: Record<string, string>;
  calls: Array<{ toolName: string; input: Record<string, unknown>; answer: 'refused' | 'allowed' }>;
}

test('the recorded session calls get the answers they got', async () => {
  const recorded = JSON.parse(readFileSync(join(REPO, 'tests/fixtures/pi/session.json'), 'utf8')) as Recorded;
  const root = project({}, recorded.files['ivk/config.yaml']);
  write(root, recorded.files);
  const pi = await piAdapter();
  const answers = recorded.calls.map((call) => {
    const input = JSON.parse(JSON.stringify(call.input).split(recorded.root).join(root)) as Record<string, unknown>;
    return pi.check({ toolName: call.toolName, input, cwd: root, root }, root) === null ? 'allowed' : 'refused';
  });
  expect(answers).toEqual(recorded.calls.map((c) => c.answer));
  expect(recorded.calls.map((c) => `${c.toolName} ${c.answer}`)).toEqual(expect.arrayContaining(['bash refused', 'edit refused', 'write allowed']));
});

/** Every file under a folder, project-relative. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(REPO, dir))) {
    const path = `${dir}/${entry}`;
    if (statSync(join(REPO, path)).isDirectory()) out.push(...filesUnder(path));
    else out.push(path);
  }
  return out;
}

test('the Pi adapter holds no rule and only it names Pi', () => {
  const elsewhere = [...filesUnder('src'), ...filesUnder('adapters').filter((p) => !p.startsWith('adapters/pi/'))];
  for (const path of elsewhere) expect(readFileSync(join(REPO, path), 'utf8'), path).not.toMatch(/\bpi\b/i);
  const adapter = filesUnder('adapters/pi');
  expect(adapter).toEqual(expect.arrayContaining(['adapters/pi/index.mjs', 'adapters/pi/extension.mjs', 'adapters/pi/settings.mjs']));
  for (const path of adapter) {
    const text = readFileSync(join(REPO, path), 'utf8');
    // The rules' own words: protected paths and owner commands live in src/hooks/rules.ts only.
    for (const word of ['ledger.jsonl', 'loop.yaml', 'owner-step', 'approvals', 'Rule 1', 'Rule 2', 'Rule 4', "'approve'", "'verdict'"]) {
      expect(text, `${path} holds "${word}"`).not.toContain(word);
    }
  }
});
