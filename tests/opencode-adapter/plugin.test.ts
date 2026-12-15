// opencode-adapter: the plugin file, loaded by a stand-in for opencode 2's plugin interface.
// It holds no rule: it asks `ivk hook opencode pre-tool-use` and acts on the answer.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { BIN, REPO } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { write } from '../helpers/project.js';
import { fresh, host, linkCli, PLUGIN, PLUGIN_ID, pluginModule, withPlugin } from './helpers.js';

vi.setConfig({ testTimeout: 60_000 });

const FAILED = /hook failing, not a rule being broken/;

/** The plugin with its time limit shortened, so a CLI that does not answer is given up on quickly. */
async function quick(root: string, command: string): Promise<void> {
  const text = (await pluginModule()).pluginText(command);
  expect(text).toMatch(/const TIMEOUT_MS = 30000;/);
  write(root, {
    [PLUGIN]: text.replace('const TIMEOUT_MS = 30000;', 'const TIMEOUT_MS = 1500;'),
  });
}

describe('the plugin and the CLI', () => {
  let path: string | undefined;
  beforeEach(() => {
    path = process.env.PATH;
  });
  afterEach(() => {
    process.env.PATH = path;
  });

  test('the plugin rejects what the CLI refuses and lets the rest run', async () => {
    const root = fresh({ 'src/app.ts': 'export const a = 1;\n' });
    linkCli(root);
    await withPlugin(root);
    const plugin = await host(root);
    expect(plugin.id).toBe(PLUGIN_ID);
    expect(plugin.hooks.get('execute.before')?.length).toBe(1);
    expect(await plugin.before('shell', { command: 'ivk approve demo intent' })).toMatch(/Rule 1 in AGENTS\.md/);
    expect(
      await plugin.before('edit', {
        path: 'ivk/ledger.jsonl',
        oldString: '',
        newString: 'x',
      }),
    ).toMatch(/ledger/);
    expect(
      await plugin.before('edit', {
        path: 'src/app.ts',
        oldString: '1',
        newString: '2',
      }),
    ).toBeNull();
    expect(await plugin.before('shell', { command: 'ivk approve demo' }, true)).toMatch(/Rule 1/);
  });

  test('the plugin fails closed when the CLI cannot answer', async () => {
    // No CLI in the project's packages and none on the path.
    const missing = fresh();
    await withPlugin(missing);
    process.env.PATH = '';
    const none = await host(missing);
    const refused = await none.before('edit', {
      path: 'src/app.ts',
      oldString: '1',
      newString: '2',
    });
    expect(refused).toMatch(/ivk is not installed here/);
    expect(refused).toMatch(/npm ci/);
    expect(await none.before('shell', { command: 'npm ci' })).toBeNull();
    expect(await none.before('shell', { command: 'npm ci && ivk approve demo' })).toMatch(/ivk is not installed here/);
    process.env.PATH = path;

    // A CLI that answers with another code, is ended by a signal, or does not answer in time.
    for (const command of [
      `node -e "process.exit(1)" --`,
      `node -e "process.kill(process.pid, 'SIGKILL')" --`,
      `node -e "setTimeout(() => {}, 20000)" --`,
    ]) {
      const root = fresh();
      await quick(root, command);
      const answer = await (await host(root)).before('edit', { path: 'src/app.ts', oldString: '1', newString: '2' });
      expect(answer, command).toMatch(FAILED);
    }
  });

  test('the plugin runs the prefix it was installed with', async () => {
    const root = fresh();
    const r = cli(root, ['hooks', 'install', '--command', `node ${JSON.stringify(BIN)}`]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(readFileSync(join(root, PLUGIN), 'utf8')).toContain(JSON.stringify(`node ${JSON.stringify(BIN)}`));
    expect(await (await host(root)).before('shell', { command: 'ivk verdict demo' })).toMatch(/Rule 1/);
  });
});

/** Every file under a package folder, as project-relative paths. */
function files(dir: string): string[] {
  return readdirSync(join(REPO, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(REPO, rel)).isDirectory() ? files(rel) : [rel];
  });
}

test('the plugin holds no rule and only the adapter names opencode', async () => {
  const source = readFileSync(join(REPO, 'adapters/opencode/plugin.mjs'), 'utf8');
  const text = (await pluginModule()).pluginText(null);
  for (const t of [text]) {
    for (const m of t.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)) expect(m[1]).toMatch(/^node:/);
    for (const word of [
      'ledger',
      'loop.yaml',
      'intents/',
      'approve',
      'accept',
      'verdict',
      'override',
      'owner-step',
      'hooksPath',
      '--no-verify',
    ]) {
      expect(t, word).not.toContain(word);
    }
  }
  expect(source).toContain('pluginText');
  // Nothing in the package outside adapters/opencode/ names opencode.
  const outside = [...files('src'), ...files('bin'), ...files('adapters')].filter((f) => !f.startsWith('adapters/opencode/'));
  for (const file of outside) expect(readFileSync(join(REPO, file), 'utf8'), file).not.toMatch(/opencode/i);
});
