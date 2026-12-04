import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterAll, afterEach, beforeEach, expect, test } from 'vitest';
import { claudeCodeAdapter, MIN_VERSION } from '../../evals/src/adapters/claude-code.js';
import type { Ceilings, Workspace } from '../../evals/src/types.js';

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-cc-test-'));
  temp.push(dir);
  return dir;
}

const KEY = 'sk-test-SECRET-VALUE-0123456789';
const savedKey = process.env.ANTHROPIC_API_KEY;
beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = KEY;
});
afterEach(() => {
  if (savedKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = savedKey;
});

type Mode = 'ok' | 'sleep' | 'fail' | 'maxturns' | 'edit';
interface Standin { script: string; record: string; hook: string; hookRecord: string }

/** A Node script that stands in for `claude`: records what it was given, then behaves as `mode` says. */
function standin(mode: Mode, version = MIN_VERSION): Standin {
  const dir = tempDir();
  const record = join(dir, 'record.json');
  const hookRecord = join(dir, 'hook.json');
  const hook = join(dir, 'hook.mjs');
  writeFileSync(
    hook,
    `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(hookRecord)}, JSON.stringify({ arm: process.env.OI_EVAL_ARM, change: process.env.OI_EVAL_CHANGE, test: process.env.OI_EVAL_TEST, cwd: process.cwd() }));\n`,
  );
  const script = join(dir, 'claude.js');
  writeFileSync(
    script,
    `const fs = require('node:fs');
const args = process.argv.slice(2);
if (args[0] === '--version') { console.log(${JSON.stringify(`${version} (Claude Code)`)}); process.exit(0); }
let stdin = '';
process.stdin.on('data', (d) => (stdin += d));
process.stdin.on('end', () => {
  const at = args.indexOf('--settings');
  const settingsFile = at >= 0 ? args[at + 1] : null;
  fs.writeFileSync(${JSON.stringify(record)}, JSON.stringify({
    args, stdin, cwd: process.cwd(), env: process.env,
    settings: settingsFile && fs.existsSync(settingsFile) ? fs.readFileSync(settingsFile, 'utf8') : null,
    settingsFile,
  }));
  const mode = ${JSON.stringify(mode)};
  const line = (o) => console.log(JSON.stringify(o));
  line({ type: 'system', subtype: 'init', model: 'm', apiKeySource: 'ANTHROPIC_API_KEY' });
  if (mode === 'sleep') { setInterval(() => {}, 1000); return; }
  if (mode === 'fail') { console.error('boom: ' + process.env.ANTHROPIC_API_KEY); process.exit(3); }
  if (mode === 'edit') fs.writeFileSync('made.txt', 'x');
  line({ type: 'assistant', message: { content: [
    { type: 'text', text: 'working' },
    { type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'npm test' } },
    { type: 'tool_use', id: 't2', name: 'Edit', input: { file_path: 'a.js', old_string: 'a', new_string: 'b' } },
    { type: 'tool_use', id: 't3', name: 'Write', input: { file_path: 'b.js', content: 'c' } },
    { type: 'tool_use', id: 't4', name: 'Read', input: { file_path: 'b.js' } },
  ] } });
  const max = mode === 'maxturns';
  line({
    type: 'result', subtype: max ? 'error_max_turns' : 'success', is_error: false, num_turns: max ? 3 : 2,
    result: max ? '' : 'All done.', total_cost_usd: 0.25, duration_ms: 1234,
    usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 30, cache_read_input_tokens: 40 },
  });
  process.exit(max ? 1 : 0);
});
`,
  );
  return { script, record, hook, hookRecord };
}

function workspace(): Workspace {
  const root = tempDir();
  const git = (...args: string[]) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd: root, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  writeFileSync(join(root, 'a.js'), 'a');
  git('add', '-A');
  git('commit', '-q', '-m', 'first');
  const env: Record<string, string> = { PATH: [join(root, 'shim-folder'), process.env.PATH ?? ''].join(delimiter) };
  for (const name of ['SystemRoot', 'ComSpec', 'PATHEXT', 'TEMP', 'TMP', 'HOME', 'USERPROFILE']) {
    const value = process.env[name];
    if (value !== undefined) env[name] = value;
  }
  return { root, arm: 'openintend', changeId: 'eval-x', testCommand: '', prompt: 'Do the thing.\n', env, approved: null };
}

const CEILINGS: Ceilings = { turns: 7, minutes: 5, tokens: null };
const stop = () => ({ allow: true, reason: null, message: '' }) as const;
const recorded = (s: Standin) => JSON.parse(readFileSync(s.record, 'utf8'));
const adapterFor = (s: Standin) => claudeCodeAdapter({ executable: s.script, stopHook: s.hook });
const status = (root: string) => spawnSync('git', ['status', '--porcelain', '--ignored'], { cwd: root, encoding: 'utf8' }).stdout;

test('starts the harness in the workspace with the prompt, the model and the turn limit', async () => {
  const s = standin('ok');
  const ws = workspace();
  await adapterFor(s).run(ws, stop, CEILINGS, 'the-model');
  const r = recorded(s);
  expect(r.cwd).toBe(ws.root);
  expect(r.stdin).toBe(ws.prompt);
  expect(r.args).toContain('-p');
  expect(r.args[r.args.indexOf('--model') + 1]).toBe('the-model');
  expect(r.args[r.args.indexOf('--max-turns') + 1]).toBe('7');
  expect(r.args[r.args.indexOf('--output-format') + 1]).toBe('stream-json');
  expect(r.args).toContain('--verbose');
  expect(r.args[r.args.indexOf('--permission-mode') + 1]).toBe('acceptEdits');
  expect(r.args).not.toContain('--dangerously-skip-permissions');
});

test('the workspace gets a Stop hook that runs the stop hook with the arm, the change and the test command', async () => {
  const s = standin('ok');
  const ws = workspace();
  await adapterFor({ ...s }).run({ ...ws, arm: 'harness', changeId: null }, stop, CEILINGS, 'm');
  const settings = JSON.parse(recorded(s).settings);
  const hook = settings.hooks.Stop[0].hooks[0];
  expect(hook.type).toBe('command');
  // exec form: no shell, so it behaves the same on Windows and Linux
  expect(hook.command).toBe(process.execPath);
  expect(JSON.stringify(hook.args)).toContain('OI_EVAL_ARM');
  expect(JSON.stringify(hook.args)).toContain('harness');
  // run it as the harness would, from the workspace: the stop hook sees the three values
  const ran = spawnSync(hook.command, hook.args, { cwd: ws.root, encoding: 'utf8', env: { ...ws.env } });
  expect(ran.status).toBe(0);
  expect(JSON.parse(readFileSync(s.hookRecord, 'utf8'))).toMatchObject({ arm: 'harness', change: '', test: '' });
});

test('the hook settings carry the change and the test command and survive quotes and spaces', async () => {
  const s = standin('ok');
  const ws = workspace();
  const testCommand = `node --test "my dir" 'x' $HOME %PATH%`;
  await adapterFor(s).run({ ...ws, testCommand }, stop, CEILINGS, 'm');
  const hook = JSON.parse(recorded(s).settings).hooks.Stop[0].hooks[0];
  const ran = spawnSync(hook.command, hook.args, { cwd: ws.root, encoding: 'utf8', env: { ...ws.env } });
  expect(ran.status).toBe(0);
  expect(JSON.parse(readFileSync(s.hookRecord, 'utf8'))).toMatchObject({ arm: 'openintend', change: 'eval-x', test: testCommand });
});

test('the hook settings are not part of the scored diff', async () => {
  for (const mode of ['ok', 'fail', 'sleep'] as const) {
    const s = standin(mode);
    const ws = workspace();
    const minutes = mode === 'sleep' ? 0.05 : 5;
    await adapterFor(s).run(ws, stop, { ...CEILINGS, minutes }, 'm');
    const r = recorded(s);
    expect(r.settings, mode).not.toBeNull(); // it existed while the harness ran
    expect(existsSync(r.settingsFile), mode).toBe(false);
    expect(status(ws.root), mode).toBe('');
  }
}, 60_000);

test('files the agent makes stay in the workspace', async () => {
  const s = standin('edit');
  const ws = workspace();
  await adapterFor(s).run(ws, stop, CEILINGS, 'm');
  expect(readdirSync(ws.root)).toContain('made.txt');
  expect(status(ws.root)).toBe('?? made.txt\n');
});

test('the run is isolated from user-level settings', async () => {
  const s = standin('ok');
  const ws = workspace();
  const adapter = adapterFor(s);
  await adapter.run(ws, stop, CEILINGS, 'm');
  const r = recorded(s);
  expect(r.args[r.args.indexOf('--setting-sources') + 1]).toBe('project');
  expect(r.args).toContain('--strict-mcp-config');
  expect(r.args).toContain('--disable-slash-commands');
  expect(r.args).toContain('--no-session-persistence');
  expect(r.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY).toBe('1');
  // a fresh, empty configuration folder and home, not the user's
  expect(r.env.CLAUDE_CONFIG_DIR).toBeTruthy();
  expect(r.env.CLAUDE_CONFIG_DIR).not.toBe(join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.claude'));
  expect(r.env.HOME).not.toBe(process.env.HOME);
  expect(r.env.USERPROFILE).not.toBe(process.env.USERPROFILE);
  expect(existsSync(r.env.CLAUDE_CONFIG_DIR)).toBe(false); // removed afterwards
  const d = adapter.describe();
  expect(d.version).toBe(MIN_VERSION);
  expect(d.isolation.length).toBeGreaterThan(20);
  expect(d.isolation).toContain('--setting-sources project');
  expect(d.isolation).toContain('CLAUDE_CONFIG_DIR');
  expect(d.tokenCeiling).toMatch(/not enforced/);
});

test('the environment is the workspace whitelist plus what the harness needs, and the key stays out of the results', async () => {
  const s = standin('fail');
  const ws = workspace();
  process.env.OI_SOME_OTHER_SECRET = 'leak';
  try {
    const result = await adapterFor(s).run(ws, stop, CEILINGS, 'm');
    const r = recorded(s);
    expect(r.env.ANTHROPIC_API_KEY).toBe(KEY);
    expect(r.env.OI_SOME_OTHER_SECRET).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain(KEY);
    expect(result.transcript).not.toContain(KEY);
    expect(result.error).toContain('boom');
    expect(JSON.stringify(claudeCodeAdapter({ executable: s.script, stopHook: s.hook }).describe())).not.toContain(KEY);
  } finally {
    delete process.env.OI_SOME_OTHER_SECRET;
  }
});

test('without a key the run ends "error" and starts nothing', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const s = standin('ok');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toContain('ANTHROPIC_API_KEY');
  expect(existsSync(s.record)).toBe(false);
});

test('refuses to run when isolation cannot be set up', async () => {
  const s = standin('ok', '2.1.100');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toContain(MIN_VERSION);
  expect(existsSync(s.record)).toBe(false);
  expect(() => adapterFor(s).describe()).toThrow(MIN_VERSION);
});

test('maps the output to usage, final message and actions', async () => {
  const s = standin('ok');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('stopped');
  expect(result.finalMessage).toBe('All done.');
  expect(result.usage).toMatchObject({ inputTokens: 80, outputTokens: 20, costUsd: 0.25, turns: 2 });
  expect(result.usage.wallMs).toBeGreaterThan(0);
  expect(result.actions).toEqual([
    { kind: 'command', text: 'npm test' },
    { kind: 'edit', text: 'a.js' },
    { kind: 'edit', text: 'b.js' },
  ]);
  expect(result.transcript).toContain('"type":"result"');
});

test('a cost the output does not carry is null', async () => {
  const dir = tempDir();
  const script = join(dir, 'claude.js');
  writeFileSync(
    script,
    `if (process.argv[2] === '--version') { console.log('${MIN_VERSION} (Claude Code)'); process.exit(0); }
process.stdin.resume(); process.stdin.on('end', () => {
console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 1, result: 'ok', usage: { input_tokens: 1, output_tokens: 2 } })); });
`,
  );
  const result = await claudeCodeAdapter({ executable: script, stopHook: 'x' }).run(workspace(), stop, CEILINGS, 'm');
  expect(result.usage.costUsd).toBeNull();
  expect(result.usage.inputTokens).toBe(1);
});

test('hitting the turn limit ends "ceiling", not "error"', async () => {
  const result = await adapterFor(standin('maxturns')).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('ceiling');
  expect(result.usage.turns).toBe(3);
});

test('a run past the minute ceiling is stopped and ends "ceiling"', async () => {
  const s = standin('sleep');
  const started = Date.now();
  const result = await adapterFor(s).run(workspace(), stop, { ...CEILINGS, minutes: 0.02 }, 'm');
  expect(result.ended).toBe('ceiling');
  expect(Date.now() - started).toBeLessThan(20_000);
  expect(result.usage.wallMs).toBeGreaterThanOrEqual(1000);
});

test('a non-zero exit ends "error" with the stderr kept', async () => {
  const result = await adapterFor(standin('fail')).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toContain('boom');
  expect(result.error).toContain('exited 3');
});

test('an executable that cannot start ends "error"', async () => {
  const result = await claudeCodeAdapter({ executable: join(tempDir(), 'missing'), stopHook: 'x' }).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toBeTruthy();
});

test('PATH puts the shim folder first', async () => {
  const s = standin('ok');
  const ws = workspace();
  await adapterFor(s).run(ws, stop, CEILINGS, 'm');
  const r = recorded(s);
  const path = r.env.PATH ?? r.env.Path;
  expect(path.split(delimiter)[0]).toBe(join(ws.root, 'shim-folder'));
});

test('the temporary configuration folders are removed even when the run fails', async () => {
  const s = standin('fail');
  await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(existsSync(recorded(s).env.CLAUDE_CONFIG_DIR)).toBe(false);
});
