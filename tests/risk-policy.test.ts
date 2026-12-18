import { expect, test } from 'vitest';
import {
  acceptanceRule,
  DEFAULT_POLICY,
  policyIssues,
  projectSections,
  readPolicy,
  riskPolicy,
  weakerPolicy,
} from '../src/risk-policy.js';
import { repoFile, section } from './helpers/docs.js';
import { project } from './helpers/project.js';

const SIX = ['Intent', 'Domain Context', 'Outcomes', 'Constraints', 'Out of Scope', 'Ethical Considerations'];

test('reading the policy: no risk map gives today\'s rules', () => {
  expect(DEFAULT_POLICY).toEqual({
    low: { sections: ['Intent'], acceptance: 'never' },
    standard: { sections: ['Intent', 'Domain Context'], acceptance: 'never' },
    high: { sections: SIX, acceptance: 'when-unchecked' },
  });
  for (const value of [undefined, null]) expect(readPolicy(value)).toEqual({ policy: DEFAULT_POLICY, issues: [] });
  expect(riskPolicy(project())).toEqual(DEFAULT_POLICY);
});

test('reading the policy: a class or a field left out keeps today\'s rule', () => {
  const { policy, issues } = readPolicy({
    high: { sections: [...SIX, 'Security'] },
    standard: { acceptance: 'always' },
    low: null,
  });
  expect(issues).toEqual([]);
  expect(policy.high).toEqual({ sections: [...SIX, 'Security'], acceptance: 'when-unchecked' });
  expect(policy.standard).toEqual({ sections: ['Intent', 'Domain Context'], acceptance: 'always' });
  expect(policy.low).toEqual(DEFAULT_POLICY.low);
});

test('reading the policy: names match case-insensitively and a built-in name is that section', () => {
  const { policy } = readPolicy({ standard: { sections: ['intent', ' domain   context ', 'security', 'Security'] } });
  expect(policy.standard.sections).toEqual(['Intent', 'Domain Context', 'security']);
  expect(projectSections(policy)).toEqual(['security']);
  expect(projectSections(DEFAULT_POLICY)).toEqual([]);
});

test('reading the policy: the project file', () => {
  const root = project({}, 'version: 1\nrisk:\n  high:\n    acceptance: always\n');
  expect(acceptanceRule(riskPolicy(root), 'high')).toBe('always');
  expect(acceptanceRule(riskPolicy(root), 'low')).toBe('never');
  // A config that does not read gives today's rules: validate reports it.
  expect(riskPolicy(project({}, 'risk: [\n'))).toEqual(DEFAULT_POLICY);
});

test('policy issues: each value that cannot be used, with its line, and the default for it', () => {
  const text = [
    'version: 1', //                    1
    'risk:', //                         2
    '  medium:', //                     3
    '    acceptance: always', //        4
    '  high:', //                       5
    '    acceptance: sometimes', //     6
    '    sections: Security', //        7
    '    owner: me', //                 8
    '  standard:', //                   9
    '    sections: [Intent, 3, ""]', // 10
    '  low: yes', //                    11
  ].join('\n');
  const issues = policyIssues(text);
  expect(issues.every((i) => i.level === 'error' && i.code === 'risk-policy-invalid')).toBe(true);
  expect(issues.map((i) => [i.line, i.message])).toEqual([
    [3, 'risk: "medium" is not a risk class: use low, standard or high'],
    [6, 'risk.high.acceptance "sometimes" is not never, when-unchecked or always'],
    [7, 'risk.high.sections must be a list of section names, not "Security"'],
    [8, 'risk.high: unknown field "owner": use sections, acceptance or intent'],
    [10, 'risk.standard.sections: "3" is not a section name'],
    [10, 'risk.standard.sections: "" is not a section name'],
    [11, 'risk.low must be a map with sections, acceptance and intent, not "yes"'],
  ]);
  const { policy } = readPolicy({ high: { acceptance: 'sometimes', sections: 'Security' }, standard: { sections: ['Intent', 3] } });
  expect(policy.high).toEqual(DEFAULT_POLICY.high);
  // One entry that is not a name makes the whole list unusable: keeping the rest would
  // require less than today's rules.
  expect(policy.standard.sections).toEqual(DEFAULT_POLICY.standard.sections);
  const root = project({}, 'risk:\n  standard: { sections: [Intent, Domain Context: ] }\n  high: { sections: [3] }\n');
  expect(riskPolicy(root)).toEqual(DEFAULT_POLICY);
});

test('policy issues: a risk value that is not a map, and none for a good policy or none at all', () => {
  expect(policyIssues('risk: always\n').map((i) => [i.line, i.message])).toEqual([
    [1, 'risk must be a map of low, standard and high, not "always"'],
  ]);
  expect(policyIssues('version: 1\n')).toEqual([]);
  expect(policyIssues('risk:\n  high:\n    sections: [Intent, Security]\n    acceptance: never\n')).toEqual([]);
  expect(policyIssues('risk: [\n')).toEqual([]);
});

test('weaker policy: a section no longer required and a lower acceptance rule, per class', () => {
  const base = readPolicy({ high: { sections: [...SIX, 'Security'], acceptance: 'always' } }).policy;
  expect(weakerPolicy(base, base)).toEqual([]);
  expect(weakerPolicy(base, DEFAULT_POLICY)).toEqual([
    'high: no longer requires "Security"',
    'high: acceptance always -> when-unchecked',
  ]);
  // Rewriting the map without weakening it, or making it stronger, is not weaker.
  const same = readPolicy({ high: { acceptance: 'always', sections: ['security', ...SIX.map((s) => s.toUpperCase())] } }).policy;
  expect(weakerPolicy(base, same)).toEqual([]);
  expect(weakerPolicy(DEFAULT_POLICY, base)).toEqual([]);
  const lower = readPolicy({ standard: { sections: ['Intent'] }, high: { acceptance: 'never' } }).policy;
  expect(weakerPolicy(DEFAULT_POLICY, lower)).toEqual([
    'standard: no longer requires "Domain Context"',
    'high: acceptance when-unchecked -> never',
  ]);
});

test('docs: the risk policy is documented with its fields, defaults, an example, the validate error and the guard finding', () => {
  const workflow = section(repoFile('docs/workflow.md'), '### The risk policy');
  for (const text of ['`sections`', '`acceptance`', '`never`', '`when-unchecked`', '`always`', 'project section', '```yaml\nrisk:', 'risk-policy-invalid', 'owner-step', 'Raise the bar only where a mistake is costly']) {
    expect(workflow, text).toContain(text);
  }
  expect(repoFile('docs/file-formats.md')).toMatch(/\| `risk` \|/);
  expect(repoFile('docs/commands/validate.md')).toContain('| `risk-policy-invalid` | error |');
  expect(repoFile('docs/commands/guard.md')).toContain('**H.** the [risk policy]');
  expect(repoFile('docs/commands/show.md')).toContain('Section: <name>');
  expect(repoFile('README.md')).toContain('(docs/workflow.md#the-risk-policy)');
  // The command pages whose behaviour the policy changes say so and link to it.
  for (const page of ['gate', 'accept', 'status', 'archive', 'new', 'approve']) {
    expect(repoFile(`docs/commands/${page}.md`), page).toContain('(../workflow.md#the-risk-policy)');
  }
  expect(repoFile('docs/commands/status.md')).toContain('asked: the risk policy asks at risk "<class>"');
  expect(repoFile('docs/commands/approve.md')).toContain('You will be asked once more, to accept the result after its checks pass.');
});
