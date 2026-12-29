// The change review-verdict-line: reading more first lines may turn a missed approval into a
// pass, never a request for changes. The readers in ./readers are frozen copies of the script:
// before.mjs as before the change (main at 1cfbf151), main.mjs as main had it after #648, and
// hyphen-before.mjs as main had it before the change changes-requested-hyphen (main at 8895a4fe).
// This test runs them and the present script over a generated table of first lines.
import { expect, test } from 'vitest';
import * as present from '../../scripts/review-check.mjs';
import * as before from './readers/before.mjs';
import * as hyphenBefore from './readers/hyphen-before.mjs';
import * as onMain from './readers/main.mjs';

const HEAD = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const OWNER = 'owner';

let clock = 0;
const at = () => new Date(Date.UTC(2026, 11, 16, 12, 0, clock++)).toISOString();
const review = (body: string, commit = HEAD) => ({ kind: 'review', login: OWNER, at: at(), body, commit_id: commit, state: 'COMMENTED', url: 'https://example.test/r' });
const comment = (body: string) => ({ kind: 'comment', login: OWNER, at: at(), body, url: 'https://example.test/c' });
type Reader = { decide: (input: unknown) => { state: string; description: string }; verdictOf: (body: string) => string | null };
const decide = (reader: Reader, items: unknown[]) =>
  reader.decide({ pr: { number: 7, head: { sha: HEAD, ref: 'feature/x' }, labels: [] }, items, writers: new Set([OWNER]) });

const leads = ['', '    ', '\t', '> ', '```', '~~~ ', '`', '\r'];
const references = ['', 'Re-review at 1c67f66f. ', 'Reviewed commit 1c67f66f: ', 'Review of 1c67f66f (base 88faefb8). ', 'Review of `1c67f66f`. ', 'Re-review at 1c67f66f (verdict: approvedly). '];
const phrases = [
  'Verdict: changes requested',
  '**Verdict: changes requested.**',
  '`Verdict: changes requested`',
  'Verdict: CHANGES_REQUESTED',
  'Verdict: changes_requested',
  'Verdict: changesrequested',
  'Verdict: changes-requested',
  'Verdict: changes\u2013requested',
  'Verdict: changes \u2014 requested',
  'Verdict:  changes   requested',
  'Verdict: approved',
  '**Verdict: approved.**',
  '`Verdict: approved`',
  '`Verdict`: `approved`',
  'Verdict: approved?',
  'Verdict : approved',
];
const tails = [
  '',
  ' CHANGES_REQUESTED',
  ' (GitHub state CHANGES_REQUESTED).',
  ' changes requested',
  '; the changes requested in round 1 stand.',
  ' changes_requested in the API.',
  ' requesting_changes label.',
  ' requesting changes',
  ' (verdict:changesrequested)',
  ' not Verdict: changesrequested',
  ' Verdict: changes requested',
  ' Verdict: approved',
  ' `verdict:` parsing is broken.',
  ' (no changes requested)',
  ' changes-requested',
  ' (round 1: changes\u2014requested)',
  ' requesting\u2011changes',
  ' ?',
  '`',
  '\nnot yet`',
];

const lines = leads.flatMap((lead) => references.flatMap((ref) => phrases.flatMap((phrase) => tails.map((tail) => `${lead}${ref}${phrase}${tail}`))));

const readers = { before, main: onMain, 'before the joined reading': hyphenBefore } as Record<string, Reader>;
const cases = (line: string): [string, unknown[]][] => [
  ['alone, naming the head', [comment(`${line} ${HEAD}`)]],
  ['after an approval, naming another commit', [review('**Verdict: approved.**'), comment(`${line} ${OLD}`)]],
  ['after an approval, naming no commit', [review('**Verdict: approved.**'), comment(line)]],
  ['after an approval, a review at the head', [review('**Verdict: approved.**'), review(line)]],
  ['after an approval, a review at another commit', [review('**Verdict: approved.**'), review(line, OLD)]],
];

test('no first line that the check read as a request for changes, or as no approval, reads as one less now', () => {
  const worse: string[] = [];
  for (const line of lines) {
    const now = present.verdictOf(line);
    for (const [name, reader] of Object.entries(readers)) {
      const then = reader.verdictOf(line);
      // A request for changes the check read, before either change, on main or before the joined reading, stays one.
      if (then === 'changes requested' && now !== 'changes requested') worse.push(`request lost against ${name}: ${JSON.stringify(line)}`);
    }
    // A line main, or the check before the joined reading, read as no approval is no approval now.
    if ((onMain.verdictOf(line) !== 'approved' || hyphenBefore.verdictOf(line) !== 'approved') && now === 'approved') worse.push(`approval gained: ${JSON.stringify(line)}`);
    // The status fails wherever main's or the one before the joined reading failed for a request for changes.
    for (const [name, items] of cases(line)) {
      for (const reader of [onMain as Reader, hyphenBefore as Reader]) {
        const then = decide(reader, items);
        const forChanges = then.state === 'failure' && /changes requested/i.test(then.description);
        if (forChanges && decide(present as Reader, items).state !== 'failure') worse.push(`passes where an earlier check fails for a request for changes (${name}): ${JSON.stringify(line)}`);
      }
    }
  }
  expect(lines.length).toBeGreaterThan(5000);
  expect(worse).toEqual([]);
});

// The change changes-requested-hyphen: how a first line is read stays as it was but for one
// reading, "changes requested" joined by hyphens or dashes.
const JOINED = /\b(?:changes?[\s\p{Pd}]*\p{Pd}[\s\p{Pd}]*requested|requesting[\s\p{Pd}]*\p{Pd}[\s\p{Pd}]*changes)\b/iu;

test('a first line without changes requested joined by hyphens or dashes reads as before', () => {
  const changed: string[] = [];
  let compared = 0;
  for (const line of lines) {
    if (JOINED.test(line.replace(/[*_`]/g, ''))) continue;
    compared++;
    if (present.verdictOf(line) !== hyphenBefore.verdictOf(line)) changed.push(`verdict: ${JSON.stringify(line)}`);
    for (const [name, items] of cases(line)) {
      const [now, then] = [decide(present as Reader, items), decide(hyphenBefore as Reader, items)];
      if (now.state !== then.state || now.description !== then.description) changed.push(`${name}: ${JSON.stringify(line)}`);
    }
  }
  expect(compared).toBeGreaterThan(5000);
  expect(changed).toEqual([]);
});
