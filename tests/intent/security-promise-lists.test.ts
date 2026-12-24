// security-promise-lists: an intent that makes a security promise names what is protected
// and what is not, as two lists `validate` checks the form of at risk high.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { REPO } from '../helpers/docs.js';
import { flow2Files, project, write } from '../helpers/project.js';

interface Found {
  path: string;
  level: string;
  code: string;
  message: string;
  line?: number;
  hint?: string;
}

/** Every issue `validate` reports in a project, with the file it is reported on. */
function issues(root: string): Found[] {
  const r = runValidate({ cwd: root, json: true });
  const { files } = JSON.parse(r.stdout) as { files: Array<{ path: string; issues: Omit<Found, 'path'>[] }> };
  return files.flatMap((file) => file.issues.map((issue) => ({ path: file.path, ...issue })));
}

const lists = (found: Found[]) => found.filter((issue) => issue.code.startsWith('security-list-'));

/**
 * The text of an outcome in these fixtures: it names something a person sees happen, so a draft
 * gets no draft finding (draft-checks) and each test can expect the exact list of issues.
 */
const OUTCOME = 'The report shows the total.';

/** A valid high-risk intent in the intent-driven format; `extra` is added after Constraints. */
const high = (extra = '') =>
  '# T\n## Intent\nwhy\n## Domain Context\nd\n' +
  `## Outcomes\n### Outcome: O\n${OUTCOME}\n` +
  '## Constraints\n### Constraint: A\nx\n' +
  extra +
  '## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n';

const PROTECTED = '## What Is Protected\n- ivk/ledger.jsonl\n- every file under ivk/intents/\n';
const NOT_PROTECTED = '## What Is Not Protected\n- a file a program writes outside the hook\n';

/** The line of the first line of `text` that is exactly `wanted`. */
const lineOf = (text: string, wanted: string) => text.split('\n').indexOf(wanted) + 1;

const change = (intent: string, risk = 'high') => project(flow2Files('x', { risk, intent, spec: null }));

/** A canonical capability `cap` stored at a risk. */
const canonical = (intent: string, risk = 'high') => ({
  'ivk/intents/cap/intent.md': intent,
  'ivk/intents/cap/capability.yaml': `risk: ${risk}\n`,
});

const FILE = 'ivk/changes/x/intents/cap/intent.md';
const DELTA = 'ivk/changes/x/intents/cap/delta.md';

test('security-promise-lists: one list alone at high is an error', () => {
  const intent = high(PROTECTED);
  const found = lists(issues(change(intent)));
  expect(found.map((issue) => [issue.path, issue.level, issue.code])).toEqual([[FILE, 'error', 'security-list-missing']]);
  expect(found[0].message).toContain('"## What Is Not Protected"');
  expect(found[0].line).toBe(lineOf(intent, '## What Is Protected'));
  expect(runValidate({ cwd: change(intent) }).exitCode).toBe(1);

  // The other one alone names the other list.
  const other = lists(issues(change(high(NOT_PROTECTED))));
  expect(other.map((issue) => issue.code)).toEqual(['security-list-missing']);
  expect(other[0].message).toContain('"## What Is Protected"');

  // Below high the two elements are accepted and not checked.
  for (const risk of ['standard', 'low']) {
    const lower = change(intent, risk);
    expect(issues(lower).filter((issue) => issue.path === FILE)).toEqual([]);
    expect(runValidate({ cwd: lower }).exitCode).toBe(0);
  }

  // Both lists, each with its lines: nothing to report.
  const both = change(high(PROTECTED + NOT_PROTECTED));
  expect(issues(both).filter((issue) => issue.path === FILE)).toEqual([]);
  expect(runValidate({ cwd: both }).exitCode).toBe(0);
});

test('security-promise-lists: open lists are reported', () => {
  const cases: Array<{ intent: string; code: string; at: string }> = [
    // An empty list: no text, or only a comment.
    { intent: high(`## What Is Protected\n\n<!-- fill it -->\n\n${NOT_PROTECTED}`), code: 'security-list-empty', at: '## What Is Protected' },
    { intent: high(`${PROTECTED}## What Is Not Protected\n`), code: 'security-list-empty', at: '## What Is Not Protected' },
    // A line in a list that is not a list item.
    { intent: high(`## What Is Protected\n- ivk/ledger.jsonl\nThe ledger and the like.\n${NOT_PROTECTED}`), code: 'security-list-not-a-list', at: 'The ledger and the like.' },
    // An item that ends open.
    { intent: high(`## What Is Protected\n- ivk/ledger.jsonl\n- the canonical intents, etc.\n${NOT_PROTECTED}`), code: 'security-list-open', at: '- the canonical intents, etc.' },
    { intent: high(`${PROTECTED}## What Is Not Protected\n- other harnesses and so on\n`), code: 'security-list-open', at: '- other harnesses and so on' },
    { intent: high(`${PROTECTED}## What Is Not Protected\n- other harnesses…\n`), code: 'security-list-open', at: '- other harnesses…' },
  ];
  for (const { intent, code, at } of cases) {
    // In an open change: an error with its line.
    const root = change(intent);
    const found = lists(issues(root));
    expect(found.map((issue) => [issue.path, issue.level, issue.code, issue.line]), at).toEqual([[FILE, 'error', code, lineOf(intent, at)]]);
    expect(runValidate({ cwd: root }).exitCode, at).toBe(1);
    // The hint says what to write, and is the agent's: nobody has approved the draft.
    expect(found[0].hint, at).toMatch(/^Next \(agent\): /);
    // `status` names fixing it, not the owner's approval.
    const next = runStatus({ cwd: root, change: 'x' }).stdout.split('\n').find((line) => line.startsWith('Next'));
    expect(next, at).toBe('Next (implementer): ivk validate');

    // In a canonical intent: a warning, and validate passes.
    const settled = project(canonical(intent));
    const warned = lists(issues(settled));
    expect(warned.map((issue) => [issue.path, issue.level, issue.code, issue.line]), at).toEqual([
      ['ivk/intents/cap/intent.md', 'warning', code, lineOf(intent, at)],
    ]);
    expect(issues(settled).filter((issue) => issue.level === 'error'), at).toEqual([]);
  }

  // One list alone is a warning too when canonical.
  expect(lists(issues(project(canonical(high(PROTECTED))))).map((issue) => [issue.level, issue.code])).toEqual([['warning', 'security-list-missing']]);

  // A word that only holds an open ending is none, and neither is one inside the line.
  // A path that ends in a folder named etc names that folder, and is closed (review of #771).
  const closed = change(
    high(`## What Is Protected\n- the file named etcetera.md\n- etc. is not a file\n1. a numbered line is a list line too\n- /etc\n- config/etc\n- everything under /etc.\n- C:\\etc\n- ~etc\n- my-etc\n- .etc\n- my_etc\n${NOT_PROTECTED}`),
  );
  expect(lists(issues(closed))).toEqual([]);

  // A draft that is not started yet waits for the agent: the open list is an error there as well as after an approval.
  const draft = runStatus({ cwd: change(high(PROTECTED)), change: 'x' }).stdout;
  expect(draft).not.toContain('ivk approve x');
});

test('security-promise-lists: a delta adds the lists', () => {
  const base = canonical(high());
  const dir = 'ivk/changes/x';
  const yaml = { [`${dir}/change.yaml`]: 'id: x\nflow: 2\nrisk: high\nimplementer: agent:test\napprovals: []\n' };
  const one = '# Delta: cap\n\n## REPLACED What Is Protected\n\n- ivk/ledger.jsonl\n';
  const root = project({ ...base, ...yaml, [DELTA]: one });

  // Only What Is Protected: the merged intent holds one list without the other.
  const first = lists(issues(root));
  // At the heading of the list the delta holds (review of #771).
  expect(first.map((issue) => [issue.path, issue.level, issue.code, issue.line])).toEqual([[DELTA, 'error', 'security-list-missing', 3]]);
  expect(first[0].message).toContain('"## What Is Not Protected"');
  expect(runValidate({ cwd: root }).exitCode).toBe(1);

  // Both: the canonical intent gains both elements, and nothing is reported.
  write(root, { [DELTA]: `${one}\n## REPLACED What Is Not Protected\n\n- a file a program writes\n` });
  expect(issues(root).filter((issue) => issue.level === 'error')).toEqual([]);
  expect(lists(issues(root))).toEqual([]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);

  // Where the canonical intent has them, the delta replaces them, and the merged intent is judged.
  const has = project({ ...canonical(high(PROTECTED + NOT_PROTECTED)), ...yaml, [DELTA]: '# Delta: cap\n\n## REPLACED What Is Protected\n\n- ivk/ledger.jsonl, etc.\n' });
  // Each issue of a list the delta holds names its line in delta.md (review of #771).
  expect(lists(issues(has)).map((issue) => [issue.path, issue.level, issue.code, issue.line])).toEqual([[DELTA, 'error', 'security-list-open', 5]]);
  write(has, { [DELTA]: '# Delta: cap\n\n## REPLACED What Is Not Protected\n\n<!-- the limits -->\n- a program\nand the like\n' });
  expect(lists(issues(has)).map((issue) => [issue.path, issue.level, issue.code, issue.line])).toEqual([[DELTA, 'error', 'security-list-not-a-list', 7]]);
  // A list that comes from the canonical intent has no line in the delta: its issue says so.
  const fromCanonical = project({
    ...canonical(high(`## What Is Protected\n- the ledger, etc.\n${NOT_PROTECTED}`)),
    ...yaml,
    [DELTA]: '# Delta: cap\n\n## REPLACED What Is Not Protected\n\n- a program\n',
  });
  const kept = lists(issues(fromCanonical)).filter((issue) => issue.path === DELTA);
  expect(kept.map((issue) => [issue.level, issue.code, issue.line])).toEqual([['error', 'security-list-open', undefined]]);
  expect(kept[0].message).toContain('(in the merged intent)');
  write(has, { [DELTA]: '# Delta: cap\n\n## REPLACED What Is Protected\n\n- only the ledger\n' });
  expect(issues(has).filter((issue) => issue.level === 'error')).toEqual([]);

  // A delta at standard risk on a capability stored at standard adds one list unchecked.
  const lower = project({
    ...canonical(high().replace(/## Out of Scope[\s\S]*$/, ''), 'standard'),
    [`${dir}/change.yaml`]: 'id: x\nflow: 2\nrisk: standard\nimplementer: agent:test\napprovals: []\n',
    [DELTA]: one,
  });
  expect(issues(lower).filter((issue) => issue.path === DELTA)).toEqual([]);
});

test('security-promise-lists: the two headings are known', () => {
  const intent = high(PROTECTED + NOT_PROTECTED).replace(`${OUTCOME}\n`, `${OUTCOME}\n#### Scenario: S\n- GIVEN a\n`);
  for (const risk of ['high', 'standard', 'low']) {
    const found = issues(change(intent, risk)).filter((issue) => issue.path === FILE);
    expect(found.map((issue) => [issue.level, issue.code]), risk).toEqual([
      ['error', 'scenario-in-intent'],
      ['error', 'scenario-in-intent'],
    ]);
  }
  // A heading that is not an element is still named as unknown.
  const other = issues(change(high('## What Is Guarded\n- x\n'))).filter((issue) => issue.path === FILE);
  expect(other.map((issue) => issue.code)).toEqual(['unknown-heading']);
  expect(other[0].message).not.toContain('six');
});

test('security-promise-lists: an intent without lists gets no new issue', () => {
  // The rule is in force here: the same high-risk intent with one list is refused.
  expect(lists(issues(change(high(PROTECTED)))).map((issue) => issue.code)).toEqual(['security-list-missing']);
  const low = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
  const standard = `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\n${OUTCOME}\n`;
  for (const [risk, intent] of [['low', low], ['standard', standard], ['high', high()]] as const) {
    // As a draft in a change, and as a canonical intent: valid, with nothing reported on the file.
    const draft = change(intent, risk);
    expect(issues(draft).filter((issue) => issue.path === FILE), risk).toEqual([]);
    expect(runValidate({ cwd: draft }).exitCode, risk).toBe(0);
    const settled = project(canonical(intent, risk));
    expect(issues(settled).filter((issue) => issue.path === 'ivk/intents/cap/intent.md'), risk).toEqual([]);
  }
  // No person is asked a new step: the draft's next step is the approval it had before.
  const next = runStatus({ cwd: change(high()), change: 'x' }).stdout.split('\n').find((line) => line.startsWith('Next'));
  expect(next).toBe('Next (owner): ivk approve x');
});

test("security-promise-lists: this repository's intents get no new issue", () => {
  // The rule is in force in this build: a canonical high-risk intent with one list is named.
  expect(lists(issues(project(canonical(high(PROTECTED))))).map((issue) => issue.code)).toEqual(['security-list-missing']);
  // Canonical intents and open changes: validate reports no issue about the lists, and no error.
  const r = runValidate({ cwd: REPO, json: true });
  const { files } = JSON.parse(r.stdout) as { files: Array<{ path: string; issues: Array<{ level: string; code: string }> }> };
  expect(files.length).toBeGreaterThan(50);
  expect(files.flatMap((file) => file.issues.filter((issue) => issue.code.startsWith('security-list-')).map((issue) => `${file.path} ${issue.code}`))).toEqual([]);
  expect(r.exitCode).toBe(0);

  // No intent written before this change holds either heading: the archive folders dated before it, which
  // never change. Canonical and open intents are judged above, so a later change may use the lists (review of #771).
  // The day this change was created, as a constant: archiving the change moves its folder (review of #771).
  const created = '2026-12-22';
  const holding: string[] = [];
  const archive = join(REPO, 'ivk/changes/archive');
  const earlier = readdirSync(archive).filter((name) => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(0, 10) < created);
  expect(earlier.length).toBeGreaterThan(50);
  const walk = (dir: string): void => {
    for (const entry of readdirSync(join(REPO, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if ((entry.name === 'intent.md' || entry.name === 'delta.md') && /^##[ \t]+(?:REPLACED[ \t]+)?What Is (?:Not )?Protected[ \t]*$/im.test(readFileSync(join(REPO, path), 'utf8'))) {
        holding.push(path);
      }
    }
  };
  for (const name of earlier) walk(`ivk/changes/archive/${name}`);
  expect(holding).toEqual([]);
});
