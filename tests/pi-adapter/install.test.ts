import { cpSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { cli } from '../helpers/cli.js';
import { approvedProject, claudeShell, EXTENSION, fresh, keep, normalisedOff, piAdapter, PI_ONLY, read, SETTINGS, write } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const TRUST = /Pi skips the project's extensions until you trust the project[\s\S]*--approve/;
const CANNOT_SEE = /cannot see whether Pi trusts this project/;

test('install writes the extension and status reports both checks', () => {
  const root = fresh({}, PI_ONLY);
  const r = cli(root, ['hooks', 'install']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/\.pi\/extensions\/ivk\.js: added pi pre-tool-use/);
  expect(r.stdout).toMatch(/\.pi\/extensions\/ivk\.js: added pi stop/);
  expect(r.stdout).toMatch(TRUST);
  expect(read(root, EXTENSION)).toMatch(/^\/\/ Written by "ivk hooks install":/);
  const status = cli(root, ['hooks', 'status']);
  expect(status.stdout).toMatch(/^pi pre-tool-use\s+current\s+\(\.pi\/extensions\/ivk\.js\)/m);
  expect(status.stdout).toMatch(/^pi stop\s+current\s+\(\.pi\/extensions\/ivk\.js\)/m);
  expect(status.stdout).toMatch(CANNOT_SEE);
  const again = cli(root, ['hooks', 'install']);
  expect(again.exitCode).toBe(0);
  expect(again.stdout).toMatch(/unchanged pi pre-tool-use/);
  expect(again.stdout).not.toMatch(TRUST);
});

test('status tells each state and install mends what it may', () => {
  const root = fresh({}, PI_ONLY);
  cli(root, ['hooks', 'install']);
  const status = (id: string) => new RegExp(`^${id}\\s+([a-z ]+?)\\s+\\(\\.pi/extensions/ivk\\.js\\)`, 'm').exec(cli(root, ['hooks', 'status']).stdout)?.[1];
  // Changed by hand.
  write(root, { [EXTENSION]: `${read(root, EXTENSION)}// mine\n` });
  expect(status('pi pre-tool-use')).toBe('out of date');
  const updated = cli(root, ['hooks', 'install']);
  expect(updated.stdout).toMatch(/updated pi pre-tool-use/);
  expect(updated.stdout).toMatch(TRUST);
  expect(status('pi stop')).toBe('current');
  // Removed.
  rmSync(join(root, EXTENSION));
  expect(status('pi stop')).toBe('missing');
  expect(cli(root, ['hooks', 'install']).stdout).toMatch(/added pi stop/);
  // Turned off by the project's settings: install leaves them alone and says so.
  write(root, { [SETTINGS]: '{ "extensions": ["!ivk.js"] }\n' });
  expect(status('pi pre-tool-use')).toBe('disabled');
  const off = cli(root, ['hooks', 'install']);
  expect(off.stdout).toMatch(/turn[s]? the extension off/);
  expect(read(root, SETTINGS)).toBe('{ "extensions": ["!ivk.js"] }\n');
  // Someone else's file.
  rmSync(join(root, SETTINGS));
  write(root, { [EXTENSION]: 'export default function () {}\n' });
  const refused = cli(root, ['hooks', 'install']);
  expect(refused.stdout + refused.stderr).toMatch(/\.pi\/extensions\/ivk\.js: exists and is not Intent Verification Kit's/);
  expect(read(root, EXTENSION)).toBe('export default function () {}\n');
});

test('install keeps the command prefix', () => {
  const root = fresh({}, PI_ONLY);
  expect(cli(root, ['hooks', 'install', '--command', 'node ./bin/ivk.js']).exitCode).toBe(0);
  expect(read(root, EXTENSION)).toContain('const COMMAND = "node ./bin/ivk.js";');
  expect(cli(root, ['hooks', 'install']).stdout).toMatch(/unchanged pi pre-tool-use/);
  expect(read(root, EXTENSION)).toContain('const COMMAND = "node ./bin/ivk.js";');
});

test('a project that does not choose pi gets no extension', () => {
  const root = fresh({}, 'version: 1\ndefault_risk: standard\nharnesses:\n  - claude-code\n');
  expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
  expect(read(root, EXTENSION)).toBe('');
  const status = cli(root, ['hooks', 'status']).stdout;
  expect(status).not.toMatch(/\bpi pre-tool-use\b/);
  expect(status).not.toMatch(CANNOT_SEE);
  // An extension file from before stays protected: protection uses every shipped adapter.
  write(root, { [EXTENSION]: '// Written by "ivk hooks install": an earlier one\n' });
  expect(claudeShell(root, `rm ${EXTENSION}`)).not.toBeNull();
});

test('the guard reports a removed or turned-off extension', () => {
  const head = fresh({}, PI_ONLY);
  cli(head, ['hooks', 'install']);
  const base = keep(realpathSync(mkdtempSync(join(tmpdir(), 'pi-base-'))));
  cpSync(head, base, { recursive: true });
  rmSync(join(head, EXTENSION));
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).toMatch(/pi pre-tool-use|pi stop/);
  cpSync(join(base, EXTENSION), join(head, EXTENSION));
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).not.toMatch(/\bpi (pre-tool-use|stop)\b/);
  writeFileSync(join(head, SETTINGS), '{ "extensions": ["-extensions/ivk.js"] }\n');
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).toMatch(/pi pre-tool-use|pi stop/);
});

test('an entry Pi normalises is refused, reported and fails the guard', async () => {
  const agent = approvedProject();
  const pi = await piAdapter();
  for (const entry of normalisedOff(agent)) {
    const content = `${JSON.stringify({ extensions: [entry] })}\n`;
    const r = pi.check({ toolName: 'write', input: { path: SETTINGS, content }, cwd: agent, root: agent }, agent);
    expect(r ?? 'let through', entry).toMatch(/pi pre-tool-use|pi stop/);
  }
  const head = fresh({}, PI_ONLY);
  cli(head, ['hooks', 'install']);
  const base = keep(realpathSync(mkdtempSync(join(tmpdir(), 'pi-base-'))));
  cpSync(head, base, { recursive: true });
  for (const entry of normalisedOff(head)) {
    writeFileSync(join(head, SETTINGS), `${JSON.stringify({ extensions: [entry] })}\n`);
    const status = cli(head, ['hooks', 'status']).stdout;
    expect(status, entry).toMatch(/^pi pre-tool-use\s+disabled\b/m);
    expect(status, entry).toMatch(/^pi stop\s+disabled\b/m);
    expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n'), entry).toMatch(/pi pre-tool-use|pi stop/);
  }
});
