import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { mergedCapabilities } from '../src/change/capabilities.js';
import { changesDir, loadChange } from '../src/change/load.js';
import { commands, parseSpec } from '../src/intent/spec-file.js';
import { placeCheck } from '../src/verify/selection.js';
import { REPO } from './helpers/build.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from './helpers/project.js';
import { COMMAND as BUDGET_COMMAND } from './invariants/support/budget.mjs';

/** The one canonical check that is not a test selection. */
const BUDGET_CHECK = 'node tests/invariants/support/budget.mjs';

interface Step {
  id?: string;
  name?: string;
  run?: string;
  if?: string;
  env?: Record<string, string>;
}

const read = (path: string) => readFileSync(join(REPO, path), 'utf8');
const flat = (text: string) => text.replace(/\s+/g, ' ');
const steps = (): Step[] => parse(read('.github/workflows/ci.yml')).jobs.verify.steps;
const testStep = () => steps().find((s) => s.run?.startsWith('npm test'))!;
const verifyStep = () => steps().find((s) => s.run?.includes('ivk.js verify'))!;

/** Every distinct CHECK command of the canonical specs. */
function canonicalChecks(): string[] {
  const dir = join(REPO, 'ivk/intents');
  const found = new Set<string>();
  const walk = (at: string) => {
    for (const e of readdirSync(at, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(at, e.name));
      else if (e.name === 'spec.md') for (const c of commands(parseSpec(readFileSync(join(at, e.name), 'utf8')))) found.add(c);
    }
  };
  walk(dir);
  return [...found];
}

/**
 * The checks of every open change that CI would reject in a canonical spec, read from
 * each spec as `archive` would publish it. One line per distinct command, with what to write instead.
 */
function openChangeProblems(root: string): string[] {
  return readdirSync(changesDir(root))
    .filter((id) => existsSync(join(changesDir(root), id, 'change.yaml')))
    .map((id) => loadChange(root, id))
    .filter((change) => change.flow === 2)
    .flatMap((change) =>
      mergedCapabilities(change).flatMap(({ spec }) =>
        commands(parseSpec(spec.text ?? ''))
          .filter((c) => c !== BUDGET_CHECK && placeCheck(c).kind !== 'selection')
          .map((c) => {
            // The line in the change's own file, which for a delta is not the merged spec's line.
            const lines = readFileSync(join(root, spec.file!), 'utf8').split('\n');
            const line = lines.findIndex((l) => /check:/i.test(l) && l.includes(`\`${c}\``)) + 1;
            return (
              `change ${change.id}: ${spec.file}:${line} \`${c}\` is not a test selection, so CI fails once the change is archived. ` +
              'Put what it checks in a test and write: - CHECK: `npx vitest run tests/<file>.test.ts -t "<test title>"`'
            );
          }),
      ),
    );
}

/** The test options of vitest.config.ts with IVK_TEST_RESULTS set to `value`, or with neither name set. */
async function config(value: string | undefined): Promise<Record<string, unknown>> {
  const before = { IVK_TEST_RESULTS: process.env.IVK_TEST_RESULTS, OPENINTEND_TEST_RESULTS: process.env.OPENINTEND_TEST_RESULTS };
  for (const name of Object.keys(before)) delete process.env[name];
  if (value !== undefined) process.env.IVK_TEST_RESULTS = value;
  try {
    const url = `${pathToFileURL(join(REPO, 'vitest.config.ts')).href}?${encodeURIComponent(value ?? 'unset')}-${Date.now()}`;
    const module = await import(/* @vite-ignore */ url);
    return module.default.test;
  } finally {
    delete process.env.IVK_TEST_RESULTS;
    for (const [name, was] of Object.entries(before)) if (was !== undefined) process.env[name] = was;
  }
}

test('each test runs once in CI', async () => {
  // The suite leaves out exactly the folder the budget check runs, and nothing else runs tests.
  expect(BUDGET_COMMAND).toBe('npx vitest run tests/invariants');
  const folder = BUDGET_COMMAND.replace('npx vitest run ', '');
  expect(testStep().run).toBe(`npm test -- --exclude '${folder}/**' $IVK_CI_TESTS`);
  const runsTests = steps().filter((s) => /npm test|vitest|(?:ivk|openintend)\.js verify/.test(s.run ?? ''));
  expect(runsTests).toEqual([testStep(), verifyStep()]);

  // Both write reports to one folder, from which verify answers.
  const where = testStep().env?.IVK_TEST_RESULTS;
  expect(where).toBeTruthy();
  expect(verifyStep().env?.IVK_TEST_RESULTS).toBe(where);
  expect(verifyStep().run).toBe('node bin/ivk.js verify --results "$IVK_TEST_RESULTS"');

  // The budget check is the only other check: a new one must be placed here by someone.
  const placed = canonicalChecks().map((c) => ({ c, kind: placeCheck(c).kind }));
  expect(placed.filter((p) => p.kind === 'other').map((p) => p.c)).toEqual([BUDGET_CHECK]);
  expect(placed.filter((p) => p.kind === 'unplaceable')).toEqual([]);

  // With the variable set every vitest run writes a JSON report into the folder.
  const set = await config('/tmp/results');
  expect(set.reporters).toEqual(['default', 'json']);
  expect((set.outputFile as { json: string }).json).toMatch(/^\/tmp\/results\/vitest-\d+-\d+\.json$/);

  // The test that runs the whole verify from inside the suite is skipped there.
  expect(read('tests/commands/verify.test.ts')).toContain(
    "test.skipIf(Boolean(process.env.IVK_TEST_RESULTS ?? process.env.OPENINTEND_TEST_RESULTS))('project: this repository verifies'",
  );
});

test("an open change's spec holds only checks CI accepts once it is archived", () => {
  expect(openChangeProblems(REPO)).toEqual([]);
});

// The specs that passed validate, verify and accept, and failed CI once archived (issue #381).
test.each([
  ['red-before-green', `node -e "const d=Object.keys(require('./package.json').dependencies).sort().join(',');if(d!=='commander,yaml'){console.error(d);process.exit(1)}"`],
  ['docs-split', 'node bin/openintend.js ledger --check'],
  ['intent-driven-naming', 'node bin/openintend.js validate'],
])('a plain command in the open change %s is reported with its line and what to write', (id, command) => {
  const spec = SPEC_OK.replace('check-s', 'npx vitest run tests/a.test.ts -t "s"').replace('check-a', command);
  const line = spec.split('\n').findIndex((l) => l.includes(command)) + 1;
  const problems = openChangeProblems(project(flow2Files(id, { spec })));
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(`change ${id}: ivk/changes/${id}/specs/cap/spec.md:${line} `);
  expect(problems[0]).toContain(command);
  expect(problems[0]).toContain('- CHECK: `npx vitest run tests/<file>.test.ts -t "<test title>"`');
});

test("an open change's spec delta is read as merged with the canonical spec", () => {
  const selection = 'npx vitest run tests/a.test.ts';
  const canonical = SPEC_OK.replace('check-s', selection).replace('check-a', BUDGET_CHECK);
  const problems = (check: string) =>
    openChangeProblems(
      project({
        'ivk/intents/cap/intent.md': INTENT_OK,
        'ivk/intents/cap/spec.md': canonical,
        ...flow2Files('delta', { spec: null }),
        'ivk/changes/delta/specs/cap/delta.md':
          `# Delta: cap\n## MODIFIED Constraint Checks\n### Constraint: A\n- CHECK: \`${check}\`\n`,
      }),
    );
  expect(problems(BUDGET_CHECK)).toEqual([]);
  expect(problems(selection)).toEqual([]);
  // A Vitest command CI cannot read as a selection is rejected as well.
  for (const check of ['npm run lint', `${selection} --bail 1`]) {
    expect(problems(check)).toEqual([expect.stringContaining('change delta: ivk/changes/delta/specs/cap/delta.md:4 ')]);
  }
});

test('the verify step runs when the tests failed', () => {
  const names = steps().map((s) => s.run ?? s.name);
  expect(names.indexOf(verifyStep().run)).toBeGreaterThan(names.indexOf(testStep().run));
  expect(verifyStep().if).toBe("${{ !cancelled() && steps.build.outcome == 'success' && steps.scope.outputs.skip != 'true' }}");
  expect(steps().find((s) => s.id === 'build')?.run).toBe('npm run build');
});

test('the local rule: without the variable nothing is added, and the local done condition is the affected run', async () => {
  const local = await config(undefined);
  expect(local).not.toHaveProperty('reporters');
  expect(local).not.toHaveProperty('outputFile');
  expect(local).not.toHaveProperty('exclude');
  expect(local.include).toEqual(['tests/**/*.test.ts']);
  expect(JSON.parse(read('package.json')).scripts.test).toBe('vitest run');
  expect(flat(read('CLAUDE.md'))).toContain(
    'Before saying a task is done: `npm run build`, `node bin/ivk.js validate`, `node bin/ivk.js verify --affected` and, on a change being built, `node bin/ivk.js verify <change>` all exit `0`.',
  );
});

test('the documents say what CI runs', () => {
  for (const doc of ['docs/ci.md', 'CLAUDE.md']) {
    const text = flat(read(doc));
    expect(text, doc).toContain("npm test -- --exclude 'tests/invariants/**'");
    expect(text, doc).toContain('verify --results');
    expect(text, doc).toContain('IVK_TEST_RESULTS');
  }
  const readme = read('docs/commands/verify.md');
  expect(readme).toContain('# `ivk verify [change] [--json] [--results <path>]`');
  expect(flat(readme)).toContain('selects no test of the suite');
  expect(flat(readme)).toContain('in more than one test report');
});

test("the README states CI's duration before and after", () => {
  const run = String.raw`\(\[run \d+\]\(https://github\.com/(?:Simplicitdk/OpenIntend|jasperdk/intent-verification-kit)/actions/runs/\d+\)\)`;
  const duration = String.raw`\d+ min \d+ s`;
  const readme = read('docs/ci.md');
  expect(readme).toMatch(new RegExp(`^- Before: ${duration}\\b.* ${run}$`, 'm'));
  expect(readme).toMatch(new RegExp(`^- After: ${duration}\\b.* ${run}$`, 'm'));
});

// ci-skips-unchanged-code: the class of a run decides which steps of `verify` run; no job is skipped.

interface Job {
  if?: string;
  needs?: unknown;
  'continue-on-error'?: unknown;
  steps: Array<Step & { uses?: string; 'continue-on-error'?: unknown }>;
}
const workflow = (path: string) => parse(read(path)) as { on: Record<string, unknown>; jobs: Record<string, Job> };
const scopeStep = () => steps().find((s) => s.id === 'scope')!;

test('the verify job runs the steps of its class', () => {
  const all = steps();
  const at = (find: (s: Step & { uses?: string }) => boolean) => all.findIndex(find);
  const scope = at((s) => s.id === 'scope');
  // Decided after setup-node and before anything of the pull request is installed or built.
  expect(scope).toBe(at((s) => s.uses?.startsWith('actions/setup-node@') ?? false) + 1);
  expect(scope).toBeLessThan(at((s) => s.run === 'npm ci'));
  // For every class: install, build, the pending hook reinstall, the tests that read this
  // repository (the whole suite for code), validate and the ledger check, none gated.
  for (const step of [
    all.find((s) => s.run === 'npm ci')!,
    all.find((s) => s.id === 'build')!,
    all.find((s) => s.name === 'pending hook reinstall')!,
    testStep(),
    all.find((s) => s.run === 'node bin/ivk.js validate')!,
    all.find((s) => s.run === 'node bin/ivk.js ledger --check')!,
  ]) {
    expect(step, JSON.stringify(step)).toBeDefined();
    expect(step.if, JSON.stringify(step)).toBeUndefined();
  }
  // The selection reaches the suite only through the variable; unset, the command is that of a run of code.
  expect(testStep().run).toBe("npm test -- --exclude 'tests/invariants/**' $IVK_CI_TESTS");
  expect(Object.keys(testStep().env ?? {})).toEqual(['IVK_TEST_RESULTS', 'VITEST_MAX_WORKERS']);
  // The canonical verify runs only for code.
  expect(verifyStep().if).toContain("steps.scope.outputs.skip != 'true'");
  // Only the canonical verify reads the class.
  expect(all.filter((s) => JSON.stringify(s).includes('steps.scope'))).toEqual([verifyStep()]);
  // The workflow names the rule that selects the tests.
  expect(read('.github/workflows/ci.yml')).toContain('selectedTests');
});

test('the required jobs start on every pull request', () => {
  for (const path of ['.github/workflows/ci.yml', '.github/workflows/ivk-guard.yml']) {
    const text = read(path);
    expect(text, path).not.toMatch(/\bpaths(-ignore)?\s*:/);
  }
  const ci = workflow('.github/workflows/ci.yml');
  expect((ci.on.pull_request as { types: string[] }).types).toEqual(['opened', 'synchronize', 'reopened']);
  expect(ci.jobs.verify.if).toBeUndefined();
  expect(ci.jobs.replay.if).toBe("github.event_name == 'pull_request'");
  const guard = workflow('.github/workflows/ivk-guard.yml');
  expect((guard.on.pull_request_target as { types: string[] }).types).toEqual(expect.arrayContaining(['opened', 'synchronize', 'reopened']));
  expect(guard.jobs.guard.if).toBeUndefined();
});

test('a required check reports for a pull request that changes no code', () => {
  const required = { ci: ['verify', 'replay'], guard: ['guard'] };
  for (const [path, jobs] of [
    ['.github/workflows/ci.yml', required.ci],
    ['.github/workflows/ivk-guard.yml', required.guard],
  ] as const) {
    const wf = workflow(path);
    for (const name of jobs) {
      const job = wf.jobs[name];
      // No condition, need or continue-on-error of a job reads the class: the job runs and reports.
      expect(JSON.stringify({ if: job.if, needs: job.needs }), `${path} ${name}`).not.toMatch(/scope|class|skip/);
      expect(job.needs, `${path} ${name}`).toBeUndefined();
      expect(job['continue-on-error'], `${path} ${name}`).toBeUndefined();
    }
  }
  // The class step cannot fail the job: every way it can go ends in a class.
  const run = scopeStep().run ?? '';
  expect(scopeStep()['continue-on-error' as keyof Step]).toBeUndefined();
  expect(run).toMatch(/then\s+exit 0\s+fi/);
  expect(run.trim().split('\n').at(-1)).toBe('echo "skip=false" >> "$GITHUB_OUTPUT"');
});

test("the class is decided by the base branch's script", () => {
  const run = scopeStep().run ?? '';
  // The judge is the base branch (or main before a push), extracted beside the checkout and built there.
  expect(scopeStep().env).toEqual({
    BASE_REF: '${{ github.base_ref }}',
    BEFORE: '${{ github.event.before }}',
    EVENT: '${{ github.event_name }}',
    JUDGE: '${{ runner.temp }}/ivk-judge',
  });
  expect(run).toContain('base="origin/$BASE_REF"');
  expect(run).toContain('base="$BEFORE"');
  expect(run).toContain('git archive --format=tar "$base" | tar -x -C "$JUDGE"');
  expect(run).toContain('(cd "$JUDGE" && npm ci --no-audit --no-fund && npm run build)');
  // The script that runs is the judge's, never the pull request's copy.
  expect(run).toContain('node "$JUDGE/scripts/ci-scope.mjs" --event "$EVENT" --base "$base"');
  expect(run).not.toMatch(/(^|[\s"])(\.\/)?scripts\/ci-scope\.mjs/);
  expect(run).not.toMatch(/(^|[\s"])(\.\/)?bin\/ivk\.js/);
  // One checkout in the job: the judge is no second checkout.
  expect(steps().filter((s) => (s as { uses?: string }).uses?.startsWith('actions/checkout@'))).toHaveLength(1);
});

test('a failed decision runs everything', () => {
  const run = scopeStep().run ?? '';
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-scope-step-')));
  const checkout = join(root, 'checkout');
  const temp = join(root, 'runner-temp');
  mkdirSync(checkout);
  mkdirSync(temp);
  const git = (...args: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: checkout, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr);
    return r.stdout.trim();
  };
  // A base branch that builds but has no deciding script, as before this change.
  writeFileSync(join(checkout, 'package.json'), JSON.stringify({ name: 'judge', version: '1.0.0', scripts: { build: 'true' } }));
  writeFileSync(join(checkout, 'package-lock.json'), JSON.stringify({ name: 'judge', version: '1.0.0', lockfileVersion: 3, requires: true, packages: { '': { name: 'judge', version: '1.0.0' } } }));
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  for (const [name, env] of [
    ['no script on the base branch', { BASE_REF: 'main', BEFORE: '', EVENT: 'pull_request' }],
    ['no commit before the push', { BASE_REF: '', BEFORE: '0'.repeat(40), EVENT: 'push' }],
  ] as const) {
    const files = Object.fromEntries(['output', 'env', 'summary'].map((f) => [f, join(temp, `${name}-${f}`)]));
    for (const f of Object.values(files)) writeFileSync(f, '');
    const r = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', run], {
      cwd: checkout,
      encoding: 'utf8',
      env: {
        ...process.env,
        ...env,
        JUDGE: join(temp, `${name}-judge`),
        RUNNER_TEMP: temp,
        GITHUB_OUTPUT: files.output,
        GITHUB_ENV: files.env,
        GITHUB_STEP_SUMMARY: files.summary,
      },
    });
    expect(r.status, `${name}: ${r.stdout}${r.stderr}`).toBe(0);
    expect(r.stdout, name).toContain("::notice title=CI class::code: the class could not be decided by the base branch's script, so nothing is skipped");
    expect(readFileSync(files.output, 'utf8'), name).toBe('class=code\nskip=false\n');
    expect(readFileSync(files.env, 'utf8'), name).toBe('IVK_CI_TESTS=\n');
    expect(readFileSync(files.summary, 'utf8'), name).toContain('### CI class: code');
  }
});

test('the page states the time an owner record saves', () => {
  const run = String.raw`\(\[run \d+\]\(https://github\.com/jasperdk/intent-verification-kit/actions/runs/\d+\)\)`;
  const duration = String.raw`\d+ min \d+ s`;
  const page = read('docs/ci.md');
  // The "after" figures need real runs with the deciding script on main, so they come with task 2
  // of the change's tasks.md: until progress.md lists it, the page states them as pending. Once
  // the change is archived (its open folder gone) they are always required.
  const progress = join(REPO, 'ivk/changes/ci-skips-unchanged-code/progress.md');
  const pending = existsSync(progress) && !/^- 2\. /m.test(readFileSync(progress, 'utf8'));
  for (const kind of ['Owner record', 'Draft']) {
    expect(page, `${kind}, before`).toMatch(new RegExp(`^- ${kind}, before: ${duration}\\b.* ${run}$`, 'm'));
    if (pending) expect(page, `${kind}, after`).toMatch(new RegExp(`^- ${kind}, after: pending, measured once the script is on \`main\`$`, 'm'));
    else expect(page, `${kind}, after`).toMatch(new RegExp(`^- ${kind}, after: ${duration}\\b.* ${run}$`, 'm'));
  }
});

// ci-main-full-run: the narrow run's test files and time, before and after.
test('the page states the test files and time of a narrow run', () => {
  const run = String.raw`\[run \d+\]\(https://github\.com/jasperdk/intent-verification-kit/actions/runs/\d+\)`;
  const duration = String.raw`\d+ min \d+ s`;
  const page = read('docs/ci.md');
  const at = page.indexOf('\n### The narrow run, before and after\n');
  expect(at, 'the heading').toBeGreaterThan(-1);
  const section = page.slice(at + 1).split(/\n#{2,3} /)[0];
  // The "after" figures need real runs with the rule on main, so they come with task 2 of the
  // change's tasks.md: until progress.md lists it, they are stated as still to be measured. Once
  // the change is archived (its open folder gone) they are always required.
  const progress = join(REPO, 'ivk/changes/ci-main-full-run/progress.md');
  const folder = join(REPO, 'ivk/changes/ci-main-full-run');
  const pending = existsSync(folder) && !(existsSync(progress) && /^- 2\. /m.test(readFileSync(progress, 'utf8')));
  for (const kind of ['Owner record', 'Draft']) {
    expect(section, `${kind}, before`).toMatch(new RegExp(`^\\| ${kind}, before \\| \\d+ \\| ${duration} \\| ${run} \\|$`, 'm'));
    const after = pending
      ? `^\\| ${kind}, after \\| measured once the rule is on \`main\` \\| \\| \\|$`
      : `^\\| ${kind}, after \\| \\d+ \\| ${duration} \\| ${run} \\|$`;
    expect(section, `${kind}, after`).toMatch(new RegExp(after, 'm'));
  }
});
