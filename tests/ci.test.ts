import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
const verifyStep = () => steps().find((s) => s.run?.includes('openintend.js verify'))!;

/** Every distinct CHECK command of the canonical specs. */
function canonicalChecks(): string[] {
  const dir = join(REPO, 'openintend/intents');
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
  expect(testStep().run).toBe(`npm test -- --exclude '${folder}/**'`);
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
  expect(problems[0]).toContain(`change ${id}: openintend/changes/${id}/specs/cap/spec.md:${line} `);
  expect(problems[0]).toContain(command);
  expect(problems[0]).toContain('- CHECK: `npx vitest run tests/<file>.test.ts -t "<test title>"`');
});

test("an open change's spec delta is read as merged with the canonical spec", () => {
  const selection = 'npx vitest run tests/a.test.ts';
  const canonical = SPEC_OK.replace('check-s', selection).replace('check-a', BUDGET_CHECK);
  const problems = (check: string) =>
    openChangeProblems(
      project({
        'openintend/intents/cap/intent.md': INTENT_OK,
        'openintend/intents/cap/spec.md': canonical,
        ...flow2Files('delta', { spec: null }),
        'openintend/changes/delta/specs/cap/delta.md':
          `# Delta: cap\n## MODIFIED Constraint Checks\n### Constraint: A\n- CHECK: \`${check}\`\n`,
      }),
    );
  expect(problems(BUDGET_CHECK)).toEqual([]);
  expect(problems(selection)).toEqual([]);
  // A Vitest command CI cannot read as a selection is rejected as well.
  for (const check of ['npm run lint', `${selection} --bail 1`]) {
    expect(problems(check)).toEqual([expect.stringContaining('change delta: openintend/changes/delta/specs/cap/delta.md:4 ')]);
  }
});

test('the verify step runs when the tests failed', () => {
  const names = steps().map((s) => s.run ?? s.name);
  expect(names.indexOf(verifyStep().run)).toBeGreaterThan(names.indexOf(testStep().run));
  expect(verifyStep().if).toBe("${{ !cancelled() && steps.build.outcome == 'success' }}");
  expect(steps().find((s) => s.id === 'build')?.run).toBe('npm run build');
});

test('the local rule: without the variable nothing is added, and the four commands are still required', async () => {
  const local = await config(undefined);
  expect(local).not.toHaveProperty('reporters');
  expect(local).not.toHaveProperty('outputFile');
  expect(local).not.toHaveProperty('exclude');
  expect(local.include).toEqual(['tests/**/*.test.ts']);
  expect(JSON.parse(read('package.json')).scripts.test).toBe('vitest run');
  expect(flat(read('CLAUDE.md'))).toContain(
    'Before saying a task is done: `npm run build`, `npm test`, `node bin/openintend.js validate` and `node bin/openintend.js verify` all exit `0`.',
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
