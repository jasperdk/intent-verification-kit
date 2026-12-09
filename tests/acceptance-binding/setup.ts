// Shared setup of the acceptance-binding tests: a `high` change with an unchecked row,
// its intent approved and verified, so that an acceptance is asked.
import { expect } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runAccept } from '../../src/commands/accept.js';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs, fakeTerminal } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

export const C = 'openintend/changes/c1';
export const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
export { SPEC_OK, SPEC_UNCHECKED };

/** A project with source files and a `high` change `c1`; by default constraint A is unchecked. */
export function highProject(spec = SPEC_UNCHECKED, risk = 'high'): string {
  return project({
    ...flow2Files('c1', { risk, intent: HIGH_INTENT, spec }),
    'src/a.ts': 'export const a = 1;\n',
    'src/b.ts': 'export const b = 1;\n',
  });
}

/** The project with its intent approved and one passing verify run. */
export function verified(spec = SPEC_UNCHECKED, risk = 'high'): string {
  const root = highProject(spec, risk);
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  return root;
}

/** The project verified and accepted with gaps. */
export function accepted(): string {
  const root = verified();
  decideAs(root, 'c1', 'accept-with-gaps', 'read by hand');
  return root;
}

// Answers: the name, the number of the choice, then the numbers of the reasons.
export const ACCEPT_WITH_GAPS = ['Ada', '1', '1'];

export async function accept(root: string, answers = ACCEPT_WITH_GAPS) {
  const terminal = fakeTerminal(answers);
  const r = await runAccept({ cwd: root, change: 'c1', terminal, defaultName: () => null });
  return { ...r, shown: terminal.output() };
}

export function archive(root: string, json = false) {
  return runArchive({ cwd: root, change: 'c1', runner: passingRunner, json, now: new Date('2026-12-09T10:00:00Z') });
}

export const decisions = (root: string) => loadChange(root, 'c1').decisions;
