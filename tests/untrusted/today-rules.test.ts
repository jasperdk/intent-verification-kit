// untrusted-pull-requests, "Today's rules count": a pull request is held to the rules of the
// base branch's tip as well as to those of the commit it started from.
import { expect, test } from 'vitest';
import { installHooks } from '../../src/hooks/installed.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, write } from '../helpers/project.js';
import { CONFIG, commit, git, judge, PREFIX, repository } from './fixture.js';

const RULES = 'force_high:\n  - "src/auth/**"\npublish:\n  via: command\n  command: sh tools/pub.sh\n';
const FILES = { 'src/auth/a.ts': '1\n2\n3\n', 'tools/pub.sh': 'echo publish\n', 'docs/notes.md': 'notes\n' };

/**
 * `main` with an older commit without rules or hooks, then a commit that adds a zone, a
 * publish command and the hooks (and `more` in the config). `work` is checked out at the
 * older commit, or at the tip with `fromTip`.
 */
function laterRules(more = '', fromTip = false): string {
  const root = repository(FILES, CONFIG, { hooks: false });
  const old = git(root, 'rev-parse', 'HEAD');
  git(root, 'switch', '-q', 'main');
  write(root, { 'ivk/config.yaml': `${CONFIG}${RULES}${more}` });
  installHooks(root, { command: PREFIX });
  commit(root, 'rules');
  git(root, 'switch', '-q', '-C', 'work', fromTip ? 'main' : old);
  return root;
}

/** Edit the zone's file and the publish command's file, and turn the hooks off. */
function breakRules(root: string): void {
  write(root, {
    'src/auth/a.ts': '1\nchanged\n3\n',
    'tools/pub.sh': 'echo changed\n',
    '.claude/settings.local.json': '{ "disableAllHooks": true }\n',
  });
  commit(root, 'edits');
}

const findings = (out: string) => out.split('\n').filter((line) => /^error: /.test(line));

test('a branch from before the rules is judged by them', () => {
  const fromTip = laterRules('', true);
  breakRules(fromTip);
  const expected = judge(fromTip);
  expect(expected.exitCode).toBe(1);

  const old = laterRules();
  breakRules(old);
  const r = judge(old);
  expect(r.exitCode, r.out).toBe(1);
  for (const path of ['src/auth/a.ts', 'tools/pub.sh']) {
    expect(findings(r.out).some((line) => line.startsWith(`error: ${path}:`)), `${path}\n${r.out}`).toBe(true);
  }
  // Turning the hooks off is reported under the settings file that holds them.
  expect(r.out).toMatch(/^error: \.claude\/settings(\.local)?\.json: the Intent Verification Kit hook/m);
  expect(findings(r.out).length).toBe(findings(expected.out).length);

  // The label covers the zone and the command as it does today; the hooks still fail.
  const labelled = judge(old, { label: true });
  expect(labelled.exitCode, labelled.out).toBe(1);
  expect(labelled.out).toMatch(/^notice: src\/auth\/a\.ts:/m);
  expect(labelled.out).toMatch(/^notice: tools\/pub\.sh:/m);
  expect(labelled.out).toMatch(/^error: \.claude\/settings(\.local)?\.json: the Intent Verification Kit hook/m);
});

test('a branch that is only behind passes', () => {
  // The tip also raised the default risk, made the risk policy stricter and turned replays on.
  const stricter = 'risk:\n  standard:\n    acceptance: always\nverify:\n  test_paths: ["tests/**"]\n  replay_required: true\n';
  const root = laterRules();
  git(root, 'switch', '-q', 'main');
  write(root, { 'ivk/config.yaml': `version: 1\ndefault_risk: high\n${RULES}${stricter}` });
  commit(root, 'stricter');
  git(root, 'switch', '-q', 'work');
  write(root, { 'docs/notes.md': 'more notes\n' });
  commit(root, 'notes');
  const r = judge(root);
  expect(r.out).toContain('Workflow guard: ok');
  expect(r.exitCode).toBe(0);

  // An owner's override of an approved file, behind main: the label covers it as it always did.
  const override = repository({ ...FILES, ...flow2Files('kept') }, CONFIG, { hooks: false, prepare: (r2) => approveIntentAs(r2, 'kept') });
  git(override, 'switch', '-q', 'main');
  write(override, { 'docs/notes.md': 'merged meanwhile\n' });
  commit(override, 'another pull request');
  git(override, 'switch', '-q', 'work');
  write(override, { 'ivk/changes/kept/intents/cap/intent.md': INTENT_OK.replace('Something is true', 'Something the owner decided') });
  commit(override, 'override');
  const labelled = judge(override, { label: true });
  expect(labelled.out).toContain('Workflow guard: ok');
  expect(labelled.exitCode).toBe(0);
});

test('the stricter of the start and the tip counts', () => {
  // The branch starts where the zone is; the tip removed it since.
  const root = repository(FILES, `${CONFIG}${RULES}`);
  git(root, 'switch', '-q', 'main');
  write(root, { 'ivk/config.yaml': CONFIG });
  commit(root, 'no zone');
  git(root, 'switch', '-q', 'work');
  write(root, { 'src/auth/a.ts': '1\nchanged\n3\n' });
  commit(root, 'edit');
  const r = judge(root);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/^error: src\/auth\/a\.ts: in the zone/m);
});

test('a change the tip approved cannot be changed from an old start', () => {
  const root = repository({ ...FILES, ...flow2Files('later') }, CONFIG, { hooks: false });
  const old = git(root, 'rev-parse', 'HEAD');
  git(root, 'switch', '-q', 'main');
  approveIntentAs(root, 'later');
  commit(root, 'approve later');
  for (const [name, edit] of [
    ['an intent file', { 'ivk/changes/later/intents/cap/intent.md': INTENT_OK.replace('Something is true', 'Something else') }],
    ['a second capability', { 'ivk/changes/later/intents/second/intent.md': INTENT_OK }],
  ] as const) {
    git(root, 'switch', '-q', '-C', 'work', old);
    write(root, edit);
    commit(root, name);
    for (const label of [false, true]) {
      const r = judge(root, { label });
      expect(r.exitCode, `${name}, label ${label}\n${r.out}`).toBe(1);
      expect(r.out, name).toMatch(/^error: ivk\/changes\/later: /m);
    }
  }
});
