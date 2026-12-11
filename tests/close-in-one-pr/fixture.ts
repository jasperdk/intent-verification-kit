import { execFileSync } from 'node:child_process';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

/** The canonical capability `cap`: outcome `O`, constraint `A`, spec `SPEC_OK`. */
export const CANONICAL = {
  'openintend/intents/cap/intent.md': INTENT_OK,
  'openintend/intents/cap/spec.md': SPEC_OK,
  'openintend/intents/cap/capability.yaml': 'risk: standard\n',
};

const changeYaml = (id: string) =>
  `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\nperformers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n`;

/**
 * `c1`: a delta on `cap` that modifies outcome `O`, adds outcome `N` and replaces the
 * Domain Context. Its named items are `Outcome "O"` and `Outcome "N"`.
 */
export const C1 = {
  'openintend/changes/c1/change.yaml': changeYaml('c1'),
  'openintend/changes/c1/intents/cap/delta.md':
    '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n' +
    '## ADDED Outcomes\n### Outcome: N\nA new thing is true.\n' +
    '## REPLACED Domain Context\nd2\n',
  'openintend/changes/c1/specs/cap/delta.md':
    '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work otherwise.\n' +
    '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
    '## ADDED Criteria\n### Criterion: CN\nServes: N\nIt SHALL do n.\n' +
    '#### Scenario: SN\n- WHEN x\n- THEN y\n- CHECK: `check-n`\n',
};

/** `c2`: an unrelated delta on `cap` that adds constraint `B`. */
export const C2 = {
  'openintend/changes/c2/change.yaml': changeYaml('c2'),
  'openintend/changes/c2/intents/cap/delta.md': '# Delta: cap\n## ADDED Constraints\n### Constraint: B\ny\n',
  'openintend/changes/c2/specs/cap/delta.md':
    '# Spec delta: cap\n## ADDED Constraint Checks\n### Constraint: B\n- CHECK: `check-b`\n',
};

/** A project with the canonical capability and the given changes. */
export const deltaProject = (...changes: Array<Record<string, string>>) =>
  project(Object.assign({}, CANONICAL, ...changes));

/** Run git in a folder as a test user. */
export function git(cwd: string, ...args: string[]): string {
  // No background maintenance: it makes and removes files under .git while a test reads them.
  return execFileSync('git', ['-c', 'maintenance.auto=false', '-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** Make a folder a git repository on branch main with everything committed. */
export function commitAll(cwd: string, message = 'commit'): void {
  try {
    git(cwd, 'rev-parse', '--git-dir');
  } catch {
    git(cwd, 'init', '-q', '-b', 'main');
  }
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '--allow-empty', '-m', message);
}
