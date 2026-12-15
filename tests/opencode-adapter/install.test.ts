// opencode-adapter: `hooks install` writes the plugin file, `hooks status` reports it, the
// guard reports a weakened plugin, and the config turns it off as opencode reads it.
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { cli } from '../helpers/cli.js';
import { snapshot, write } from '../helpers/project.js';
import { fresh, keep, oc, PLUGIN } from './helpers.js';

vi.setConfig({ testTimeout: 60_000 });

const status = (root: string) => cli(root, ['hooks', 'status']);
const line = (out: string) => out.split('\n').find((l) => l.startsWith('opencode pre-tool-use')) ?? '';

describe('install and status', () => {
  test('install writes the plugin once', () => {
    const root = fresh();
    const first = cli(root, ['hooks', 'install']);
    expect(first.exitCode, first.stderr).toBe(0);
    expect(first.stdout).toContain(`${PLUGIN}: added opencode pre-tool-use`);
    expect(readFileSync(join(root, PLUGIN), 'utf8')).toMatch(/Written by "ivk hooks install"/);
    const before = snapshot(root);
    const second = cli(root, ['hooks', 'install']);
    expect(second.exitCode, second.stderr).toBe(0);
    expect(second.stdout).toContain(`${PLUGIN}: unchanged opencode pre-tool-use`);
    expect(snapshot(root)).toEqual(before);
  });

  test('install leaves a plugin file that is not its own', () => {
    const theirs = 'export default { id: "theirs", setup() {} };\n';
    const root = fresh({ [PLUGIN]: theirs });
    const r = cli(root, ['hooks', 'install']);
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(new RegExp(`${PLUGIN.replace(/\./g, '\\.')}.*not Intent Verification Kit's`));
    expect(readFileSync(join(root, PLUGIN), 'utf8')).toBe(theirs);
  });

  test('status lists the opencode hook and its state', () => {
    const root = fresh();
    expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
    const current = status(root);
    expect(current.exitCode, current.stdout).toBe(0);
    expect(line(current.stdout)).toMatch(/current/);
    expect(current.stdout).not.toMatch(/opencode stop/);

    write(root, {
      [PLUGIN]: `${readFileSync(join(root, PLUGIN), 'utf8')}// edited\n`,
    });
    const edited = status(root);
    expect(edited.exitCode).toBe(1);
    expect(line(edited.stdout)).toMatch(/out of date/);

    expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
    write(root, {
      'opencode.json': '{ "plugins": ["-intent-verification-kit"] }\n',
    });
    const off = status(root);
    expect(off.exitCode).toBe(1);
    expect(line(off.stdout)).toMatch(/disabled/);

    rmSync(join(root, 'opencode.json'));
    rmSync(join(root, PLUGIN));
    const missing = status(root);
    expect(missing.exitCode).toBe(1);
    expect(line(missing.stdout)).toMatch(/missing/);
    expect(missing.stdout).not.toMatch(/opencode stop/);
  });

  test('the config turns the plugin off as opencode reads it', async () => {
    const { pluginOff } = await oc();
    const only = (file: string, text: string) => pluginOff({ [file]: text });
    expect(only('opencode.json', '{ "plugins": ["-intent-verification-kit"] }')).toBe(true);
    expect(only('opencode.json', '{ "plugins": ["-*"] }')).toBe(true);
    expect(only('opencode.json', '{ "plugins": ["-intent-verification-kit.*"] }')).toBe(true);
    expect(only('opencode.json', '{ "plugins": ["-*", "intent-verification-kit"] }')).toBe(false);
    expect(only('opencode.jsonc', '{\n  // off\n  "plugins": [\n    "-intent-verification-kit", /* x */\n  ],\n}\n')).toBe(true);
    expect(only('opencode.jsonc', '{\n  // "plugins": ["-*"]\n  "model": "x",\n}\n')).toBe(false);
    expect(
      pluginOff({
        'opencode.json': '{ "plugins": ["-*"] }',
        '.opencode/opencode.jsonc': '{ "plugins": ["*"] }',
      }),
    ).toBe(false);
    expect(
      pluginOff({
        'opencode.json': '{ "plugins": ["*"] }',
        '.opencode/opencode.jsonc': '{ "plugins": ["-*"] }',
      }),
    ).toBe(true);
    expect(only('opencode.json', '{ "plugins": [')).toBe(true);
    expect(only('opencode.json', '{ "plugins": ["acme", { "package": "x" }] }')).toBe(false);
    expect(pluginOff({})).toBe(false);
  });
});

test('the guard reports a weakened opencode plugin', () => {
  const head = fresh();
  expect(cli(head, ['hooks', 'install']).exitCode).toBe(0);
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  keep(base);
  cpSync(head, base, { recursive: true });
  expect(guard({ base, head }).violations).toEqual([]);

  rmSync(join(head, PLUGIN));
  expect(existsSync(join(head, PLUGIN))).toBe(false);
  expect(guard({ base, head }).violations.join('\n')).toMatch(/opencode pre-tool-use/);

  cpSync(join(base, PLUGIN), join(head, PLUGIN));
  write(head, {
    'opencode.json': '{ "plugins": ["-intent-verification-kit"] }\n',
  });
  expect(guard({ base, head }).violations.join('\n')).toMatch(/opencode pre-tool-use/);
});
