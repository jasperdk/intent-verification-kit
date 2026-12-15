// inherited-rules (#466): an unchecked rule is asked about in the change that adds it, and never again.
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { INTENT_OK, project, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { change, checkOf, flat, read, recording, ruleSet, ruleSetInChange } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const UNCHECKED = { name: 'Readable by a person', body: 'Every message is readable by a person.', checks: ['none (only a person can judge it)'] };
/** A capability that holds the sections risk high asks for. */
const HIGH = INTENT_OK + '## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n';
const old = () => flat('old', 'high', HIGH);
const gates = (root: string, id: string) => {
  const c = loadChange(root, id);
  return flowGates(c, changeHashes(c), readRuns(c.dir));
};

test('an unchecked rule asks for an acceptance in the change that adds it', () => {
  const root = project({ ...old(), ...change('c1', 'capabilities: [old]\n', ruleSetInChange('rules', [UNCHECKED]), 'high') });
  approveIntentAs(root, 'c1');
  const verified = runVerify({ cwd: root, change: 'c1', runner: passingRunner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(0);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('ivk accept c1');
});

test('an inherited unchecked rule is listed and asks nothing', () => {
  const root = project({ ...old(), ...ruleSet('rules', [UNCHECKED]), ...change('c1', 'capabilities: [old]\n', {}, 'high') });
  approveIntentAs(root, 'c1');
  const verified = runVerify({ cwd: root, change: 'c1', runner: passingRunner });
  expect(verified.exitCode, verified.stdout + verified.stderr).toBe(0);
  const fidelity = read(root, 'ivk/changes/c1/fidelity.md');
  const section = fidelity.slice(Math.max(0, fidelity.search(/^## Inherited rules/m)));
  expect(fidelity).toMatch(/^## Inherited rules/m);
  expect(section).toContain('Readable by a person');
  expect(section).toContain('only a person can judge it');
  expect(section).toMatch(/unchecked/);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).not.toContain('ivk accept');
  const archived = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(archived.exitCode, archived.stdout + archived.stderr).toBe(0);
});

test('an added rule ends no decision and the archive runs its check', () => {
  const root = project({ ...old(), 'ivk/intents/old/spec.md': SPEC_UNCHECKED, ...change('c1', 'capabilities: [old]\n', {}, 'high') });
  makeVerified(root, 'c1');
  const before = gates(root, 'c1');
  expect(before.intent.open).toBe(true);
  expect(before.accept.open).toBe(true);

  write(root, ruleSet('rules', [{ name: 'Logs have a time' }]));
  const after = gates(root, 'c1');
  expect(after.intent.open, after.intent.reason).toBe(true);
  expect(after.accept.open, after.accept.reason).toBe(true);

  const { runner, calls } = recording();
  const archived = runArchive({ cwd: root, change: 'c1', runner });
  expect(archived.exitCode, archived.stdout + archived.stderr).toBe(0);
  expect(calls).toContain(checkOf('Logs have a time'));
});
