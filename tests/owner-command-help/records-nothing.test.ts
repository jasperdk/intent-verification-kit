// owner-command-help: the help of an owner command prints the usage, exits 0 and leaves the
// project as it was, inside a project and outside one. The hook lets the help through, so
// this pins what the help does.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { cli } from '../helpers/cli.js';
import { flow2Files, project, snapshot } from '../helpers/project.js';

vi.setConfig({ testTimeout: 120_000 });

const OWNER = ['approve', 'accept', 'verdict', 'override'];

function git(root: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

/** The commits and the branches of a repository. */
const history = (root: string) => ({ commits: git(root, 'log', '--all', '--format=%H %s'), refs: git(root, 'for-each-ref', '--format=%(refname) %(objectname)') });

test('the help of an owner command records nothing', () => {
  // A project with an open change that waits for its approval, committed.
  const inProject = project(flow2Files('demo'));
  git(inProject, 'init', '-q', '-b', 'main');
  git(inProject, 'add', '-A');
  git(inProject, 'commit', '-q', '-m', 'init');
  // A folder that is no project and no repository.
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-no-project-')));

  for (const root of [inProject, outside]) {
    const where = root === inProject ? 'in a project' : 'outside a project';
    const refs = root === inProject ? history(root) : null;
    // Every file, the repository's own included.
    const before = snapshot(root);
    for (const c of OWNER) {
      for (const args of [[c, '--help'], [c, '-h'], ['help', c]]) {
        // The input is not a terminal: the help asks nothing.
        const r = cli(root, args);
        const call = `ivk ${args.join(' ')} ${where}`;
        expect(r.exitCode, `${call}: ${r.stderr}`).toBe(0);
        expect(r.stdout, call).toContain(`Usage: ivk ${c}`);
        expect(r.stdout, call).toMatch(/-h, --help\s+display help for command/);
        expect(r.stderr, call).toBe('');
        expect(snapshot(root), `${call}: no file differs`).toEqual(before);
      }
    }
    if (refs !== null) {
      expect(history(root), `${where}: no commit and no branch differs`).toEqual(refs);
      expect(git(root, 'status', '--porcelain'), `${where}: nothing to commit`).toBe('');
    }
  }
});
