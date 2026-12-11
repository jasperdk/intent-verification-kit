import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { OWNER_COMMANDS } from '../../src/process-rules.js';
import { approveAs } from '../helpers/cli.js';
import { changeFiles, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// The rules take plain values: a shell command, or a path and the file it would leave.
// Nothing in them knows a harness's input format.

test('a shell command that records an approval is refused, and verify is allowed', () => {
  expect(checkCommand('ivk approve demo')).toMatch(/Rule 1/);
  expect(checkCommand('ivk verify demo')).toBeNull();
});

const RUNNERS = [
  'npx', 'npx --yes', 'npm exec --', 'npm x --', 'pnpm dlx', 'pnpm exec', 'yarn dlx', 'bunx', 'bun x',
];
const PACKAGES = ['ivk', 'openintend', 'intent-verification-kit'];
const VERSIONS = ['', '@latest', '@1.2', '@^1.2.3'];

test.each(RUNNERS)('an owner-only command is refused through a package with a version: %s', (runner) => {
  for (const name of PACKAGES) {
    for (const version of VERSIONS) {
      const program = `${runner} ${name}${version}`;
      for (const command of [...OWNER_COMMANDS, 'review', 'override']) expect(checkCommand(`${program} ${command} demo`), `${program} ${command}`).toMatch(/Rule 1/);
      expect(checkCommand(`cd x && sh -c "${program} approve demo"`), program).toMatch(/Rule 1/);
      // The package by its version, the command by its name.
      expect(checkCommand(`npx --package=${name}${version} ${name} approve demo`), program).toMatch(/Rule 1/);
      expect(checkCommand(`npx -p ${name}${version} ${name} approve demo`), program).toMatch(/Rule 1/);
      for (const command of ['verify demo', 'archive demo', 'fidelity demo', 'hooks install']) {
        expect(checkCommand(`${program} ${command}`), `${program} ${command}`).toBeNull();
      }
    }
  }
});

test.each([
  'npm install --save-dev ivk@latest',
  'bun add ivk@latest',
  'npx prettier@3 --write approve.md',
  'npx vitest@5 run approve',
  'pnpm dlx create-ivk@latest accept',
  'yarn dlx my-openintend@2 verdict demo met',
  'bunx ivkit@1 approve demo',
  'bun run approve',
  'npx approve@1 demo',
  'npx @scope/tool@2 override demo',
  'git commit -m "docs: how to run ivk@latest approve demo"',
])('an ordinary command or another package with a version is allowed: %s', (command) => {
  expect(checkCommand(command)).toBeNull();
});

test('a write to the ledger or an approved file is refused; other files are allowed', () => {
  const root = project(changeFiles('demo'));
  approveAs(root, 'demo', ['intent']);
  expect(checkWrite(root, join(root, 'openintend/ledger.jsonl'), '')).toMatch(/Rule 4/);
  expect(checkWrite(root, 'openintend/changes/demo/intents/cap/intent.md', 'x')).toMatch(/Rule 2/);
  expect(checkWrite(root, 'src/x.ts', 'x')).toBeNull();
});

test('a write whose result is unknown is still checked by its path', () => {
  const root = project();
  expect(checkWrite(root, 'openintend/ledger.jsonl', undefined)).toMatch(/Rule 4/);
  expect(checkWrite(root, 'notes.md', undefined)).toBeNull();
});
