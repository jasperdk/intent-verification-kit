// guard-line-facts, rule K: what `archive` would refuse on the base branch is a finding,
// beyond the gates, for an archive in the pull request and for a queued one. Refusals that
// depend on the agent's machine are left alone, and a queued change that only waits for the
// owner's acceptance passes.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { writeQueueRecord } from '../../src/archive/queue.js';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { readRuns } from '../../src/verify/record.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archiveOrQueue, copy, correctsNothing, decisionTaken, selectedChange, selectedSpec, verified } from './refused-archive.js';

vi.setConfig({ testTimeout: 120_000 });

const HIGH_INTENT = `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n## Constraints\n### Constraint: A\nx\n## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

test('a refusal of archive that is no gate is a finding', () => {
  const cases: Array<[string, (queued: boolean) => { base: string; head: string }, string, RegExp]> = [
    ['what it corrects', correctsNothing, 'fix', /corrects: "ghost" is not an archived change/],
    ['a decision record', decisionTaken, 'dup', /keep-it-plain/],
  ];
  for (const [what, make, id, refusal] of cases) {
    for (const queued of [false, true]) {
      const { base, head } = make(queued);
      for (const allowOwnerStep of [false, true]) {
        const label = `${what}, ${queued ? 'queued' : 'archived'}, ${allowOwnerStep ? 'with' : 'without'} the label`;
        const r = guard({ base, head, allowOwnerStep });
        const found = r.violations.filter((v) => v.includes(`-${id}`) || v.includes(`ivk/changes/${id}`)).filter((v) => /archive( --queue)? refuses it/.test(v));
        expect(found.length, `${label}:\n${r.violations.join('\n')}`).toBeGreaterThan(0);
        expect(found.join('\n'), label).toMatch(refusal);
      }
    }
  }
});

test("refusals of the agent's machine are left alone", () => {
  for (const queued of [false, true]) {
    const head = project(selectedChange('plain', { capability: 'c-plain' }));
    verified(head, 'plain');
    const base = copy(head);
    archiveOrQueue(head, 'plain', queued);
    const r = guard({ base, head });
    expect(r.violations, `${queued ? 'queued' : 'archived'}:\n${r.violations.join('\n')}`).toEqual([]);
  }
  // A refusal only the agent's machine judges that holds on the bench too: a project that asks
  // for a replay, judged where the temporary folder lies in a git work tree.
  const { base, head } = replayed();
  const outer = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-outer-')));
  gitIn(outer, 'init', '-q');
  mkdirSync(join(outer, 'temp'));
  const before = process.env.TMPDIR;
  process.env.TMPDIR = join(outer, 'temp');
  try {
    const r = guard({ base, head });
    expect(r.violations, `the bench in a work tree:\n${r.violations.join('\n')}`).toEqual([]);
  } finally {
    if (before === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = before;
    rmSync(outer, { recursive: true, force: true });
  }
});

const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };
const gitIn = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env: GIT_ENV, stdio: 'ignore' });
const commitIn = (cwd: string, message: string) => {
  gitIn(cwd, 'add', '-A');
  gitIn(cwd, 'commit', '-q', '--allow-empty', '-m', message);
};

/** A change of a project that asks for a replay, seen red, built, verified and replayed; the head archives it. */
function replayed(): { base: string; head: string } {
  const spec =
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `node tests/s.mjs`\n' +
    '## Constraint Checks\n### Constraint: A\n- BASELINE: the code does this already\n- CHECK: `node tests/a.mjs`\n';
  const head = project(
    {
      'code.mjs': 'export const value = 1;\nexport const other = 1;\n',
      'tests/s.mjs': "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n",
      'tests/a.mjs': "import { other } from '../code.mjs';\nif (other !== 1) process.exit(1);\n",
      ...flow2Files('c1', { spec, extra: 'red: required\n' }),
    },
    'version: 1\nverify:\n  test_paths:\n    - "tests/**"\n  replay_required: true\n',
  );
  gitIn(head, 'init', '-q', '-b', 'main');
  commitIn(head, 'start');
  expect(runVerify({ cwd: head, change: 'c1', red: true } as Parameters<typeof runVerify>[0]).exitCode).toBe(0);
  write(head, { 'code.mjs': 'export const value = 2;\nexport const other = 1;\n' });
  commitIn(head, 'code');
  approveIntentAs(head, 'c1');
  expect(runVerify({ cwd: head, change: 'c1' }).exitCode).toBe(0);
  expect(runVerify({ cwd: head, change: 'c1', replay: true } as Parameters<typeof runVerify>[0]).exitCode).toBe(0);
  const base = copy(head);
  const archived = runArchive({ cwd: head, change: 'c1' });
  expect(archived.exitCode, archived.stderr).toBe(0);
  return { base, head };
}

test('a queued change that waits for the acceptance passes', () => {
  const unchecked = selectedSpec('c-high').replace(/- CHECK: `[^`]*holds[^`]*`/, '- CHECK: none (by hand)');
  expect(unchecked).not.toBe(selectedSpec('c-high'));
  const files = selectedChange('high', { capability: 'c-high', risk: 'high', intent: HIGH_INTENT });
  files['ivk/changes/high/specs/c-high/spec.md'] = unchecked;
  const head = project(files);
  verified(head, 'high');
  const base = copy(head);
  archiveOrQueue(head, 'high', true);
  const r = guard({ base, head });
  expect(r.violations, r.violations.join('\n')).toEqual([]);
});

// A queued change is judged as archive --queue judges it: a check the archive job could not
// answer, one that is no test selection, is a refusal, with or without the label.
test('a queued change whose check is no test selection is a finding', () => {
  const base = project(flow2Files('plain', { capability: 'c-plain' }));
  makeVerified(base, 'plain');
  const head = copy(base);
  const dir = join(head, 'ivk/changes/plain');
  const run = readRuns(dir).at(-1)!;
  expect(run.ok).toBe(true);
  writeQueueRecord(dir, { run: run.n, intent: run.intent, spec: run.spec, queued_on: '' });
  for (const allowOwnerStep of [false, true]) {
    const r = guard({ base, head, allowOwnerStep });
    const found = r.violations.filter((v) => v.startsWith('ivk/changes/plain: queued for the archive, but ivk archive --queue refuses it'));
    expect(found.length, r.violations.join('\n')).toBeGreaterThan(0);
    expect(found.join('\n')).toMatch(/is no test selection/);
  }
});
