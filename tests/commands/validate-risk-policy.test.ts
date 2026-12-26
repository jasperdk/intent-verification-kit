import { expect, test, vi } from 'vitest';
import { runValidate } from '../../src/commands/validate.js';
import { parseIntentFile, requiredElements, validateIntentFile } from '../../src/intent/intent-file.js';
import type { Issue } from '../../src/intent/types.js';
import { DEFAULT_POLICY, readPolicy } from '../../src/risk-policy.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK as HELPER_INTENT, project, SPEC_OK, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

/** The helper's intent with an outcome that names something observable: these drafts get no draft finding (draft-checks). */
const INTENT_OK = HELPER_INTENT.replace('Something is true.', 'It prints `o`.');

const C = 'ivk/changes/c1';
const INTENT_FILE = `${C}/intents/cap/intent.md`;
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const SECURITY = 'risk:\n  high:\n    sections: [Intent, Domain Context, Outcomes, Constraints, Out of Scope, Ethical Considerations, Security]\n';
const config = (risk: string) => `version: 1\ndefault_risk: standard\n${risk}`;

type Report = { path: string; issues: Issue[] };
const reportOf = (root: string, path: string): Issue[] => {
  const out = JSON.parse(runValidate({ cwd: root, json: true }).stdout) as { files: Report[] };
  return out.files.find((f) => f.path === path)?.issues ?? [];
};
const codes = (issues: Issue[]) => issues.map((i) => `${i.level} ${i.code}`);

test('required sections: without a risk map the issues are today\'s', () => {
  const policy = readPolicy(undefined).policy;
  for (const text of ['# T\n', INTENT_OK, HIGH_INTENT, '# T\n## Intent\nwhy\n## Outcomes\n']) {
    for (const risk of ['low', 'standard', 'high'] as const) {
      expect(validateIntentFile(parseIntentFile(text, policy), risk, { policy })).toEqual(
        validateIntentFile(parseIntentFile(text), risk),
      );
    }
  }
  expect(requiredElements('standard')).toEqual(['Intent', 'Domain Context', 'Outcomes']);
  expect(requiredElements('high', DEFAULT_POLICY)).toEqual([
    'Intent',
    'Domain Context',
    'Outcomes',
    'Constraints',
    'Out of Scope',
    'Ethical Considerations',
  ]);
});

test('required sections: a listed section is required at its class, missing or empty', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }), config(SECURITY));
  expect(codes(reportOf(root, INTENT_FILE))).toEqual(['error missing-element']);
  expect(reportOf(root, INTENT_FILE)[0].message).toBe('"## Security" is required at risk "high" and is missing.');
  expect(runValidate({ cwd: root }).exitCode).toBe(1);

  write(root, { [INTENT_FILE]: `${HIGH_INTENT}## Security\n<!-- later -->\n` });
  expect(codes(reportOf(root, INTENT_FILE))).toEqual(['error empty-element']);

  write(root, { [INTENT_FILE]: `${HIGH_INTENT}## security\nTokens never leave the server.\n` });
  expect(reportOf(root, INTENT_FILE)).toEqual([]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('required sections: a class the map leaves out keeps today\'s list, and the outcome rule holds whatever the list says', () => {
  // standard is not named: a standard change needs no Security.
  const standard = project(flow2Files('c1', { intent: INTENT_OK }), config(SECURITY));
  expect(reportOf(standard, INTENT_FILE)).toEqual([]);
  // high lists only Intent: the other five are not required, but at least one outcome is.
  const onlyIntent = project(
    flow2Files('c1', { risk: 'high', intent: '# T\n## Intent\nwhy\n' }),
    config('risk:\n  high:\n    sections: [Intent]\n'),
  );
  expect(codes(reportOf(onlyIntent, INTENT_FILE))).toEqual(['error no-outcome']);
  expect(requiredElements('high', readPolicy({ high: { sections: ['Intent'] } }).policy)).toEqual(['Intent', 'Outcomes']);
});

test('project section: read like a built-in section, no unknown-heading warning, listed in the required elements', () => {
  const policy = readPolicy({ standard: { sections: ['Intent', 'Domain Context', 'Privacy'] } }).policy;
  const text = `${INTENT_OK}## Privacy\nNo personal data is kept.\n`;
  const file = parseIntentFile(text, policy);
  expect(file.doc.sections.map((s) => s.name)).toContain('Privacy');
  expect(validateIntentFile(file, 'standard', { policy })).toEqual([]);
  // Without the policy the same heading is unknown.
  expect(codes(validateIntentFile(parseIntentFile(text), 'standard'))).toEqual(['warning unknown-heading']);
  expect(requiredElements('standard', policy)).toEqual(['Intent', 'Domain Context', 'Outcomes', 'Privacy']);
  expect(requiredElements('low', policy)).toEqual(['Intent']);
});

test('project section: a delta replaces it', () => {
  const { [INTENT_FILE]: _complete, ...change } = flow2Files('c1', { risk: 'high', intent: HIGH_INTENT });
  const root = project(
    {
      ...change,
      [`${C}/intents/cap/delta.md`]: '# Delta: cap\n\n## REPLACED Security\n\nNew rule.\n',
      'ivk/intents/cap/intent.md': `${HIGH_INTENT}## Security\nOld rule.\n`,
      'ivk/intents/cap/spec.md': SPEC_OK,
      'ivk/intents/cap/capability.yaml': 'risk: high\n',
    },
    config(SECURITY),
  );
  expect(reportOf(root, `${C}/intents/cap/delta.md`)).toEqual([]);
  // Without the section in the policy the delta names a section it does not know.
  const plain = project(
    {
      ...change,
      [`${C}/intents/cap/delta.md`]: '# Delta: cap\n\n## REPLACED Security\n\nNew rule.\n',
      'ivk/intents/cap/intent.md': HIGH_INTENT,
      'ivk/intents/cap/spec.md': SPEC_OK,
      'ivk/intents/cap/capability.yaml': 'risk: high\n',
    },
  );
  expect(codes(reportOf(plain, `${C}/intents/cap/delta.md`)).some((c) => c.startsWith('error'))).toBe(true);
});

test('settled intents: what the policy newly requires is a warning for an approved or canonical intent', () => {
  const root = project(
    {
      ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }),
      'ivk/intents/old/intent.md': HIGH_INTENT,
      'ivk/intents/old/spec.md': SPEC_OK.replace('# Spec: cap', '# Spec: old'),
      'ivk/intents/old/capability.yaml': 'risk: high\n',
    },
    config(SECURITY),
  );
  expect(codes(reportOf(root, 'ivk/intents/old/intent.md'))).toEqual(['warning missing-element']);
  expect(codes(reportOf(root, INTENT_FILE))).toEqual(['error missing-element']);
  approveIntentAs(root, 'c1');
  expect(codes(reportOf(root, INTENT_FILE))).toEqual(['warning missing-element']);
  // A section today's rules require keeps its level.
  write(root, { 'ivk/intents/old/intent.md': HIGH_INTENT.replace('## Out of Scope\nNothing else.\n', '') });
  expect(codes(reportOf(root, 'ivk/intents/old/intent.md'))).toEqual([
    'error missing-element',
    'warning missing-element',
  ]);
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
});

test('policy check: validate reports a risk value it cannot use, with its line', () => {
  const root = project({}, config('risk:\n  medium: {}\n  high:\n    acceptance: sometimes\n'));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain(
    'ivk/config.yaml:4 error risk-policy-invalid risk: "medium" is not a risk class: use low, standard or high',
  );
  expect(r.stdout).toContain(
    'ivk/config.yaml:6 error risk-policy-invalid risk.high.acceptance "sometimes" is not never, when-unchecked or always',
  );
  expect(r.stdout).not.toContain('config-unknown-key');
  // A good policy is no issue.
  expect(runValidate({ cwd: project({}, config(SECURITY)) }).exitCode).toBe(0);
});
