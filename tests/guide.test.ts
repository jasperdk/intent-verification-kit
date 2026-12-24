import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { describe, expect, test } from 'vitest';
import {
  askIntent,
  GUIDE,
  guidedIntent,
  type IntentAnswers,
  interruptOnSigint,
  shouldGuide,
  stillEmpty,
} from '../src/guide.js';
import { INTENT_SCHEMA, parseIntentFile } from '../src/intent/intent-file.js';
import { section } from '../src/intent/sections.js';
import { createTerminal } from '../src/prompt.js';
import { BUILT_IN_SECTIONS } from '../src/risk-policy.js';
import { intentTemplate } from '../src/templates.js';
import { fakeTerminal } from './helpers/cli.js';

/** One empty answer per element, so no outcome or constraint is named, and one for what the person would refuse, asked at standard risk under Out of Scope (intent-elicitation). */
const ALL_EMPTY = ['', '', '', '', '', '', ''];

const body = (text: string, name: string) => section(parseIntentFile(text).doc, name)?.body.trim();

describe('The dialogue follows the template', () => {
  test("asks every element in the template's order", () => {
    const names = INTENT_SCHEMA.sections.map((s) => s.name);
    expect(GUIDE.map((step) => step.element)).toEqual(names);
    const headings = (template: string) =>
      template
        .split('\n')
        .filter((line) => line.startsWith('## '))
        .map((line) => line.slice(3));
    // The template of every class holds the six elements; at high it also holds the two lists of a security promise (security-promise-lists).
    expect(headings(intentTemplate('x'))).toEqual([...BUILT_IN_SECTIONS]);
    expect(headings(intentTemplate('x', [], true))).toEqual(names);
  });

  test('each question names the element and says when it is required', async () => {
    const terminal = fakeTerminal(ALL_EMPTY);
    expect(await askIntent(terminal, 'standard')).not.toBeNull();
    const out = terminal.output();
    expect(out).toContain('Intent (required at risk standard)');
    expect(out).toContain('Domain Context (required at risk standard)');
    expect(out).toContain('Outcomes (required at risk standard)');
    expect(out).toContain('Out of Scope');
    expect(out).not.toContain('Out of Scope (required');
    for (const step of GUIDE) {
      // The lists of a security promise are asked at high only (security-promise-lists).
      if (step.kind === 'list') expect(out).not.toContain(step.first);
      else expect(out).toContain(step.kind === 'items' ? step.name : step.question);
    }
  });

  test('follow-ups ask how an outcome is met, what must never happen and who is affected', () => {
    const step = (element: string) => GUIDE.find((s) => s.element === element)!;
    const followUps = (element: string) => {
      const found = step(element);
      return found.kind === 'list' ? [] : found.followUps;
    };
    expect(followUps('Outcomes')).toContain('How would we know this is met?');
    expect(followUps('Constraints').some((q) => /must never happen\?/.test(q))).toBe(true);
    const ethical = step('Ethical Considerations');
    expect([ethical.kind === 'text' ? ethical.question : '', ...followUps('Ethical Considerations')]).toContain('Who is affected?');
  });

  test('no question offers a default answer', () => {
    for (const step of GUIDE) {
      const asked = step.kind === 'list' ? [step.first, step.next] : [step.question, ...step.followUps, ...(step.kind === 'items' ? [step.name] : [])];
      for (const q of asked) {
        expect(q).toContain('?');
        expect(q).not.toMatch(/\[|e\.g\.|for example|such as/i);
      }
    }
  });
});

describe('Outcomes and constraints one by one', () => {
  test('asks outcomes and constraints by name then text until no name', async () => {
    const terminal = fakeTerminal([
      '', // Intent
      '', // Domain Context
      'Fast', 'It is fast.', '', 'A timer shows it.', '', // outcome 1, its text, its follow-up
      '', // the probe of "fast", declined (intent-elicitation)
      'Cheap', 'It costs little.', '', '', // outcome 2, its text, follow-up skipped
      '', // its counter-case at standard risk, declined
      '', // no more outcomes
      'Offline', 'Works offline.', '', 'Data leaves the machine.', '', // constraint 1
      '', // no more constraints
      '', // Out of Scope
      '', // what the person would refuse, asked once at standard risk (intent-elicitation)
      '', // Ethical Considerations
    ]);
    const answers = await askIntent(terminal, 'standard');
    expect(answers).not.toBeNull();
    const file = parseIntentFile(guidedIntent(intentTemplate('reports'), answers!));
    expect(file.outcomes.map((o) => o.name)).toEqual(['Fast', 'Cheap']);
    expect(file.outcomes[0].body.trim()).toBe('It is fast.\n\nA timer shows it.');
    expect(file.outcomes[1].body.trim()).toBe('It costs little.');
    expect(file.constraints.map((c) => [c.name, c.body.trim()])).toEqual([
      ['Offline', 'Works offline.\n\nData leaves the machine.'],
    ]);
  });
});

describe('Answers are written as given', () => {
  test('answers are written as given under their element', () => {
    const answers: IntentAnswers = { Intent: ['Why it exists.', 'Success is this.', ''] };
    const text = guidedIntent(intentTemplate('reports'), answers);
    expect(body(text, 'Intent')).toBe('Why it exists.\n\nSuccess is this.');
    expect(text.startsWith('# reports\n')).toBe(true);
  });

  test('a multi-line answer ends at an empty line and is trimmed', async () => {
    const terminal = fakeTerminal(['   First line,', '  second line.   ', '', '', '', '', '', '', '', '']);
    const answers = await askIntent(terminal, 'low');
    expect(answers!.Intent).toEqual(['First line,\n  second line.', '', '']);
    expect(body(guidedIntent(intentTemplate('x'), answers!), 'Intent')).toBe('First line,\n  second line.');
  });
});

describe('An empty answer is skipped', () => {
  test("an element with no answer keeps the template's text", async () => {
    const answers = await askIntent(fakeTerminal(ALL_EMPTY), 'high');
    expect(guidedIntent(intentTemplate('reports'), answers!)).toBe(intentTemplate('reports'));
  });

  test('names the required elements still empty', () => {
    const answers: IntentAnswers = { Intent: ['Why.'] };
    expect(stillEmpty(answers, 'standard')).toEqual(['Domain Context', 'Outcomes']);
    expect(stillEmpty(answers, 'low')).toEqual([]);
    // The six elements high requires; the two lists of a security promise are optional (security-promise-lists).
    expect(stillEmpty({}, 'high')).toEqual([...BUILT_IN_SECTIONS]);
  });
});

describe('An interrupted dialogue writes nothing', () => {
  test("an interrupt closes the terminal", async () => {
    const input = new PassThrough();
    const terminal = createTerminal(input, new PassThrough());
    const proc = new EventEmitter();
    const dispose = interruptOnSigint(terminal, proc);
    const pending = askIntent(terminal, 'standard');
    proc.emit('SIGINT');
    expect(await pending).toBeNull();
    dispose();
    expect(proc.listenerCount('SIGINT')).toBe(0);
  });
});

describe('Without a terminal nothing changes', () => {
  test('only stdin and stdout both a terminal, without --no-guide, guide', () => {
    for (const guide of [true, false]) {
      for (const stdinTTY of [true, false, undefined]) {
        for (const stdoutTTY of [true, false, undefined]) {
          expect(shouldGuide({ guide, stdinTTY, stdoutTTY })).toBe(guide && stdinTTY === true && stdoutTTY === true);
        }
      }
    }
  });
});
