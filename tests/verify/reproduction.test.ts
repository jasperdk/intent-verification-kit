/**
 * A bound change that corrects an archived one shows the fault first: at least one new
 * item seen red. Nothing here may import what the rule adds, so the file loads on the
 * code as it was at red.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import type { CheckResult, Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { withoutHint } from '../helpers/hints.js';
import { INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';

const C = 'ivk/changes/c1';
const NOW = new Date('2026-12-10T10:00:00.000Z');
const NO_REPRODUCTION = 'has no check that failed before the correction';
const ONLY_REMOVES = 'the correction only removes: no reproduction was asked';
const THE_SCENARIO = 'the scenario that reproduces the fault';

/** The canonical spec: scenarios `S` and `S2` under criterion `C`, constraint check `A`. */
const SPEC_S2 = SPEC_OK.replace('## Constraint Checks', '#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN d\n- CHECK: `check-s2`\n## Constraint Checks');

const scenario = (name: string, mark = '') => `#### Scenario: ${name}\n- GIVEN a\n- WHEN b\n- THEN c\n${mark}- CHECK: \`check-${name.toLowerCase()}\`\n`;
const S2 = '#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN d\n- CHECK: `check-s2`\n';
const BASELINE = '- BASELINE: the code does this already\n';
/** A spec delta that rewrites criterion `C` with these scenarios. */
const criterion = (...scenarios: string[]) =>
  `# Delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n${scenarios.join('')}`;

const ONLY_BASELINES = criterion(scenario('S'), S2, scenario('S3', BASELINE));
const ONE_NEW = criterion(scenario('S'), S2, scenario('S3'));
const ONE_DROPPED = criterion(scenario('S'));
const NOTHING_TO_RUN = '# Delta: cap\n## MODIFIED Constraint Checks\n### Constraint: A\n- CHECK: none (only a person can tell)\n';
/** An intent delta that rewrites outcome `O`. */
const O_MODIFIED = '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n';

const archived = (id: string) =>
  `{"v":3,"type":"archive","id":"${id}","date":"2026-12-01","risk":"standard","implementer":"agent:test","performers":{},` +
  '"outcomes":1,"criteria":1,"checks":1,"unchecked":0,"assumptions":0,"verify_runs":1,"failed_runs":0,"review":null,"corrects":[]}\n';

interface Options {
  /** The change's spec delta; without one it has no spec of its own. */
  spec?: string;
  /** The change's intent delta; without one it touches only the spec. */
  intent?: string;
  corrects?: string[];
  bound?: boolean;
}

/** A project with capability `cap` and the archived changes `a` and `b`, and an open change `c1`. */
function correcting({ spec, intent, corrects = ['a'], bound = true, extra = '' }: Options & { extra?: string }): string {
  return project({
    'ivk/ledger.jsonl': archived('a') + archived('b'),
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_S2,
    [`${C}/change.yaml`]:
      'id: c1\nflow: 2\nrisk: standard\nimplementer: agent:test\ncapabilities: [cap]\n' +
      `${corrects.length > 0 ? `corrects: [${corrects.join(', ')}]\n` : ''}${bound ? 'red: required\n' : ''}${extra}`,
    ...(intent === undefined ? {} : { [`${C}/intents/cap/delta.md`]: intent }),
    ...(spec === undefined ? {} : { [`${C}/specs/cap/delta.md`]: spec }),
  });
}

/** A runner that fails the named commands, passes every other and records each call. */
function fake(failing: string[] = []) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    const failed = failing.includes(command);
    return { command, status: failed ? 'failed' : 'passed', exitCode: failed ? 1 : 0, durationMs: 5, tail: '' };
  };
  return { calls, runner };
}

const red = (root: string, failing = ['check-s3']) =>
  runVerify({ cwd: root, change: 'c1', now: NOW, runner: fake(failing).runner, red: true });
const verify = (root: string, extra: object = {}) => runVerify({ cwd: root, change: 'c1', now: NOW, runner: fake().runner, ...extra });
const archive = (root: string, runner: Runner = fake().runner) => runArchive({ cwd: root, change: 'c1', now: NOW, runner });
const gate = (root: string) => cli(root, ['gate', 'c1', 'archive']);
const lastRun = (root: string) => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs.at(-1);

// ----- A correcting change needs one new item seen red -----

test('a correction with only baselines is refused', () => {
  const root = correcting({ intent: O_MODIFIED, spec: ONLY_BASELINES });
  approveIntentAs(root, 'c1');

  const v = verify(root);
  expect(v.stdout).toContain('c1: run 1, 4 of 4 checks passed');
  expect(v.stderr).toContain(`c1: corrects a but ${NO_REPRODUCTION}`);
  expect(v.exitCode).toBe(1);
  expect(lastRun(root)).toMatchObject({ n: 1, ok: true });

  const g = gate(root);
  expect(withoutHint(g.stdout).trim()).toBe(`c1 archive: closed (no reproduction: corrects a but ${NO_REPRODUCTION})`);
  expect(g.exitCode).toBe(1);

  const { calls, runner } = fake();
  const r = archive(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`corrects a but ${NO_REPRODUCTION}`);
  expect(calls).toEqual([]);
});

test('an item without a command is no reproduction', () => {
  const root = correcting({ spec: NOTHING_TO_RUN });
  const v = verify(root);
  expect(v.stderr).toContain(`c1: corrects a but ${NO_REPRODUCTION}`);
  expect(v.exitCode).toBe(1);
});

test('a correction with a reproduction archives', () => {
  for (const corrects of [['a'], ['a', 'b']]) {
    const root = correcting({ intent: O_MODIFIED, spec: ONE_NEW, corrects });
    approveIntentAs(root, 'c1');
    expect(red(root).exitCode).toBe(0);
    const v = verify(root);
    expect(v.stderr).toBe('');
    expect(v.exitCode).toBe(0);
    expect(gate(root).exitCode).toBe(0);
    const r = archive(root);
    expect(r.stderr).toBe('');
    expect(r.exitCode).toBe(0);
  }
});

test('a missing red is named once', () => {
  const root = correcting({ intent: O_MODIFIED, spec: ONE_NEW });
  const v = verify(root);
  expect(v.exitCode).toBe(1);
  expect(v.stderr).toContain('cap > S3: new, no red on record');
  expect(v.stderr).toContain('ivk verify c1 --red');
  expect(v.stderr).not.toContain('corrects');
  expect(v.stderr).not.toContain('reproduc');
});

test('json says where the reproduction stands', () => {
  const cases: Array<[string, Options, boolean]> = [
    ['seen', { spec: ONE_NEW }, true],
    ['pending', { spec: ONE_NEW }, false],
    ['only removes', { spec: ONE_DROPPED }, false],
    ['missing', { spec: ONLY_BASELINES }, false],
    ['not asked', { spec: ONLY_BASELINES, corrects: [] }, false],
  ];
  const found = cases.map(([, options, seen]) => {
    const root = correcting(options);
    if (seen) red(root);
    const fromVerify = JSON.parse(verify(root, { json: true }).stdout).reproduction;
    const fromStatus = JSON.parse(cli(root, ['status', 'c1', '--json']).stdout).reproduction;
    return [fromVerify, fromStatus];
  });
  expect(found).toEqual(cases.map(([word]) => [word, word]));
});

// ----- A correction that only removes -----

test('a correction that only removes archives', () => {
  const root = correcting({ spec: ONE_DROPPED });
  approveIntentAs(root, 'c1');
  const v = verify(root);
  expect(v.exitCode).toBe(0);
  expect(v.stdout).toContain(ONLY_REMOVES);
  expect(archive(root).exitCode).toBe(0);
});

test('a correction that only drops a constraint archives', () => {
  const root = correcting({
    intent: '# Delta: cap\n## REMOVED Constraints\n### Constraint: A\nIt was an over-reach.\n',
    spec: '# Delta: cap\n## REMOVED Constraint Checks\n### Constraint: A\nIts constraint is gone.\n',
    // A removed constraint is named in change.yaml, which the owner approves (item-states).
    extra: 'items:\n  remove: [cap#C1]\n',
  });
  approveIntentAs(root, 'c1');
  const v = verify(root);
  expect(v.exitCode).toBe(0);
  expect(v.stdout).toContain(ONLY_REMOVES);
  expect(archive(root).exitCode).toBe(0);
});

test('a removal beside another change needs a reproduction', () => {
  for (const options of [
    { spec: criterion(scenario('S'), scenario('S3', BASELINE)) },
    { spec: ONE_DROPPED, intent: O_MODIFIED },
  ]) {
    const v = verify(correcting(options));
    expect(v.stderr).toContain(`c1: corrects a but ${NO_REPRODUCTION}`);
    expect(v.stdout).not.toContain(ONLY_REMOVES);
    expect(v.exitCode).toBe(1);
  }
});

// ----- The next step is the reproduction -----

test('status and loop name the reproduction first', () => {
  const root = correcting({ intent: O_MODIFIED });
  approveIntentAs(root, 'c1');
  const namesIt = (when: string) => {
    const status = cli(root, ['status', 'c1']).stdout;
    const loop = cli(root, ['loop', 'c1']);
    for (const text of [status, loop.stderr]) {
      expect(text, when).toContain(THE_SCENARIO);
      expect(text, when).toContain('before writing product code');
      expect(text, when).toContain('Next (implementer): write');
      expect(text, when).not.toContain('ivk accept');
      expect(text, when).not.toContain('ivk archive');
    }
    expect(loop.exitCode, when).toBe(1);
  };
  namesIt('no spec');
  write(root, { [`${C}/specs/cap/delta.md`]: ONLY_BASELINES });
  namesIt('only baselines');

  const second = correcting({ spec: NOTHING_TO_RUN });
  approveIntentAs(second, 'c1');
  verify(second);
  expect(lastRun(second)).toMatchObject({ ok: true });
  const status = cli(second, ['status', 'c1']).stdout;
  const loop = cli(second, ['loop', 'c1']);
  for (const text of [status, loop.stderr]) {
    expect(text).toContain(THE_SCENARIO);
    expect(text).toContain('before writing product code');
    expect(text).not.toContain('ivk accept');
    expect(text).not.toContain('ivk archive');
  }
  expect(loop.exitCode).toBe(1);

  // With a reproduction written the red run is next; with only a removal, verify is.
  write(root, { [`${C}/specs/cap/delta.md`]: ONE_NEW });
  expect(cli(root, ['status', 'c1']).stdout).toContain('Next (implementer): ivk verify c1 --red');
  const removing = correcting({ spec: ONE_DROPPED });
  approveIntentAs(removing, 'c1');
  expect(cli(removing, ['status', 'c1']).stdout).toContain('Next (implementer): ivk verify c1\n');
});

// ----- Constraints -----

test('no reproduction is asked without corrects or the red mark', () => {
  for (const options of [{ corrects: [] }, { bound: false }]) {
    const root = correcting({ intent: O_MODIFIED, spec: ONLY_BASELINES, ...options });
    approveIntentAs(root, 'c1');
    const v = verify(root);
    expect(v.stderr).toBe('');
    expect(v.stdout).not.toContain('reproduction');
    expect(v.exitCode).toBe(0);
    expect(cli(root, ['status', 'c1']).stdout).toContain('Next (implementer): ivk archive c1');
    expect(gate(root).exitCode).toBe(0);
    expect(archive(root).exitCode).toBe(0);
  }
});

test('a correction of the spec alone needs a reproduction', () => {
  const root = correcting({ spec: ONLY_BASELINES, corrects: ['a', 'b'] });
  approveIntentAs(root, 'c1');
  const v = verify(root);
  expect(v.stderr).toContain(`c1: corrects a, b but ${NO_REPRODUCTION}`);
  expect(v.exitCode).toBe(1);
  expect(gate(root).exitCode).toBe(1);
  expect(archive(root).exitCode).toBe(1);

  write(root, { [`${C}/specs/cap/delta.md`]: ONE_NEW });
  expect(red(root).exitCode).toBe(0);
  expect(verify(root).exitCode).toBe(0);
  expect(archive(root).exitCode).toBe(0);
});
