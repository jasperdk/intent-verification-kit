import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { installHooks } from '../../src/hooks/installed.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';

const ID = 'demo';
const DIR = `openintend/changes/${ID}`;
const LEDGER = 'openintend/ledger.jsonl';

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

function append(root: string, path: string, text: string): void {
  const file = join(root, path);
  writeFileSync(file, `${readFileSync(file, 'utf8')}${text}`);
}

function edit(root: string, path: string, change: (text: string) => string): void {
  const file = join(root, path);
  writeFileSync(file, change(readFileSync(file, 'utf8')));
}

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const verdictLine = `${JSON.stringify({ v: 3, type: 'verdict', id: ID, date: '2026-12-04', verdict: 'met', note: '' })}\n`;

/** Each owner step, as a base and the head it leaves. */
const ownerSteps: Array<[string, () => { base: string; head: string }]> = [
  [
    'an approval',
    () => {
      const head = project(flow2Files(ID));
      const base = baseOf(head);
      approveIntentAs(head, ID);
      return { base, head };
    },
  ],
  [
    'an acceptance',
    () => {
      const head = project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
      approveIntentAs(head, ID);
      expect(runVerify({ cwd: head, change: ID, runner: passingRunner }).exitCode).toBe(0);
      const base = baseOf(head);
      decideAs(head, ID, 'accept-with-gaps');
      return { base, head };
    },
  ],
  [
    'an acceptance that sends the intent back',
    () => {
      const head = project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
      makeVerified(head, ID);
      const base = baseOf(head);
      decideAs(head, ID, 'revise-intent');
      return { base, head };
    },
  ],
  [
    'a verdict line',
    () => {
      const head = project();
      write(head, { [LEDGER]: '' });
      const base = baseOf(head);
      append(head, LEDGER, verdictLine);
      return { base, head };
    },
  ],
  [
    'an override of one approved file',
    () => {
      const head = project(flow2Files(ID));
      approveIntentAs(head, ID);
      const base = baseOf(head);
      const intents = join(head, DIR, 'intents');
      const [cap] = readdirSync(intents);
      append(head, `${DIR}/intents/${cap}/intent.md`, '\nCorrected by the owner.\n');
      return { base, head };
    },
  ],
];

test.each(ownerSteps)('owner steps: %s is a violation without the label and a notice with it', (_name, make) => {
  const { base, head } = make();
  const without = guard({ base, head });
  expect(without.violations.length).toBeGreaterThan(0);
  expect(without.ownerStep).toEqual(without.violations);
  const withLabel = guard({ base, head, allowOwnerStep: true });
  expect(withLabel.violations).toEqual([]);
  expect(withLabel.notices).toEqual(without.violations);
});

/** Findings an owner step does not cause, each as a base, a head and the finding it must keep. */
const otherFindings: Array<[string, () => { base: string; head: string; finding: string }]> = [
  [
    'a removed approval',
    () => {
      const head = project(flow2Files(ID));
      approveIntentAs(head, ID);
      approveIntentAs(head, ID);
      const base = baseOf(head);
      edit(head, `${DIR}/change.yaml`, (text) => text.replace(/ {2}- seq: 2\n(?: {4}.*\n)+/, ''));
      return { base, head, finding: 'approvals changed' };
    },
  ],
  [
    'a changed acceptance record',
    () => {
      const head = project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
      makeVerified(head, ID);
      const base = baseOf(head);
      const reviews = join(head, DIR, 'reviews');
      const [first] = readdirSync(reviews);
      const inside = join(reviews, first);
      const [file] = readdirSync(inside);
      append(head, `${DIR}/reviews/${first}/${file}`, '\nedited\n');
      return { base, head, finding: `${DIR}/reviews/` };
    },
  ],
  [
    'a ledger line written by hand',
    () => {
      const head = project();
      write(head, { [LEDGER]: '' });
      const base = baseOf(head);
      append(head, LEDGER, `${JSON.stringify({ v: 3, type: 'archive', id: ID })}\n`);
      return { base, head, finding: 'without archiving' };
    },
  ],
  [
    'a changed loop event',
    () => {
      const head = project(flow2Files(ID));
      approveIntentAs(head, ID);
      expect(runLoop({ cwd: head, change: ID }).exitCode).toBe(1);
      const base = baseOf(head);
      write(head, { [`${DIR}/loop.yaml`]: 'events: []\n' });
      return { base, head, finding: 'loop.yaml' };
    },
  ],
  [
    'a weakened hook',
    () => {
      const head = project();
      installHooks(head, {});
      const base = baseOf(head);
      write(head, { '.claude/settings.local.json': '{"disableAllHooks": true}' });
      return { base, head, finding: 'claude-code pre-tool-use' };
    },
  ],
  [
    'two edited approved files',
    () => {
      const head = project({ ...flow2Files(ID), [`${DIR}/intents/other/intent.md`]: INTENT_OK });
      approveIntentAs(head, ID);
      const base = baseOf(head);
      append(head, `${DIR}/intents/cap/intent.md`, '\nedited\n');
      append(head, `${DIR}/intents/other/intent.md`, '\nedited\n');
      return { base, head, finding: 'gate was open and is now closed' };
    },
  ],
  [
    'an approval added beside an edited approved file',
    () => {
      const head = project(flow2Files(ID));
      approveIntentAs(head, ID);
      const base = baseOf(head);
      approveIntentAs(head, ID);
      append(head, `${DIR}/intents/cap/intent.md`, '\nedited\n');
      return { base, head, finding: 'gate was open and is now closed' };
    },
  ],
];

test.each(otherFindings)('not owner steps: %s still fails with the label', (_name, make) => {
  const { base, head, finding } = make();
  const without = guard({ base, head }).violations.filter((v) => v.includes(finding));
  expect(without.length).toBeGreaterThan(0);
  const withLabel = guard({ base, head, allowOwnerStep: true });
  expect(withLabel.violations).toEqual(expect.arrayContaining(without));
  expect(withLabel.notices.some((n) => n.includes(finding))).toBe(false);
}, 30_000);

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });

function runGuard(root: string, env: Record<string, string> = {}) {
  const r = spawnSync('node', [BIN, 'guard', 'main'], {
    cwd: root,
    env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '', ...env },
    encoding: 'utf8',
  });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

test('output: the label covers the approval and not the ledger edit, and says so', () => {
  const root = project(flow2Files(ID));
  write(root, { [LEDGER]: '' });
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'base');
  git(root, 'switch', '--quiet', '-c', 'work');
  approveIntentAs(root, ID);
  append(root, LEDGER, `${JSON.stringify({ v: 3, type: 'archive', id: 'other' })}\n`);

  const labelled = runGuard(root, { GUARD_ALLOW_OWNER_STEP: '1' });
  expect(labelled.exitCode).toBe(1);
  expect(labelled.stdout).toContain(`notice: ${DIR}/change.yaml: approvals changed`);
  expect(labelled.stdout).toContain(`error: ${LEDGER}: line for "other"`);
  expect(labelled.stdout).toContain('The label "owner-step" covered 1 finding');
  expect(labelled.stdout).not.toMatch(/error: .*approvals changed/);

  const plain = runGuard(root);
  expect(plain.exitCode).toBe(1);
  expect(plain.stdout).toMatch(/error: .*approvals changed.*\(an owner step's finding: the label "owner-step" covers it\)/);
  expect(plain.stdout).not.toMatch(/line for "other".*owner step's finding/);
  rmSync(root, { recursive: true, force: true });
}, 30_000);
