// guard-gaps, rule N: the facts of an archive's ledger line are worked out again from the
// archived files and the base, with the code `archive` uses. A fact that differs, or is
// missing, is a finding the label does not cover.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import { guard } from '../../src/guard/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';
import { changeWith, decision } from '../decisions/fixture.js';

vi.setConfig({ testTimeout: 120_000 });

const LEDGER = 'ivk/ledger.jsonl';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

function copy(root: string): string {
  const to = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(root, to, { recursive: true });
  return to;
}

const archive = (root: string, id: string) => expect(runArchive({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);

/** The last ledger line, changed by `edit`. */
function editLast(root: string, edit: (line: Record<string, unknown>) => void): void {
  const lines = readFileSync(join(root, LEDGER), 'utf8').trimEnd().split('\n');
  const last = JSON.parse(lines.at(-1)!) as Record<string, unknown>;
  edit(last);
  lines[lines.length - 1] = JSON.stringify(last);
  writeFileSync(join(root, LEDGER), `${lines.join('\n')}\n`);
}

const factFindings = (r: ReturnType<typeof guard>) => r.violations.filter((f) => f.startsWith(`${LEDGER}: the line of`));

/** A high-risk change with an acceptance, archived; the base before the archive. */
function accepted(): { base: string; head: string } {
  const head = project(flow2Files('demo', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(head, 'demo');
  const base = copy(head);
  archive(head, 'demo');
  return { base, head };
}

test('an altered fact is named with both values', () => {
  const said = (fact: string, inLine: unknown, worked: unknown) =>
    `${fact}: ${inLine === undefined ? 'missing' : JSON.stringify(inLine)} in the line, ${JSON.stringify(worked)} worked out`;
  const cases: Array<[string, (line: Record<string, unknown>) => void, (line: Record<string, unknown>) => string]> = [
    ['risk', (l) => (l.risk = 'low'), () => said('risk', 'low', 'high')],
    ['implementer', (l) => (l.implementer = 'human'), () => said('implementer', 'human', 'agent:test')],
    ['a count', (l) => (l.checks = (l.checks as number) + 1), (l) => said('checks', (l.checks as number) + 1, l.checks)],
    ['the acceptance', (l) => ((l.review as Record<string, unknown>).decision = 'accept'), () => said('review.decision', 'accept', 'accept-with-gaps')],
    ['what it corrects', (l) => (l.corrects = ['other']), () => said('corrects', ['other'], [])],
    ['the date', (l) => (l.date = '1999-01-01'), (l) => said('date', '1999-01-01', l.date)],
    [
      'a content hash',
      (l) => ((l.content as Record<string, Record<string, string>>).cap.spec = 'f'.repeat(64)),
      (l) => said('content.cap.spec', 'f'.repeat(64), (l.content as Record<string, Record<string, string>>).cap.spec),
    ],
    ['a fact taken out', (l) => delete l.outcomes, (l) => said('outcomes', undefined, l.outcomes)],
  ];
  for (const [what, edit, expected] of cases) {
    const { base, head } = accepted();
    let honest: Record<string, unknown> = {};
    editLast(head, (line) => {
      honest = structuredClone(line);
      edit(line);
    });
    const r = guard({ base, head, allowOwnerStep: true });
    const found = factFindings(r);
    expect(found, `${what}: ${r.violations.join('\n')}`).toHaveLength(1);
    expect(found[0], what).toContain('"demo"');
    expect(found[0], what).toContain(expected(honest));
  }
});

test('two archives are worked out in their order', () => {
  const second = `# T\n## Intent\nwhy, again\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n### Outcome: P\nMore is true.\n## Constraints\n### Constraint: A\nx\n`;
  const twoArchives = () => {
    const head = project({ ...flow2Files('one'), ...flow2Files('two', { intent: second, spec: SPEC_OK.replace('Serves: O', 'Serves: O, P') }) });
    const base = copy(head);
    makeVerified(head, 'one');
    archive(head, 'one');
    makeVerified(head, 'two');
    archive(head, 'two');
    return { base, head };
  };
  const honest = twoArchives();
  expect(guard({ base: honest.base, head: honest.head, allowOwnerStep: true }).violations).toEqual([]);

  const altered = twoArchives();
  editLast(altered.head, (line) => (line.outcomes = (line.outcomes as number) + 1));
  const found = factFindings(guard({ base: altered.base, head: altered.head, allowOwnerStep: true }));
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('"two"');
  expect(found[0]).toMatch(/outcomes: \d+ in the line, \d+ worked out/);
});

test("facts of the agent's machine and unknown keys are left alone", () => {
  const { base, head } = accepted();
  editLast(head, (line) => {
    const review = line.review as Record<string, unknown>;
    review.changed_after = !review.changed_after;
    review.changed_files = ['somewhere/else.md'];
    line.from_a_later_version = { any: 'value' };
  });
  expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual([]);
});

test('every honest archive passes', () => {
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, stdio: 'ignore' });
  const BASELINE_SPEC = SPEC_OK.replace('- CHECK: `check-a`', '- BASELINE: it holds already\n- CHECK: `check-a`');
  const head = project({
    ...flow2Files('low', { risk: 'low', capability: 'c-low' }),
    ...flow2Files('standard', { capability: 'c-standard', spec: BASELINE_SPEC }),
    ...flow2Files('high', { risk: 'high', intent: HIGH_INTENT, capability: 'c-high' }),
    ...flow2Files('accepted', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED, capability: 'c-accepted' }),
    ...flow2Files('looped', { capability: 'c-looped' }),
    ...flow2Files('red', { capability: 'c-red', extra: 'red: required\n' }),
    ...flow2Files('again', { capability: 'c-again' }),
    // A correction of an archived change, archived after it.
    ...flow2Files('fix', { capability: 'c-low', extra: 'corrects: [low]\n' }),
  });
  git(head, 'init', '-q', '-b', 'main');
  git(head, 'add', '-A');
  git(head, 'commit', '-q', '-m', 'start');
  // A remote with the default branch, which archive --undo reads.
  const origin = `${realpathSync(mkdtempSync(join(tmpdir(), 'ivk-origin-')))}/origin.git`;
  git(head, 'clone', '-q', '--bare', head, origin);
  git(head, 'remote', 'add', 'origin', origin);
  git(head, 'fetch', '-q', 'origin');
  git(head, 'remote', 'set-head', 'origin', 'main');
  const base = copy(head);
  for (const id of ['low', 'standard', 'high', 'accepted']) {
    makeVerified(head, id);
    archive(head, id);
  }
  makeVerified(head, 'fix');
  archive(head, 'fix');
  // Rounds of a loop and a block that was lifted.
  approveIntentAs(head, 'looped');
  runLoop({ cwd: head, change: 'looped' });
  expect(runBlock({ cwd: head, change: 'looped', reason: 'stuck' }).exitCode).toBe(0);
  expect(runBlock({ cwd: head, change: 'looped', lift: true }).exitCode).toBe(0);
  expect(runVerify({ cwd: head, change: 'looped', runner: passingRunner }).exitCode).toBe(0);
  archive(head, 'looped');
  // A red run before the checks pass.
  approveIntentAs(head, 'red');
  git(head, 'add', '-A');
  git(head, 'commit', '-q', '-m', 'before red');
  runVerify({ cwd: head, change: 'red', red: true, runner: (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: '' }) } as Parameters<typeof runVerify>[0]);
  expect(runVerify({ cwd: head, change: 'red', runner: passingRunner }).exitCode).toBe(0);
  archive(head, 'red');
  // An archive taken back and made again.
  makeVerified(head, 'again');
  archive(head, 'again');
  const undone = runArchive({ cwd: head, change: 'again', undo: true });
  expect(undone.exitCode, undone.stderr).toBe(0);
  archive(head, 'again');

  const r = guard({ base, head, allowOwnerStep: true });
  expect(factFindings(r), r.violations.join('\n')).toEqual([]);
  expect(r.violations).toEqual([]);
});

// guard-base-ledger: the change a correction names is on the base branch's ledger.
test('a correction with decisions is worked out with the base ledger', () => {
  const head = project({
    ...flow2Files('first', { capability: 'c-first' }),
    ...changeWith('fix', [decision('Keep it plain')], { capability: 'c-fix', extra: 'corrects: [first]\n' }),
  });
  makeVerified(head, 'first');
  archive(head, 'first');
  const base = copy(head);
  makeVerified(head, 'fix');
  archive(head, 'fix');
  const line = JSON.parse(readFileSync(join(head, LEDGER), 'utf8').trimEnd().split('\n').at(-1)!) as Record<string, unknown>;
  expect(line.corrects).toEqual(['first']);
  expect(Object.keys(line.decisions as object)).toHaveLength(1);

  const r = guard({ base, head, allowOwnerStep: true });
  expect(r.violations, r.violations.join('\n')).toEqual([]);
});
