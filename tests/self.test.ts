import { readdirSync, readFileSync, statSync } from 'node:fs';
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

// risk-policy-here: this repository hands the intent gate to the policy at standard and high, as the
// owner settled on 29 December 2026 (#832, #833). How a policy differs from that statement, one line each.
async function fromThisRepositorysSetting(policy: import('../src/risk-policy.js').RiskPolicy): Promise<string[]> {
  const { DEFAULT_POLICY, acceptanceRule, intentGateRule, requiresRequest } = await import('../src/risk-policy.js');
  const stated = { low: 'person', standard: 'policy', high: 'policy' } as const;
  const found: string[] = [];
  for (const risk of ['low', 'standard', 'high'] as const) {
    if (intentGateRule(policy, risk) !== stated[risk]) found.push(`${risk}: intent ${intentGateRule(policy, risk)}`);
    if (requiresRequest(policy, risk)) found.push(`${risk}: request required`);
    if (acceptanceRule(policy, risk) !== acceptanceRule(DEFAULT_POLICY, risk)) found.push(`${risk}: acceptance ${acceptanceRule(policy, risk)}`);
  }
  return found;
}

test('risk-policy-here: this repository hands the intent gate to the policy at standard and high', async () => {
  const { riskPolicy } = await import('../src/risk-policy.js');
  expect(await fromThisRepositorysSetting(riskPolicy(root))).toEqual([]);
});

test('risk-policy-here: the check fails a setting the constraint does not state', async () => {
  const { parse } = await import('yaml');
  const { readPolicy } = await import('../src/risk-policy.js');
  const config = parse(readFileSync(join(root, 'ivk/config.yaml'), 'utf8')) as { risk?: Record<string, Record<string, unknown>> };
  // The copy as it is passes; each copy with one class moved off the statement fails.
  expect(await fromThisRepositorysSetting(readPolicy(config.risk).policy)).toEqual([]);
  const moved = (risk: string, field: string, value: string) => {
    const copy = structuredClone(config.risk ?? {});
    copy[risk] = { ...(copy[risk] ?? {}), [field]: value };
    return readPolicy(copy).policy;
  };
  expect(await fromThisRepositorysSetting(moved('standard', 'intent', 'person'))).toEqual(['standard: intent person']);
  expect(await fromThisRepositorysSetting(moved('low', 'intent', 'policy'))).toEqual(['low: intent policy']);
  expect(await fromThisRepositorysSetting(moved('high', 'request', 'required'))).toEqual(['high: request required']);
  expect(await fromThisRepositorysSetting(moved('high', 'acceptance', 'never'))).toEqual(['high: acceptance never']);
});

test('risk-policy-here: the documentation says what this repository hands over', () => {
  const workflow = readFileSync(join(root, 'docs/workflow.md'), 'utf8');
  const heading = '### This repository\'s own setting';
  expect(workflow).toContain(heading);
  const section = workflow.slice(workflow.indexOf(heading)).split(/\n#{2,3} /)[0].replace(/\s+/g, ' ');
  for (const words of [
    '`risk.standard.intent: policy`',
    '`risk.high.intent: policy`',
    '`low` keeps `person`',
    'no request',
    'against the advice above to set `high` last',
    'The owner merges every pull request',
    '`owner-step`',
    '`ivk override`',
    '`ivk verdict`',
  ]) {
    expect(section, words).toContain(words);
  }
  const readme = readFileSync(join(root, 'README.md'), 'utf8').replace(/\s+/g, ' ');
  expect(readme).toContain('This repository hands the `intent` gate to its policy at `standard` and `high`');
  expect(readme).toContain('docs/workflow.md#this-repositorys-own-setting');
  const pages = [join(root, 'README.md'), ...docPages(join(root, 'docs'))];
  for (const page of pages) {
    const text = readFileSync(page, 'utf8').replace(/\s+/g, ' ');
    expect(text, page).not.toMatch(/this repository (keeps|hands the `intent` gate to no opener but) a? ?`?person`? at every class/i);
    expect(text, page).not.toMatch(/this repository (?:opens no gate by policy|hands the `intent` gate to no opener but a person)/i);
  }
});

// risk-policy-here: handing the intent gate over leaves the owner's steps with the owner.
test("risk-policy-here: what stays a person's here", async () => {
  const { ownersIn } = await import('../src/owners.js');
  const { checkCommand, checkWrite } = await import('../src/hooks/rules.js');
  const { DEFAULT_POLICY, readPolicy, weakerPolicy } = await import('../src/risk-policy.js');
  expect(ownersIn(root).names.length).toBeGreaterThan(0);
  for (const command of ['ivk approve c', 'ivk accept c', 'ivk verdict c', 'ivk override c ivk/changes/c/change.yaml --from /tmp/x']) {
    expect(checkCommand(command), command).not.toBeNull();
  }
  // The policy here stays weaker than the default only with the owner's label, and the hook refuses an agent the edit.
  const here = readPolicy({ standard: { intent: 'policy' }, high: { intent: 'policy' } }).policy;
  expect(weakerPolicy(DEFAULT_POLICY, here)).toEqual(['standard: intent person -> policy', 'high: intent person -> policy']);
  const { parse, stringify } = await import('yaml');
  const config = parse(readFileSync(join(root, 'ivk/config.yaml'), 'utf8')) as Record<string, unknown>;
  const lightsOff = { low: { intent: 'policy' }, standard: { intent: 'policy' }, high: { intent: 'policy', acceptance: 'never' } };
  const weaker = stringify({ ...config, risk: lightsOff });
  expect(checkWrite(root, join(root, 'ivk/config.yaml'), stringify(config))).toBeNull();
  expect(checkWrite(root, join(root, 'ivk/config.yaml'), weaker)).toMatch(/makes the risk policy weaker/);
});

function docPages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === 'superpowers') return [];
    if (statSync(path).isDirectory()) return docPages(path);
    return name.endsWith('.md') ? [path] : [];
  });
}
