// ci-cost: the corpus of hook-shell-spellings is judged harness by harness, side by side, and
// the present rules judge it once for the two tests that read their answers. Every command,
// harness and folder is judged as before: the answers of the two ways are the same.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { installHooks } from '../../src/hooks/installed.js';
import { REPO } from '../helpers/build.js';
import { project } from '../helpers/project.js';
import { EVERYDAY } from '../hooks/corpus/everyday.js';
import { commands, templates } from '../hooks/corpus/generate.js';

/** Loaded in the test, so that a missing module fails the test that needs it. */
const lib = () => import('../hooks/corpus/judging.js');

vi.setConfig({ testTimeout: 300_000 });

const ALL = 'version: 1\ndefault_risk: standard\nharnesses: [claude-code, codex, opencode, pi]\n';

function committed(): string {
  const root = project({ 'src/a.ts': 'export const a = 1;\n', 'package.json': '{ "name": "demo", "scripts": { "test": "true" } }\n' }, ALL);
  installHooks(root, {});
  for (const args of [['init', '-q', '-b', 'main'], ['add', '-A'], ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'init']]) {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  }
  return root;
}

test('ci-cost: judging harness by harness gives the answers of one judge', async () => {
  const { FOLDERS, HARNESSES, judgeByHarness, judgeWhole, merged } = await lib();
  const root = committed();
  // Every fortieth command of the corpus and the whole everyday set: refused and allowed ones of every category.
  const list = commands(root, [...templates().filter((_, i) => i % 40 === 0), ...EVERYDAY.map((e) => e.command)]);
  const adapters = join(REPO, 'adapters');
  const whole = judgeWhole(adapters, root, list);
  const keys = HARNESSES.flatMap((h) => FOLDERS.map((f) => `${h}/${f}`));
  expect(Object.keys(whole.refused).sort()).toEqual([...keys].sort());
  expect(Object.values(whole.counts).some((n) => n > 0), 'the sample holds refused commands').toBe(true);
  expect(Object.values(whole.counts).some((n) => n < list.length), 'and allowed ones').toBe(true);
  for (const parallel of [1, 2, 4]) {
    const parts = await judgeByHarness(adapters, root, list, parallel);
    expect(parts.commands, `${parallel} at a time`).toBe(whole.commands);
    expect(parts.refused, `${parallel} at a time`).toEqual(whole.refused);
    expect(parts.counts, `${parallel} at a time`).toEqual(whole.counts);
    expect(parts.slowest).toBeGreaterThan(0);
  }
  // The slowest check of the whole is the slowest of its parts, and a harness judged twice is a fault, not a merge.
  const one = { commands: 2, refused: { 'pi/project': 'AA==' }, counts: { 'pi/project': 0 }, slowest: 3 };
  const two = { commands: 2, refused: { 'codex/project': 'AQ==' }, counts: { 'codex/project': 1 }, slowest: 7 };
  expect(merged([one, two])).toEqual({ commands: 2, refused: { 'pi/project': 'AA==', 'codex/project': 'AQ==' }, counts: { 'pi/project': 0, 'codex/project': 1 }, slowest: 7 });
  expect(() => merged([one, one])).toThrow(/twice/);
  expect(() => merged([one, { ...two, commands: 3 }])).toThrow(/commands/);
  expect(() => merged([])).toThrow(/no answers/);
  // A harness the judge does not know is refused, not left out.
  const r = spawnSync(process.execPath, [join(REPO, 'tests/hooks/corpus/judge.mjs'), adapters, root, '/dev/null', '/dev/null', 'no-such-harness'], { encoding: 'utf8' });
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(/no-such-harness/);
});

test('ci-cost: the present rules judge the corpus once for the tests that read it', () => {
  const source = readFileSync(join(REPO, 'tests/hooks/hook-shell-spellings.test.ts'), 'utf8');
  // One place judges the corpus by the present adapters, and it keeps its answers for the next test.
  expect(source.match(/judge\(join\(REPO, 'adapters'\)/g) ?? []).toHaveLength(1);
  expect(source).toMatch(/present \?\?= judge\(join\(REPO, 'adapters'\), \[\.\.\.templates\(\), \.\.\.EVERYDAY\.map\(\(e\) => e\.command\)\]\)/);
  // Both tests read them, and the corpus, the everyday set and the recorded commit's judgement are all still there.
  for (const title of ["hook-shell-spellings: the base's refusals hold", 'hook-shell-spellings: every call within the budget']) {
    const at = source.indexOf(`'${title}'`) >= 0 ? source.indexOf(`'${title}'`) : source.indexOf(`"${title}"`);
    expect(at, title).toBeGreaterThan(-1);
    const body = source.slice(at, source.indexOf('\n  test(', at + 1) > 0 ? source.indexOf('\n  test(', at + 1) : source.length);
    expect(body, title).toMatch(/await presentAnswers\(\)/);
  }
  expect(source).toMatch(/judge\(join\(recordedCommitBuild\(recording\.commit\), 'adapters'\), list\)/);
  expect(source).not.toMatch(/\b(?:test|describe)\.(?:skip|todo|only)\b|\.skipIf\(|\.runIf\(/);
});
