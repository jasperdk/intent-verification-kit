import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { runValidate } from '../src/commands/validate.js';

const root = fileURLToPath(new URL('..', import.meta.url));

// Intent Verification Kit is built with itself: its own intent files must always validate.
test("OpenIntend's own repository validates", () => {
  const result = runValidate({ cwd: root, json: true });
  const out = JSON.parse(result.stdout);
  expect(out.errors).toBe(0);
  expect(out.files.length).toBeGreaterThan(0);
  expect(result.exitCode).toBe(0);
}, 30_000);

// Approvals hash file content byte for byte, so git must not rewrite line endings
// under ivk/ on any platform.
test('git checks out openintend/ with LF line endings on every platform', () => {
  const rules = readFileSync(join(root, '.gitattributes'), 'utf8').split(/\r?\n/);
  expect(rules).toContain('ivk/** text eol=lf');
});

test("this repository's zones list its enforcement, and every pattern matches a file", async () => {
  const { inZone, matchingFiles, zonesIn } = await import('../src/guard/zones.js');
  const { patterns, issues } = zonesIn(root);
  expect(issues).toEqual([]);
  // Two files of the removed workflow: taking a zone out needs the owner's label, so their lines stay.
  const GONE = ['src/fidelity/review.ts', 'src/commands/fidelity.ts'];
  for (const pattern of patterns.filter((p) => !GONE.includes(p))) expect(matchingFiles(root, pattern), pattern).not.toEqual([]);
  for (const path of [
    'src/guard/guard.ts',
    'src/guard/zones.ts',
    'src/hooks/rules.ts',
    'src/hooks/installed.ts',
    'adapters/claude-code/index.mjs',
    'scripts/ci-guard.mjs',
    'scripts/claude-hook.mjs',
    '.claude/settings.json',
    '.github/workflows/ci.yml',
    '.github/workflows/ivk-guard.yml',
    'src/change/approvals.ts',
    'src/change/gates.ts',
    'src/commands/approve.ts',
    'src/commands/accept.ts',
    'src/commands/verdict.ts',
    'src/commands/gate.ts',
    'src/commands/guard.ts',
    'src/commands/override.ts',
  ]) {
    expect(inZone(patterns, path), path).toBeDefined();
  }
  expect(inZone(patterns, 'src/commands/new.ts')).toBeUndefined();
  expect(inZone(patterns, 'README.md')).toBeUndefined();
});

// policy-gate-gaps: the guard here counts the label owner-step only from named owners, and its
// workflow has the read access that needs. Both are the owner's edits.
test('this repository names its owners', async () => {
  const { ownersIn } = await import('../src/owners.js');
  const { workflowPrefix, workflowText } = await import('../src/hooks/installed.js');
  const owners = ownersIn(root);
  expect(owners.issues).toEqual([]);
  expect(owners.set).toBe(true);
  expect(owners.names.length).toBeGreaterThan(0);
  const workflow = readFileSync(join(root, '.github/workflows/ivk-guard.yml'), 'utf8');
  const prefix = workflowPrefix(workflow);
  expect(prefix).not.toBeNull();
  expect(workflow).toBe(workflowText(prefix!, { owners: true }));
});

// risk-policy-origin: off here until agents have an identity of their own (#31), as the owner settled on 21 December 2026.
test('risk-policy-origin: this repository requires no request and opens no gate by policy', async () => {
  const { riskPolicy, intentGateRule } = await import('../src/risk-policy.js');
  const policy = riskPolicy(root);
  for (const risk of ['low', 'standard', 'high'] as const) {
    expect((policy[risk] as { request?: string }).request, risk).toBeUndefined();
    expect(intentGateRule(policy, risk), risk).toBe('person');
  }
});

// ai-approver: this repository hands no step to an approver until its agents have their own identity (#31).
test('this repository names no approver', async () => {
  const { parse } = await import('yaml');
  const config = parse(readFileSync(join(root, 'ivk/config.yaml'), 'utf8')) as Record<string, unknown>;
  expect(config.approvers ?? null).toBeNull();
  const risk = (config.risk ?? {}) as Record<string, Record<string, unknown> | null>;
  for (const [name, fields] of Object.entries(risk)) {
    expect(fields?.intent, `risk.${name}.intent`).not.toBe('approver');
    expect(fields?.accept_by, `risk.${name}.accept_by`).not.toBe('approver');
  }
});
