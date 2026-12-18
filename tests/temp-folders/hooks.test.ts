// #616: the hooks make no temporary folder: a call they let through, one they refuse and
// `ivk hooks install` leave the temporary folder as they found it.
import { spawnSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { BIN } from '../helpers/build.js';
import { project } from '../helpers/project.js';
import { emptyTemp, ivk, left, withTemp } from './fixture.js';

function hook(root: string, temp: string, call: unknown) {
  const r = spawnSync(process.execPath, [BIN, 'hook', 'claude-code', 'pre-tool-use'], {
    cwd: root,
    input: JSON.stringify(call),
    encoding: 'utf8',
    env: withTemp(temp, { ...process.env, CLAUDE_PROJECT_DIR: root }),
  });
  return r.status;
}

test('a hook call let through, one refused and hooks install leave no temporary folder', () => {
  const root = project();
  const temp = emptyTemp();
  expect(ivk(root, temp, 'hooks', 'install').exitCode).toBe(0);
  expect(hook(root, temp, { cwd: root, tool_name: 'Bash', tool_input: { command: 'ls' } })).toBe(0);
  expect(hook(root, temp, { cwd: root, tool_name: 'Edit', tool_input: { file_path: `${root}/ivk/ledger.jsonl`, old_string: '', new_string: 'x' } })).toBe(2);
  expect(left(temp)).toEqual([]);
});
