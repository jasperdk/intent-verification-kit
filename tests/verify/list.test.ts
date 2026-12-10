import { expect, test } from 'vitest';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, project, snapshot, SPEC_OK, write } from '../helpers/project.js';

const C = 'openintend/changes/c1';
/** `SPEC_OK` with a second scenario that shares `check-a` with the constraint. */
const SPEC_SHARED = SPEC_OK.replace(
  '## Constraint Checks',
  '#### Scenario: T\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-a`\n- CHECK: none (by hand)\n## Constraint Checks',
);
const never: Runner = (command) => {
  throw new Error(`ran ${command}`);
};

test('verify --list prints each distinct check with the items it serves and runs nothing', () => {
  const root = project(flow2Files('c1', { spec: SPEC_SHARED }));
  const r = runVerify({ cwd: root, change: 'c1', list: true, runner: never });
  expect(r).toEqual({
    exitCode: 0,
    stdout: [
      'c1: 2 checks, listed and not run',
      '`check-s`',
      '  cap: scenario S (criterion C)',
      '`check-a`',
      '  cap: scenario T (criterion C)',
      '  cap: constraint A',
    ].join('\n'),
    stderr: '',
  });
});

test('verify --list --json gives the check list as JSON', () => {
  const root = project(flow2Files('c1', { spec: SPEC_SHARED }));
  const r = runVerify({ cwd: root, change: 'c1', list: true, json: true, runner: never });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout)).toEqual({
    change: 'c1',
    checks: [
      { command: 'check-s', items: [{ capability: 'cap', kind: 'scenario', item: 'S', criterion: 'C' }] },
      {
        command: 'check-a',
        items: [
          { capability: 'cap', kind: 'scenario', item: 'T', criterion: 'C' },
          { capability: 'cap', kind: 'constraint', item: 'A' },
        ],
      },
    ],
  });
});

test('verify --list writes no file, records no run and leaves the loop untouched', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(cli(root, ['loop', 'c1']).exitCode).toBe(1);
  const before = snapshot(root);
  for (const args of [['verify', 'c1', '--list'], ['verify', 'c1', '--list', '--json']]) {
    const r = cli(root, args);
    expect(r.exitCode, args.join(' ')).toBe(0);
    expect(r.stdout).toContain('check-s');
  }
  expect(snapshot(root)).toEqual(before);
}, 30_000);

test('verify --list: a change without checks, a change without flow 2, and wrong usage', () => {
  const root = project({
    ...flow2Files('c1', { spec: SPEC_OK.replaceAll(/- CHECK: `[^`]+`/g, '- CHECK: none (by hand)') }),
    ...changeFiles('old'),
  });
  expect(runVerify({ cwd: root, change: 'c1', list: true, runner: never })).toEqual({
    exitCode: 0,
    stdout: 'c1: no checks',
    stderr: '',
  });
  const old = runVerify({ cwd: root, change: 'old', list: true, runner: never });
  expect(old.exitCode).toBe(1);
  expect(old.stderr).toContain('is not an intent-driven change');
  expect(runVerify({ cwd: root, list: true, runner: never })).toMatchObject({ exitCode: 2, stderr: expect.stringContaining('--list works only with a change') });
  const both = runVerify({ cwd: root, change: 'c1', list: true, results: 'x', runner: never });
  expect(both.exitCode).toBe(2);
  write(root, { [`${C}/verify.yaml`]: 'runs: 3\n' });
  // --list reads no verify run, so a broken verify.yaml does not stop it.
  expect(runVerify({ cwd: root, change: 'c1', list: true, runner: never }).exitCode).toBe(0);
});
