// The change review-verdict-line: reading more first lines may turn a missed approval into a
// pass, never a request for changes. The readers in ./readers are frozen copies of the script:
// before.mjs as before the change (main at 1cfbf151), main.mjs as main had it after #648. This
// test runs them and the present script over a generated table of first lines.
import { expect, test } from 'vitest';
import * as present from '../../scripts/review-check.mjs';
import * as before from './readers/before.mjs';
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
  ' ?',
  '`',
  '\nnot yet`',
];

const lines = leads.flatMap((lead) => references.flatMap((ref) => phrases.flatMap((phrase) => tails.map((tail) => `${lead}${ref}${phrase}${tail}`))));

test('no first line that the check read as a request for changes, or as no approval, reads as one less now', () => {
  const worse: string[] = [];
  for (const line of lines) {
    const now = present.verdictOf(line);
    const [then, main] = [before.verdictOf(line), onMain.verdictOf(line)];
    // A request for changes the check read, before the change or on main, stays one.
    if ((then === 'changes requested' || main === 'changes requested') && now !== 'changes requested') worse.push(`request lost: ${JSON.stringify(line)}`);
    // A line main read as no approval is no approval now.
    if (main !== 'approved' && now === 'approved') worse.push(`approval gained: ${JSON.stringify(line)}`);
    // The status fails wherever main's fails for a request for changes.
    const cases: [string, unknown[]][] = [
      ['alone, naming the head', [comment(`${line} ${HEAD}`)]],
      ['after an approval, naming another commit', [review('**Verdict: approved.**'), comment(`${line} ${OLD}`)]],
      ['after an approval, a review at the head', [review('**Verdict: approved.**'), review(line)]],
      ['after an approval, a review at another commit', [review('**Verdict: approved.**'), review(line, OLD)]],
    ];
    for (const [name, items] of cases) {
      const main = decide(onMain as Reader, items);
      const forChanges = main.state === 'failure' && /changes requested/i.test(main.description);
      if (forChanges && decide(present as Reader, items).state !== 'failure') worse.push(`passes where main fails for a request for changes (${name}): ${JSON.stringify(line)}`);
    }
  }
  expect(lines.length).toBeGreaterThan(5000);
  expect(worse).toEqual([]);
});
