// contexts (#465): what validate checks about contexts.
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate as runValidateCommand } from '../../src/commands/validate.js';
import { withCurrentReadme } from '../helpers/readme.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { change, context, contextFile, flat, INTENT_NO_DOMAIN, inContext } from './fixture.js';

/** validate, with a current project README (project-readme): the issues are those of the files each test is about. */
const runValidate = (opts: Parameters<typeof runValidateCommand>[0]) => {
  withCurrentReadme(opts.cwd);
  return runValidateCommand(opts);
};

interface Found {
  path: string;
  level: string;
  code: string;
  message: string;
}

function validate(root: string): { exitCode: number; issues: Found[] } {
  const r = runValidate({ cwd: root, json: true });
  const data = JSON.parse(r.stdout) as { files?: Array<{ path: string; issues: Omit<Found, 'path'>[] }> };
  return { exitCode: r.exitCode, issues: (data.files ?? []).flatMap((f) => f.issues.map((i) => ({ ...i, path: f.path }))) };
}
const withCode = (issues: Found[], code: string) => issues.filter((i) => i.code === code);

test('validate reports a context file it cannot read or that is incomplete', () => {
  const incomplete = contextFile('b').replace(/## Paths[\s\S]*$/, '').replace('- **Invoice:** a request for payment for one order', '- not a term');
  const root = project({ ...inContext('a', 'x'), 'ivk/contexts/b/context.md': incomplete });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  expect(withCode(issues, 'context-file-unreadable').map((i) => i.path)).toEqual(['ivk/contexts/a/context.md']);
  const invalid = withCode(issues, 'context-file-invalid');
  expect(invalid.every((i) => i.path === 'ivk/contexts/b/context.md')).toBe(true);
  expect(invalid.map((i) => i.message).join('\n')).toMatch(/Paths/);
  expect(invalid.map((i) => i.message).join('\n')).toMatch(/not a term/);
});

test('validate reports a path two contexts claim', () => {
  const root = project({
    ...context('a', ['src/x/**']),
    ...context('b', ['src/x/**']),
    ...context('c', ['src/**']),
    ...context('d', ['src/d/**']),
  });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  const claimed = withCode(issues, 'context-path-claimed').map((i) => i.message);
  expect(claimed.some((m) => m.includes('src/x/**') && m.includes('"a"') && m.includes('"b"'))).toBe(true);
  expect(claimed.some((m) => m.includes('src/**') && m.includes('src/d/**') && m.includes('"c"') && m.includes('"d"'))).toBe(true);
});

test('contexts with separate paths pass', () => {
  const root = project({ ...context('a', ['src/a/**']), ...context('b', ['src/b/**', 'docs/b.md']) });
  const r = runValidate({ cwd: root, json: true });
  const files = (JSON.parse(r.stdout) as { files: Array<{ path: string; issues: unknown[] }> }).files;
  expect(files.map((f) => f.path).sort()).toEqual(['ivk/contexts/a/context.md', 'ivk/contexts/b/context.md']);
  expect(files.flatMap((f) => f.issues)).toEqual([]);
  expect(r.exitCode).toBe(0);
});

test('validate reports a capability name that exists twice', () => {
  const root = project({
    ...context('a', ['src/a/**']),
    ...context('b', ['src/b/**']),
    ...inContext('a', 'invoices'),
    ...inContext('b', 'invoices'),
    ...flat('cap'),
    ...inContext('a', 'cap'),
  });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  const twice = withCode(issues, 'capability-twice').map((i) => i.message);
  expect(twice.some((m) => m.includes('"invoices"') && m.includes('ivk/contexts/a/intents/invoices') && m.includes('ivk/contexts/b/intents/invoices'))).toBe(true);
  expect(twice.some((m) => m.includes('"cap"') && m.includes('ivk/intents/cap') && m.includes('ivk/contexts/a/intents/cap'))).toBe(true);
});

test('validate reports a place to an unknown context or capability', () => {
  const root = project({ ...flat('cap'), ...context('a'), ...change('c1', 'place:\n  cap: nowhere\n  ghost: a\n') });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  expect(withCode(issues, 'place-unknown-context').map((i) => i.message).join('\n')).toMatch(/nowhere/);
  expect(withCode(issues, 'place-unknown-capability').map((i) => i.message).join('\n')).toMatch(/ghost/);

  approveIntentAs(root, 'c1');
  const before = snapshot(join(root, 'ivk'));
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/nowhere/);
  expect(snapshot(join(root, 'ivk'))).toEqual(before);
});

test('a capability in a context needs no Domain Context of its own', () => {
  const root = project({
    ...context('billing'),
    ...inContext('billing', 'invoices', 'standard', INTENT_NO_DOMAIN),
    ...change('c1', 'place:\n  fresh: billing\n', { 'intents/fresh/intent.md': INTENT_NO_DOMAIN }),
  });
  const { issues } = validate(root);
  expect(issues.filter((i) => /Domain Context/.test(i.message))).toEqual([]);
});

test('a flat capability still needs its Domain Context', () => {
  const root = project({ ...flat('cap', 'standard', INTENT_NO_DOMAIN) });
  const { exitCode, issues } = validate(root);
  expect(exitCode).toBe(1);
  expect(issues.some((i) => i.code === 'missing-element' && /Domain Context/.test(i.message))).toBe(true);
});
