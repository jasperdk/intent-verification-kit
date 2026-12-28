// intent-elicitation (#565): capability guidance and Socratic probing in `ivk new` and the elicit guide.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runInstructions } from '../src/commands/instructions.js';
import { runNewGuided } from '../src/commands/new.js';
import * as guide from '../src/guide.js';
import { INTENT_WORD_LIMIT } from '../src/intent/intent-file.js';
import { renderReadme } from '../src/readme/render.js';
import { deltaTemplate, intentTemplate } from '../src/templates.js';
import { REPO } from './helpers/build.js';
import { cli, fakeTerminal, words } from './helpers/cli.js';
import { INTENT_OK, project, snapshot } from './helpers/project.js';
import { context, flat, inContext } from './contexts/fixture.js';

const NOW = new Date('2026-12-16T12:00:00Z');
const changePath = (root: string, id: string, rel = '') => join(root, 'ivk', 'changes', id, rel);
const intentOf = (root: string, id: string, capability: string) => readFileSync(changePath(root, id, `intents/${capability}/intent.md`), 'utf8');

/** The probe texts the dialogue asks, read from the module so the tests follow the wording. */
const PROBE = () => (guide as unknown as { PROBE: { afterMerge: string; counterCase: string; refuse: string } }).PROBE;
const vagueProbe = (word: string) => (guide as unknown as { vagueProbe: (w: string) => string }).vagueProbe(word);
const count = (text: string, part: string) => text.split(part).length - 1;
const elicit = () => words(runInstructions({ cwd: project(), artefact: 'elicit' }).stdout);

describe('capability guidance', () => {
  test('intent-elicitation: capabilities are listed with their README line', async () => {
    const intent = (sentence: string) => INTENT_OK.replace('why', `${sentence} More words follow.`);
    const root = project({
      ...context('billing'),
      ...inContext('billing', 'invoices', 'standard', intent('Invoices are sent each month.')),
      ...flat('reports', 'standard', intent('Managers get a report.')),
    });
    const terminal = fakeTerminal(['invoices', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    const out = terminal.output();
    const lines = renderReadme(root)
      .split('\n')
      .map((line) => /^- \[(.+?)\]\(.*?\)(?:: (.*))?$/.exec(line))
      .filter((m): m is RegExpExecArray => m !== null);
    expect(lines.map((m) => m[1]).sort()).toEqual(['invoices', 'reports']);
    for (const m of lines) expect(out).toContain(`${m[1]}: ${m[2]}`);
    expect(out.indexOf('billing')).toBeLessThan(out.indexOf('invoices: '));
    expect(out.indexOf('invoices: ')).toBeLessThan(out.indexOf('reports: '));
    expect(readFileSync(changePath(root, 'x', 'intents/invoices/delta.md'), 'utf8')).toBe(deltaTemplate('invoices'));
  });

  test('intent-elicitation: existing and new capabilities are chosen', async () => {
    const root = project(flat('reports'));
    const terminal = fakeTerminal(['reports', 'yes', '', '', '', '', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'monthly', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    expect(terminal.output()).toContain('"monthly"');
    expect(readFileSync(changePath(root, 'monthly', 'intents/reports/delta.md'), 'utf8')).toBe(deltaTemplate('reports'));
    expect(intentOf(root, 'monthly', 'monthly')).toBe(intentTemplate('monthly'));
  });

  test('intent-elicitation: no capability is named in the output', () => {
    const root = project();
    const r = cli(root, ['new', 'x']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('ivk/changes/x/change.yaml');
    expect(r.stdout).toContain('names no capability');
    expect(r.stdout).toContain('change-empty');
    expect(r.stdout).toContain('--capability');
    expect(Object.keys(snapshot(changePath(root, 'x')))).toEqual(['change.yaml']);
  }, 30_000);

  test('intent-elicitation: choosing none is named in the output', async () => {
    const root = project(flat('reports'));
    const terminal = fakeTerminal(['', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('names no capability');
    expect(r.stdout).toContain('change-empty');
    expect(Object.keys(snapshot(changePath(root, 'x')))).toEqual(['change.yaml']);
  });

  test('intent-elicitation: elicit proposes capabilities with reasons', () => {
    const out = elicit();
    expect(out).toContain('ivk/README.md');
    expect(out).toMatch(/propose the capabilities the request touches/i);
    expect(out).toMatch(/words of the request that make it relevant/i);
    expect(out).toMatch(/only with the capabilities the user confirms/i);
    expect(out).toMatch(/name for a new one/i);
  });
});

describe('probing', () => {
  test('intent-elicitation: a vague word is probed', async () => {
    const root = project();
    const terminal = fakeTerminal(['', '', 'Quick page', 'the page loads fast', '', '', 'Under one second at the 95th percentile.', '', '', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    expect(terminal.output()).toContain(vagueProbe('fast'));
    expect(intentOf(root, 'x', 'reports')).toContain('the page loads fast\n\nUnder one second at the 95th percentile.');
  });

  test('intent-elicitation: an after-merge outcome is challenged', async () => {
    const root = project();
    const terminal = fakeTerminal(['', '', 'Less support', 'fewer support tickets', '', '', 'The help page answers the top question.', '', '', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    expect(terminal.output()).toContain(PROBE().afterMerge);
    expect(intentOf(root, 'x', 'reports')).toContain('fewer support tickets\n\nThe help page answers the top question.');

    // Only an outcome whose answers name nothing but such a result is challenged: a checkable result beside it is enough.
    for (const said of [
      ['The help page shows the answer to the top question. Fewer tickets follow.', '', ''],
      ['fewer support tickets', '', 'The help page shows the answer to the top question.', ''],
    ]) {
      const mixed = project();
      const asked = fakeTerminal(['', '', 'Less support', ...said, '', '', '', '']);
      const m = await runNewGuided({ cwd: mixed, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal: asked });
      expect(m.exitCode, m.stderr).toBe(0);
      expect(asked.output(), said.join(' / ')).not.toContain(PROBE().afterMerge);
    }
  });

  test('intent-elicitation: probing continues until nothing is added', async () => {
    const root = project();
    const terminal = fakeTerminal(['', '', 'Quick page', 'the page loads fast', '', '', 'it feels quick', '', '', '', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    const out = terminal.output();
    expect(out.indexOf(vagueProbe('fast'))).toBeGreaterThan(-1);
    expect(out.indexOf(vagueProbe('quick'))).toBeGreaterThan(out.indexOf(vagueProbe('fast')));
    // The empty answer to the second probe moves on to the next outcome.
    expect(out.indexOf('What is the next outcome', out.indexOf(vagueProbe('quick')))).toBeGreaterThan(-1);
    expect(intentOf(root, 'x', 'reports')).toContain('the page loads fast\n\nit feels quick');
  });

  test('intent-elicitation: no probe offers an answer', () => {
    const texts = [PROBE().afterMerge, PROBE().counterCase, PROBE().refuse, vagueProbe('fast')];
    for (const text of texts) {
      expect(text, text).toMatch(/\?$/);
      expect(text, text).not.toMatch(/for example|e\.g\.|such as|default|\[|\bor just\b|\blike "/i);
    }
  });

  test('intent-elicitation: elicit probes contradictions and assumptions', () => {
    const out = elicit();
    for (const text of [PROBE().afterMerge, PROBE().counterCase, PROBE().refuse, vagueProbe('<word>')]) expect(out).toContain(text);
    expect(out).toMatch(/cannot both hold/);
    expect(out).toMatch(/assumption/);
    expect(out).toMatch(/counter-case/);
    expect(out).toMatch(/would refuse/);
    expect(out).toMatch(/nothing more/);
  });

  test('intent-elicitation: depth by risk', async () => {
    const start = ['Managers need reports fast.', '', '', '', 'Within one day.', '', ''];
    const outcome = ['Sent', 'The report is sent.', '', 'A manager receives it.', ''];
    const constraint = ['Private', 'No names.', '', 'A name in it.', ''];
    const scope = ['Charts.', '', ''];
    const inputs = {
      low: [...start, ...outcome, '', ...constraint, '', ...scope, ''],
      standard: [...start, ...outcome, 'Never on a holiday.', '', '', ...constraint, '', ...scope, 'Sending to customers.', '', ''],
      high: [
        ...start,
        ...outcome, 'Never on a holiday.', '', 'Sending to customers.', '', '',
        ...constraint, 'Never in a test.', '', 'Logging names.', '', '',
        // At high the dialogue asks what the change promises to protect (security-promise-lists); an empty answer declines it.
        '',
        ...scope, '',
      ],
    } as const;
    const expected = { low: 0, standard: 1, high: 2 };
    for (const risk of ['low', 'standard', 'high'] as const) {
      const root = project();
      const terminal = fakeTerminal([...inputs[risk]]);
      const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk, now: NOW, terminal });
      expect(r.exitCode, `${risk}: ${r.stderr}`).toBe(0);
      const out = terminal.output();
      expect(out, risk).toContain(vagueProbe('fast'));
      expect(count(out, PROBE().counterCase), risk).toBe(expected[risk]);
      expect(count(out, PROBE().refuse), risk).toBe(expected[risk]);
      expect(intentOf(root, 'x', 'reports')).toContain('Within one day.');
    }

    // At standard the refusal is asked once per change, also when Out of Scope is left empty.
    const root = project();
    const terminal = fakeTerminal(['', '', '', '', '', 'Sending to customers.', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'standard', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    expect(count(terminal.output(), PROBE().refuse)).toBe(1);
    expect(intentOf(root, 'x', 'reports')).toMatch(/## Out of Scope\n\nSending to customers\.\n/);
  });
});

describe('cutting it short and the length', () => {
  test('intent-elicitation: /done writes what was answered', async () => {
    const root = project();
    const terminal = fakeTerminal(['Reports take a day by hand.', '', '/done', 'never read']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    const text = intentOf(root, 'x', 'reports');
    const template = intentTemplate('reports');
    expect(text).toContain('## Intent\n\nReports take a day by hand.\n');
    expect(text.slice(text.indexOf('## Domain Context'))).toBe(template.slice(template.indexOf('## Domain Context')));
    const second = guide.GUIDE[1];
    expect(second.element).toBe('Domain Context');
    expect(terminal.output()).not.toContain(second.kind === 'text' ? second.question : second.element);
    expect(text).not.toContain('never read');
  });

  test('intent-elicitation: a plain done is an answer', async () => {
    const root = project();
    const terminal = fakeTerminal(['', '', '', '', 'done', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    expect(intentOf(root, 'x', 'reports')).toMatch(/## Out of Scope\n\ndone\n/);
    const ethical = guide.GUIDE.find((step) => step.element === 'Ethical Considerations')!;
    expect(terminal.output()).toContain(ethical.kind === 'text' ? ethical.question : '(no question)');
  });

  test('intent-elicitation: the word limit is named', async () => {
    const root = project();
    const long = Array.from({ length: INTENT_WORD_LIMIT + 50 }, (_, i) => `w${i}`).join(' ');
    const terminal = fakeTerminal([long, '', '', '', '', '', '', '', '']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'low', now: NOW, terminal });
    expect(r.exitCode, r.stderr).toBe(0);
    const out = words(terminal.output());
    expect(out).toContain(`${INTENT_WORD_LIMIT} words`);
    expect(out).toMatch(/longest: Intent/i);
    expect(intentOf(root, 'x', 'reports')).toContain(`## Intent\n\n${long}\n`);
  });

  test("intent-elicitation: elicit shortens only with the person's words", () => {
    const out = elicit();
    expect(out).toContain(`past ${INTENT_WORD_LIMIT} words`);
    expect(out).toMatch(/repeat each other/);
    expect(out).toMatch(/shorter one of their own/);
    expect(out).toMatch(/no wording the user did not give/);
  });
});

test('intent-elicitation: the new page describes capabilities and probes', () => {
  const page = words(readFileSync(join(REPO, 'docs', 'commands', 'new.md'), 'utf8'));
  for (const part of ['choose the capabilities', 'probe', 'risk', '`/done`', '`--no-guide`', 'Ctrl+C', 'empty answer', 'instructions elicit']) {
    expect(page, part).toContain(part);
  }
});
