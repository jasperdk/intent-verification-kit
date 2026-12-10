import { rmSync } from 'node:fs';
import { afterEach, expect, test } from 'vitest';
import { runLedger } from '../../src/commands/ledger.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import { asText } from '../../src/project.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

/**
 * Issue 139. A value in a project file that cannot be turned into text with String()
 * (a map with a `toString` key that is not a function) made every place that put the
 * value into a message throw a TypeError. A broken project file is exit 2, never a
 * crash; a value nobody prints is no reason to fail at all.
 */

/** YAML and JSON for the value String() throws on. */
const BAD = '{ toString: 0 }';
const BAD_JSON = '{"toString":0}';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function withChange(changeYaml: string, config?: string): string {
  const root = project(flow2Files('f', { risk: 'low' }), config);
  write(root, { 'openintend/changes/f/change.yaml': changeYaml });
  roots.push(root);
  return root;
}

const CHANGE = 'id: f\nflow: 2\nrisk: low\nimplementer: agent:test\n';

test('asText gives text for every value, also one that String() throws on', () => {
  expect(asText('a')).toBe('a');
  expect(asText(5)).toBe('5');
  expect(asText(null)).toBe('null');
  expect(asText(undefined)).toBe('undefined');
  expect(asText(true)).toBe('true');
  expect(asText({ toString: 0 })).toBe('{"toString":0}');
  expect(asText(['a', 1])).toBe('["a",1]');
  expect(asText(Object.create(null))).toBe('{}');
  const loop: Record<string, unknown> = {};
  loop.self = loop;
  expect(typeof asText(loop)).toBe('string');
});

test('the case of issue 139: an id that is a map with a toString key is a broken file, exit 2', () => {
  const root = withChange('{\n "id": {\n  "toString": 0\n }\n}');
  const result = runStatus({ cwd: root, change: 'f' });
  expect(result.exitCode).toBe(2);
  expect(result.stderr).toContain('has id "{"toString":0}" but its folder is "f"');
});

test.each([
  ['flow', `id: f\nflow: ${BAD}\nrisk: low\n`, 'Invalid flow'],
  ['risk', `id: f\nflow: 2\nrisk: ${BAD}\n`, 'Invalid risk'],
  ['an entry under capabilities', `${CHANGE}capabilities:\n  - ${BAD}\n`, 'Invalid entry'],
  ['an entry under corrects', `${CHANGE}corrects:\n  - ${BAD}\n`, 'Invalid entry'],
])('change.yaml with such a value as %s is a broken file, exit 2', (_what, yaml, message) => {
  const result = runStatus({ cwd: withChange(yaml), change: 'f' });
  expect(result.exitCode).toBe(2);
  expect(result.stderr).toContain(message);
  expect(result.stderr).toContain(BAD_JSON);
});

test.each([
  ['a performer', `${CHANGE}performers:\n  intent: ${BAD}\n`],
  ['the step of an approval', `${CHANGE}approvals:\n  - { digest: d, seq: 1, step: ${BAD} }\n`],
])('change.yaml with such a value as %s does not make a command throw', (_what, yaml) => {
  const root = withChange(yaml);
  expect([0, 1, 2]).toContain(runStatus({ cwd: root, change: 'f' }).exitCode);
  expect([0, 1, 2]).toContain(runValidate({ cwd: root }).exitCode);
}, 30_000);

test('config.yaml with such a value as default_risk is a broken file, exit 2', () => {
  const root = withChange('id: f\nflow: 2\n', `version: 1\ndefault_risk: ${BAD}\n`);
  const result = runStatus({ cwd: root, change: 'f' });
  expect(result.exitCode).toBe(2);
  expect(result.stderr).toContain('Invalid risk');
});

test('config.yaml with such a value as verify.timeout_seconds is a broken file, exit 2', () => {
  const root = withChange(CHANGE, `version: 1\nverify:\n  timeout_seconds: ${BAD}\n`);
  const result = runVerify({ cwd: root, change: 'f', runner: passingRunner });
  expect(result.exitCode).toBe(2);
  expect(result.stderr).toContain('Invalid verify.timeout_seconds');
});

test('a ledger line with such a value as id, date or under corrects does not make a command throw', () => {
  const root = project();
  roots.push(root);
  write(root, {
    'openintend/ledger.jsonl':
      [
        `{"id":${BAD_JSON}}`,
        `{"id":"z","date":${BAD_JSON}}`,
        `{"v":3,"type":"archive","id":"a","corrects":[${BAD_JSON},"z"]}`,
      ].join('\n') + '\n',
  });
  expect([0, 1, 2]).toContain(runLedger({ cwd: root }).exitCode);
  expect([0, 1, 2]).toContain(runLedger({ cwd: root, json: true }).exitCode);
  expect([0, 1, 2]).toContain(runStatus({ cwd: root, change: 'z' }).exitCode);
  expect([0, 1, 2]).toContain(runStatus({ cwd: root }).exitCode);
});
