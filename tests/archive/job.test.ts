// The change archive-keeps-main-green (#618): the archive job pushes no archive commit on which
// `validate` reports an error or a canonical check fails. The job runs as the workflow runs it,
// job by job (`main-green.ts`).
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import {
  approveAndVerify,
  CANONICAL_CAP,
  CHANGES,
  changeFiles,
  commitAll,
  git,
  ivk,
  land,
  mainRepo,
  type MainRepo,
  queue,
  read,
  sel,
  testsOf,
  writeFile,
} from '../archive-after-merge/fixture.js';
import { changeYaml, runFlow, runner, runUntilSettled, validateFailsShim, WAITING, waitingFiles } from './main-green.js';

vi.setConfig({ testTimeout: 240_000 });

const CANONICAL_TESTS = ['cap works', 'cap holds'];

/** A project on main with these files and test runner, whose changes `ids` are approved and verified there. */
function ready(files: Record<string, string>, ids: string[], runnerText: string): MainRepo {
  const repo = mainRepo({ ...files, 'tests/run.mjs': runnerText }, []);
  for (const id of ids) approveAndVerify(repo.dir, id);
  commitAll(repo.dir, 'approved and verified');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  return repo;
}

const queuing = (id: string) => (dir: string) => queue(dir, id);
const originSubjects = (repo: MainRepo) => git(repo.origin, 'log', '--format=%s', 'main').split('\n');
const isQueued = (repo: MainRepo, id: string) => existsSync(join(repo.dir, CHANGES, id, 'queued.yaml'));
const refusal = (repo: MainRepo, id: string) => {
  const text = read(repo.dir, `${CHANGES}/${id}/refused.yaml`);
  return text === null ? null : (parse(text) as { queued_at: string; reason: string; waits_for?: string; error?: string });
};

/** The test of a canonical check that reads what the archive of `cap` makes canonical. */
const readsArchiveOf = (cap: string) => ({ test: 'cap works', whenExists: `ivk/intents/${cap}/intent.md` });

test('a canonical check that fails after the archive is found', () => {
  const repo = ready({ ...CANONICAL_CAP, ...changeFiles('a') }, ['a'], runner([...CANONICAL_TESTS, ...testsOf('cap-a')], [readsArchiveOf('cap-a')]));
  land(repo, 'queue-a', [queuing('a')]);
  const before = git(repo.origin, 'rev-parse', 'main');

  const r = runFlow(repo, { push: true });
  expect(r.exitCode, r.output).toBe(1);
  // Answered from the reports of the archive commit: the check passes on main before the archive.
  expect(r.jobs.push).toContain(sel('cap works'));
  expect(originSubjects(repo)).not.toContain('archive: a');
  expect(git(repo.origin, 'ls-tree', '-r', '--name-only', 'main', 'ivk/intents')).not.toContain('cap-a');
  expect(git(repo.origin, 'rev-list', '--count', `${before}..main`)).toBe('1');
  expect(originSubjects(repo)[0]).toBe('archive: refused a');
});

test('a breaking archive is left out and the later ones are archived again', () => {
  const repo = ready(
    { ...CANONICAL_CAP, ...changeFiles('a'), ...changeFiles('b'), ...changeFiles('c') },
    ['a', 'b', 'c'],
    runner([...CANONICAL_TESTS, ...testsOf('cap-a'), ...testsOf('cap-b'), ...testsOf('cap-c')], [readsArchiveOf('cap-b')]),
  );
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);
  land(repo, 'queue-c', [queuing('c')]);

  const runs = runUntilSettled(repo);
  const output = runs.map((r) => r.output).join('\n');
  const pushed = originSubjects(repo);
  expect(pushed, output).toContain('archive: a');
  expect(pushed, output).toContain('archive: c');
  expect(pushed).not.toContain('archive: b');
  expect(pushed).toContain('archive: refused b');
  // a before c, in merge order.
  expect(pushed.indexOf('archive: c')).toBeLessThan(pushed.indexOf('archive: a'));
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'reset', '-q', '--hard', 'origin/main');
  expect(isQueued(repo, 'b')).toBe(true);
  // The pushed tip validates, and its canonical checks pass on its own reports.
  const validate = ivk(repo.dir, 'validate', '--json');
  expect(JSON.parse(validate.stdout).errors, validate.stdout).toBe(0);
  const last = runFlow(repo);
  expect(last.jobs.results).not.toMatch(/fail/i);
});

test('a change left out for a validate error does not hold up the later ones', () => {
  const repo = ready(
    { ...CANONICAL_CAP, ...changeFiles('a'), ...changeFiles('b'), 'bin/ivk.js': validateFailsShim('ivk/intents/cap-a/intent.md') },
    ['a', 'b'],
    runner([...CANONICAL_TESTS, ...testsOf('cap-a'), ...testsOf('cap-b')]),
  );
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);

  const runs = runUntilSettled(repo);
  const output = runs.map((r) => r.output).join('\n');
  const pushed = originSubjects(repo);
  expect(pushed, output).not.toContain('archive: a');
  expect(pushed, output).toContain('archive: refused a');
  expect(pushed, output).toContain('archive: b');
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'reset', '-q', '--hard', 'origin/main');
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')?.reason).toContain('test-invalid');
  // a is not archived again until it is queued again: the next run pushes nothing.
  const before = git(repo.origin, 'rev-parse', 'main');
  runFlow(repo, { push: true });
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
});

test('a red default branch refuses no change', () => {
  const repo = ready(
    { ...CANONICAL_CAP, ...changeFiles('a') },
    ['a'],
    runner([...CANONICAL_TESTS, ...testsOf('cap-a')], [{ test: 'cap works', whenExists: 'always' }]),
  );
  land(repo, 'queue-a', [queuing('a')]);
  const before = git(repo.origin, 'rev-parse', 'main');

  const r = runFlow(repo, { push: true });
  expect(r.exitCode, r.output).toBe(1);
  expect(r.output).toContain(sel('cap works'));
  expect(r.output).toMatch(/fails on main before any archive/);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')).toBeNull();
});

test("a failing check is refused with the implementer's step", () => {
  const repo = ready({ ...CANONICAL_CAP, ...changeFiles('a') }, ['a'], runner([...CANONICAL_TESTS, ...testsOf('cap-a')], [readsArchiveOf('cap-a')]));
  land(repo, 'queue-a', [queuing('a')]);

  const r = runFlow(repo, { push: true });
  expect(r.exitCode, r.output).toBe(1);
  expect(r.jobs.push).toMatch(/new pull request/);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')?.reason).toContain(sel('cap works'));

  const status = ivk(repo.dir, 'status', 'a');
  expect(status.stdout).toContain('Refused after the merge');
  expect(status.stdout).toContain(sel('cap works'));
  expect(status.stdout).toMatch(/Next \(implementer\): .*new pull request.*--queue/);
});

// A canonical capability with a second outcome X, which one change removes and an open draft modifies.
const INTENT_X =
  '# cap\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n' +
  '### Outcome: X\nSomething else is true.\n## Constraints\n### Constraint: A\nx\n';
const SPEC_X =
  `# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${sel('cap works')}\`\n` +
  `### Criterion: CX\nServes: X\nIt SHALL also work.\n#### Scenario: SX\n- GIVEN a\n- WHEN b\n- THEN x\n- CHECK: \`${sel('cap x works')}\`\n` +
  `## Constraint Checks\n### Constraint: A\n- CHECK: \`${sel('cap holds')}\`\n`;
test("an archive that moves a draft's named item goes ahead", () => {
  const files = {
    'ivk/intents/cap/intent.md': INTENT_X,
    'ivk/intents/cap/spec.md': SPEC_X,
    'ivk/intents/cap/capability.yaml': 'risk: standard\n',
    [`${CHANGES}/q/change.yaml`]: `${changeYaml('q')}items:\n  remove: [cap#O2]\n`,
    [`${CHANGES}/q/intents/cap/delta.md`]: '# Delta: cap\n## REMOVED Outcomes\n### Outcome: X\nNo longer wanted.\n',
    [`${CHANGES}/q/specs/cap/delta.md`]: '# Spec delta: cap\n## REMOVED Criteria\n### Criterion: CX\nIts outcome is removed.\n',
    [`${CHANGES}/d/change.yaml`]: changeYaml('d', '2026-01-01'),
    [`${CHANGES}/d/intents/cap/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: X\nSomething else is true, and more.\n',
  };
  const repo = ready(files, ['q'], runner([...CANONICAL_TESTS, 'cap x works']));
  approveIntentAs(repo.dir, 'd');
  commitAll(repo.dir, 'd approved');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  land(repo, 'queue-q', [queuing('q')]);

  const r = runFlow(repo, { push: true });
  expect(r.exitCode, r.output).toBe(0);
  expect(originSubjects(repo)).toContain('archive: q');
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'reset', '-q', '--hard', 'origin/main');

  const validate = ivk(repo.dir, 'validate');
  expect(validate.exitCode, validate.stdout).toBe(0);
  const warning = validate.stdout.split('\n').find((line) => line.includes('delta-item-moved'));
  expect(warning, validate.stdout).toBeDefined();
  expect(warning).toContain('"X"');
  expect(warning).toContain('q');
  expect(validate.stdout).toMatch(/Next \(owner\): .*ivk approve d/);

  const gate = ivk(repo.dir, 'gate', 'd', 'intent');
  expect(gate.exitCode).not.toBe(0);
  expect(`${gate.stdout}${gate.stderr}`).toContain('X');
});

test('an archive waits for the draft it breaks', () => {
  const repo = ready(WAITING, ['q'], runner([...CANONICAL_TESTS, 'cap p works', 'cap r works']));
  land(repo, 'queue-q', [queuing('q')]);

  const first = runFlow(repo, { push: true });
  expect(first.exitCode, first.output).toBe(1);
  expect(first.jobs.push).toContain('d');
  expect(first.jobs.push).toContain('baseline-on-regression');
  expect(originSubjects(repo)).not.toContain('archive: q');
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'reset', '-q', '--hard', 'origin/main');
  expect(isQueued(repo, 'q')).toBe(true);
  expect(refusal(repo, 'q')).toMatchObject({ waits_for: 'd' });

  // A pull request takes the BASELINE line out of the draft; q is not queued again.
  land(repo, 'correct-d', [(dir) => writeFile(dir, `${CHANGES}/d/specs/cap/delta.md`, waitingFiles(false)[`${CHANGES}/d/specs/cap/delta.md`])]);
  const second = runFlow(repo, { push: true });
  expect(second.exitCode, second.output).toBe(0);
  expect(originSubjects(repo)).toContain('archive: q');
});

// The change archive-job-environment (#666): what the job's own environment does, and not the
// change it archives, decides no refusal. The push job builds its tools on a runner of its own, so
// these runs build them again at push time (`pushBuild`).

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/** A build command that installs `text` as the tool's `bin/ivk.js`, as a tool that builds into it would. */
function buildingTool(text: string): string {
  const file = join(tmp('ivk-tool-src-'), 'ivk.js');
  writeFileSync(file, text);
  return `cp '${file}' bin/ivk.js`;
}

/**
 * A tool whose `guard` stops without a result (exit 2): always, or only on a project that holds
 * `file`. Every other command is the built CLI.
 */
function guardStops(file?: string): string {
  const when = file === undefined ? 'true' : `existsSync(join(process.argv[process.argv.indexOf('--head') + 1], ${JSON.stringify(file)}))`;
  return buildingTool(
    "import { existsSync } from 'node:fs';\nimport { join } from 'node:path';\n" +
      `if (process.argv[2] === 'guard' && ${when}) { console.error('guard: stopped'); process.exit(2); }\n` +
      `await import(${JSON.stringify(BIN)});\n`,
  );
}

const atOrigin = (repo: MainRepo) => {
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'reset', '-q', '--hard', 'origin/main');
};

/** `ivk status` of a change shows it queued for the job and names no step for the implementer. */
function keptQueued(repo: MainRepo, id: string) {
  expect(isQueued(repo, id)).toBe(true);
  expect(refusal(repo, id)).toBeNull();
  const status = ivk(repo.dir, 'status', id);
  expect(status.stdout).toContain(`Queued: ivk/changes/${id}/queued.yaml`);
  expect(status.stdout).not.toContain('Refused after the merge');
  expect(status.stdout).not.toMatch(/Next \(implementer\): (?!nothing)/);
}

function oneQueued(): MainRepo {
  const repo = ready({ ...CANONICAL_CAP, ...changeFiles('a') }, ['a'], runner([...CANONICAL_TESTS, ...testsOf('cap-a')]));
  land(repo, 'queue-a', [queuing('a')]);
  return repo;
}

test('a tool that does not build at push time leaves the change queued', () => {
  const repo = oneQueued();
  const before = git(repo.origin, 'rev-parse', 'main');

  const r = runFlow(repo, { push: true, pushBuild: 'false' });
  expect(r.exitCode, r.output).toBe(1);
  expect(r.jobs.push).toMatch(/did not build/);
  expect(r.jobs.push).not.toMatch(/new pull request/);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  atOrigin(repo);
  keptQueued(repo, 'a');
});

test('a push-time check that does not run leaves the change queued', () => {
  const repo = oneQueued();
  const before = git(repo.origin, 'rev-parse', 'main');

  const r = runFlow(repo, { push: true, pushBuild: guardStops() });
  expect(r.exitCode, r.output).toBe(1);
  expect(r.jobs.push).toMatch(/guard/);
  expect(r.jobs.push).toMatch(/parent/);
  expect(r.jobs.push).not.toMatch(/new pull request/);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  atOrigin(repo);
  keptQueued(repo, 'a');
});

/** A tool whose `guard` is stopped by a signal, as a runner that ends the process would. */
const guardSignalled = () =>
  buildingTool(
    "if (process.argv[2] === 'guard') process.kill(process.pid, 'SIGTERM');\n" + `await import(${JSON.stringify(BIN)});\n`,
  );

test('a push-time check stopped by a signal leaves the change queued', () => {
  const repo = oneQueued();
  const before = git(repo.origin, 'rev-parse', 'main');

  const r = runFlow(repo, { push: true, pushBuild: guardSignalled() });
  expect(r.exitCode, r.output).toBe(1);
  expect(r.jobs.push).toMatch(/guard did not run on the archive commit/);
  expect(r.jobs.push).toMatch(/SIGTERM/);
  expect(r.jobs.push).not.toMatch(/new pull request/);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  atOrigin(repo);
  keptQueued(repo, 'a');
});

test('a push-time check the archive commit stops is a refusal', () => {
  const repo = oneQueued();

  const r = runFlow(repo, { push: true, pushBuild: guardStops('ivk/intents/cap-a/intent.md') });
  expect(r.exitCode, r.output).toBe(1);
  expect(originSubjects(repo)).not.toContain('archive: a');
  expect(originSubjects(repo)[0]).toBe('archive: refused a');
  atOrigin(repo);
  expect(isQueued(repo, 'a')).toBe(true);
  // Refused for its cause: the same check ran to a result on the archive commit's parent.
  expect(refusal(repo, 'a')?.reason).toMatch(/guard stops without a result on the archive commit and runs to a result on its parent/);
  const status = ivk(repo.dir, 'status', 'a');
  expect(status.stdout).toContain('Refused after the merge');
  expect(status.stdout).toMatch(/Next \(implementer\): .*new pull request.*--queue/);
});

test('a change kept queued for a failed build is archived by the next run', () => {
  const repo = oneQueued();
  const kept = runFlow(repo, { push: true, pushBuild: 'false' });
  expect(kept.exitCode, kept.output).toBe(1);
  atOrigin(repo);
  keptQueued(repo, 'a');

  const next = runFlow(repo, { push: true });
  expect(next.exitCode, next.output).toBe(0);
  expect(originSubjects(repo)).toContain('archive: a');
  atOrigin(repo);
  expect(isQueued(repo, 'a')).toBe(false);
});

// The signal reaches the job at a named point through its test-only seam, so these tests do not
// depend on timing. What the job leaves is undone after it ends, so they wait for it.
const STOP = 'IVK_ARCHIVE_JOB_STOP';
const settled = (check: () => void) => vi.waitFor(check, { timeout: 20_000, interval: 50 });

/** The worktrees git lists for a repository, the main one included. */
const worktrees = (dir: string) => git(dir, 'worktree', 'list', '--porcelain').split('\n').filter((line) => line.startsWith('worktree '));

/** A file the job writes is whole (it reads as JSON) or absent, and no part-written copy is left beside it. */
function wholeOrAbsent(dir: string, name: string) {
  if (!existsSync(dir)) return;
  expect(readdirSync(dir).filter((entry) => entry !== name && entry.startsWith(name)), dir).toEqual([]);
  const path = join(dir, name);
  if (existsSync(path)) expect(() => JSON.parse(readFileSync(path, 'utf8')), path).not.toThrow();
}

test('an interrupted job removes its worktree and pushes nothing', async () => {
  const repo = oneQueued();
  const before = git(repo.origin, 'rev-parse', 'main');
  const start = git(repo.dir, 'rev-parse', 'HEAD');
  const temp = tmp('ivk-job-temp-');

  const r = runFlow(repo, { push: true, env: { push: { [STOP]: 'worktree:SIGTERM', TMPDIR: temp } } });
  expect(r.signal ?? r.exitCode, r.output).not.toBe(0);
  expect(r.exitCode).not.toBe(0);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  await settled(() => {
    expect(worktrees(repo.dir)).toHaveLength(1);
    expect(readdirSync(temp)).toEqual([]);
    expect(git(repo.dir, 'status', '--porcelain')).toBe('');
    expect(git(repo.dir, 'rev-parse', 'HEAD')).toBe(start);
  });
  // The next run starts as if the interrupted one had not run.
  const next = runFlow(repo, { push: true });
  expect(next.exitCode, next.output).toBe(0);
  expect(originSubjects(repo)).toContain('archive: a');
});

test('an interrupted job leaves no partial record', async () => {
  // A change whose archive commit fails a check, so the job writes a refusal record.
  const repo = ready({ ...CANONICAL_CAP, ...changeFiles('a') }, ['a'], runner([...CANONICAL_TESTS, ...testsOf('cap-a')], [readsArchiveOf('cap-a')]));
  land(repo, 'queue-a', [queuing('a')]);
  const before = git(repo.origin, 'rev-parse', 'main');
  const start = git(repo.dir, 'rev-parse', 'HEAD');
  const clean = () => {
    expect(worktrees(repo.dir)).toHaveLength(1);
    expect(git(repo.dir, 'status', '--porcelain', '--untracked-files=all')).toBe('');
    expect(git(repo.dir, 'rev-parse', 'HEAD')).toBe(start);
  };

  // While prepare writes the plan.
  const plan = runFlow(repo, { env: { prepare: { [STOP]: 'plan:SIGINT' } } });
  expect(plan.signal, plan.output).toBe('SIGINT');
  await settled(() => {
    wholeOrAbsent(plan.dirs.plan, 'plan.json');
    clean();
  });

  // While retest writes an archive commit's verdict.
  const verdict = runFlow(repo, { env: { retest: { [STOP]: 'verdict:SIGINT' } } });
  const commits = existsSync(verdict.dirs.verdicts) ? readdirSync(verdict.dirs.verdicts) : [];
  expect(commits.length, verdict.output).toBeGreaterThan(0);
  await settled(() => {
    for (const commit of commits) wholeOrAbsent(join(verdict.dirs.verdicts, commit), 'verdict.json');
  });

  // While push writes the refusal record.
  const record = runFlow(repo, { push: true, env: { push: { [STOP]: 'record:SIGINT' } } });
  expect(record.signal, record.output).toBe('SIGINT');
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
  await settled(clean);
});
