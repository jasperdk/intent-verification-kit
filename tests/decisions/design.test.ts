// decision-records (#467): a decision is written in the change's design.md and checked there.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runInstructions } from '../../src/commands/instructions.js';
import { runValidate } from '../../src/commands/validate.js';
import { REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { context } from '../contexts/fixture.js';
import { archive, changeWith, decision, design, lastLine, published } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

interface ParsedDecision {
  name: string;
  line: number;
  scope: { context: string | null };
  chosen: string;
  reason: string;
  rejected: string;
  supersedes: string[];
  checks: Array<{ command?: string; none?: string }>;
}

const parse = async (text: string) => {
  const { parseDecisions } = (await import('../../src/decision/design.js')) as {
    parseDecisions: (text: string) => { decisions: ParsedDecision[]; issues: Array<{ code: string; line?: number }> };
  };
  return parseDecisions(text);
};

/** The `validate` findings of a project with a given code: `<file>:<line>` of each. */
const findings = (root: string, code: string) =>
  runValidate({ cwd: root })
    .stdout.split('\n')
    .filter((l) => l.includes(` ${code} `))
    .map((l) => l.split(' ')[0]);

test('a decision in design.md is read with its choice, reason, rejected, scope and checks', async () => {
  const text = design(
    decision('Parse YAML with the yaml package', { checks: ['`npx vitest run tests/a.test.ts -t "yaml"`', 'none (no test shows it)'] }),
    decision('Billing reads no checkout code', { applies: 'context billing', supersedes: ['Billing shares checkout code'] }),
  );
  const { decisions, issues } = await parse(text);
  expect(issues).toEqual([]);
  expect(decisions).toHaveLength(2);
  const [first, second] = decisions;
  expect(first.name).toBe('Parse YAML with the yaml package');
  expect(first.line).toBe(text.split('\n').indexOf('### Decision: Parse YAML with the yaml package') + 1);
  expect(first.scope.context).toBeNull();
  expect(first.chosen).toBe('Parse YAML with the yaml package, as chosen.');
  expect(first.reason).toBe('it keeps Parse YAML with the yaml package simple.');
  expect(first.rejected).toBe('the other way.');
  expect(first.checks).toEqual([
    expect.objectContaining({ command: 'npx vitest run tests/a.test.ts -t "yaml"' }),
    expect.objectContaining({ none: 'no test shows it' }),
  ]);
  expect(second.scope.context).toBe('billing');
  expect(second.supersedes).toEqual(['Billing shares checkout code']);
});

test('validate reports a decision without a reason, a rejected choice, a scope or a check', () => {
  const full = decision('Full');
  const without = (name: string, line: RegExp) => decision(name).replace(line, '');
  const text = design(
    without('No reason', /^Reason: .*\n/m),
    without('No rejected', /^Rejected: .*\n/m),
    without('No scope', /^Applies to: .*\n/m),
    without('No check', /^- CHECK: .*\n/m),
    full,
  );
  const root = project(changeWith('c1', []));
  writeFileSync(join(root, 'ivk/changes/c1/design.md'), text);
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(2);
  const lines = findings(root, 'decision-invalid');
  const headings = ['No reason', 'No rejected', 'No scope', 'No check'].map(
    (name) => `ivk/changes/c1/design.md:${text.split('\n').indexOf(`### Decision: ${name}`) + 1}`,
  );
  for (const heading of headings) expect(lines, r.stdout).toContain(heading);
  expect(lines).toHaveLength(4);
});

test('validate reports a decision for a context the project and the change do not have', () => {
  const root = project({ ...context('billing'), ...changeWith('c1', [decision('In billing', { applies: 'context billing' }), decision('Nowhere', { applies: 'context nowhere' })]) });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(2);
  expect(findings(root, 'decision-unknown-context')).toHaveLength(1);
  expect(r.stdout).toContain('nowhere');
});

test('validate reports a decision name that is used twice or by a published record', () => {
  const root = project({
    ...published('Old way', { supersededBy: 'Newer way (change c0, 2026-12-02)' }),
    ...published('Newer way', { supersedes: ['Old way'] }),
    ...changeWith('c1', [decision('Same name'), decision('SAME NAME'), decision('old way')]),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(2);
  expect(findings(root, 'decision-twice'), r.stdout).toHaveLength(2);
});

test('a decision heading inside a fence is not read', async () => {
  const text = `# Design: c1\n\n\`\`\`markdown\n${decision('Only an example')}\`\`\`\n`;
  const { decisions, issues } = await parse(text);
  expect(decisions).toEqual([]);
  expect(issues).toEqual([]);
  const root = project({ ...flow2Files('c1'), 'ivk/changes/c1/design.md': text });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('instructions design describes how a decision is written', () => {
  const r = runInstructions({ cwd: project(), artefact: 'design' });
  expect(r.exitCode).toBe(0);
  for (const words of ['### Decision:', 'Applies to:', 'Chosen:', 'Reason:', 'Rejected:', 'CHECK:', 'Supersedes:', 'context <name>', 'decisions:', 'supersede', 'remove']) {
    expect(r.stdout, words).toContain(words);
  }
});

test('a design without decisions is valid and archives as before', () => {
  const root = project(flow2Files('c1'));
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(0);
  makeVerified(root, 'c1');
  archive(root);
  expect(existsSync(join(root, 'ivk/decisions'))).toBe(false);
  expect(lastLine(root)).not.toHaveProperty('decisions');
});

test('the runtime dependencies are commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
