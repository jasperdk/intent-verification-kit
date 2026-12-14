// full-rename: a project lives in ivk/, from the first command to an archive, and what
// is installed for agents and CI names only ivk.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { INTENT_OK, SPEC_OK, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

/** Every file under `root`, relative to it; `.git` is left out. */
function files(root: string, dir = ''): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = dir === '' ? entry.name : `${dir}/${entry.name}`;
    if (path === '.git') return [];
    return entry.isDirectory() ? files(root, path) : [path];
  });
}

const empty = () => realpathSync(mkdtempSync(join(tmpdir(), 'ivk-folder-')));

test('a new project lives in ivk from init to archive', () => {
  const root = empty();
  expect(cli(root, ['init']).exitCode).toBe(0);
  expect(cli(root, ['new', 'demo', '--capability', 'cap', '--implementer', 'agent:test']).exitCode).toBe(0);
  // Bound to red before green by default; this project is about where files go, not about red.
  const created = readFileSync(join(root, 'ivk/changes/demo/change.yaml'), 'utf8');
  write(root, {
    'ivk/changes/demo/change.yaml': created.replace('red: required\n', ''),
    'ivk/changes/demo/intents/cap/intent.md': INTENT_OK,
    'ivk/changes/demo/specs/cap/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'demo');
  expect(runVerify({ cwd: root, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'demo', runner: passingRunner }).exitCode).toBe(0);

  expect(readdirSync(root).sort()).toEqual(['AGENTS.md', 'ivk']);
  const made = files(root);
  expect(made.filter((path) => path !== 'AGENTS.md' && !path.startsWith('ivk/'))).toEqual([]);
  for (const path of ['ivk/config.yaml', 'ivk/ledger.jsonl', 'ivk/intents/cap/intent.md', 'ivk/intents/cap/spec.md']) expect(made).toContain(path);
  expect(made.some((path) => /^ivk\/changes\/archive\/[^/]+-demo\/change\.yaml$/.test(path))).toBe(true);
  expect(made.filter((path) => /openintend/i.test(path))).toEqual([]);
  expect(cli(root, ['status']).exitCode).toBe(0);
});

test('everything that is installed names only ivk', () => {
  const root = empty();
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  expect(cli(root, ['init']).exitCode).toBe(0);
  expect(cli(root, ['hooks', 'install', '--pre-push', '--base', 'origin/main']).exitCode).toBe(0);
  expect(cli(root, ['skills', 'install']).exitCode).toBe(0);

  const installed = [...files(root).filter((path) => !path.startsWith('ivk/')), '.git/hooks/pre-push'];
  expect(installed).toContain('AGENTS.md');
  expect(installed).toContain('.claude/settings.json');
  expect(readdirSync(join(root, '.github/workflows'))).toEqual(['ivk-guard.yml']);
  expect(readdirSync(join(root, '.claude/skills'))).toEqual(['ivk-spec']);
  for (const path of installed) {
    expect(statSync(join(root, path)).isFile(), path).toBe(true);
    expect(readFileSync(join(root, path), 'utf8'), path).not.toMatch(/openintend/i);
  }
  expect(readFileSync(join(root, '.github/workflows/ivk-guard.yml'), 'utf8')).toContain('--head .ivk-pr');
  expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toMatch(/<!-- ivk:begin [^\n]*-->[\s\S]*<!-- ivk:end -->/);

  // Each is current.
  const hooks = cli(root, ['hooks', 'status']);
  expect(hooks.exitCode, hooks.stdout).toBe(0);
  expect(cli(root, ['skills', 'status']).exitCode).toBe(0);
  expect(cli(root, ['init']).stdout).toContain('Nothing to do');
});
