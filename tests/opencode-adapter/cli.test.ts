// opencode-adapter: `ivk hook opencode pre-tool-use` through the built binary.
import { expect, test, vi } from 'vitest';
import { cli } from '../helpers/cli.js';
import { fresh } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const hook = (root: string, input: string) => cli(root, ['hook', 'opencode', 'pre-tool-use'], input);
const call = (root: string, tool: string, input: unknown) => JSON.stringify({ tool, input, codemode: false, directory: root, root });

test('pre-tool-use exits 2 on a refusal and 0 otherwise', () => {
  const root = fresh();
  const refused = hook(root, call(root, 'shell', { command: 'ivk approve demo intent' }));
  expect(refused.exitCode).toBe(2);
  expect(refused.stderr).toMatch(/Rule 1 in AGENTS\.md/);
  expect(refused.stdout).toBe('');
  const allowed = hook(root, call(root, 'shell', { command: 'npm test' }));
  expect(allowed).toEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('unreadable input is refused as a hook failure', () => {
  const root = fresh();
  const inputs = [
    'not json {',
    '[]',
    JSON.stringify({ input: { command: 'ls' } }),
    call(root, 'shell', { command: ['ls'] }),
    call(root, 'edit', { oldString: 'a', newString: 'b' }),
    call(root, 'write', { path: 'src/a.ts' }),
    call(root, 'patch', {}),
  ];
  for (const input of inputs) {
    const r = hook(root, input);
    expect(r.exitCode, input).toBe(2);
    expect(r.stderr, input).toMatch(/could not read its input/);
    expect(r.stderr, input).toMatch(/hook failing, not a rule being broken/);
  }
});
