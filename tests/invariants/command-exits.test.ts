import { rmSync } from 'node:fs';
import fc from 'fast-check';
import { test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runLedger } from '../../src/commands/ledger.js';
import { runShow } from '../../src/commands/show.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import type { CommandResult } from '../../src/project.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { countingClock } from './support/clock.js';
import { checkInvariant } from './support/run.js';
import { INTENT_DELTA_OK, ledgerText, markdownText, SPEC_DELTA_OK, yamlText } from './support/text.js';

const ID = 'f';
const DIR = `openintend/changes/${ID}`;
const CANONICAL = 'openintend/intents/cap';

/** `INTENT_OK` with the two elements a high-risk intent also needs. */
const INTENT = `${INTENT_OK}## Out of Scope
Nothing else.
## Ethical Considerations
Nobody is harmed.
`;

const CHANGE_YAML = flow2Files(ID)[`${DIR}/change.yaml`];
const VERIFY_YAML =
  'runs:\n  - n: 1\n    at: 2026-01-01T00:00:00.000Z\n    by: verify\n    intent: aa\n    spec: bb\n' +
  '    checks: 2\n    passed: 2\n    failed: 0\n    unchecked: 0\n    ok: true\n';
const CONFIG_YAML = 'version: 1\ndefault_risk: standard\nverify:\n  timeout_seconds: 5\n';

/** The files a command reads, each with a generator of what it might hold instead. */
const FILES: Record<string, fc.Arbitrary<string>> = {
  [`${DIR}/change.yaml`]: yamlText(
    ['id', 'risk', 'flow', 'implementer', 'created', 'corrects', 'capabilities', 'performers', 'approvals', 'reviews'],
    [CHANGE_YAML],
  ),
  [`${DIR}/verify.yaml`]: yamlText(['runs', 'n', 'at', 'by', 'intent', 'spec', 'checks', 'passed', 'failed', 'unchecked', 'ok'], [VERIFY_YAML]),
  [`${DIR}/intents/cap/intent.md`]: markdownText,
  [`${DIR}/intents/cap/delta.md`]: fc.oneof(markdownText, fc.constant(INTENT_DELTA_OK)),
  [`${DIR}/specs/cap/spec.md`]: markdownText,
  [`${DIR}/specs/cap/delta.md`]: fc.oneof(markdownText, fc.constant(SPEC_DELTA_OK)),
  [`${DIR}/fidelity.md`]: markdownText,
  [`${DIR}/progress.md`]: markdownText,
  [`${CANONICAL}/intent.md`]: fc.oneof(markdownText, fc.constant(INTENT_OK)),
  [`${CANONICAL}/spec.md`]: fc.oneof(markdownText, fc.constant(SPEC_OK)),
  [`${CANONICAL}/capability.yaml`]: yamlText(['risk'], ['risk: high\n', 'risk: standard\n']),
  'openintend/config.yaml': yamlText(['version', 'default_risk', 'verify', 'timeout_seconds', 'force_high'], [CONFIG_YAML]),
  'openintend/ledger.jsonl': ledgerText,
};

const damagedFiles = fc.dictionary(fc.constantFrom(...Object.keys(FILES)), fc.nat(), { minKeys: 1, maxKeys: 3 }).chain((picked) =>
  fc.record(Object.fromEntries(Object.keys(picked).map((path) => [path, FILES[path]]))),
);

const scenario = fc.record({
  /** How far the change got before the damage: untouched, approved, or verified. */
  stage: fc.constantFrom('new', 'approved', 'verified'),
  risk: fc.constantFrom('low', 'standard', 'high'),
  files: damagedFiles,
  json: fc.boolean(),
});

type Scenario = { stage: string; risk: string; files: Record<string, string>; json: boolean };

const show = ([s]: [Scenario]) =>
  [`a ${s.stage} change at risk ${s.risk}${s.json ? ', commands with --json' : ''}`]
    .concat(Object.entries(s.files).map(([path, text]) => `${path} = ${JSON.stringify(text)}`))
    .join('\n');

// exit-codes: a command that reads a damaged project returns exit 0, 1 or 2 and does not throw.
// Each case builds a project on disk and runs thirteen commands; the time limit allows for a slow disk.
test('commands that read generated project files exit 0, 1 or 2', () => {
  const reach = { 'exit-0': 0, 'exit-1': 0, 'exit-2': 0 };
  const steps = { validate: 0, status: 0, gate: 0, show: 0, verify: 0, ledger: 0, archive: 0 };

  const property = fc.property(scenario, ({ stage, risk, files, json }) => {
    const root = project(flow2Files(ID, { risk, intent: INTENT }));
    try {
      if (stage === 'approved') approveIntentAs(root, ID);
      if (stage === 'verified') makeVerified(root, ID);
      write(root, files);

      const now = countingClock();
      const commands: Array<[keyof typeof steps, () => CommandResult]> = [
        ['validate', () => runValidate({ cwd: root, json })],
        ['validate', () => runValidate({ cwd: root, path: DIR, json })],
        ['status', () => runStatus({ cwd: root, json })],
        ['status', () => runStatus({ cwd: root, change: ID, json })],
        ['gate', () => runGate({ cwd: root, change: ID, step: 'intent', json })],
        ['gate', () => runGate({ cwd: root, change: ID, step: 'review', json })],
        ['gate', () => runGate({ cwd: root, change: ID, step: 'archive', json })],
        ['show', () => runShow({ cwd: root, name: ID, json })],
        ['show', () => runShow({ cwd: root, name: 'cap', json })],
        ['ledger', () => runLedger({ cwd: root, json })],
        ['verify', () => runVerify({ cwd: root, json, runner: passingRunner })],
        ['verify', () => runVerify({ cwd: root, change: ID, json, now: now(), runner: passingRunner })],
        // Last: an archive that succeeds moves the change folder.
        ['archive', () => runArchive({ cwd: root, change: ID, json, now: now(), runner: passingRunner })],
      ];
      for (const [name, run] of commands) {
        let result: CommandResult;
        try {
          result = run();
        } catch (error) {
          throw new Error(`${name} threw: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
        }
        if (result.exitCode !== 0 && result.exitCode !== 1 && result.exitCode !== 2) {
          throw new Error(`${name} returned exit code ${String(result.exitCode)}`);
        }
        reach[`exit-${result.exitCode}`] += 1;
        steps[name] += 1;
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  checkInvariant('exit-codes', property, { runs: 100, reach, steps, show });
}, 120_000);
