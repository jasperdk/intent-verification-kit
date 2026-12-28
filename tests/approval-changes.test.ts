// approval-shows-changes: for a capability that exists, `approve <change>` shows what the
// approval changes, counts what stays, and never leaves out a word that changes. The
// prompts are built by pure functions that were here before, so a test fails for what the
// prompt says. No test here runs an owner's command on this repository.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { readBeforeFile } from '../src/archive/undo.js';
import { mergedCapabilities } from '../src/change/capabilities.js';
import { flowGates } from '../src/change/gates.js';
import { changeHashes } from '../src/change/hashes.js';
import { loadChange } from '../src/change/load.js';
import { intentPrompt, runApprove } from '../src/commands/approve.js';
import { intentSummary } from '../src/summary.js';
import { approveIntentAs, fakeTerminal, words } from './helpers/cli.js';
import { REPO, repoFile } from './helpers/docs.js';
import { project, write } from './helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

const CANONICAL = 'ivk/intents/cap/intent.md';
const DIR = 'ivk/changes/c';
const DELTA = `${DIR}/intents/cap/delta.md`;
const YAML = 'id: c\nflow: 2\nrisk: standard\nimplementer: agent:test\napprovals: []\n';

const FIVE = 'First stays. Second stays. Third stays. Fourth was here. Fifth stays.';
const BASE =
  '# cap\n\n## Intent\n\nWhy it exists.\n\nA second paragraph.\n\n## Domain Context\n\n- **Note:** a text.\n- **Shift:** a day\n\n' +
  `## Outcomes\n\n### Outcome: O\n${FIVE}\n\n### Outcome: P\nP is true.\n\n` +
  '## Constraints\n\n### Constraint: A\nA holds.\n\n### Constraint: Old\nOld held once. It held twice.\n\n### Constraint: Z\nZ holds.\n\n' +
  '## Out of Scope\n\nNothing else.\n\n## Ethical Considerations\n\nNobody is harmed. Nobody is named.\n';

/** A project whose change holds a delta on, or a complete new text of, the capability `cap`. */
function changed(change: { delta?: string; complete?: string }, base = BASE): string {
  const root = project({ [CANONICAL]: base, [`${DIR}/change.yaml`]: YAML });
  if (change.delta !== undefined) write(root, { [DELTA]: `# Delta: cap\n\n${change.delta}` });
  if (change.complete !== undefined) write(root, { [`${DIR}/intents/cap/intent.md`]: change.complete });
  return root;
}
const summary = (root: string, width = 80) => intentSummary(loadChange(root, 'c'), width).join('\n');
const shown = (delta: string) => summary(changed({ delta }));
const complete = (text: string, base = BASE) => summary(changed({ complete: text }, base));

test('one sentence of an item changes: the sentence before and after, the one before it, and no other', () => {
  const text = shown(`## MODIFIED Outcomes\n\n### Outcome: O\n${FIVE.replace('Fourth was here.', 'Fourth is there.')}\n`);
  expect(text).toContain(
    'cap (changes the canonical intent)\n\n  Outcomes\n    1. O [changed]\n' +
      '       Same: Third stays.\n       Was:  Fourth was here.\n       Now:  Fourth is there.\n       (3 more sentences unchanged)\n',
  );
  for (const other of ['First stays', 'Second stays', 'Fifth stays', 'P is true', 'A holds', 'Why it exists']) expect(text).not.toContain(other);
});

test('one sentence of an item changes: one added, one dropped, two in different places, and the first', () => {
  const item = (body: string) => shown(`## MODIFIED Outcomes\n\n### Outcome: O\n${body}\n`);
  expect(item(`${FIVE} Sixth is new.`)).toContain('       Same: Fifth stays.\n       New:  Sixth is new.\n       (4 more sentences unchanged)\n');
  expect(item(FIVE.replace(' Fourth was here.', ''))).toContain('       Same: Third stays.\n       Gone: Fourth was here.\n       (3 more sentences unchanged)\n');
  const two = item(FIVE.replace('Second stays.', 'Second goes.').replace('Fifth stays.', 'Fifth goes.'));
  expect(two).toContain(
    '       Same: First stays.\n       Was:  Second stays.\n       Now:  Second goes.\n' +
      '       Same: Fourth was here.\n       Was:  Fifth stays.\n       Now:  Fifth goes.\n       (1 more sentence unchanged)\n',
  );
  expect(item(FIVE.replace('First stays.', 'First goes.'))).toContain('    1. O [changed]\n       Was:  First stays.\n       Now:  First goes.\n');
});

test('one sentence of an item changes: long sentences are wrapped under their label at every width', () => {
  const long = `Fourth ${'is written out at length '.repeat(8)}here.`;
  const root = changed({ delta: `## MODIFIED Outcomes\n\n### Outcome: O\n${FIVE.replace('Fourth was here.', long)}\n` });
  for (const width of [40, 60, 80]) {
    const lines = summary(root, width).split('\n');
    expect(lines.filter((l) => l.length > width && l.trim().includes(' '))).toEqual([]);
    const at = lines.findIndex((l) => l.startsWith('       Now:  Fourth is'));
    expect(lines[at + 1]).toMatch(/^ {13}\S/);
    expect(words(lines.join('\n'))).toContain(long);
  }
});

test('a section changes: every sentence that differs, in each section', () => {
  const text = shown(
    '## REPLACED Intent\n\nWhy it exists.\n\nAnother second paragraph.\n\n' +
      '## REPLACED Domain Context\n\n- **Note:** a text.\n- **Shift:** a night\n\n' +
      '## REPLACED Out of Scope\n\nNothing else. No printing.\n\n' +
      '## REPLACED Ethical Considerations\n\nSomebody may be harmed. Nobody is named.\n',
  );
  expect(text).toContain('  Purpose [changed]\n    Same: Why it exists.\n    Was:  A second paragraph.\n    Now:  Another second paragraph.\n');
  expect(text).toContain('  Domain Context [changed]\n    Same: - **Note:** a text.\n    Was:  - **Shift:** a day\n    Now:  - **Shift:** a night\n');
  expect(text).toContain('  Out of Scope [changed]\n    Same: Nothing else.\n    New:  No printing.\n');
  expect(text).toContain('  Ethical Considerations [changed]\n    Was:  Nobody is harmed.\n    Now:  Somebody may be harmed.\n    (1 sentence unchanged)\n');
  expect(text).not.toContain('P is true');
});

test('a section changes: one that comes or goes is shown whole, and so is a title', () => {
  const text = complete(BASE.replace('# cap\n', '# The cap\n').replace('## Out of Scope\n\nNothing else.\n\n', '') + '\n## Security\n\nKeys stay. Tokens too.\n');
  expect(text).toContain('  Title [changed]\n    Was:  cap\n    Now:  The cap\n');
  expect(text).toContain('  Out of Scope [removed]\n    Nothing else.\n');
  expect(text).toContain('  Security [new]\n    Keys stay. Tokens too.\n');
});

/** The words of an intent as a reader sees them: without block comments and without what makes a line a heading. */
const visible = (text: string) =>
  text
    .replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*$/gm, '')
    .replace(/^#{1,6}[ \t]+(?:(?:Outcome|Constraint):[ \t]*)?/gm, '')
    .split(/\s+/)
    .filter((w) => w !== '');
const tally = (list: string[]) => list.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map<string, number>());
/** The words one text holds more often than the other that the prompt does not show as often. */
function missing(before: string, after: string, prompt: string): string[] {
  const [was, is, has] = [tally(visible(before)), tally(visible(after)), tally(prompt.split(/\s+/))];
  return [...new Set([...was.keys(), ...is.keys()])].filter((w) => Math.abs((is.get(w) ?? 0) - (was.get(w) ?? 0)) > (has.get(w) ?? 0));
}

test('no changed word is missing: every change of this repository to a capability that existed', () => {
  const folders = (dir: string) => readdirSync(join(REPO, dir), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${dir}/${e.name}`);
  const textIf = (path: string) => (existsSync(join(REPO, path)) ? repoFile(path) : null);
  let compared = 0;
  for (const folder of [...folders('ivk/changes/archive'), ...folders('ivk/changes').filter((f) => !f.endsWith('/archive'))]) {
    const before = readBeforeFile(join(REPO, folder, 'before.yaml'));
    if (folder.includes('/archive/') && before === null) continue; // archived before its earlier texts were kept
    if (!existsSync(join(REPO, folder, 'intents'))) continue;
    for (const { name: capability } of readdirSync(join(REPO, folder, 'intents'), { withFileTypes: true }).filter((e) => e.isDirectory())) {
      const old = before ? before.capabilities.find((c) => c.capability === capability)?.files['intent.md'] : textIf(`ivk/intents/${capability}/intent.md`);
      if (typeof old !== 'string') continue;
      const files: Record<string, string> = { [`ivk/intents/${capability}/intent.md`]: old, [`${DIR}/change.yaml`]: YAML };
      for (const name of ['intent.md', 'delta.md']) {
        const text = textIf(`${folder}/intents/${capability}/${name}`);
        if (text !== null) files[`${DIR}/intents/${capability}/${name}`] = text;
      }
      const root = project(files);
      const prompt = summary(root);
      if (!prompt.startsWith(`${capability} (changes the canonical intent)`)) continue; // the earlier format: shown as a new capability
      const merged = mergedCapabilities(loadChange(root, 'c')).find((m) => m.capability === capability)!.intent;
      expect({ folder, capability, missing: missing(old, merged.text!, prompt) }).toEqual({ folder, capability, missing: [] });
      compared++;
    }
  }
  expect(compared).toBeGreaterThan(20);
});

/** Every word is another one, so a word that is missing from the prompt is found by name. */
function uniqueIntent(): { text: string; count: number } {
  let n = 0;
  const w = (ending = '') => `w${++n}x${ending}`;
  const sentence = () => `W${++n}x ${w(',')} \`${w()} ${w()}\` ${w()} ${w('.')}`;
  const prose = () => `${sentence()}\n${sentence()} ${sentence()}\n\n- ${sentence()}\n- ${w()} ${w()}\n\n*${w()}* ${sentence()}`;
  const items = (kind: string) => [1, 2, 3].map(() => `### ${kind}: ${w()} ${w()}\n${prose()}\n`).join('\n');
  const text =
    `# cap\n\n## Intent\n\n${prose()}\n\n## Domain Context\n\n${prose()}\n\n## Outcomes\n\n${sentence()}\n\n${items('Outcome')}\n` +
    `## Constraints\n\n${items('Constraint')}\n### ${w()} ${w()}\n\n# ${w()} ${w()}\n\n## Out of Scope\n\n${prose()}\n\n## Other\n\n${prose()}\n\n## Ethical Considerations\n\n${prose()}\n`;
  return { text, count: n };
}

test('no changed word is missing: each word of an intent replaced, dropped or followed by another', () => {
  const { text, count } = uniqueIntent();
  const root = changed({ complete: text }, text);
  for (let i = 1; i <= count; i++) {
    const word = new RegExp(`\\b[wW]${i}x\\b`);
    const was = word.exec(text)![0];
    const heading = new RegExp(`^#.*\\b${was}\\b`, 'm').test(text);
    for (const [now, expected] of [
      ['changed', [was, 'changed']],
      ...(heading ? [] : [['', [was]] as [string, string[]]]),
      [`${was} added`, ['added']],
    ] as Array<[string, string[]]>) {
      write(root, { [`${DIR}/intents/cap/intent.md`]: text.replace(word, now) });
      const prompt = summary(root);
      for (const part of expected) expect(prompt, `${was} -> "${now}"`).toMatch(new RegExp(`\\b${part}\\b`));
    }
  }
});

test('no changed word is missing: what cannot be compared by sentence is shown whole, before and after', () => {
  const fenced = (word: string) => BASE.replace('P is true.', `P is true.\n\n\`\`\`text\n## not a heading\n${word} <!-- kept -->\n\`\`\``);
  const block = complete(fenced('after'), fenced('before'));
  expect(words(block)).toContain('1. P [changed] Was: P is true. ```text ## not a heading before <!-- kept --> ``` Now: P is true. ```text ## not a heading after <!-- kept --> ```');
  // A comment sign in a code span is text.
  const span = (word: string) => BASE.replace('P is true.', `The marker is \`<!-- ${word}\` and then \`-->\`.`);
  expect(words(complete(span('after'), span('before')))).toContain('Was: The marker is `<!-- before` and then `-->`. Now: The marker is `<!-- after` and then `-->`.');
  // An item named twice cannot be matched: both intents are there whole.
  const twice = BASE.replace('### Outcome: P\nP is true.', '### Outcome: O\nP is false.');
  const both = words(complete(twice));
  for (const part of ['cannot be compared', 'P is true.', 'P is false.', 'Nobody is named.']) expect(both).toContain(part);
});

test('no changed word is missing: a name that changes only in its capitals is shown', () => {
  const text = complete(BASE.replace('### Outcome: O\n', '### Outcome: o\n'));
  expect(text).toContain('    1. o [changed]\n       Was:  O\n       Now:  o\n       (5 sentences unchanged)\n');
});

test('no changed word is missing: a heading with no text of its own', () => {
  const extra = (words: string) => BASE.replace('## Out of Scope\n', `# ${words}\n\n## Out of Scope\n`);
  expect(complete(extra('Applies to administrators only'))).toContain('  Applies to administrators only [new]\n');
  expect(complete(BASE, extra('Applies to administrators only'))).toContain('  Applies to administrators only [removed]\n');
  const reworded = complete(extra('Applies to everyone'), extra('Applies to administrators only'));
  expect(reworded).toContain('  Applies to administrators only [removed]\n');
  expect(reworded).toContain('  Applies to everyone [new]\n');
  expect(complete(extra('Applies to Everyone'), extra('Applies to everyone'))).toContain('    Was:  Applies to everyone\n    Now:  Applies to Everyone\n');
  // A section heading the format knows, written another way.
  expect(complete(BASE.replace('## Outcomes\n', '## OUTCOMES\n'))).toContain('OUTCOMES');
  // A heading that stays is no difference, and the parts only the tool names are not shown.
  const same = complete(extra('Applies to everyone').replace('P is true.', 'P is false.'), extra('Applies to everyone'));
  expect(same).not.toContain('Applies to everyone');
  expect(same).not.toContain('Text under');
});

test('only the layout of an item differs: it is named, with its text left out', () => {
  const text = shown(
    `## MODIFIED Outcomes\n\n### Outcome: O\n${FIVE.replace('Third', '\nThird')}\n\n## MODIFIED Constraints\n\n### Constraint: A\nA holds.\n<!-- a secret -->\n`,
  );
  expect(words(text)).toContain('Only line breaks, a comment or the place in the file differ: outcome "O", constraint "A"');
  expect(text).not.toContain('First stays');
  expect(text).not.toContain('[changed]');
  // An item that moved, and a section.
  const p = '### Outcome: P\nP is true.\n\n';
  const moved = complete(BASE.replace(p, '').replace('### Outcome: O\n', `${p}### Outcome: O\n`).replace('Nobody is harmed. ', 'Nobody is harmed.\n'));
  expect(words(moved)).toMatch(/place in the file differ: outcome "[OP]", section "Ethical Considerations"/);
});

test('only the layout of an item differs: a comment beside changed words is named too', () => {
  const text = shown('## MODIFIED Constraints\n\n### Constraint: A\nA holds now.\n<!-- a secret -->\n');
  expect(text).toContain('       Was:  A holds.\n       Now:  A holds now.\n       (a comment in it differs too)\n');
  const added = shown('## ADDED Constraints\n\n### Constraint: B\nB holds.\n<!-- a secret -->\n');
  expect(added).toContain('    1. B [new]\n       B holds.\n       (it holds a comment that is not shown)\n');
});

test('a removed item is shown with its text, and with the reason of a delta', () => {
  const byDelta = shown('## REMOVED Constraints\n\n### Constraint: Old\nNobody needs it.\nNobody asks.\n');
  expect(byDelta).toContain('  Constraints\n    1. Old [removed]\n       Old held once. It held twice.\n       Reason: Nobody needs it. Nobody asks.\n');
  const byFile = complete(BASE.replace('### Outcome: P\nP is true.\n\n', ''));
  expect(byFile).toContain('  Outcomes\n    1. P [removed]\n       P is true.\n');
  expect(byFile).not.toContain('Reason:');
});

test('unchanged text is counted, with the files that hold it', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => `### Outcome: ${n}\n${n} is true.\n`).join('\n');
  const base = BASE.replace(/### Outcome: O[\s\S]*(?=## Constraints)/, `${six}\n`);
  const text = summary(changed({ delta: '## MODIFIED Outcomes\n\n### Outcome: a\na is true.\n\n### Outcome: b\nb is false.\n' }, base));
  expect(text).toContain('\n  Unchanged: 5 outcomes, 3 constraints, 4 sections, in ivk/intents/cap/intent.md\n  Full text: ivk/changes/c/intents/cap/delta.md\n');
  // A complete intent holds all of it itself.
  expect(complete(BASE.replace('P is true.', 'P is false.'))).toContain(
    '\n  Unchanged: 1 outcome, 3 constraints, 4 sections\n  Full text: ivk/changes/c/intents/cap/intent.md\n',
  );
});

test('marks stand on the numbered lines, and a removed item where it stood', () => {
  const text = shown(
    '## ADDED Constraints\n\n### Constraint: N\nN holds.\n\n## MODIFIED Constraints\n\n### Constraint: A\nA held.\n\n### Constraint: Z\nZ held.\n\n' +
      '## REMOVED Constraints\n\n### Constraint: Old\nGone.\n',
  );
  expect(text.split('\n').filter((l) => /^ {4}\d+\. /.test(l))).toEqual(['    1. A [changed]', '    2. Old [removed]', '    3. Z [changed]', '    4. N [new]']);
  expect(text).toContain('       Now:  A held.\n\n    2. Old [removed]\n');
  // A new capability has no marks, and stands whole.
  const fresh = project({ [`${DIR}/change.yaml`]: YAML, [`${DIR}/intents/cap/intent.md`]: BASE });
  expect(summary(fresh)).toContain(`  Outcomes\n    1. O\n       ${FIVE}\n\n    2. P\n       P is true.\n\n`);
  expect(summary(fresh)).not.toContain('Unchanged');
});

test('an edit to text that is not shown: the approval covers it, and an edit while the person is asked is refused', async () => {
  const delta = '## MODIFIED Outcomes\n\n### Outcome: P\nP is true.\n\n## ADDED Outcomes\n\n### Outcome: N\nN is true.\n';
  const root = changed({ delta: `<!-- why -->\n\n${delta}` });
  const prompt = intentPrompt(loadChange(root, 'c'), false, 80);
  expect(prompt).not.toContain('P is true.');
  expect(prompt).toContain(`This approval covers:\n  - ${DIR}/change.yaml (id "c", risk "standard")\n  - ${DELTA}\n`);

  const edit = () => write(root, { [DELTA]: `# Delta: cap\n\n<!-- why not -->\n\n${delta}` });
  const terminal = fakeTerminal(['', '1']);
  const ask = terminal.ask.bind(terminal);
  terminal.ask = async (question) => {
    if (question.startsWith('Choice')) edit();
    return ask(question);
  };
  const r = await runApprove({ cwd: root, change: 'c', terminal, defaultName: () => 'test:reviewer' });
  // Only the digest says that the files differ (owner-prompts-json); every other line is as shown.
  const undigested = (text: string) => text.replace(/^Digest: [0-9a-f]{64}\n/m, '');
  const after = intentPrompt(loadChange(root, 'c'), false, 80);
  expect(after).not.toBe(prompt);
  expect(undigested(after)).toBe(undigested(prompt));
  expect(r.exitCode).toBe(1);
  expect(loadChange(root, 'c').approvals).toEqual([]);

  const open = () => {
    const change = loadChange(root, 'c');
    return flowGates(change, changeHashes(change), []).intent.open;
  };
  approveIntentAs(root, 'c');
  expect(open()).toBe(true);
  write(root, { [DELTA]: `# Delta: cap\n\n<!-- why not -->\n\n${delta.replace('P is true.', 'P is\ntrue.')}` });
  expect(open()).toBe(false);
});

test('the documentation shows the prompt of a changed capability, line for line', () => {
  const page = repoFile('docs/commands/approve.md');
  // The lines about items it supersedes, removes or revises come first (item-states).
  const example = /```text\n((?:(?:Supersedes|Removes|Revises) [\s\S]*?\n\n)?handover \(changes the canonical intent\)\n[\s\S]*?)```/.exec(page)?.[1];
  const capability = 'ivk/intents/handover/intent.md';
  const root = project({
    [capability]:
      '# handover\n\n## Intent\n\nThe outgoing shift leaves a note.\n\n## Domain Context\n\nA shift is eight hours.\n\n' +
      '## Outcomes\n\n### Outcome: The next shift knows what is left\nThe note lists every open task. Someone coming on shift can read it without asking\nanyone. It is kept for a week.\n\n' +
      '### Outcome: The note is short\nIt fits on one screen.\n\n' +
      '## Constraints\n\n### Constraint: The note is plain text\nIt can be read on any terminal.\n\n### Constraint: One note a day\nA second note replaces the first.\n',
    'ivk/changes/shift-notes/change.yaml': `${YAML.replace('id: c', 'id: shift-notes')}items:\n  remove: [handover#C2]\n`,
    'ivk/changes/shift-notes/intents/handover/delta.md':
      '# Delta: handover\n\n## MODIFIED Outcomes\n\n### Outcome: The next shift knows what is left\nThe note lists every open task. Someone coming on shift can read it without asking\nanyone. It is kept for a month.\n\n' +
      '## ADDED Constraints\n\n### Constraint: Read only\nNobody edits a note after the shift ended.\n\n' +
      '## REMOVED Constraints\n\n### Constraint: One note a day\nTwo shifts may end on the same day.\n',
  });
  expect(example?.trimEnd()).toBe(intentSummary(loadChange(root, 'shift-notes'), 80).join('\n').trimEnd());
});
