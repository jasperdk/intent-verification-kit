// guard-gaps, rule N: the facts of an archive's ledger line are worked out again from the
// archived files and the base, with the code `archive` uses. A fact that differs, or is
// missing, is a finding the label does not cover.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import { guard, type GuardOptions } from '../../src/guard/guard.js';
import { ARCHIVE_LINE_KEYS } from '../../src/ledger.js';
import { APPROVER_ID, approverConfig, recordOf, writeRecords } from '../helpers/approver.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, makeVerified, passingRunner } from '../helpers/workflow.js';
import { changeWith, decision, design } from '../decisions/fixture.js';
import { change as contextChange, contextFile, flat } from '../contexts/fixture.js';
import { archiveOrQueue, correctsNothing, selectedChange, selectedDecision, verified } from './refused-archive.js';
import * as carrying from '../carried-edits/setup.js';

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

// guard-line-facts: the facts are compared both ways, also for corrections; a line that cannot
// be worked out is said to be so; the bench ledger holds the base's lines and the pull request's.
const lastOf = (root: string) => JSON.parse(readFileSync(join(root, LEDGER), 'utf8').trimEnd().split('\n').at(-1)!) as Record<string, unknown>;

/** A correction with decisions, a context file and a move, archived after the change it corrects. */
function richCorrection(): { base: string; head: string } {
  const head = project({
    ...flat('old'),
    ...flow2Files('first', { capability: 'c-first' }),
    ...contextChange('rich', 'corrects: [first]\nplace:\n  invoices: billing\n  old: billing\n', {
      'contexts/billing/context.md': contextFile('billing'),
      'intents/invoices/intent.md': INTENT_OK,
      'specs/invoices/spec.md': SPEC_OK.replace('# Spec: cap', '# Spec: invoices'),
      'design.md': design(decision('Keep it plain')).replace('# Design: c1', '# Design: rich'),
    }),
  });
  makeVerified(head, 'first');
  archive(head, 'first');
  const base = copy(head);
  makeVerified(head, 'rich');
  archive(head, 'rich');
  return { base, head };
}

test('a fact taken out of a correction is named with both values', () => {
  for (const fact of ['decisions', 'moves', 'contexts']) {
    const { base, head } = richCorrection();
    let worked: unknown;
    editLast(head, (line) => {
      worked = line[fact];
      delete line[fact];
    });
    expect(worked, fact).toBeDefined();
    const found = factFindings(guard({ base, head, allowOwnerStep: true }));
    expect(found, fact).toHaveLength(1);
    expect(found[0], fact).toContain(`${fact}: missing in the line, ${JSON.stringify(worked)} worked out`);
  }
});

/** A high-risk change whose gates the risk policy opened: its line holds `policy`. */
function byPolicy(): { base: string; head: string } {
  const policy = 'version: 1\ndefault_risk: low\nrisk:\n  high:\n    intent: policy\n    acceptance: never\n';
  const head = project(flow2Files('ruled', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED, capability: 'c-ruled' }), policy);
  expect(runVerify({ cwd: head, change: 'ruled', runner: passingRunner }).exitCode).toBe(0);
  const base = copy(head);
  archive(head, 'ruled');
  return { base, head };
}

/** A change whose intent gate an approver's recorded review opened (ai-approver): its line holds `approver`. */
function byApprover(): { base: string; head: string; extra: Partial<GuardOptions> } {
  const head = project(flow2Files('reviewed', { capability: 'c-reviewed' }), approverConfig());
  const review = { id: 501, url: 'https://github.com/example/project/pull/7#pullrequestreview-501', commit: 'a'.repeat(40) };
  const record = recordOf(head, 'reviewed', { review });
  writeRecords(head, 'reviewed', [record]);
  expect(runVerify({ cwd: head, change: 'reviewed', runner: passingRunner }).exitCode).toBe(0);
  const base = copy(head);
  // GitHub shows the review the record names, and the digest at its commit is the record's.
  const extra = {
    askReview: () => ({ review: { id: review.id, accountId: APPROVER_ID, state: 'APPROVED', commit: review.commit } }),
    digestAt: () => record.digest,
  };
  const archived = runArchive({ cwd: head, change: 'reviewed', runner: passingRunner, ...extra });
  expect(archived.exitCode, archived.stderr).toBe(0);
  return { base, head, extra };
}

/** A change whose intent carried an edit of an archive on the base branch: its line holds `carried`. */
function withCarried(): { base: string; head: string } {
  const head = carrying.afterMainArchive();
  carrying.writeH(head, carrying.H_LINE1, carrying.M_LINE2);
  carrying.verify(head, 'h');
  const base = copy(head);
  if (carrying.archive(head, 'h').exitCode !== 0) {
    decideAs(head, 'h', 'accept');
    expect(carrying.archive(head, 'h').exitCode).toBe(0);
  }
  return { base, head };
}

// guard-line-facts, rule N: every key of an archive line this version knows is compared in
// both directions. Each fixture's line is changed three ways: every fact taken out, every fact
// given another value, and every fact the archive does not give added (in `content` too: a
// capability and a file the archive does not publish). Together the fixtures hold every key.
test('every fact a line can hold is compared both ways', () => {
  const fixtures: Array<[string, () => { base: string; head: string; extra?: Partial<GuardOptions> }]> = [
    ['an acceptance', accepted],
    ['a correction with decisions, a move and a context', richCorrection],
    ['a policy record', byPolicy],
    ['a carried edit', withCarried],
    ['an approver record', byApprover],
  ];
  /** The line is found by these: changed, it is no line of the archive (other rules). */
  const identity = ['type', 'id'];
  const compared = ARCHIVE_LINE_KEYS.filter((key) => key !== 'prev' && !identity.includes(key));
  const takenOut = new Set<string>();
  const added = new Set<string>();
  const names = (finding: string, key: string) => new RegExp(`(: |; )${key.replaceAll('.', '\\.')}[.:]`).test(finding);
  for (const [what, make] of fixtures) {
    const { base, head, extra = {} } = make();
    const honest = guard({ base, head, allowOwnerStep: true, ...extra });
    expect(honest.violations, `${what}, honest:\n${honest.violations.join('\n')}`).toEqual([]);
    const line = lastOf(head);
    const held = compared.filter((key) => line[key] !== undefined);
    const absent = compared.filter((key) => line[key] === undefined);
    const capabilities = Object.keys(line.content as object);
    expect(capabilities.length, what).toBeGreaterThan(0);
    const cases: Array<[string, (l: Record<string, unknown>) => void, string[]]> = [
      ['taken out', (l) => held.forEach((key) => delete l[key]), held],
      ['altered', (l) => held.forEach((key) => (l[key] = { altered: true })), held],
      [
        'added',
        (l) => {
          for (const key of absent) l[key] = { added: true };
          const content = l.content as Record<string, Record<string, unknown>>;
          content['c-unpublished'] = { spec: 'e'.repeat(64) };
          for (const capability of capabilities) content[capability].extra = 'e'.repeat(64);
        },
        [...absent, 'content.c-unpublished', ...capabilities.map((capability) => `content.${capability}.extra`)],
      ],
    ];
    for (const [how, edit, keys] of cases) {
      const changed = copy(head);
      editLast(changed, edit);
      const r = guard({ base, head: changed, allowOwnerStep: true, ...extra });
      const found = factFindings(r);
      expect(found, `${what}, ${how}:\n${r.violations.join('\n')}`).toHaveLength(1);
      for (const key of keys) expect(names(found[0], key), `${what}, ${how}: ${key} is not named in\n${found[0]}`).toBe(true);
    }
    for (const key of held) takenOut.add(key);
    for (const key of absent) added.add(key);
    // The keys that find the line: changed, the guard still fails.
    for (const key of identity) {
      const changed = copy(head);
      editLast(changed, (l) => (l[key] = `${String(l[key])}-other`));
      expect(guard({ base, head: changed, allowOwnerStep: true, ...extra }).violations.length, `${what}: ${key}`).toBeGreaterThan(0);
    }
  }
  // No key is left out: each was held by a line and taken out, and each a line may lack was added.
  expect(compared.filter((key) => !takenOut.has(key))).toEqual([]);
  expect(['carried', 'policy', 'approver', 'contexts', 'moves', 'decisions'].filter((key) => !added.has(key))).toEqual([]);
});

test('a correction of an archive in the same pull request is worked out', () => {
  const both = () => {
    const head = project({
      ...flow2Files('first', { capability: 'c-first' }),
      ...changeWith('fix', [decision('Keep it plain')], { capability: 'c-fix', extra: 'corrects: [first]\n' }),
    });
    const base = copy(head);
    makeVerified(head, 'first');
    archive(head, 'first');
    makeVerified(head, 'fix');
    archive(head, 'fix');
    expect(lastOf(head).corrects).toEqual(['first']);
    return { base, head };
  };
  const honest = both();
  const r = guard({ base: honest.base, head: honest.head, allowOwnerStep: true });
  expect(r.violations, r.violations.join('\n')).toEqual([]);

  const altered = both();
  let worked: unknown;
  editLast(altered.head, (line) => {
    worked = line.decisions;
    delete line.decisions;
  });
  const found = factFindings(guard({ base: altered.base, head: altered.head, allowOwnerStep: true }));
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('"fix"');
  expect(found[0]).toContain(`decisions: missing in the line, ${JSON.stringify(worked)} worked out`);
});

test('a line that cannot be worked out is a finding either way', () => {
  for (const takenOut of [false, true]) {
    const { base, head } = correctsNothing(false);
    if (takenOut) editLast(head, (line) => delete line.decisions);
    const r = guard({ base, head, allowOwnerStep: true });
    const found = factFindings(r);
    const label = takenOut ? 'decisions taken out' : 'decisions in the line';
    expect(found, `${label}:\n${r.violations.join('\n')}`).toHaveLength(1);
    expect(found[0], label).toMatch(/the line of "fix" cannot be worked out again \(.*corrects: "ghost" is not an archived change/);
    expect(found[0], label).not.toContain('does not hold what its archive gives');
  }
});

test('a missing base ledger is empty and an unreadable one is a finding', () => {
  const missing = project(flow2Files('first', { capability: 'c-first' }));
  rmSync(join(missing, LEDGER));
  makeVerified(missing, 'first');
  const base = copy(missing);
  archive(missing, 'first');
  const r = guard({ base, head: missing, allowOwnerStep: true });
  expect(r.violations, r.violations.join('\n')).toEqual([]);

  // The base's ledger holds a line that is no JSON: the archive is made on a copy with a readable one.
  const strict = project(flow2Files('first', { capability: 'c-first' }));
  makeVerified(strict, 'first');
  const lenient = copy(strict);
  archive(lenient, 'first');
  writeFileSync(join(strict, LEDGER), 'not a ledger line\n');
  const head = copy(lenient);
  writeFileSync(join(head, LEDGER), `not a ledger line\n${readFileSync(join(lenient, LEDGER), 'utf8')}`);
  const bad = guard({ base: strict, head, allowOwnerStep: true });
  expect(bad.violations.join('\n')).toMatch(/ledger\.jsonl line 1 is not valid JSON/);
});

test('a queued correction is judged with the base ledger', () => {
  const head = project({
    ...selectedChange('first', { capability: 'c-first' }),
    ...selectedChange('fix', { capability: 'c-fix', extra: 'corrects: [first]\n', decisions: [selectedDecision('Keep it plain')] }),
  });
  verified(head, 'first');
  archiveOrQueue(head, 'first', false);
  verified(head, 'fix');
  const base = copy(head);
  archiveOrQueue(head, 'fix', true);
  const r = guard({ base, head, allowOwnerStep: true });
  expect(r.violations, r.violations.join('\n')).toEqual([]);
});
