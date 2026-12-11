import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { write } from './project.js';
import { environment } from './remote.js';

const WHO = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'openintend-git-config-')));

/** The steps of a fixture after which git would start its maintenance in the background. */
const starting = (env: NodeJS.ProcessEnv, steps: string[]): string[] => {
  const base = temp();
  const root = join(base, 'work');
  const git = (...args: string[]) => spawnSync('git', args, { cwd: root, env: { ...env, GIT_TRACE: '1' }, encoding: 'utf8' });
  execFileSync('git', ['init', '-q', '-b', 'main', root], { env });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', join(base, 'origin.git')], { env });
  write(root, { a: 'a' });
  git('add', '-A');
  const commands: Record<string, string[]> = {
    commit: ['commit', '-qm', 'a'],
    push: ['push', '-q', '../origin.git', 'main'],
    fetch: ['fetch', '-q', '../origin.git', 'main'],
  };
  return Object.keys(commands).filter((step) => {
    const r = git(...commands[step]);
    expect(r.status, r.stderr).toBe(0);
    return steps.includes(step) && /start_command: .*\b(maintenance|gc)\b/.test(r.stderr);
  });
};

// Background maintenance moves and removes files under .git while the next command, or the
// test, reads or clones the folder: the test then fails now and then with "No such file".
test('git starts no background maintenance in a test: the plain environment and that of the owner steps', () => {
  expect(starting({ ...process.env, ...WHO }, ['commit', 'push', 'fetch'])).toEqual([]);
  expect(starting(environment(temp()), ['commit', 'push', 'fetch'])).toEqual([]);
});

test('git starts no background maintenance in a repository whose fixture takes no config file', () => {
  const env = { ...process.env, ...WHO, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  // A push starts it in the receiving repository, which only a config file reaches.
  expect(starting(env, ['commit', 'fetch'])).toEqual([]);
});
