// decision-records (#467): the current decisions of the project, a context or a change can be listed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020Module from 'ajv/dist/2020.js';
import { expect, test, vi } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { REPO } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { change, context, inContext } from '../contexts/fixture.js';
import { decision, design, published } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** A project decision, one of billing, one of shipping and a superseded one; `invoices` lives in billing. */
const records = () => ({
  ...context('billing', ['src/billing/**']),
  ...context('shipping', ['src/shipping/**']),
  ...inContext('billing', 'invoices'),
  ...published('Project wide', { change: 'p1', date: '2026-12-01' }),
  ...published('Billing alone', { context: 'billing', change: 'b1', date: '2026-12-02' }),
  ...published('Shipping alone', { context: 'shipping', change: 's1', date: '2026-12-03' }),
  ...published('Old project way', { change: 'p0', date: '2026-11-01', supersededBy: 'Project wide (change p1, 2026-12-01)' }),
});

/** An open change that touches `invoices` and adds a decision. */
const open = () => change('c1', 'capabilities: [invoices]\n', { 'design.md': design(decision('Added here', { applies: 'context billing' })) });

const lineOf = (text: string, name: string) => text.split('\n').find((l) => l.includes(name));

// ajv is CommonJS: its default export arrives as `default` or as the module itself.
const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;
/** What is wrong with `decisions --json` output against its schema, or null. */
function schemaErrors(value: unknown): string | null {
  const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
  const validate = ajv.compile(JSON.parse(readFileSync(join(REPO, 'schemas/json/decisions.schema.json'), 'utf8')));
  return validate(value) ? null : ajv.errorsText(validate.errors, { separator: '\n' });
}

test('ivk decisions lists the current decisions and with --all a superseded one with its successor', () => {
  const root = project(records());
  const r = cli(root, ['decisions']);
  expect(r.exitCode, r.stderr).toBe(0);
  expect(lineOf(r.stdout, 'Project wide')).toMatch(/project.*p1.*2026-12-01/);
  expect(lineOf(r.stdout, 'Billing alone')).toMatch(/context billing.*b1.*2026-12-02/);
  expect(lineOf(r.stdout, 'Shipping alone')).toMatch(/context shipping/);
  expect(r.stdout).not.toContain('Old project way');
  const all = cli(root, ['decisions', '--all']);
  expect(all.exitCode).toBe(0);
  expect(lineOf(all.stdout, 'Old project way')).toMatch(/superseded by Project wide/);
});

test('ivk decisions lists the decisions of a context and of a change', () => {
  const root = project({ ...records(), ...open() });
  const ctx = cli(root, ['decisions', '--context', 'billing']);
  expect(ctx.exitCode, ctx.stderr).toBe(0);
  expect(ctx.stdout).toContain('Billing alone');
  expect(ctx.stdout).toContain('Project wide');
  expect(ctx.stdout).not.toContain('Shipping alone');

  const ch = cli(root, ['decisions', '--change', 'c1']);
  expect(ch.exitCode, ch.stderr).toBe(0);
  expect(lineOf(ch.stdout, 'Added here')).toMatch(/adds/);
  expect(ch.stdout).toContain('Billing alone');
  expect(ch.stdout).toContain('Project wide');
  expect(ch.stdout).not.toContain('Shipping alone');

  const json = JSON.parse(cli(root, ['decisions', '--change', 'c1', '--json']).stdout) as {
    adds: Array<{ name: string }>;
    current: Array<{ name: string; scope: string }>;
  };
  expect(json.adds.map((d) => d.name)).toEqual(['Added here']);
  expect(json.current.map((d) => d.name).sort()).toEqual(['Billing alone', 'Project wide']);
  const listed = JSON.parse(cli(root, ['decisions', '--context', 'billing', '--json']).stdout) as { current: Array<{ name: string }> };
  expect(listed.current.map((d) => d.name).sort()).toEqual(['Billing alone', 'Project wide']);
  expect(schemaErrors(json)).toBeNull();
  expect(schemaErrors(listed)).toBeNull();
  expect(schemaErrors(JSON.parse(cli(root, ['decisions', '--all', '--json']).stdout))).toBeNull();
  expect(schemaErrors(JSON.parse(cli(root, ['decisions', '--context', 'nowhere', '--json']).stdout))).toBeNull();
});

test('ivk decisions refuses an unknown context or change', () => {
  const root = project(records());
  const ctx = cli(root, ['decisions', '--context', 'nowhere']);
  expect(ctx.exitCode).toBe(2);
  expect(ctx.stderr).toContain('nowhere');
  const ch = cli(root, ['decisions', '--change', 'nothing']);
  expect(ch.exitCode).toBe(2);
  expect(ch.stderr).toContain('nothing');
});

test('status names the current decisions where the change applies', () => {
  const root = project({ ...records(), ...open() });
  const r = runStatus({ cwd: root, change: 'c1' });
  expect(r.exitCode, r.stderr).toBe(0);
  const line = lineOf(r.stdout, 'Decisions:');
  expect(line).toBeDefined();
  expect(line).toContain('2 current where it applies');
  expect(line).toContain('adds Added here');
  expect(r.stdout).toContain('ivk decisions --change c1');
});
