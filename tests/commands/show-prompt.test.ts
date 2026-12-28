// Tests of `ivk show <change> --prompt approve|accept|verdict` (owner-prompts-json): what an
// owner is shown and offered before a decision, read without a terminal, and the same as
// what `approve`, `accept` and `verdict` print and offer at one.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020Module from 'ajv/dist/2020.js';
import { expect, test, vi } from 'vitest';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runAccept } from '../../src/commands/accept.js';
import { runApprove } from '../../src/commands/approve.js';
import { runShow } from '../../src/commands/show.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { runVerify } from '../../src/commands/verify.js';
import { checkCommand } from '../../src/hooks/rules.js';
import { approveIntentAs, cli, fakeTerminal, words } from '../helpers/cli.js';
import { REPO } from '../helpers/docs.js';
import { flow2Files, INTENT_OK, project, snapshot, SPEC_OK, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

// These tests start processes (git, the CLI): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 60_000 });

type Step = 'approve' | 'accept' | 'verdict';
interface Answer {
  value: string;
  label: string;
  leads_to: string;
  reasons: { offered: string[]; own: true } | null;
}
interface Prompt {
  prompt: Step;
  change: string;
  lines: string[];
  name: boolean;
  answers: Answer[];
  [key: string]: unknown;
}

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const ASSUMED = '## Assumptions\n### Assumption: Z\nThe note is read by one person.\n';
const SPEC = `${SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by hand)')}${ASSUMED}`;

/** A high change whose intent waits for approval. */
const toApprove = () => project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: null }));

/** A verified high change: constraint A is unchecked, and the spec assumes Z. */
function toAccept() {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC }));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  return root;
}

const ARCHIVE = {
  v: 3, type: 'archive', id: 'a', date: '2026-12-01', risk: 'standard', implementer: 'agent:claude',
  performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
  outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 1, verify_runs: 3, failed_runs: 2, review: null, corrects: [],
};
const EARLIER = { v: 3, type: 'verdict', id: 'a', date: '2026-12-05', verdict: 'partly', note: 'the note came late' };

/** An archived change `a` with outcome O, and an earlier verdict on it. */
const toJudge = () =>
  project({
    'ivk/ledger.jsonl': `${JSON.stringify(ARCHIVE)}\n${JSON.stringify(EARLIER)}\n`,
    'ivk/changes/archive/2026-12-01-a/intents/cap/intent.md': INTENT_OK,
  });

const CHANGE: Record<Step, string> = { approve: 'c1', accept: 'c1', verdict: 'a' };
const FIXTURE: Record<Step, () => string> = { approve: toApprove, accept: toAccept, verdict: toJudge };

function read(root: string, step: Step, change = CHANGE[step]): Prompt {
  const r = runShow({ cwd: root, name: change, prompt: step, json: true });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout) as Prompt;
}

/** Every string a prompt holds, but its lines and answers, and the words that only name a state. */
function facts(value: unknown, key = ''): string[] {
  if (['prompt', 'lines', 'answers', 'name', 'state', 'mark', 'kind'].includes(key)) return [];
  if (typeof value === 'string') return [value];
  if (typeof value === 'number') return [String(value)];
  if (Array.isArray(value)) return value.flatMap((v) => facts(v, key));
  if (value !== null && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => facts(v, k));
  return [];
}

// An owner prompt is printed on request

test('the approval prompt as JSON', () => {
  const root = toApprove();
  const p = read(root, 'approve');
  expect(p).toMatchObject({ prompt: 'approve', change: 'c1', risk: 'high', name: true });
  expect(p.digest).toBe(changeHashes(loadChange(root, 'c1')).approval);
  expect(p.capabilities).toEqual([
    {
      capability: 'cap',
      state: 'new',
      items: [
        { kind: 'outcome', name: 'O', mark: 'new', text: 'Something is true.' },
        { kind: 'constraint', name: 'A', mark: 'new', text: 'x' },
      ],
    },
  ]);
  expect(p.lines[0]).toBe('Approving the intent of "c1" (risk high).');
  expect(p.lines).toContain(`Digest: ${p.digest as string}`);
  expect(p.answers.map((a) => [a.value, a.label, a.reasons])).toEqual([
    ['approve', 'Approve', null],
    ['no', 'Do not approve', null],
  ]);
  expect(p.answers[0].leads_to).toBe('the agent may derive the spec and build it');
  expect(p.answers[1].leads_to).toBe('nothing is recorded');
});

test('the approval prompt of a change to an existing capability', () => {
  const root = project({
    'ivk/intents/cap/intent.md': `${HIGH_INTENT}`,
    ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: null }),
  });
  write(root, {
    'ivk/changes/c1/intents/cap/intent.md': HIGH_INTENT.replace('Something is true.', 'Something else is true.').replace(
      '## Constraints',
      '### Outcome: N\nA new thing holds.\n## Constraints',
    ),
  });
  const p = read(root, 'approve');
  const cap = (p.capabilities as Array<{ capability: string; state: string; items: unknown[] }>)[0];
  expect(cap.state).toBe('changes');
  expect(cap.items).toContainEqual({ kind: 'outcome', name: 'N', mark: 'new', text: 'A new thing holds.' });
  expect(cap.items).toContainEqual({ kind: 'outcome', name: 'O', mark: 'changed', text: null });
  const text = words(p.lines.join('\n'));
  expect(text).toContain('Something is true.');
  expect(text).toContain('Something else is true.');
});

test('the acceptance prompt as JSON', () => {
  const root = toAccept();
  const p = read(root, 'accept');
  expect(p).toMatchObject({
    prompt: 'accept',
    change: 'c1',
    name: true,
    run: { n: 1, passed: 1, checks: 1 },
    files: { state: 'verified' },
    unchecked: [{ capability: 'cap', kind: 'constraint', item: 'A', reason: 'read by hand' }],
    assumptions: [{ capability: 'cap', name: 'Z', statement: 'The note is read by one person.' }],
    failures: null,
  });
  expect(p.counts).toMatchObject({ unchecked: 1, assumptions: 1 });
  expect(p.answers.map((a) => a.value)).toEqual(['accept-with-gaps', 'fix', 'revise-intent']);
  expect(p.answers[0].reasons).toEqual({ offered: ['Accepted without a check: constraint "A" (read by hand)'], own: true });
  expect(p.answers[1].reasons?.offered).toEqual([
    'Needs a check: constraint "A"',
    'Wrong assumption: "Z"',
    'Not met although its checks pass: outcome "O"',
  ]);
  expect(p.answers[2].reasons?.offered).toEqual(['Wrong or incomplete: outcome "O"', 'Wrong or incomplete: constraint "A"']);
  for (const a of p.answers) expect(a.leads_to).not.toBe('');
});

test('the acceptance prompt after the files changed', () => {
  const root = toAccept();
  write(root, { 'src/note.ts': 'export const note = 1;\n' });
  const p = read(root, 'accept');
  expect(p.files).toMatchObject({ state: 'changed' });
  expect((p.files as { line: string }).line).toContain('changed since verify run 1');
});

test('the verdict prompt as JSON', () => {
  const root = toJudge();
  const p = read(root, 'verdict');
  expect(p).toMatchObject({
    prompt: 'verdict',
    change: 'a',
    name: false,
    archived: { date: '2026-12-01', risk: 'standard', implementer: 'agent:claude' },
    verdict: { current: 'partly', note: 'the note came late' },
    outcomes: [{ name: 'O', statement: 'Something is true.' }],
    folder: 'ivk/changes/archive/2026-12-01-a',
  });
  expect(p.answers.map((a) => [a.value, a.reasons])).toEqual([
    ['met', null],
    ['partly', { offered: ['Fell short: "O"'], own: true }],
    ['missed', { offered: ['Fell short: "O"'], own: true }],
  ]);
});

test('without --json the prompt is text', () => {
  const root = toApprove();
  const p = read(root, 'approve');
  const r = runShow({ cwd: root, name: 'c1', prompt: 'approve' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe(
    [...p.lines, 'Your name is asked.', ...p.answers.map((a, i) => `  ${i + 1}. ${a.label}: ${a.leads_to}`)].join('\n'),
  );
  const accept = runShow({ cwd: toAccept(), name: 'c1', prompt: 'accept' }).stdout;
  expect(accept).toContain('  1. accept-with-gaps: ');
  expect(accept).toContain('     Reasons:\n       1. Accepted without a check: constraint "A" (read by hand)\n       2. Write my own');
});

test('a change the step would refuse', () => {
  const yaml = 'ivk/changes/c1/change.yaml';
  const empty = project({ [yaml]: flow2Files('c1', { risk: 'high' })[yaml] });
  const running = toApprove();
  approveIntentAs(running, 'c1');
  const unverified = toApprove();
  approveIntentAs(unverified, 'c1');
  const cases: Array<[string, Step, string, string]> = [
    [empty, 'approve', 'c1', 'changes nothing'],
    [running, 'approve', 'c1', 'nothing to approve'],
    [unverified, 'accept', 'c1', 'ivk verify c1'],
    [toJudge(), 'verdict', 'b', '"b" is not an archived change'],
  ];
  for (const [root, step, change, reason] of cases) {
    const r = runShow({ cwd: root, name: change, prompt: step, json: true });
    expect(r.exitCode, `${step} ${reason}`).toBe(1);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain(reason);
    const viaCli = cli(root, ['show', change, '--prompt', step, '--json']);
    expect(viaCli.exitCode).toBe(1);
    const { error } = JSON.parse(viaCli.stdout) as { error: { exitCode: number; message: string } };
    expect(error.exitCode).toBe(1);
    expect(error.message).toContain(reason);
  }
});

test('it needs no terminal and asks nothing', () => {
  for (const step of ['approve', 'accept', 'verdict'] as const) {
    const root = FIXTURE[step]();
    const before = snapshot(root);
    const r = cli(root, ['show', CHANGE[step], '--prompt', step, '--json'], '1\n1\n1\n');
    expect(r.exitCode, step).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual(read(root, step));
    expect(snapshot(root)).toEqual(before);
  }
});

test('a step that is not one', () => {
  const root = toApprove();
  expect(cli(root, ['show', 'c1', '--prompt', 'review']).exitCode).toBe(2);
  expect(runShow({ cwd: root, name: 'c1', prompt: 'review' }).exitCode).toBe(2);
  expect(runShow({ cwd: root, name: 'nope', prompt: 'approve' }).exitCode).toBe(2);
  expect(runShow({ cwd: root, name: 'nope', prompt: 'accept' }).exitCode).toBe(2);
});

// The terminal and the JSON come from one source

/** What the terminal prints from the choice to the reasons, for an answer picked from `answers`. */
function choiceText(answers: Answer[]): string {
  return `${answers.map((a, i) => `  ${i + 1}. ${a.label}: ${a.leads_to}\n`).join('')}Choice (1-${answers.length}): `;
}
function reasonText(answer: Answer): string {
  if (answer.reasons === null) return '';
  const { offered } = answer.reasons;
  if (offered.length === 0) return 'Your reason: ';
  return `${['Reasons:', ...offered.map((r, i) => `  ${i + 1}. ${r}`), `  ${offered.length + 1}. Write my own`].join('\n')}\nReason (numbers, separated by commas): `;
}

test('the terminal shows and offers what the JSON holds', async () => {
  for (const step of ['approve', 'accept', 'verdict'] as const) {
    const answers = read(FIXTURE[step](), step).answers;
    for (const [i, answer] of answers.entries()) {
      // A fresh project for each answer, read before it is answered; the input ends at the
      // reason, so a reason is offered and nothing more asked.
      const root = FIXTURE[step]();
      const p = read(root, step);
      expect(p.answers[i]).toEqual(answer);
      const terminal = fakeTerminal([...(p.name ? ['Ada'] : []), String(i + 1)]);
      if (step === 'approve') await runApprove({ cwd: root, change: 'c1', terminal, defaultName: () => null });
      else if (step === 'accept') await runAccept({ cwd: root, change: 'c1', terminal, defaultName: () => null });
      else await runVerdict({ cwd: root, change: 'a', terminal });
      let shown = terminal.output();
      // The line on how an approval is published is the computer's, not the change's.
      if (step === 'approve') shown = shown.replace('After you approve, the decision counts in this project folder.\n', '');
      expect(shown, `${step} ${answer.value}`).toBe(
        `${p.lines.join('\n')}\n${p.name ? 'Your name: ' : ''}${choiceText(p.answers)}${reasonText(answer)}`,
      );
    }
  }
});

test('the JSON holds nothing the terminal does not show', () => {
  const changed = project({ 'ivk/intents/cap/intent.md': HIGH_INTENT, ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT.replace('x\n', 'y\n'), spec: null }) });
  const prompts = [read(toApprove(), 'approve'), read(changed, 'approve'), read(toAccept(), 'accept'), read(toJudge(), 'verdict')];
  for (const p of prompts) {
    const text = words(p.lines.join('\n'));
    for (const fact of facts(p)) expect(text, `${p.prompt}: ${fact}`).toContain(words(fact));
  }
});

// The prompt shapes have schemas and a page

const SCHEMAS: Record<Step, string> = {
  approve: 'schemas/json/show-prompt-approve.schema.json',
  accept: 'schemas/json/show-prompt-accept.schema.json',
  verdict: 'schemas/json/show-prompt-verdict.schema.json',
};
const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;

test('each prompt matches its schema', () => {
  const validators = Object.fromEntries(
    Object.entries(SCHEMAS).map(([step, file]) => {
      expect(existsSync(join(REPO, file)), file).toBe(true);
      const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
      return [step, ajv.compile(JSON.parse(readFileSync(join(REPO, file), 'utf8')))];
    }),
  ) as Record<Step, (value: unknown) => boolean>;
  const prompts: Prompt[] = [read(toApprove(), 'approve'), read(toAccept(), 'accept'), read(toJudge(), 'verdict')];
  for (const p of prompts) {
    for (const step of ['approve', 'accept', 'verdict'] as const) expect(validators[step](p), `${p.prompt} against ${step}`).toBe(step === p.prompt);
  }
  const refused = cli(toJudge(), ['show', 'b', '--prompt', 'verdict', '--json']);
  for (const step of ['approve', 'accept', 'verdict'] as const) expect(validators[step](JSON.parse(refused.stdout))).toBe(true);
});

const PAGES = ['docs/commands/show.md', 'docs/library.md'];
const page = (path: string) => words(readFileSync(join(REPO, path), 'utf8'));

test('the pages name the schemas', () => {
  for (const path of PAGES) for (const file of Object.values(SCHEMAS)) expect(page(path), `${path}: ${file}`).toContain(file);
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { files: string[] };
  expect(pkg.files).toContain('schemas');
});

// Reading a prompt records nothing

test('reading a prompt writes nothing', () => {
  const git = (root: string, ...args: string[]) => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout;
  for (const step of ['approve', 'accept', 'verdict'] as const) {
    const root = FIXTURE[step]();
    git(root, 'init', '-q', '-b', 'main');
    git(root, 'add', '-A');
    git(root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'base');
    const state = () => ({
      files: Object.fromEntries(Object.entries(snapshot(root)).filter(([path]) => !path.startsWith('.git/'))),
      status: git(root, 'status', '--porcelain'),
      refs: git(root, 'for-each-ref'),
      head: git(root, 'rev-parse', 'HEAD'),
    });
    const before = state();
    for (const json of [[], ['--json']]) expect(cli(root, ['show', CHANGE[step], '--prompt', step, ...json]).exitCode).toBe(0);
    expect(state()).toEqual(before);
  }
});

test('the owner steps still need a terminal', () => {
  for (const step of ['approve', 'accept', 'verdict'] as const) {
    const root = FIXTURE[step]();
    const before = snapshot(root);
    expect(cli(root, [step, CHANGE[step]], 'Ada\n1\n1\n').exitCode, step).toBe(2);
    expect(snapshot(root)).toEqual(before);
  }
});

test('the hook lets an agent read a prompt', () => {
  for (const step of ['approve', 'accept', 'verdict'] as const) {
    expect(checkCommand(`ivk show c1 --prompt ${step} --json`), step).toBeNull();
    expect(checkCommand(`npx ivk show c1 --prompt ${step}`), step).toBeNull();
    expect(checkCommand(`ivk ${step} c1`), step).not.toBeNull();
  }
});

test('the pages warn a tool that shows less', () => {
  for (const path of PAGES) {
    const text = page(path);
    expect(text, path).toContain('shows a person less than this output, or other words, lets them decide on what they did not see');
    expect(text, path).toContain('gives a tool that answers for a person nothing to answer with');
  }
});
