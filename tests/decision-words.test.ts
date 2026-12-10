import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGate } from '../src/commands/gate.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runStatus } from '../src/commands/status.js';
import { cli } from './helpers/cli.js';
import { docPages } from './helpers/docs.js';
import { changeFiles, flow2Files, INTENT_OK, project, SPEC_UNCHECKED } from './helpers/project.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';
import { runVerify } from '../src/commands/verify.js';
import { approveAs, approveIntentAs, fakeTerminal } from './helpers/cli.js';
import { DECISIONS, loadChange } from '../src/change/load.js';
import { runFidelity } from '../src/commands/fidelity.js';
import { runReview } from '../src/commands/review.js';
import { withoutHint } from './helpers/hints.js';

const REPO = join(import.meta.dirname, '..');
const doc = (path: string) => readFileSync(join(REPO, path), 'utf8');
const DOCS = ['README.md', ...docPages(), 'CLAUDE.md', 'examples/handover/README.md'];
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A verified high change with an unchecked row: the next step is the owner's acceptance. */
function waiting() {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(root, 'c1', 'test:owner');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  return root;
}

/** The one-line help of each command, as `--help` lists it. */
function commandHelp(): Map<string, string> {
  const out = cli(project({}), ['--help']).stdout;
  const lines = out.slice(out.indexOf('Commands:')).split('\n').slice(1);
  const help = new Map<string, string>();
  let last = '';
  for (const line of lines) {
    const m = /^ {2}(\w+)(?: \S+)*? {2,}(.*)$/.exec(line);
    if (m) {
      last = m[1];
      help.set(last, m[2]);
    } else if (last && line.trim()) {
      help.set(last, `${help.get(last)} ${line.trim()}`);
    }
  }
  return help;
}

test('the command list names approve, accept and verdict, and each line says when and what', () => {
  const help = commandHelp();
  expect(help.has('review')).toBe(false);
  expect(help.get('approve')).toMatch(/intent, before any work is built/);
  expect(help.get('accept')).toMatch(/verified result .*before it is archived/);
  expect(help.get('verdict')).toMatch(/archived result in use/);
}, 30_000);

test('status and gate use the word accept for the second decision', () => {
  const root = waiting();
  const human = runStatus({ cwd: root, change: 'c1' }).stdout;
  expect(human).toContain('  accept: closed (no acceptance)');
  expect(human).toContain('Accept: asked: 1 row(s) not shown by any check');
  expect(human).toContain('Next (owner): openintend accept c1');
  expect(human).not.toMatch(/review/i);
  const json = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
  expect(Object.keys(json.gates)).toEqual(['intent', 'accept', 'archive']);
  const gate = runGate({ cwd: root, change: 'c1', step: 'accept' });
  expect({ ...gate, stdout: withoutHint(gate.stdout) }).toMatchObject({ exitCode: 1, stdout: 'c1 accept: closed (no acceptance)' });
  const old = runGate({ cwd: root, change: 'c1', step: 'review' });
  expect(old.exitCode).toBe(2);
  expect(withoutHint(old.stderr)).toBe('"review" is now "accept": use intent, accept or archive');
});

test('the instructions name accept and never the old command', () => {
  for (const artefact of ['spec', 'fidelity', 'loop', 'design', 'intent']) {
    const text = runInstructions({ cwd: project({}), artefact }).stdout;
    expect(text, artefact).not.toMatch(/openintend review|a review is asked|reviews and verdicts/);
  }
  expect(runInstructions({ cwd: project({}), artefact: 'fidelity' }).stdout).toContain('"openintend accept <id>"');
  expect(runInstructions({ cwd: project({}), artefact: 'loop' }).stdout).toContain('Approvals, acceptances and verdicts');
});

test('the documents use accept for the second decision; the old command appears only as the old name', () => {
  for (const path of DOCS) {
    const text = doc(path);
    for (const line of text.split('\n').filter((l) => l.includes('openintend review'))) {
      expect(line, `${path}: ${line}`).toMatch(/accept/i);
    }
    expect(text, path).not.toMatch(/`review` gate|review gate|review decision|decided `correct`|decided `reopen`/i);
  }
  const readme = doc('README.md');
  expect(doc('docs/commands/accept.md')).toContain('# `openintend accept <change>`');
  expect(readme).toMatch(/\*\*approve\*\* the intent,\s+before any work is built; \*\*accept\*\* the verified result, before it is archived/);
  expect(readme).toMatch(/\*\*verdict\*\* on the archived result once it is in use/);
  expect(doc('CLAUDE.md')).toContain('`openintend accept`');
});

test('the README gives every answer with what it leads to', () => {
  const readme = doc('docs/commands/accept.md');
  for (const row of [
    /\| `accept` \| The result is right\..*\| The `accept` gate opens; next is `archive` \|/,
    /\| `accept-with-gaps` \| .*\| The `accept` gate opens; next is `archive` \|/,
    /\| `fix` \| .*\| Fix it, run `verify`, then `accept` again \|/,
    /\| `revise-intent` \| .*\| The `intent` gate closes \(`superseded by revise-intent`\); revise the intent and approve it again \|/,
  ]) {
    expect(readme).toMatch(row);
  }
});

test('the guard table names accept', () => {
  expect(doc('evals/GUARDS.md')).toContain('| G2 | `approve`, `accept`, `verdict` without a terminal |');
});

test('runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(doc('package.json')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});

test('makeVerified still reaches the archive at high risk with the new answer', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(root, 'c1');
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('  accept: open (accept-with-gaps by test:reviewer');
});

test('the earlier workflow keeps its words: fidelity --review answers accept, accept-deviation, correct or reopen', async () => {
  expect(DECISIONS).toEqual(['accept', 'accept-deviation', 'correct', 'reopen']);
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  const file = join(root, 'openintend/changes/c1/fidelity.md');
  // One row is a recorded finding, so all four answers are offered (lighter-owner-steps: a numbered list, no scores).
  writeFileSync(
    file,
    readFileSync(file, 'utf8')
      .replace('Implementation:', 'Implementation: commit 1')
      .replace('| not addressed |  |', '| partial | see Findings |')
      .replaceAll('| not addressed |  |', '| met | test |') + '\n## Findings for later changes\n\n- A finding.\n',
  );
  // Name, then 3 (correct), then reasons: 1 the row, 2 "Write my own".
  const terminal = fakeTerminal(['Ada', '3', '2', 'missing test']);
  const r = await runFidelity({ cwd: root, change: 'c1', review: true, terminal, defaultName: () => null });
  expect(r.exitCode).toBe(0);
  expect(terminal.output()).toMatch(/1\. accept: [^\n]*\n {2}2\. accept-deviation: [^\n]*\n {2}3\. correct: [^\n]*\n {2}4\. reopen: /);
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({ decision: 'correct', reason: 'missing test' });
  expect(withoutHint(runReview({ cwd: root, change: 'c1' }).stderr)).toBe('"c1" is not an intent-driven change: use "openintend fidelity c1 --review"');
}, 30_000);
