import { cpSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGate } from '../src/commands/gate.js';
import { guard } from '../src/guard/guard.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from './helpers/project.js';
import { repo } from './helpers/remote.js';

/**
 * gate-zone-raise: `gate` cannot know which paths a change will touch, so a zone raise is the
 * guard's. Where the policy opens the gate of a change below `high` in a project with zones,
 * `gate` says that a zone path needs a change of risk `high`.
 */

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const BASE_CONFIG = 'version: 1\ndefault_risk: standard\n';
const STANDARD_ONLY = `${BASE_CONFIG}risk:\n  standard:\n    intent: policy\n`;
const LIGHTS_OFF = 'version: 1\ndefault_risk: low\nrisk:\n  low:\n    intent: policy\n  standard:\n    intent: policy\n  high:\n    intent: policy\n    acceptance: never\n';
const ZONES = 'force_high:\n  - "src/**"\n';
const ZONE_LINE = /a zone path needs a change of risk high/;
const CAPABILITY_AT_HIGH = {
  'ivk/intents/cap/intent.md': HIGH_INTENT,
  'ivk/intents/cap/spec.md': SPEC_OK,
  'ivk/intents/cap/capability.yaml': 'risk: high\n',
};

const gate = (root: string, id: string, step = 'intent') => runGate({ cwd: root, change: id, step });

function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-zone-raise-base-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

/** The guard's findings for a pull request that adds `src/a.ts` with only the change `id`. */
function zoneFindings(root: string, id: string): string[] {
  const head = copyOf(root);
  write(head, { 'src/a.ts': 'export {};\n', [`ivk/changes/${id}/design.md`]: '# Design\nchanged\n' });
  return guard({ base: root, head }).violations.filter((v) => v.includes('src/a.ts'));
}

test("gate-zone-raise: a zone raise is the guard's", () => {
  // A standard change the standard policy opens.
  const standard = project(flow2Files('c1', { risk: 'standard' }), `${STANDARD_ONLY}${ZONES}`);
  // Lights off: a standard change governed at high by the capability it touches.
  const governed = project({ ...CAPABILITY_AT_HIGH, ...flow2Files('c1', { risk: 'standard', intent: HIGH_INTENT }) }, `${LIGHTS_OFF}${ZONES}`);
  for (const root of [standard, governed]) {
    const g = gate(root, 'c1');
    expect(g.exitCode).toBe(0);
    expect(g.stdout).toContain('by policy risk.');
    expect(g.stdout).toMatch(ZONE_LINE);
    const json = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout) as Record<string, unknown>;
    expect(String(json.zones)).toMatch(ZONE_LINE);
    const findings = zoneFindings(root, 'c1');
    expect(findings.some((v) => v.includes('the zone "src/**"'))).toBe(true);
  }
});

test('gate-zone-raise: no zone line for a high change or without zones', () => {
  // The policy opens a standard change in a project without zones.
  const noZones = project(flow2Files('c1', { risk: 'standard' }), STANDARD_ONLY);
  // A high change opened by the policy (lights off), and one opened by a person's approval.
  const highByPolicy = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }), `${LIGHTS_OFF}${ZONES}`);
  const highByPerson = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }), `${BASE_CONFIG}${ZONES}`);
  approveIntentAs(highByPerson, 'c1');
  // A standard change a person approved: the policy did not open it.
  const standardByPerson = project(flow2Files('c1', { risk: 'standard' }), `${BASE_CONFIG}${ZONES}`);
  approveIntentAs(standardByPerson, 'c1');
  for (const root of [noZones, highByPolicy, highByPerson, standardByPerson]) {
    const g = gate(root, 'c1');
    expect(g.exitCode).toBe(0);
    expect(g.stdout).not.toMatch(/zone/);
    const json = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout) as Record<string, unknown>;
    expect(json.zones).toBeUndefined();
  }
  // A closed gate says nothing about zones either.
  const closed = project(flow2Files('c1', { risk: 'standard' }), `${BASE_CONFIG}${ZONES}`);
  expect(gate(closed, 'c1').exitCode).toBe(1);
  expect(gate(closed, 'c1').stdout).not.toMatch(/zone/);
});

test('gate-zone-raise: the acceptance rule comes from the default branch', () => {
  const r = repo(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(r.root, 'c1');
  // The branch turns the acceptance off at high; the default branch keeps when-unchecked.
  r.git(r.clone, 'checkout', '-q', '-b', 'work');
  writeFileSync(join(r.root, 'ivk/config.yaml'), `${BASE_CONFIG}risk:\n  high:\n    acceptance: never\n`);
  const g = gate(r.root, 'c1', 'accept');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('closed (no acceptance)');
});
