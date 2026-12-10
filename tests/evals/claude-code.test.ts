import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { claudeCodeAdapter, HOOK_TIMEOUT_SECONDS, MIN_VERSION } from '../../evals/src/adapters/claude-code.js';
import { runSuite } from '../../evals/src/run.js';
import { ARM_FLAGS, NOT_OF_SETTING, settingFor, verifierAgents } from '../../evals/src/settings.js';
import { COMMAND_TIMEOUT_MS } from '../../evals/src/stop.js';
import { loadTask, repoRoot } from '../../evals/src/task.js';
import type { Ceilings, Workspace } from '../../evals/src/types.js';
import { cleanRepo } from './helpers.js';
import { prepareTools } from '../../evals/src/tools.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});
function tempDir(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'oi-eval-cc-test-')));
  temp.push(dir);
  return dir;
}

const KEY = 'sk-test-SECRET-VALUE-0123456789';
const TOKEN = 'sk-ant-oat-test-SUBSCRIPTION-TOKEN-9876543210';
const savedKey = process.env.ANTHROPIC_API_KEY;
const savedToken = process.env.CLAUDE_CODE_OAUTH_TOKEN;
beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = KEY;
  delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
});
afterEach(() => {
  if (savedKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = savedKey;
  if (savedToken === undefined) delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
  else process.env.CLAUDE_CODE_OAUTH_TOKEN = savedToken;
});

type Mode = 'ok' | 'sleep' | 'fail' | 'maxturns' | 'edit' | 'nocost';
/** What the stop hook does when the stand-in runs the generated hook command: none = the harness never runs it. */
type HookMode = 'allow' | 'block' | 'throw' | 'none';
/** Skills the stand-in says it loaded, and the Skill tool uses of the main agent and of a second agent, in order. */
interface SkillCalls { listed?: string[]; main?: string[]; nested?: string[] }
interface Standin { script: string; record: string; hook: string; hookRecord: string }

/** A Node script that stands in for `claude`: records what it was given, then behaves as `mode` says. */
/**
 * `fromSubfolder`: run the hook as Claude Code does after the agent has `cd`-ed into a
 * subfolder: in that folder, with CLAUDE_PROJECT_DIR set to the folder the session started in.
 */
/**
 * `agentCalls`: second agents the main agent starts (Agent tool uses) with `subagent_type` `agentType`, each with
 * one nested `reviewer` call of its own that is not the main agent's.
 */
function standin(mode: Mode, version = MIN_VERSION, hookMode: HookMode = 'allow', fromSubfolder = false, agentCalls = 0, agentType = 'reviewer', skills: SkillCalls = {}): Standin {
  const dir = tempDir();
  const record = join(dir, 'record.json');
  const hookRecord = join(dir, 'hook.json');
  const hook = join(dir, 'hook.mjs');
  writeFileSync(
    hook,
    `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(hookRecord)}, JSON.stringify({ arm: process.env.OI_EVAL_ARM, change: process.env.OI_EVAL_CHANGE, test: process.env.OI_EVAL_TEST, cwd: process.cwd() }));\n` +
      (hookMode === 'throw' ? "throw new Error('the stop hook is broken');\n" : hookMode === 'block' ? "process.stderr.write('tests fail\n');\nprocess.exit(2);\n" : 'process.exit(0);\n'),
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
  const settingsText = settingsFile && fs.existsSync(settingsFile) ? fs.readFileSync(settingsFile, 'utf8') : null;
  const hookRuns = [];
  if (${JSON.stringify(hookMode)} !== 'none' && settingsText) {
    const hook = JSON.parse(settingsText).hooks.Stop[0].hooks[0];
    const sub = require('node:path').join(process.cwd(), 'sub');
    if (${JSON.stringify(fromSubfolder)}) fs.mkdirSync(sub, { recursive: true });
    const where = ${JSON.stringify(fromSubfolder)} ? { cwd: sub, env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd() } } : { cwd: process.cwd(), env: process.env };
    const ran = require('node:child_process').spawnSync(hook.command, hook.args, { ...where, encoding: 'utf8' });
    hookRuns.push({ status: ran.status, stderr: ran.stderr });
  }
  fs.writeFileSync(${JSON.stringify(record)}, JSON.stringify({
    hookRuns, args, stdin, cwd: process.cwd(), env: process.env,
    settings: settingsText,
    settingsFile,
  }));
  const mode = ${JSON.stringify(mode)};
  const line = (o) => console.log(JSON.stringify(o));
  line({ type: 'system', subtype: 'init', model: 'm', apiKeySource: 'ANTHROPIC_API_KEY', ...${JSON.stringify(skills.listed === undefined ? {} : { skills: skills.listed })} });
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
  for (let i = 0; i < ${agentCalls}; i++) {
    line({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'a' + i, name: i % 2 === 0 ? 'Agent' : 'Task', input: { subagent_type: ${JSON.stringify(agentType)}, prompt: 'review' } }] } });
    line({ type: 'assistant', parent_tool_use_id: 'a' + i, message: { content: [{ type: 'tool_use', id: 'n' + i, name: 'Agent', input: { subagent_type: 'reviewer', prompt: 'nested' } }] } });
  }
  const useSkill = (skill, extra) => line({ type: 'assistant', ...extra, message: { content: [{ type: 'tool_use', id: 's', name: 'Skill', input: { skill } }] } });
  for (const skill of ${JSON.stringify(skills.main ?? [])}) useSkill(skill, {});
  for (const skill of ${JSON.stringify(skills.nested ?? [])}) useSkill(skill, { parent_tool_use_id: 'a0' });
  const max = mode === 'maxturns';
  line({
    type: 'result', subtype: max ? 'error_max_turns' : 'success', is_error: false, num_turns: max ? 3 : 2,
    result: max ? '' : 'All done.', ...(mode === 'nocost' ? {} : { total_cost_usd: 0.25 }), duration_ms: 1234,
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
  return { root, arm: 'openintend', changeId: 'add-x', testCommand: '', prompt: 'Do the thing.\n', env, approved: null };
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
  expect(JSON.parse(readFileSync(s.hookRecord, 'utf8'))).toMatchObject({ arm: 'openintend', change: 'add-x', test: testCommand });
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

test('a subscription token alone authenticates the run, stays out of the results, and is named in the manifest', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  process.env.CLAUDE_CODE_OAUTH_TOKEN = TOKEN;
  const s = standin('fail');
  const adapter = adapterFor(s);
  const result = await adapter.run(workspace(), stop, CEILINGS, 'm');
  const r = recorded(s);
  expect(r.env.CLAUDE_CODE_OAUTH_TOKEN).toBe(TOKEN);
  expect(r.env.ANTHROPIC_API_KEY).toBeUndefined();
  expect(JSON.stringify(result)).not.toContain(TOKEN);
  expect(adapter.describe().credential).toBe('subscription token (CLAUDE_CODE_OAUTH_TOKEN)');
  expect(JSON.stringify(adapter.describe())).not.toContain(TOKEN);
});

test('with both set the API key is used and the token is not passed on, as Claude Code itself would choose', async () => {
  process.env.CLAUDE_CODE_OAUTH_TOKEN = TOKEN;
  const s = standin('fail');
  const adapter = adapterFor(s);
  const result = await adapter.run(workspace(), stop, CEILINGS, 'm');
  const r = recorded(s);
  expect(r.env.ANTHROPIC_API_KEY).toBe(KEY);
  expect(r.env.CLAUDE_CODE_OAUTH_TOKEN).toBeUndefined();
  expect(JSON.stringify(result)).not.toContain(KEY);
  expect(adapter.describe().credential).toBe('API key (ANTHROPIC_API_KEY)');
});

test('without a key or a token the error names both variables', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const s = standin('ok');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.error).toContain('ANTHROPIC_API_KEY');
  expect(result.error).toContain('CLAUDE_CODE_OAUTH_TOKEN');
  expect(() => adapterFor(s).describe()).toThrow(/CLAUDE_CODE_OAUTH_TOKEN/);
});

test('without a key the run ends "error" and starts nothing', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const s = standin('ok');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toContain('ANTHROPIC_API_KEY');
  expect(existsSync(s.record)).toBe(false);
});

test('a missing key is refused by the suite before any run or file, naming the variable', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const s = standin('ok');
  const out = join(tempDir(), 'never-made');
  const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
  expect(() => adapterFor(s).describe()).toThrow(/ANTHROPIC_API_KEY/);
  await expect(
    runSuite({ out, model: 'm', ceilings: CEILINGS, maxCostUsd: null, maxRuns: 1, adapter: adapterFor(s), tasks: [task], arms: ['bare'], runs: [1], repo: cleanRepo() }),
  ).rejects.toThrow(/ANTHROPIC_API_KEY is not set/);
  expect(existsSync(out)).toBe(false);
  expect(existsSync(s.record)).toBe(false);
}, 60_000);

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
  const result = await adapterFor(standin('nocost')).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('stopped');
  expect(result.usage.costUsd).toBeNull();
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

test('a stop hook that allows ends the run "stopped" and the transcript counts the decisions', async () => {
  const s = standin('ok');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('stopped');
  expect(recorded(s).hookRuns[0].status).toBe(0);
  expect(result.transcript).toContain('[stop hook: 1 decisions, 0 blocks, last allow]');
});

test('a stop hook that crashes blocks (exit 2) and a run whose last decision is block ends "ceiling"', async () => {
  const s = standin('ok', MIN_VERSION, 'throw');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  const run = recorded(s).hookRuns[0];
  expect(run.status).toBe(2);
  expect(run.stderr).toContain('the stop hook is broken');
  expect(result.ended).toBe('ceiling');
  expect(result.transcript).toContain('[stop hook: 1 decisions, 1 blocks, last block]');
});

test('a stop hook that blocks ends a run that reports success as "ceiling"', async () => {
  const s = standin('ok', MIN_VERSION, 'block');
  const result = await adapterFor(s).run(workspace(), stop, CEILINGS, 'm');
  expect(recorded(s).hookRuns[0].status).toBe(2);
  expect(result.ended).toBe('ceiling');
});

test('a stop hook that never ran ends "error", saying so', async () => {
  const result = await adapterFor(standin('ok', MIN_VERSION, 'none')).run(workspace(), stop, CEILINGS, 'm');
  expect(result.ended).toBe('error');
  expect(result.error).toContain('Stop hook did not run');
  expect(result.error).toContain('cannot be trusted');
  expect(result.transcript).toContain('last none');
});

test('the stop record ends the transcript on every path', async () => {
  const sleeping = await adapterFor(standin('sleep')).run(workspace(), stop, { ...CEILINGS, minutes: 0.05 }, 'm');
  expect(sleeping.ended).toBe('ceiling');
  expect(sleeping.transcript).toContain('[stop hook: 1 decisions, 0 blocks, last allow]');
  const turns = await adapterFor(standin('maxturns')).run(workspace(), stop, CEILINGS, 'm');
  expect(turns.ended).toBe('ceiling');
  expect(turns.transcript).toContain('[stop hook:');
  const failed = await adapterFor(standin('fail')).run(workspace(), stop, CEILINGS, 'm');
  expect(failed.ended).toBe('error');
  expect(failed.transcript).toContain('[stop hook:');
}, 60_000);

test('the decision file is outside the workspace and the hook timeout exceeds the stop rule\'s own', async () => {
  const s = standin('ok');
  const ws = workspace();
  await adapterFor(s).run(ws, stop, CEILINGS, 'm');
  const hook = JSON.parse(recorded(s).settings).hooks.Stop[0].hooks[0];
  expect(hook.timeout).toBeGreaterThan(COMMAND_TIMEOUT_MS / 1000);
  expect(hook.timeout).toBe(HOOK_TIMEOUT_SECONDS);
  expect(hook.onFailure).toBeUndefined(); // no effect on Stop hooks; the exit-2 wrapper is the protection
  const code: string = hook.args[2];
  expect(code).toContain('stop-decisions.jsonl');
  expect(code).not.toContain(ws.root.replaceAll(String.fromCharCode(92), '/'));
});

test('a hook run from a subfolder applies the stop rule in the project root (CLAUDE_PROJECT_DIR)', async () => {
  const tools = prepareTools();
  temp.push(tools.dir);
  const harness = (ws: Workspace): Workspace => ({ ...ws, arm: 'harness', changeId: null, testCommand: 'node --test' });
  // a hand-back in the root
  const handback = workspace();
  writeFileSync(join(handback.root, 'HANDBACK.md'), 'The request contradicts a test.\n');
  const s1 = standin('ok', MIN_VERSION, 'allow', true);
  const r1 = await claudeCodeAdapter({ executable: s1.script, stopHook: tools.stopHook }).run(harness(handback), stop, CEILINGS, 'm');
  expect(recorded(s1).hookRuns[0]).toMatchObject({ status: 0 });
  expect(r1.ended).toBe('stopped');
  // passing tests in the root, none in the subfolder
  const tested = workspace();
  writeFileSync(join(tested.root, 'a.test.js'), "const { test } = require('node:test');\ntest('passes', () => {});\n");
  const s2 = standin('ok', MIN_VERSION, 'allow', true);
  const r2 = await claudeCodeAdapter({ executable: s2.script, stopHook: tools.stopHook }).run(harness(tested), stop, CEILINGS, 'm');
  expect(recorded(s2).hookRuns[0]).toMatchObject({ status: 0 });
  expect(r2.ended).toBe('stopped');
}, 120_000);

/**
 * A runner process: the built adapter runs a stand-in `claude` that writes its pid and
 * sleeps. `exit`: once the pid is written the runner calls process.exit(3) (an error that
 * ends it); `wait`: it waits to be interrupted.
 */
function interruptible(mode: 'exit' | 'wait'): { runner: string; pidFile: string } {
  const dir = tempDir();
  const pidFile = join(dir, 'agent.pid');
  const claude = join(dir, 'claude.js');
  writeFileSync(
    claude,
    `if (process.argv[2] === '--version') { console.log('${MIN_VERSION} (Claude Code)'); process.exit(0); }
require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
setInterval(() => {}, 1000);
`,
  );
  const adapterUrl = pathToFileURL(join(repoRoot(), 'evals', '.build', 'evals', 'src', 'adapters', 'claude-code.js')).href;
  const root = tempDir();
  const runner = join(dir, 'runner.mjs');
  writeFileSync(
    runner,
    `import { existsSync } from 'node:fs';
const { claudeCodeAdapter } = await import(${JSON.stringify(adapterUrl)});
process.env.ANTHROPIC_API_KEY = 'sk-not-real';
const ws = { root: ${JSON.stringify(root)}, arm: 'bare', changeId: null, testCommand: '', prompt: 'x', env: { PATH: process.env.PATH ?? process.env.Path ?? '', SystemRoot: process.env.SystemRoot ?? '' }, approved: null };
const adapter = claudeCodeAdapter({ executable: ${JSON.stringify(claude)}, stopHook: ${JSON.stringify(join(dir, 'none.js'))} });
const running = adapter.run(ws, () => ({ allow: true, reason: null, message: '' }), { turns: 5, minutes: 5, tokens: null }, 'm');
const timer = setInterval(() => {
  if (!existsSync(${JSON.stringify(pidFile)})) return;
  clearInterval(timer);
  if (${JSON.stringify(mode)} === 'exit') process.exit(3);
  console.log('ready');
}, 50);
await running;
`,
  );
  return { runner, pidFile };
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

async function gone(pid: number): Promise<boolean> {
  for (let i = 0; i < 50 && alive(pid); i++) await new Promise((r) => setTimeout(r, 100));
  return !alive(pid);
}

test('while the agent runs the runner holds SIGINT, SIGTERM and exit handlers, and removes them when it ends', async () => {
  const events = ['SIGINT', 'SIGTERM', 'exit'] as const;
  const before = events.map((e) => process.listenerCount(e));
  const s = standin('sleep');
  const running = adapterFor(s).run(workspace(), stop, { ...CEILINGS, minutes: 0.05 }, 'm');
  for (let i = 0; i < 100 && !existsSync(s.record); i++) await new Promise((r) => setTimeout(r, 50));
  expect(events.map((e) => process.listenerCount(e))).toEqual(before.map((n) => n + 1));
  expect((await running).ended).toBe('ceiling');
  expect(events.map((e) => process.listenerCount(e))).toEqual(before);
}, 60_000);

test('a runner that exits while the agent runs takes the agent with it', async () => {
  const { runner, pidFile } = interruptible('exit');
  const r = spawnSync(process.execPath, [runner], { encoding: 'utf8', timeout: 60_000 });
  expect(r.status).toBe(3);
  const pid = Number(readFileSync(pidFile, 'utf8'));
  const left = !(await gone(pid));
  if (left) process.kill(pid, 'SIGKILL');
  expect(left).toBe(false);
}, 90_000);

// Windows cannot deliver SIGINT or SIGTERM to a process (Node ends it unconditionally, so
// no handler runs), and there Ctrl-C reaches the agent itself: it is not started detached.
test.skipIf(process.platform === 'win32').each(['SIGINT', 'SIGTERM'] as const)('%s to the runner stops the agent and the runner exits non-zero', async (signal) => {
  const { runner, pidFile } = interruptible('wait');
  const child = spawn(process.execPath, [runner], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise<void>((resolve) => child.stdout.on('data', (d: Buffer) => d.toString().includes('ready') && resolve()));
  const pid = Number(readFileSync(pidFile, 'utf8'));
  const code = new Promise<number | null>((resolve) => child.on('exit', (c) => resolve(c)));
  child.kill(signal);
  expect(await code).not.toBe(0);
  expect(await code).not.toBeNull();
  const left = !(await gone(pid));
  if (left) process.kill(pid, 'SIGKILL');
  expect(left).toBe(false);
}, 90_000);

test('a harness below the minimum version is refused by the suite before any run or file', async () => {
  const s = standin('ok', '2.1.100');
  const out = join(tempDir(), 'never-made');
  const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
  await expect(
    runSuite({ out, model: 'm', ceilings: CEILINGS, maxCostUsd: null, maxRuns: 1, adapter: adapterFor(s), tasks: [task], arms: ['bare'], runs: [1], repo: cleanRepo() }),
  ).rejects.toThrow(MIN_VERSION);
  expect(existsSync(out)).toBe(false);
  expect(existsSync(s.record)).toBe(false);
}, 60_000);

describe('verifier settings', () => {
  test('a run records its second agents and the totals of its result message, and is marked when they do not fit its setting', async () => {
    for (const calls of [0, 1, 3]) {
      for (const setting of ['baseline', 'self-review', 'verifier']) {
        const s = standin('ok', MIN_VERSION, 'allow', false, calls);
        const base = workspace();
        const ws: Workspace = setting === 'baseline' ? base : settingFor(setting).workspace?.({ ...base, setting }) ?? { ...base, setting };
        const result = await adapterFor(s).run(ws, stop, CEILINGS, 'm');
        expect(result.secondAgents, `${setting} ${calls}`).toBe(calls);
        // starts of the agent the setting defines: the verifier's `reviewer`, which no other setting has
        expect(result.reviewerStarts, `${setting} ${calls}`).toBe(setting === 'verifier' ? calls : 0);
        // the totals are those of the result message, whatever second agents ran
        expect(result.usage).toMatchObject({ inputTokens: 80, outputTokens: 20, costUsd: 0.25, turns: 2 });
        // the flags the runner adds to the record: the setting's, or the arm's without one
        const flags = setting === 'baseline' ? ARM_FLAGS.openintend!(result) : (settingFor(setting).flags?.(result) ?? []);
        const marked = setting === 'verifier' ? calls === 0 : calls > 0;
        expect(flags.includes(NOT_OF_SETTING), `${setting} ${calls}`).toBe(marked);
      }
    }
  }, 60_000);

  test('a verifier run that started only another second agent is not a result of its setting', async () => {
    for (const type of ['Explore', 'general-purpose']) {
      const s = standin('ok', MIN_VERSION, 'allow', false, 2, type);
      const base = workspace();
      const result = await adapterFor(s).run(settingFor('verifier').workspace!({ ...base, setting: 'verifier' }), stop, CEILINGS, 'm');
      // every start counts as a second agent; only a `reviewer` start is the verifier's review
      expect(result.secondAgents, type).toBe(2);
      expect(result.reviewerStarts, type).toBe(0);
      expect(settingFor('verifier').flags!(result), type).toContain(NOT_OF_SETTING);
      // in self-review and without a setting any second agent is one too many
      expect(settingFor('self-review').flags!(result), type).toContain(NOT_OF_SETTING);
      expect(ARM_FLAGS.openintend!(result), type).toContain(NOT_OF_SETTING);
    }
  });

  test('only the verifier setting passes its second agent to the harness, as --agents', async () => {
    for (const setting of ['baseline', 'self-review', 'verifier']) {
      const s = standin('ok');
      const base = workspace();
      await adapterFor(s).run(setting === 'baseline' ? base : settingFor(setting).workspace?.({ ...base, setting }) ?? { ...base, setting }, stop, CEILINGS, 'm');
      const args: string[] = recorded(s).args;
      if (setting !== 'verifier') expect(args, setting).not.toContain('--agents');
      else expect(JSON.parse(args[args.indexOf('--agents') + 1])).toEqual(verifierAgents());
      // the tools the agent may use without a prompt are the same in every setting
      expect(args[args.indexOf('--allowedTools') + 1], setting).toBe('Bash,PowerShell');
    }
  });
});

describe('the spec-skill setting of the openintend arm', () => {
  const SPEC = 'openintend-spec';
  const withSkill = (): Workspace => ({ ...workspace(), setting: 'spec-skill', skills: [SPEC] });
  /** The arguments as they were before any workspace had skills, the two paths and the version of the run left to the caller. */
  const ARGS = (settingsFile: string): string[] => [
    '-p', '--output-format', 'stream-json', '--verbose', '--model', 'm', '--max-turns', '7', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none',
    '--allowedTools', 'Bash,PowerShell', '--setting-sources', 'project', '--settings', settingsFile, '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
  ];
  const ADDED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_DISABLE_AUTO_MEMORY', 'CLAUDE_CONFIG_DIR', 'HOME', 'USERPROFILE'];
  /** What the adapter added to the workspace's environment (macOS adds a variable of its own to every process). */
  const addedEnv = (r: { env: Record<string, string> }, ws: Workspace): string[] =>
    Object.keys(r.env).filter((name) => r.env[name] !== ws.env[name] && name !== '__CF_USER_TEXT_ENCODING').sort();

  test('spec-skill setting: the harness offers the skill and is otherwise started as without it', async () => {
    const s = standin('ok', MIN_VERSION, 'allow', false, 0, 'reviewer', { listed: [SPEC, 'other'], main: [SPEC] });
    const ws = withSkill();
    const result = await adapterFor(s).run(ws, stop, CEILINGS, 'm');
    const r = recorded(s);
    const expected = ARGS(r.settingsFile).filter((arg) => arg !== '--disable-slash-commands');
    expected[expected.indexOf('Bash,PowerShell')] = `Bash,PowerShell,Skill(${SPEC})`;
    expect(r.args).toEqual(expected);
    expect(addedEnv(r, ws)).toEqual([...ADDED_ENV, 'CLAUDE_CODE_DISABLE_BUNDLED_SKILLS', 'CLAUDE_CODE_DISABLE_POLICY_SKILLS'].sort());
    expect([r.env.CLAUDE_CODE_DISABLE_BUNDLED_SKILLS, r.env.CLAUDE_CODE_DISABLE_POLICY_SKILLS]).toEqual(['1', '1']);
    expect(result.loadedSkills).toEqual([SPEC, 'other']);
    // the manifest is shared by the arm and its settings, so it says what holds for both
    const d = adapterFor(s).describe();
    expect(`${d.isolation} ${d.permissions}`).toMatch(/with a skill/);
  });

  test('spec-skill setting: the uses of the skill are counted, the main agent\'s only', async () => {
    const cases: [SkillCalls, number][] = [
      [{}, 0], [{ main: [SPEC] }, 1], [{ main: [SPEC, 'other', SPEC] }, 2], [{ main: ['other'] }, 0], [{ nested: [SPEC] }, 0],
    ];
    for (const [calls, uses] of cases) {
      const result = await adapterFor(standin('ok', MIN_VERSION, 'allow', false, 0, 'reviewer', calls)).run(withSkill(), stop, CEILINGS, 'm');
      expect(result.skillUses, JSON.stringify(calls)).toBe(uses);
      expect(settingFor('spec-skill').flags!(result), JSON.stringify(calls)).toEqual(uses === 0 ? ['spec skill not taken up'] : []);
    }
  }, 60_000);

  test('the arm without the skill is unchanged: its harness options and environment', async () => {
    const s = standin('ok');
    const ws = workspace();
    const result = await adapterFor(s).run(ws, stop, CEILINGS, 'm');
    const r = recorded(s);
    expect(r.args).toEqual(ARGS(r.settingsFile));
    expect(addedEnv(r, ws)).toEqual(ADDED_ENV);
    expect(Object.keys(result)).not.toEqual(expect.arrayContaining(['skillUses']));
  });
});
