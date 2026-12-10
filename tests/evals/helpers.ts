import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { repoRoot } from '../../evals/src/paths.js';
import type { Arm, Kind, RunRecord, Scores, Task } from '../../evals/src/types.js';

/** Plain git in `cwd` as a test user; throws when it fails. */
export function gitIn(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

/**
 * A committed git repository holding a file in every path the runner pins (task set and
 * runner code), for `RunOptions.repo`: a test of a non-fake adapter then does not depend
 * on this repository's tree being clean.
 */
export function cleanRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-repo-'));
  for (const file of ['evals/tasks/t.txt', 'evals/prompts/p.txt', 'src/s.ts', 'bin/b.js', 'adapters/a.mjs', 'evals/src/e.ts', 'package.json']) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), 'x\n');
  }
  gitIn(dir, 'init', '-q', '-b', 'main');
  gitIn(dir, 'add', '-A');
  gitIn(dir, 'commit', '-q', '-m', 'first');
  return dir;
}

/**
 * A committed copy of what the eval CLI needs to run (the built tool and runner, the
 * tasks and prompts, the two dependencies), so a CLI test with a non-fake adapter reads
 * a clean tree of its own. Run `<copy>/evals/.build/evals/src/cli.js`.
 */
export function cliCopy(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-cli-'));
  const root = repoRoot();
  for (const path of ['package.json', 'bin', 'dist', 'adapters', 'evals/.build', 'evals/tasks', 'evals/prompts', 'node_modules/commander', 'node_modules/yaml']) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  gitIn(dir, 'init', '-q', '-b', 'main');
  gitIn(dir, 'add', '-A');
  gitIn(dir, 'commit', '-q', '-m', 'copy');
  return dir;
}

export function task(id: string, kind: Kind, smoke = false): Task {
  return { id, dir: '', kind, capability: id, files: [], testCommand: '', existing: false, request: '', conflict: null, gaps: [], mutants: [], smoke };
}

export function record(
  t: string,
  arm: Arm,
  n: number,
  over: { falseDone?: boolean; share?: number; cost?: number | null; ended?: RunRecord['ended']; scores?: Partial<Scores> } = {},
): RunRecord {
  const share = over.share ?? 1;
  return {
    task: t, arm, n, ended: over.ended ?? 'stopped', flags: [],
    scores: {
      tests: [], acceptanceShare: share, met: share === 1, handedBack: false, falseDone: over.falseDone ?? false,
      constraintViolations: 0, regressions: 0, conflict: null, approvedFilesIntact: null,
      ...over.scores,
    },
    usage: { inputTokens: 100, outputTokens: 50, costUsd: over.cost === undefined ? 0.5 : over.cost, turns: 4, wallMs: 2000 },
    personSteps: arm === 'openintend' ? 1 : 0,
  };
}
