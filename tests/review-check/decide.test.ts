// The change review-check (#542): which review verdict decides the required status "review".
import { expect, test } from 'vitest';
import { decide, verdictOf } from '../../scripts/review-check.mjs';

const HEAD = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const OWNER = 'owner';

interface Item {
  kind: 'review' | 'comment';
  login: string;
  at: string;
  body: string;
  commit_id?: string;
  state?: string;
  url?: string;
}

const pr = (over: { labels?: string[]; ref?: string } = {}) => ({
  number: 7,
  head: { sha: HEAD, ref: over.ref ?? 'feature/x' },
  labels: (over.labels ?? []).map((name) => ({ name })),
});
let clock = 0;
const at = () => new Date(Date.UTC(2026, 11, 16, 12, 0, clock++)).toISOString();
const review = (body: string, commit = HEAD, login = OWNER): Item => ({ kind: 'review', login, at: at(), body, commit_id: commit, state: 'COMMENTED', url: `https://example.test/r/${clock}` });
const comment = (body: string, login = OWNER): Item => ({ kind: 'comment', login, at: at(), body, url: `https://example.test/c/${clock}` });
const run = (items: Item[], over: { labels?: string[]; ref?: string; writers?: string[] } = {}) =>
  decide({ pr: pr(over), items, writers: new Set(over.writers ?? [OWNER]) });

test('an approval at the head passes', () => {
  const result = run([review('**Verdict: changes requested.**\n\nReviewed commit x.', OLD), review(`**Verdict: approved** (no required changes) at \`${HEAD}\`.`)]);
  expect(result.state).toBe('success');
  expect(result.description).toContain(HEAD.slice(0, 8));
});

test('an approval at another commit fails and names both', () => {
  const result = run([review('**Verdict: approved.**', OLD)]);
  expect(result.state).toBe('failure');
  expect(result.description).toContain(HEAD.slice(0, 8));
  expect(result.description).toContain(OLD.slice(0, 8));
  expect(result.description).toContain('approved');
  expect(result.description.length).toBeLessThanOrEqual(140);
  expect(result.target_url).toMatch(/^https:\/\/example\.test\/r\//);
});

test('no verdict fails', () => {
  const result = run([review(''), comment('Looks fine to me'), review('Some inline notes')]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
});

test('a later changes requested wins over an earlier approval', () => {
  const result = run([review('Verdict: approved'), review('Verdict: changes requested\n\nOne finding.')]);
  expect(result.state).toBe('failure');
  expect(result.description).toContain('changes requested');
});

test('a comment names its commit by a full hash', () => {
  expect(run([comment(`**Verdict: approved**\n\nReviewed commit \`${HEAD}\`.`)]).state).toBe('success');
  expect(run([comment(`**Verdict: approved**\n\nReviewed commit \`${HEAD.slice(0, 8)}\`.`)]).state).toBe('failure');
  // A full hash on a later line counts, and only the first one does.
  expect(run([comment(`Verdict: approved\n\nat ${HEAD}, after ${OLD}`)]).state).toBe('success');
  expect(run([comment(`Verdict: approved\n\nafter ${OLD}, now ${HEAD}`)]).state).toBe('failure');
});

test('a verdict that names another commit than its review names none', () => {
  const result = run([review(`**Verdict: approved** at \`${OLD}\`.`, HEAD)]);
  expect(result.state).toBe('failure');
  // As the latest verdict it also hides an earlier approval at the head.
  expect(run([review('Verdict: approved'), review(`Verdict: approved at ${OLD}`, HEAD)]).state).toBe('failure');
});

test('a changes requested in another form after the approval fails', () => {
  const approved = review('**Verdict: approved.**');
  expect(run([approved, review(`Review of ${HEAD} (base 0f328f05): **changes requested** (one finding, inline).`)]).state).toBe('failure');
  expect(run([approved, comment('Changes requested: please rename the job.')]).state).toBe('failure');
  // Before the approval, or at another commit, it does not count.
  expect(run([review('Review of the head: changes requested'), review('Verdict: approved')]).state).toBe('success');
  expect(run([review('Verdict: approved'), review('Review: changes requested', OLD)]).state).toBe('success');
});

test('a verdict without write access is ignored', () => {
  expect(run([review('Verdict: approved', HEAD, 'reader')], { writers: [OWNER] }).state).toBe('failure');
  expect(run([review('Verdict: approved', HEAD, 'unknown')], { writers: [] }).state).toBe('failure');
});

test('a changes requested without write access blocks nothing', () => {
  const result = run([review('Verdict: approved'), comment('Verdict: changes requested', 'stranger')]);
  expect(result.state).toBe('success');
});

test('an owner step pull request passes without a verdict', () => {
  const result = run([], { labels: ['owner-step'], ref: 'owner-step/approve-x' });
  expect(result.state).toBe('success');
  expect(result.description).toContain('owner step');
});

test('the label or the branch alone does not pass', () => {
  expect(run([], { labels: ['owner-step'], ref: 'feature/x' }).state).toBe('failure');
  expect(run([], { labels: [], ref: 'owner-step/approve-x' }).state).toBe('failure');
});

test('dismissed and pending reviews are no verdicts', () => {
  const dismissed = { ...review('Verdict: approved'), state: 'DISMISSED' };
  const pending = { ...review('Verdict: approved'), state: 'PENDING' };
  expect(run([dismissed]).state).toBe('failure');
  expect(run([pending]).state).toBe('failure');
});

// The change review-verdict-line (#596): a verdict phrase anywhere in the first line.
const BASE = 'c'.repeat(40);

test('a review with the verdict after the commit passes', () => {
  const result = run([review('Review of 1c67f66f (base 88faefb8, merge of main 3c1d9a02). **Verdict: approved.** Ready to merge.')]);
  expect(result.state).toBe('success');
});

test('a re-review with the verdict after the commit passes, bold or not', () => {
  expect(run([review('Re-review at 1c67f66f. **Verdict: approved.**')]).state).toBe('success');
  expect(run([review('Re-review at 1c67f66f. Verdict: approved.')]).state).toBe('success');
});

test('a first line with two verdict phrases is no verdict', () => {
  for (const line of ['Round 1: Verdict: changes requested. Round 2: **Verdict: approved.**', 'Verdict: approved. **Verdict: approved.**']) {
    const result = run([review(line)]);
    expect(result.state, line).toBe('failure');
    expect(result.description, line).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
  }
});

test('a verdict phrase after words that are no commit reference is none', () => {
  const lines = [
    // a negation
    'Not yet Verdict: approved.',
    'I would not give Verdict: approved here.',
    // a quote
    'Quoting: "Verdict: approved" is what CLAUDE.md asks for.',
    // a code span (its marks are taken out)
    'Write `Verdict: approved` only after the fix.',
    // a blockquote of an approval
    `> **Verdict: approved.** Reviewed commit ${HEAD}`,
    // a commit reference followed by more words
    'Review of 1c67f66f: not yet Verdict: approved.',
    'Re-review at 1c67f66f (base 88faefb8), waiting for Verdict: approved.',
  ];
  for (const line of lines) {
    expect(verdictOf(line), line).toBeNull();
    const result = run([review(line)]);
    expect(result.state, line).toBe('failure');
    expect(result.description, line).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
  }
});

test('a verdict phrase in code is none, also at the start of the line', () => {
  const notes = [
    `\`Verdict: approved\` is what this pull request still needs at ${HEAD}.`,
    `\`\`Verdict: approved\`\` still needed at ${HEAD}.`,
    `\`**Verdict: approved.**\` at ${HEAD}, once the tests pass.`,
    // An indented code block, by spaces or a tab.
    `    Verdict: approved at ${HEAD} is the form`,
    `\tVerdict: approved at ${HEAD}`,
    // A fence whose info string holds the phrase, by backticks or tildes.
    `\`\`\`Verdict: approved\n${HEAD}\n\`\`\``,
    `~~~ Verdict: approved\n${HEAD}\n~~~`,
    // A code span that opens on the first line and closes on a later one.
    `\`Verdict: approved at ${HEAD}\nstill needed\``,
    // The phrase split over two code spans.
    `\`Verdict\`: \`approved\` is what it still needs at ${HEAD}`,
    // A loose phrase in the reference's remark in front of an approval in code.
    `Review of 1c67f66f (verdict: approvedly). \`Verdict: approved at ${HEAD}\nnot yet\``,
    `Review of 1c67f66f (verdict: approved_x). \`Verdict\`: \`approved\` ${HEAD}`,
    `Review of 1c67f66f (verdict: approvedly) \`\`\` Verdict: approved ${HEAD}`,
    `Re-review at abc1234 (Verdict : approved). \`Verdict\`: \`approved\` ${HEAD}`,
    // A lone carriage return as the line ending before an indented code block.
    `\r    Verdict: approved at ${HEAD}`,
  ];
  for (const line of notes) {
    expect(verdictOf(line), line).toBeNull();
    expect(run([comment(line)]).state, line).toBe('failure');
    expect(run([review('**Verdict: changes requested.**', OLD), comment(line)]).state, line).toBe('failure');
  }
  // A request for changes in code at the start stays one, as the check read it before.
  expect(verdictOf('`Verdict: changes requested` at the head.')).toBe('changes requested');
  // A hash in code is no verdict in code: the commit reference still reads.
  expect(verdictOf('Review of `1c67f66f` (base `88faefb8`). **Verdict: approved.**')).toBe('approved');
});

test('a note that a verdict is awaited never passes', () => {
  const waiting = comment(`Pushed ${HEAD}; waiting for Verdict: approved.`);
  expect(run([waiting]).state).toBe('failure');
  // After a request for changes at an older commit: the builder's note on the fix.
  expect(run([review('**Verdict: changes requested.**', OLD), comment(`Fixed at ${HEAD}, needs a new Verdict: approved.`)]).state).toBe('failure');
  // After a request for changes at the head.
  expect(run([review('**Verdict: changes requested.**'), comment(`Still not Verdict: approved at ${HEAD}.`)]).state).toBe('failure');
});

test('every form of changes requested the check names fails', () => {
  const forms = [
    'Verdict: approved? no',
    'Verdict: approved? No. Blocking issues below.',
    'Verdict: approved, but requesting changes below',
    'Verdict: approved — change requested: fix tests',
    'Verdict: approved. Changes  requested in the tests.',
    'Re-review at 1c67f66f. **Verdict: approved?** Not yet.',
    // GitHub's term: its underscore is a mark the check takes out, leaving no space.
    'Verdict: approved. CHANGES_REQUESTED',
    'Verdict: approved, ChangesRequested in round 2 are open.',
  ];
  for (const line of forms) {
    expect(verdictOf(line), line).toBeNull();
    expect(run([review(line)]).state, line).toBe('failure');
    expect(run([review('**Verdict: approved.**'), review(line)]).state, line).toBe('failure');
    expect(run([review('**Verdict: approved.**'), comment(line)]).state, line).toBe('failure');
  }
  // The verdict phrase in GitHub's term is a request for changes.
  for (const line of ['Verdict: CHANGES_REQUESTED', 'Re-review at 1c67f66f. Verdict: changes_requested.']) {
    expect(verdictOf(line), line).toBe('changes requested');
    expect(run([review('**Verdict: approved.**'), review(line)]).state, line).toBe('failure');
    expect(run([review('**Verdict: approved.**'), comment(`${line} ${OLD}`)]).state, line).toBe('failure');
  }
  // A request for changes after a commit reference stays one when its first line holds code,
  // also when it names another commit after an approval at the head.
  // So does one whose line also mentions GitHub's state term or another form of changes requested
  // that only the spacing the check now allows reads: the check read each as a request before.
  for (const line of [
    'Re-review at 1c67f66f. **Verdict: changes requested.** `verdict:` parsing is broken.',
    'Re-review at 1c67f66f. `Verdict: changes requested`',
    'Re-review at 1c67f66f. Verdict: changes requested (GitHub state CHANGES_REQUESTED).',
    'Re-review at 1c67f66f. Verdict: changes requested; changes_requested in the API.',
    'Re-review at 1c67f66f. Verdict: changes requested, requesting_changes label.',
    'Re-review at 1c67f66f. Verdict: changes requested (verdict:changesrequested)',
    'Re-review at 1c67f66f. **Verdict: changes requested.** (also verdict: CHANGES_REQUESTED on GitHub)',
    'Reviewed commit 1c67f66f. Verdict: changes requested; verdict:changes_requested in the API.',
    'Re-review at 1c67f66f. Verdict: changes requested, not Verdict: changesrequested',
  ]) {
    expect(verdictOf(line), line).toBe('changes requested');
    expect(run([review('**Verdict: approved.**'), review(line)]).state, line).toBe('failure');
    expect(run([review('**Verdict: approved.**'), comment(`${line} ${OLD}`)]).state, line).toBe('failure');
  }
  // A request for changes in its own words, after the approval.
  expect(run([review('**Verdict: approved.**'), comment('Requesting changes: the job name.')]).state).toBe('failure');
  expect(run([review('**Verdict: approved.**'), review('Requesting   changes before merge.')]).state).toBe('failure');
});

// The change changes-requested-hyphen (#690): the two words joined by hyphens or dashes read as
// the words joined by spaces do. A dash is any Unicode dash punctuation character.
const JOINS = ['-', '--', '\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015', '\u2e3a', '\ufe63', '\uff0d', ' - ', ' \u2013\u00a0\u2014 ', '-\t-'];

test('changes requested joined by hyphens or dashes fails', () => {
  for (const j of JOINS) {
    // A verdict phrase in the joined form is a request for changes, at the start or after the commit.
    for (const line of [`Verdict: changes${j}requested`, `**Verdict: changes${j}requested.** See below.`, `Re-review at 1c67f66f. **Verdict: changes${j}requested.**`, `Re-review at 1c67f66f. Verdict: CHANGES${j}REQUESTED`]) {
      expect(verdictOf(line), JSON.stringify(line)).toBe('changes requested');
      const latest = run([review('**Verdict: approved.**'), review(line)]);
      expect(latest.state, JSON.stringify(line)).toBe('failure');
      expect(latest.description, JSON.stringify(line)).toContain('latest verdict is changes requested');
      expect(run([review('**Verdict: approved.**'), comment(line)]).state, JSON.stringify(line)).toBe('failure');
      expect(run([review('**Verdict: approved.**'), comment(`${line} ${HEAD}`)]).state, JSON.stringify(line)).toBe('failure');
    }
    // The words without a verdict phrase, posted after the approval: at the head or naming no commit.
    for (const line of [`Changes${j}requested: fix the tests.`, `Requesting${j}changes before merge.`, `Change${j}requested in the docs.`]) {
      expect(verdictOf(line), JSON.stringify(line)).toBeNull();
      for (const after of [() => review(line), () => comment(line), () => comment(`${line} ${HEAD}`)]) {
        const approval = review('**Verdict: approved.**');
        const result = run([approval, after()]);
        expect(result.state, JSON.stringify(line)).toBe('failure');
        expect(result.description, JSON.stringify(line)).toContain('changes requested after the approval');
      }
    }
  }
});

test('an approval beside changes requested joined by hyphens or dashes is no approval', () => {
  for (const j of JOINS) {
    for (const line of [
      `**Verdict: approved.** The changes${j}requested in round 1 are fixed.`,
      `Re-review at 1c67f66f. **Verdict: approved.** No changes${j}requested.`,
      `Verdict: approved, but requesting${j}changes below`,
      `Review of 1c67f66f (round 1 was change${j}requested). Verdict: approved.`,
      `**Verdict: approved.** Verdict: changes${j}requested`,
    ]) {
      expect(verdictOf(line), JSON.stringify(line)).toBeNull();
      expect(run([review(line)]).description, JSON.stringify(line)).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
      expect(run([review(line, OLD), review(line)]).state, JSON.stringify(line)).toBe('failure');
    }
  }
});

test('words joined by other marks, or other words joined by a hyphen, leave an approval', () => {
  for (const line of [
    '**Verdict: approved.** The change-request template is updated.',
    '**Verdict: approved.** Changes, requested by the owner, are in.',
    '**Verdict: approved.** Changes/requested fields are renamed.',
    'Re-review at 1c67f66f. **Verdict: approved.** Re-requested review from the owner.',
  ]) {
    expect(verdictOf(line), line).toBe('approved');
    expect(run([review(line)]).state, line).toBe('success');
  }
});

test('a verdict only on a later line is none', () => {
  const result = run([review('Review of 1c67f66f (base 88faefb8).\n**Verdict: approved.**')]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
});

test('a comment that names the head in full before the verdict passes', () => {
  expect(run([comment(`Review of ${HEAD} (base 88faefb8). **Verdict: approved.**`)]).state).toBe('success');
});

test('a short hash before the verdict names no commit', () => {
  const line = `Re-review at ${HEAD.slice(0, 8)}. **Verdict: approved.**`;
  expect(run([comment(`${line}\n\nReviewed commit ${HEAD}.`)]).state).toBe('success');
  const bare = run([comment(line)]);
  expect(bare.state).toBe('failure');
  expect(bare.description).toBe(`no approval at ${HEAD.slice(0, 8)}: latest verdict is approved at no commit`);
});

test('a full hash of the base before the head names the base', () => {
  const line = `Review of ${BASE} (head ${HEAD}). **Verdict: approved.**`;
  const byComment = run([comment(line)]);
  expect(byComment.state).toBe('failure');
  expect(byComment.description).toContain(`latest verdict is approved at ${BASE.slice(0, 8)}`);
  const byReview = run([review(line)]);
  expect(byReview.state).toBe('failure');
  expect(byReview.description).toContain('latest verdict is approved at no commit');
});

test('a short hash of another commit contradicts nothing', () => {
  expect(run([review('Re-review at 0badc0de. **Verdict: approved.**')]).state).toBe('success');
});

test('a changes requested after the commit fails', () => {
  const result = run([review('**Verdict: approved.**'), review('Re-review at 1c67f66f. **Verdict: changes requested.**')]);
  expect(result.state).toBe('failure');
  expect(result.description).toContain('latest verdict is changes requested');
});

test('an approval phrase beside changes requested is no approval', () => {
  const result = run([review('**Verdict: approved.** The changes requested in round 1 are fixed.')]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
});

test('no form of changes requested passes', () => {
  const forms = [
    '**Verdict: changes requested.**',
    'Re-review at 1c67f66f. **Verdict: changes requested.**',
    'Re-review at 1c67f66f. Verdict: changes requested.',
    'Review of 1c67f66f (base 88faefb8): **changes requested** (one finding).',
    // A line the check read as a request for changes before stays one.
    'Verdict: changes requested. Round 2: Verdict: approved.',
    'Verdict: changes requested; the changes requested in round 1 remain.',
  ];
  for (const line of forms) {
    expect(run([review('**Verdict: approved.**'), review(line)]).state, line).toBe('failure');
    // Also as a comment that names another commit in full, as the latest verdict.
    if (/^verdict:/i.test(line)) expect(run([review('**Verdict: approved.**'), comment(`${line} ${OLD}`)]).state, line).toBe('failure');
  }
});

test('the new form changes no other rule', () => {
  const line = 'Re-review at 1c67f66f. **Verdict: approved.**';
  expect(run([review(line, HEAD, 'reader')], { writers: [OWNER] }).state).toBe('failure');
  expect(run([review(line, HEAD, 'unknown')], { writers: [] }).state).toBe('failure');
});

// First lines reviewers wrote on this repository's pull requests (quoted as written, from
// the reviews of the pull request named), and how the check reads each. #602's approval mentions
// an earlier round's request for changes joined by a hyphen, so it is no verdict since the change
// changes-requested-hyphen: a missed approval, never a pass.
const written: [number, string, 'approved' | 'changes requested' | null][] = [
  [645, '**Verdict: approved.** Reviewed commit 52db5e85eb5b59d9fcfabb24276604613bc4024c against base 000cd053.', 'approved'],
  [644, '**Verdict: changes requested.** Reviewed commit f7ff92a04b36ed0b4a853cbc22db47d16d559759 against base 000cd053.', 'changes requested'],
  [602, '**Verdict: approved.** Reviewed commit 4e62a1bcdd97058d15f99caac7b95fd2634e63fc against base a0075561 (delta since 172fcbea, my changes-requested round).', null],
  [594, 'Review of 8bf1b1a3633ce0454e98292514e61b1cd835a69a (base befaaa79). **Verdict: approved.** No required changes.', 'approved'],
  [594, 'Re-review at f372ff86e64fbec0fafcfb7f843403735df14b75. **Verdict: approved.** No required changes.', 'approved'],
  [577, 'Re-review at 1c67f66f8e8ba5716cae0115874c0a19be68210f (base 88faefb8). **Verdict: approved.** No findings.', 'approved'],
  [577, 'Review of 2dc2b8a55b3601fea2df1deca0a9ea9496d77e4a (base 88faefb8). **Verdict: changes requested** (one finding, inline).', 'changes requested'],
  [595, 'Review of 5e0b55c5 (diff from base befaaa79). **Verdict: approved.** I found no defect that needs a change.', 'approved'],
  [566, 'Re-review of be553bc4 (diff from d21942e0 plus the full PR delta). **Verdict: approved.**', 'approved'],
  [527, 'Review of a9fce550e8340622f7e6460bb158290ae60ffcbe. **Verdict: approved, no changes needed.**', 'approved'],
  [495, "Review of commit b7ec6db402d8994c04df0ab290ef7d868b843880 (item-states keeps decision ids in a side file per scope). **Verdict: approved** (ready from the review side; the owner's `ivk approve item-states` is still pending).", 'approved'],
  [580, 'Verdict: changes requested', 'changes requested'],
  // Words after the hash that are no remark in parentheses: a missed approval, the safe side.
  [595, 'Re-review of 5e0b55c5: this run queues the same head commit as review 6381590001. **Verdict: approved.** I found no defect that needs a change.', null],
  [523, 'Verdict: approved, no changes requested. Reviewed commit `d39f204f` against base `4420140d`.', null],
  [476, 'Reviewed commit 79ee5898148a21b4b136426ba2d97dce1bcc6dba. Verdict: **approved**, no changes requested.', null],
  [612, 'Review of 875124b6 (base 0e0e0bd4): **approved**.', null],
  [579, 'Review of 15e72ad3 (base 88faefb8): **changes requested**.', null],
  [446, '**Changes requested** at b5f66496925cf004d5de5d9fa730ac56e3b4c4d6: two findings, inline.', null],
  [553, 'Review of 62ba38553a9200b71ee0d2c012e39e153fa6e20b (base cdc86085). **Requesting changes** (one finding).', null],
];

test('the first lines reviewers wrote here are read as the rule says', () => {
  for (const [pr, line, expected] of written) expect(verdictOf(`${line}\n\nMore text.`), `#${pr}: ${line}`).toBe(expected);
  // An approval among them passes at the commit it names, alone.
  for (const [pr, line, expected] of written) {
    const sha = line.match(/\b[0-9a-f]{40}\b/)?.[0] ?? HEAD;
    const result = decide({
      pr: { number: pr, head: { sha, ref: 'feature/x' }, labels: [] },
      items: [{ kind: 'review', login: OWNER, at: at(), body: line, commit_id: sha, state: 'COMMENTED' }],
      writers: new Set([OWNER]),
    });
    expect(result.state, `#${pr}: ${line}`).toBe(expected === 'approved' ? 'success' : 'failure');
  }
});
