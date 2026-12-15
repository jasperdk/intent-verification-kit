// Shared setup of the carried-edits tests: one capability, an approved change `h` that
// rewords the first line of outcome `O`, and changes that reword its second line and are
// archived, on the default branch or in the branch itself.
import { expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { commitAll, git, onMain, withOrigin } from '../lasting-decisions/setup.js';

export { commitAll, git, onMain, withOrigin, write };

export const LINE1 = 'Something is true.';
export const LINE2 = 'It holds on every day of the week.';

/** The canonical intent: outcome `O` in two lines and outcome `P`; every row is checked by a command. */
export const outcomeO = (line1: string, line2: string) => `### Outcome: O\n${line1}\n${line2}\n`;
export const intentWith = (o: string) =>
  '# T\n## Intent\nwhy\n## Domain Context\nd\n' +
  `## Outcomes\n${o}### Outcome: P\nAnother thing holds.\n` +
  '## Constraints\n### Constraint: X\nIt is fast.\n' +
  '## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n';
export const INTENT = intentWith(outcomeO(LINE1, LINE2));

const criterion = (name: string, serves: string, check: string) =>
  `### Criterion: ${name}\nServes: ${serves}\nIt SHALL work.\n#### Scenario: S of ${name}\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${check}\`\n`;
export const SPEC =
  `# Spec: cap\n## Criteria\n${criterion('C', 'O', 'check-c')}${criterion('CP', 'P', 'check-p')}` +
  '## Constraint Checks\n### Constraint: X\n- CHECK: `check-x`\n';

export const INTENT_FILE = 'ivk/intents/cap/intent.md';
export const LEDGER = 'ivk/ledger.jsonl';
export const NOW = new Date('2026-12-14T10:00:00Z');

export const canonical = {
  [INTENT_FILE]: INTENT,
  'ivk/intents/cap/spec.md': SPEC,
  'ivk/intents/cap/capability.yaml': 'risk: high\n',
};

export const changeYaml = (id: string, risk = 'high') =>
  `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\nperformers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n`;

/** A change on `cap` that modifies outcome `O` to the two lines, with a spec delta of its own check. */
export function deltaChange(id: string, line1: string, line2: string): Record<string, string> {
  const dir = `ivk/changes/${id}`;
  return {
    [`${dir}/change.yaml`]: changeYaml(id),
    [`${dir}/intents/cap/delta.md`]: deltaText(line1, line2),
    [`${dir}/specs/cap/delta.md`]: `# Spec delta: cap\n## MODIFIED Criteria\n${criterion('C', 'O', `check-${id}`)}`,
  };
}
export const deltaText = (line1: string, line2: string) => `# Delta: cap\n## MODIFIED Outcomes\n${outcomeO(line1, line2)}`;

/** `h`: its own words in the first line. */
export const H_LINE1 = 'Something is true and fair.';
export const H = deltaChange('h', H_LINE1, LINE2);
/** `m`: rewords the second line in two places. */
export const M_LINE2 = 'It holds on each day of the year.';
export const M = deltaChange('m', LINE1, M_LINE2);
/** `m2`, on top of `m`: one more word in the second line. */
export const M2_LINE2 = 'It holds on each day of the whole year.';
export const M2 = deltaChange('m2', LINE1, M2_LINE2);

export const H_DELTA = 'ivk/changes/h/intents/cap/delta.md';
export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

export function verify(root: string, id: string): void {
  const r = runVerify({ cwd: root, change: id, runner: passingRunner });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
}

export function archive(root: string, id: string) {
  return runArchive({ cwd: root, change: id, runner: passingRunner, now: NOW });
}

/** Approve, verify and archive a change: every row is checked, so no acceptance is asked. */
export function archived(root: string, id: string): void {
  approveIntentAs(root, id);
  verify(root, id);
  const r = archive(root, id);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
}

export const gate = (root: string, id = 'h') => runGate({ cwd: root, change: id, step: 'intent' });
export const gateJson = (root: string, id = 'h') =>
  JSON.parse(runGate({ cwd: root, change: id, step: 'intent', json: true }).stdout) as Record<string, unknown>;

/**
 * `h` approved; on the default branch `m` is archived (and `m2` on top of it, with
 * `twice`), and the branch `work` has merged it. `h`'s files are as approved.
 */
export function afterMainArchive(opts: { twice?: boolean; files?: Record<string, string>; approve?: string[] } = {}): string {
  const root = project({ ...canonical, ...H, ...M, ...(opts.files ?? {}) });
  for (const id of ['h', ...(opts.approve ?? [])]) approveIntentAs(root, id);
  withOrigin(root);
  onMain(root, () => {
    archived(root, 'm');
    if (opts.twice) {
      write(root, M2);
      archived(root, 'm2');
    }
  });
  git(root, 'merge', '-q', '--no-edit', 'origin/main');
  return root;
}

/** Write `h`'s delta with the two lines. */
export const writeH = (root: string, line1: string, line2: string) => write(root, { [H_DELTA]: deltaText(line1, line2) });
