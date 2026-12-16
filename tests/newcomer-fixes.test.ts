// newcomer-fixes (#538): wrong usage exits 2 for every command, a rule set starts from a
// rule-set template, and an empty or placeholder item is refused before the owner is asked.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runNewGuided } from '../src/commands/new.js';
import { NO_PURPOSE } from '../src/readme/render.js';
import { intentTemplate } from '../src/templates.js';
import { cli, fakeTerminal, words } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from './helpers/project.js';
import { context, flat } from './contexts/fixture.js';
import { ruleIntent } from './inherited-rules/fixture.js';

const REPO = join(import.meta.dirname, '..');
const doc = (path: string) => words(readFileSync(join(REPO, path), 'utf8'));

/** The 1-based line of the first line of `text` that equals `line`. */
const lineOf = (text: string, line: string) => text.split('\n').indexOf(line) + 1;

describe('wrong usage exits 2', () => {
  test('newcomer-fixes: loop typo exits 2', () => {
    const root = project(flow2Files('c'));
    const typo = cli(root, ['loop', 'c', '--josn']);
    expect(typo.exitCode).toBe(2);
    expect(typo.stderr).toContain("unknown option '--josn'");
    const none = cli(root, ['loop']);
    expect(none.exitCode).toBe(2);
    expect(none.stderr).toContain("missing required argument 'change'");
  });

  test('newcomer-fixes: parser errors exit 2', () => {
    const root = project();
    const cases: Array<[string[], string]> = [
      [[], 'no command'],
      [['frob'], "unknown command 'frob'"],
      [['gate'], 'missing required argument'],
      [['gate', 'a', 'b', 'c', 'd'], 'too many arguments'],
      [['show', '--bogus'], "unknown option '--bogus'"],
      [['new', 'x', '--risk'], 'argument missing'],
      [['hooks'], 'no command'],
    ];
    for (const [args, says] of cases) {
      const r = cli(root, args);
      expect({ args, exitCode: r.exitCode }).toEqual({ args, exitCode: 2 });
      expect(r.stderr).toContain(says);
      expect(r.stderr).toContain('--help');
    }
  });

  test('newcomer-fixes: json help version', () => {
    const root = project();
    const json = cli(root, ['status', '--json', '--bogus']);
    expect(json.exitCode).toBe(2);
    const { error } = JSON.parse(json.stdout) as { error: { exitCode: number; message: string; hint: string } };
    expect(error.exitCode).toBe(2);
    expect(error.message).toContain("unknown option '--bogus'");
    expect(error.hint).toContain('ivk status --help');
    const help = cli(root, ['loop', '--help']);
    expect(help.exitCode).toBe(0);
    expect(help.stdout).toContain('Usage: ivk loop');
    expect(cli(root, ['--version']).exitCode).toBe(0);
    expect(cli(root, ['help', 'gate']).exitCode).toBe(0);
  });

  test('newcomer-fixes: usage exit documented', () => {
    const said = 'unknown command or option, a missing or extra argument, or an option without its value';
    expect(doc('README.md')).toContain(said);
    expect(doc('docs/commands.md')).toContain(said);
  });
});

/** The rule-set template with its intent and one constraint written. */
function filled(template: string): string {
  return template
    .replace(/## Intent\n\n<!--[\s\S]*?-->/, '## Intent\n\nRules every part of the project keeps.')
    .replace(/### Constraint: <name>\n\n<!--[\s\S]*?-->/, '### Constraint: No new dependency\n\nThe project adds no runtime dependency.');
}

const headings = (text: string) => text.split('\n').filter((line) => /^#{1,3} /.test(line));

describe('a rule set starts from a rule-set template', () => {
  test('newcomer-fixes: project rule-set template', () => {
    const root = project();
    const made = cli(root, ['new', 'rs', '--capability', 'rules', '--no-guide']);
    expect(made.exitCode).toBe(0);
    const path = join(root, 'ivk/changes/rs/intents/rules/intent.md');
    const template = readFileSync(path, 'utf8');
    expect(headings(template)).toEqual(['# rules', '## Intent', '## Constraints', '### Constraint: <name>']);
    const unfilled = cli(root, ['validate']);
    expect(unfilled.exitCode).toBe(1);
    expect(unfilled.stdout).not.toContain('rule-set-section');
    write(root, { 'ivk/changes/rs/intents/rules/intent.md': filled(template) });
    const done = cli(root, ['validate']);
    expect(done.stdout).not.toContain(' error ');
    expect(done.exitCode).toBe(0);
  });

  test('newcomer-fixes: context rule-set template', () => {
    const root = project(context('shifts'));
    expect(cli(root, ['new', 'rs', '--capability', 'rules/shifts', '--no-guide']).exitCode).toBe(0);
    const path = join(root, 'ivk/changes/rs/intents/rules/shifts/intent.md');
    const template = readFileSync(path, 'utf8');
    expect(headings(template)).toEqual(['# rules/shifts', '## Intent', '## Constraints', '### Constraint: <name>']);
    write(root, { 'ivk/changes/rs/intents/rules/shifts/intent.md': filled(template) });
    const done = cli(root, ['validate']);
    expect(done.stdout).not.toContain(' error ');
    expect(done.exitCode).toBe(0);
  });

  test('newcomer-fixes: rule-set interview', async () => {
    const root = project();
    // Intent: one answer, then no answer to its two follow-ups. Constraints: one rule, its text, no follow-up, then no other.
    const answers = ['Rules every part keeps.', '', '', '', 'No new dependency', 'Nothing is added.', '', '', ''];
    const terminal = fakeTerminal(answers);
    const r = await runNewGuided({ cwd: root, id: 'rs', capabilities: ['rules'], terminal });
    expect(r.exitCode).toBe(0);
    const asked = terminal.output();
    expect(asked).toContain('1/2 Intent');
    expect(asked).toContain('2/2 Constraints');
    for (const absent of ['Domain Context', 'Outcome', 'Out of Scope', 'Ethical Considerations']) expect(asked).not.toContain(absent);
    expect(r.stdout).not.toContain('Still empty');
    const written = readFileSync(join(root, 'ivk/changes/rs/intents/rules/intent.md'), 'utf8');
    expect(written).toContain('### Constraint: No new dependency\n\nNothing is added.');
    expect(cli(root, ['validate']).exitCode).toBe(0);
  });

  test('newcomer-fixes: rule-set start documented', () => {
    const command = 'ivk new <id> --capability rules';
    expect(doc('docs/rules.md')).toContain(command);
    expect(NO_PURPOSE).toContain(command);
  });
});

/** Change files with the intent file written as a delta. */
const asDelta = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, text]) => [path.replace(/\/intent\.md$/, '/delta.md'), text]));

describe('an item with no text or a placeholder name is refused', () => {
  test('newcomer-fixes: placeholder outcome', () => {
    const intent = intentTemplate('cap')
      .replace(/## Intent\n\n<!--[\s\S]*?-->/, '## Intent\n\nWhy it exists.')
      .replace(/## Domain Context\n\n<!--[\s\S]*?-->/, '## Domain Context\n\n- **Shift:** a block of work.');
    const root = project(flow2Files('c', { intent, spec: null }));
    const line = lineOf(intent, '### Outcome: <name>');
    const r = cli(root, ['validate']);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain(`ivk/changes/c/intents/cap/intent.md:${line} error empty-item`);
    expect(cli(root, ['status', 'c']).stdout).not.toContain('ivk approve');
  });

  test('newcomer-fixes: empty constraint', () => {
    const empty = '### Constraint: No new dependency';
    const intent = `${INTENT_OK}${empty}\n`;
    const delta = `# Delta: cap\n\n## ADDED Constraints\n\n${empty}\n`;
    const rules = `${ruleIntent('rules', [{ name: 'Kept', body: 'It is kept.' }])}\n${empty}\n<!-- to be written -->\n`;
    const root = project({
      ...flat('cap'),
      ...flow2Files('i', { capability: 'own', intent, spec: null }),
      ...asDelta(flow2Files('d', { capability: 'cap', intent: delta, spec: null })),
      ...flow2Files('r', { capability: 'rules', intent: rules, spec: null }),
    });
    const r = cli(root, ['validate']);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain(`ivk/changes/i/intents/own/intent.md:${lineOf(intent, empty)} error empty-item`);
    expect(r.stdout).toContain(`ivk/changes/d/intents/cap/delta.md:${lineOf(delta, empty)} error empty-item`);
    expect(r.stdout).toContain(`ivk/changes/r/intents/rules/intent.md:${lineOf(rules, empty)} error empty-item`);
  });

  test('newcomer-fixes: canonical empty item warns', () => {
    const intent = INTENT_OK.replace('Something is true.\n', '');
    const root = project({ ...flat('cap', 'standard', intent) });
    const r = cli(root, ['validate']);
    expect(r.stdout).toContain(`ivk/intents/cap/intent.md:${lineOf(intent, '### Outcome: O')} warning empty-item`);
    expect(r.exitCode).toBe(0);
  });
});
