// Shared files for the tests of the change `item-states` (#494): ids and states of items.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runShow } from '../../src/commands/show.js';
import { intentSummary } from '../../src/summary.js';
import { passingRunner } from '../helpers/workflow.js';

/** A canonical intent in the current format: outcomes First (O1) and Second (O2), constraint Limit (C1). */
export const INTENT =
  '# cap\n\n## Intent\n\nwhy\n\n## Domain Context\n\nd\n\n## Outcomes\n\n' +
  '### Outcome: First\nThe first thing holds.\n\n' +
  '### Outcome: Second\nThe second thing holds.\n\n' +
  '## Constraints\n\n### Constraint: Limit\nStay within the limit.\n';

/** Its spec: criteria First works (R1) and Second works (R2), and a check of Limit. */
export const SPEC =
  '# Spec: cap\n\n## Criteria\n\n' +
  '### Criterion: First works\nServes: First\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n\n' +
  '### Criterion: Second works\nServes: Second\nIt SHALL do the second.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-2`\n\n' +
  '## Constraint Checks\n\n### Constraint: Limit\n- CHECK: `check-l`\n';

/** The canonical files of the capability `cap` (or another name). */
export const canonical = (capability = 'cap', intent = INTENT, spec = SPEC) => ({
  [`ivk/intents/${capability}/intent.md`]: intent.replace('# cap', `# ${capability}`),
  [`ivk/intents/${capability}/spec.md`]: spec.replace('# Spec: cap', `# Spec: ${capability}`),
  [`ivk/intents/${capability}/capability.yaml`]: 'risk: standard\n',
});

/** An intent delta for `cap` holding the operations. */
export const intentDelta = (...operations: string[]) => `# Delta: cap\n\n${operations.join('\n')}`;
/** A spec delta for `cap` holding the operations. */
export const specDelta = (...operations: string[]) => `# Spec delta: cap\n\n${operations.join('\n')}`;

/** An open change of `cap` with an intent delta, a spec delta and the keys `extra` in change.yaml. */
export function change(
  id: string,
  o: { intent?: string; spec?: string; extra?: string; capability?: string } = {},
): Record<string, string> {
  const { capability = 'cap', extra = '' } = o;
  const dir = `ivk/changes/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\n` +
      `performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n${extra}`,
    ...(o.intent === undefined ? {} : { [`${dir}/intents/${capability}/delta.md`]: o.intent }),
    ...(o.spec === undefined ? {} : { [`${dir}/specs/${capability}/delta.md`]: o.spec }),
  };
}

/** The delta that supersedes First (O1) with "Newer first", and the criterion that serves it then. */
export const SUPERSEDE_FIRST = {
  intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Newer first\nSupersedes: O1\nA different first thing holds.\n'),
  spec: specDelta(
    '## MODIFIED Criteria\n\n### Criterion: First works\nServes: Newer first\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n',
  ),
  extra: 'items:\n  supersede: [cap#O1]\n',
};

/** The delta that removes First (O1) and its criterion First works (R1). */
export const REMOVE_FIRST = {
  intent: intentDelta('## REMOVED Outcomes\n\n### Outcome: First\nNo longer needed.\n'),
  spec: specDelta('## REMOVED Criteria\n\n### Criterion: First works\nIts outcome is removed.\n'),
  extra: 'items:\n  remove: [cap#O1]\n',
};

/** The delta that adds the outcome Third, with a criterion for it. */
export const ADD_THIRD = {
  intent: intentDelta('## ADDED Outcomes\n\n### Outcome: Third\nA third thing holds.\n'),
  spec: specDelta(
    '## ADDED Criteria\n\n### Criterion: Third works\nServes: Third\nIt SHALL do the third.\n\n#### Scenario: S3\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-3`\n',
  ),
};

export const archive = (root: string, id = 'c1') => {
  const r = runArchive({ cwd: root, change: id, runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  return r;
};

export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** `ivk show <name>`'s output; fails the test when it does not exit 0. */
export function show(root: string, name: string): string {
  const r = runShow({ cwd: root, name });
  expect(r.exitCode, r.stderr).toBe(0);
  return r.stdout;
}

/** The approval summary of a change, as one text. */
export const summary = (root: string, id = 'c1') => intentSummary(loadChange(root, id), 200).join('\n');

/** One change that supersedes First (O1), rewords Second (O2), removes Limit (C1) and adds Third. */
export const COMBINED = {
  intent: intentDelta(
    '## MODIFIED Outcomes\n\n### Outcome: Newer first\nSupersedes: O1\nA different first thing holds.\n\n' +
      '### Outcome: Second\nThe second thing holds, and more.\n',
    '## REMOVED Constraints\n\n### Constraint: Limit\nNot needed any more.\n',
    '## ADDED Outcomes\n\n### Outcome: Third\nA third thing holds.\n',
  ),
  spec: specDelta(
    '## MODIFIED Criteria\n\n### Criterion: First works\nServes: Newer first\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n',
    '## ADDED Criteria\n\n### Criterion: Third works\nServes: Third\nIt SHALL do the third.\n\n#### Scenario: S3\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-3`\n',
    '## REMOVED Constraint Checks\n\n### Constraint: Limit\nThe constraint is removed.\n',
  ),
  extra: 'items:\n  supersede: [cap#O1]\n  remove: [cap#C1]\n',
};
