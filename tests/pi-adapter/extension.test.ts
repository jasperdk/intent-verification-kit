import { expect, test, vi } from 'vitest';
import { installHooks } from '../../src/hooks/installed.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { BOTH, claudeShell, extensionModule, fresh, host, keep, linkCli, withEnv, withExtension } from './helpers.js';

// These tests start the CLI: on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 60_000 });

const NOT_A_RULE = /hook failing, not a rule|hook failed|not a rule/;

/** A project with the extension and the built CLI linked as its own package, change `demo` approved. */
async function linked(extra = ''): Promise<string> {
  const root = keep(project(flow2Files('demo', { extra }), BOTH));
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  linkCli(root);
  return root;
}

test('the extension blocks what the CLI refuses', async () => {
  const root = await linked();
  const pi = await host(root);
  const approve = await pi.toolCall('bash', { command: 'ivk approve demo' });
  expect(approve).toBe(claudeShell(root, 'ivk approve demo'));
  expect(await pi.toolCall('write', { path: 'ivk/ledger.jsonl', content: '' })).toMatch(/is the ledger/);
  expect(await pi.toolCall('write', { path: 'src/app.ts', content: 'export {};\n' })).toBeNull();
});

test('the extension blocks when it gets no answer it can read', async () => {
  // No ivk in the project's packages or on the path.
  const bare = fresh();
  await withExtension(bare);
  await withEnv({ PATH: '' }, async () => {
    const pi = await host(bare);
    const blocked = await pi.toolCall('bash', { command: 'ls' });
    expect(blocked).toMatch(/not installed/);
    expect(blocked).toMatch(NOT_A_RULE);
    expect(await pi.toolCall('bash', { command: 'npm ci' })).toBeNull();
  });
  // A CLI that exits 1, and one ended by a signal.
  for (const command of [`node -e "process.exit(1)"`, `node -e "process.kill(process.pid, 'SIGKILL')"`]) {
    const root = fresh();
    await withExtension(root, command);
    const pi = await host(root);
    const answer = await pi.toolCall('write', { path: 'src/a.ts', content: 'x' });
    expect(answer, command).toMatch(/failed while checking this call/);
    expect(answer, command).toMatch(NOT_A_RULE);
  }
  // An event without a tool name.
  const root = await linked();
  const pi = await host(root);
  const unnamed = await pi.toolCall(undefined, { command: 'ls' });
  expect(unnamed).toMatch(/could not read its input/);
});

test('the extension imports only Node and holds no rule', async () => {
  const text = (await extensionModule()).extensionText(null);
  const imports = [...text.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
  expect(imports.length).toBeGreaterThan(0);
  for (const source of imports) expect(source).toMatch(/^node:/);
  expect(text).not.toMatch(/\brequire\(/);
  for (const word of ['ledger.jsonl', 'loop.yaml', 'owner-step', 'approvals', 'Rule 1', "'approve'", "'verdict'"]) {
    expect(text, word).not.toContain(word);
  }
});

test('the extension asks for one more turn while the loop continues', async () => {
  const root = await linked();
  const pi = await host(root);
  const going = await withEnv({ IVK_CHANGE: 'demo' }, () => pi.beforeSettle());
  expect(going.continue).toBe(true);
  expect(going.messages.join('\n')).toMatch(/continue/);
  // Without IVK_CHANGE nothing is asked.
  expect(await withEnv({ IVK_CHANGE: undefined }, () => pi.beforeSettle())).toEqual({ continue: false, messages: [] });
  // A budget of one round: spent after the first, then nothing more is asked.
  const spent = await linked('loop:\n  max_rounds: 1\n');
  const other = await host(spent);
  const first = await withEnv({ IVK_CHANGE: 'demo' }, () => other.beforeSettle());
  expect(first.continue).toBe(true);
  const second = await withEnv({ IVK_CHANGE: 'demo' }, () => other.beforeSettle());
  expect(second.continue).toBe(false);
});

test('a failing stop check keeps the agent working at most three times', async () => {
  const { MAX_FAILED_STOPS } = await extensionModule();
  expect(MAX_FAILED_STOPS).toBe(3);
  const root = fresh();
  await withExtension(root, `node -e "process.exit(1)"`);
  const pi = await host(root);
  const answers = [];
  for (let i = 0; i < 4; i++) answers.push(await withEnv({ IVK_CHANGE: 'demo' }, () => pi.beforeSettle()));
  for (const answer of answers.slice(0, 3)) {
    expect(answer.continue).toBe(true);
    expect(answer.messages.join('\n')).toMatch(/stop check failed/);
  }
  expect(answers[3].continue).toBe(false);
  expect(pi.notices.map((n) => n.message).join('\n')).toMatch(/lets the agent stop/);
});
