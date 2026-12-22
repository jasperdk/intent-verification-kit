import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { readConfig } from '../../src/project.js';
import { affectedRulesOf } from '../../src/verify/affected.js';
import { REPO } from '../helpers/build.js';
import { project } from '../helpers/project.js';
import { namedBy, PRODUCT, ruleProblems } from '../helpers/reach.js';

const trackedTests = (root: string) =>
  execFileSync('git', ['ls-files', '-z', '--', 'tests'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter((f) => f.endsWith('.test.ts'));

test('every named test stays inside its rule', () => {
  const rules = affectedRulesOf(readConfig(REPO));
  const tests = trackedTests(REPO);
  expect(rules.flatMap((rule) => namedBy(rule, tests)).length).toBeGreaterThan(0);
  expect(ruleProblems(REPO, rules, tests)).toEqual([]);
});

test('a wrong rule is caught', () => {
  const root = project({
    'lib/helper.ts': 'export const x = 1;\n',
    'tests/out.test.ts': "import { x } from '../lib/helper.js';\nx;\n",
    'tests/repo.test.ts': "const ROOT = '..';\nROOT;\n",
    'tests/dyn.test.ts': 'const name = "./x.js";\nawait import(name);\n',
    'tests/fine.test.ts': "import { y } from '../src/y.js';\ny;\n",
    'src/y.ts': 'export const y = 2;\n',
  }, `version: 1\nverify:\n  affected:\n    - paths: [${PRODUCT.map((p) => JSON.stringify(p)).join(', ')}]\n      tests: ["tests/**"]\n`);
  const files = ['tests/dyn.test.ts', 'tests/fine.test.ts', 'tests/out.test.ts', 'tests/repo.test.ts'];
  const rules = affectedRulesOf(readConfig(root));
  expect(rules).toEqual([{ paths: PRODUCT, tests: ['tests/**'] }]);
  const problems = ruleProblems(root, rules, files);
  expect(problems).toEqual([
    'rule 1: tests/dyn.test.ts: its reach cannot be bounded: tests/dyn.test.ts imports a computed path (name)',
    "rule 1: tests/out.test.ts reaches lib/helper.ts, outside the rule's paths",
    'rule 1: tests/repo.test.ts reads the repository, so no rule may name it',
  ]);
});

/** The workflow files and archive-job scripts that hold `--affected`. */
function affectedIn(files: Record<string, string>): string[] {
  return Object.entries(files)
    .filter(([, text]) => /--affected\b/.test(text))
    .map(([path]) => path);
}

test('no workflow runs an affected run', () => {
  const dir = join(REPO, '.github/workflows');
  const files: Record<string, string> = Object.fromEntries(
    readdirSync(dir).map((name) => [`.github/workflows/${name}`, readFileSync(join(dir, name), 'utf8')]),
  );
  files['scripts/archive-job.mjs'] = readFileSync(join(REPO, 'scripts/archive-job.mjs'), 'utf8');
  expect(Object.keys(files)).toContain('.github/workflows/ci.yml');
  expect(affectedIn(files)).toEqual([]);
  // The same check flags a workflow that runs one.
  expect(affectedIn({ 'x.yml': '      - run: node bin/ivk.js verify --affected\n' })).toEqual(['x.yml']);
});
