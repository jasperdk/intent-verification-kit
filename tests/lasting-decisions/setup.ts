// Shared setup of the lasting-decisions tests: a small project with two capabilities,
// changes on them, and a remote. Everything is reached through the commands and the
// gates, so that a test fails for what Intent Verification Kit does, not for a missing export.
import { expect } from 'vitest';
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Gate2, flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { readRuns } from '../../src/verify/record.js';
import { commitAll, git } from '../close-in-one-pr/fixture.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

export { commitAll, git };

/**
 * The canonical intent of a capability: outcome `O`, constraints `A`, `E` and `X`, at
 * high risk. `A` and `E` are checked by nobody, `X` by a command.
 */
export const INTENT =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n' +
  '## Outcomes\n### Outcome: O\nSomething is true.\n' +
  '## Constraints\n### Constraint: A\nIt reads well.\n### Constraint: E\nIt looks well.\n### Constraint: X\nIt is fast.\n' +
  '## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n';

export const SPEC =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
  '## Constraint Checks\n### Constraint: A\n- CHECK: none (read by hand)\n### Constraint: E\n- CHECK: none (looked at by hand)\n' +
  '### Constraint: X\n- CHECK: `check-x`\n';

export const canonicalOf = (capability: string) => ({
  [`openintend/intents/${capability}/intent.md`]: INTENT,
  [`openintend/intents/${capability}/spec.md`]: SPEC.replace('# Spec: cap', `# Spec: ${capability}`),
  [`openintend/intents/${capability}/capability.yaml`]: 'risk: high\n',
});

/** The files of a `flow: 2` change on one capability, from the bodies of its two deltas. */
export function deltaChange(
  id: string,
  deltas: { intent?: string; spec?: string; capability?: string; risk?: string },
): Record<string, string> {
  const { intent, spec, capability = 'cap', risk = 'high' } = deltas;
  const dir = `openintend/changes/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\nperformers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n`,
    ...(intent === undefined ? {} : { [`${dir}/intents/${capability}/delta.md`]: `# Delta: ${capability}\n${intent}` }),
    ...(spec === undefined ? {} : { [`${dir}/specs/${capability}/delta.md`]: `# Spec delta: ${capability}\n${spec}` }),
  };
}

export const criterion = (name: string, serves: string, says: string, check: string) =>
  `### Criterion: ${name}\nServes: ${serves}\n${says}\n#### Scenario: S of ${name}\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${check}\`\n`;

/** `h`: modifies outcome `O` and criterion `C`, adds outcome `N` and criterion `CN`. */
export const H = deltaChange('h', {
  intent: '## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n## ADDED Outcomes\n### Outcome: N\nA new thing is true.\n',
  spec:
    `## MODIFIED Criteria\n${criterion('C', 'O', 'It SHALL work otherwise.', 'check-s2')}` +
    `## ADDED Criteria\n${criterion('CN', 'N', 'It SHALL do n.', 'check-n')}`,
});

/** `u`: an unrelated change on the same capability: it adds constraint `B` with a check. */
export const U = deltaChange('u', {
  intent: '## ADDED Constraints\n### Constraint: B\nIt is small.\n',
  spec: '## ADDED Constraint Checks\n### Constraint: B\n- CHECK: `check-b`\n',
});

/** `m`: alters outcome `O`, which `h` names. */
export const M = deltaChange('m', {
  intent: '## MODIFIED Outcomes\n### Outcome: O\nSomething is always true.\n',
  spec: `## MODIFIED Criteria\n${criterion('C', 'O', 'It SHALL always work.', 'check-s')}`,
});

export const projectWith = (...changes: Array<Record<string, string>>) => project(Object.assign({}, canonicalOf('cap'), ...changes));

export const NOW = new Date('2026-12-10T10:00:00Z');
export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
export const INTENT_FILE = 'openintend/intents/cap/intent.md';
export const SPEC_FILE = 'openintend/intents/cap/spec.md';
export const LEDGER = 'openintend/ledger.jsonl';

export const verify = (root: string, change: string) => {
  const r = runVerify({ cwd: root, change, runner: passingRunner });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
};
export const archive = (root: string, change: string) => runArchive({ cwd: root, change, runner: passingRunner, now: NOW });

/** Approve, verify and, unless told otherwise, accept a change as a labelled test reviewer. */
export function ready(root: string, id: string, accept = true): void {
  approveIntentAs(root, id);
  verify(root, id);
  if (accept) decideAs(root, id, 'accept-with-gaps', 'read by hand');
}

/** A change taken all the way into the archive. */
export function archived(root: string, id: string): void {
  ready(root, id);
  const r = archive(root, id);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
}

export function gatesOf(root: string, id: string): Record<'intent' | 'accept' | 'archive', Gate2> {
  const change = loadChange(root, id);
  return flowGates(change, changeHashes(change), readRuns(change.dir));
}

/** A bare `origin` whose HEAD names `main`, holding what the project has now; the project moves to branch `work`. */
export function withOrigin(root: string): string {
  commitAll(root, 'start');
  const bare = join(realpathSync(mkdtempSync(join(tmpdir(), 'openintend-origin-'))), 'origin.git');
  git(root, 'clone', '-q', '--bare', root, bare);
  git(root, 'remote', 'add', 'origin', bare);
  git(root, 'fetch', '-q', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'checkout', '-q', '-b', 'work');
  return bare;
}

/** Do something on `main`, commit and push it, and come back to `work` with it fetched. */
export function onMain(root: string, act: () => void, message = 'meanwhile on main'): void {
  git(root, 'checkout', '-q', 'main');
  act();
  commitAll(root, message);
  git(root, 'push', '-q', 'origin', 'main');
  git(root, 'checkout', '-q', 'work');
  git(root, 'fetch', '-q', 'origin');
}

export const snapshotOf = (root: string) => snapshot(join(root, 'openintend'));
