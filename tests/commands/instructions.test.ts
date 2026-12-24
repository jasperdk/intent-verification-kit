import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runInstructions } from '../../src/commands/instructions.js';
import { GUIDE, PLACEMENT_QUESTION } from '../../src/guide.js';
import { ARTEFACTS, deltaTemplate, instructionsFor, intentTemplate, specTemplate } from '../../src/templates.js';
import { cli, words } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';

const OPERATIONS = [
  'ADDED Outcomes',
  'MODIFIED Outcomes',
  'REMOVED Outcomes',
  'ADDED Constraints',
  'MODIFIED Constraints',
  'REMOVED Constraints',
  'REPLACED',
];

describe('instructions prints guidance and the template for an artefact', () => {
  test.each(ARTEFACTS.filter((artefact) => instructionsFor(artefact).template !== ''))('%s prints its template', (artefact) => {
    const root = project();
    const r = runInstructions({ cwd: root, artefact });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain(instructionsFor(artefact).template);
    expect(r.stdout).toContain(instructionsFor(artefact).purpose);
    expect(r.stdout).toContain('A good one contains:');
    expect(r.stdout).toContain('Rules:');
    expect(r.stdout).toContain('Template:');
  });

  test('the intent and delta templates are the ones `new` writes', () => {
    expect(instructionsFor('intent').template).toBe(intentTemplate('<capability>'));
    expect(instructionsFor('delta').template).toBe(deltaTemplate('<capability>'));
  });

  test('tasks says a task list is optional and when one is worth writing', () => {
    const i = instructionsFor('tasks');
    const text = [i.purpose, ...i.contains, ...i.rules].join('\n');
    expect(text).toMatch(/optional/);
    expect(text).toMatch(/several pull requests/);
    expect(text).toMatch(/in parallel/);
    expect(text).toMatch(/"ivk new" does not write/);
    expect(text).toContain('progress.md');
    expect(i.template).toContain('## 1. <task title>');
    const r = runInstructions({ cwd: project(), artefact: 'tasks' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/optional/);
  });

  test('design says a design is optional and what decides whether to write one', () => {
    const i = instructionsFor('design');
    const text = [i.purpose, ...i.contains, ...i.rules].join('\n').replace(/\s+/g, ' ');
    expect(text).toMatch(/optional/);
    expect(text).toMatch(/size of the change and its risk/);
    expect(text).toMatch(/several modules/);
    expect(text).toMatch(/high risk/);
    expect(text).toMatch(/"ivk new" does not write/);
    expect(text).toMatch(/built from its intent and spec/);
    expect(text).toMatch(/task description differs from it, the design wins/);
    expect(i.template).toContain('# Design: <id>');
    const r = runInstructions({ cwd: project(), artefact: 'design' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/optional/);
  });

  test('the artefacts include spec', () => {
    expect([...ARTEFACTS]).toEqual(['intent', 'delta', 'spec', 'design', 'tasks', 'fidelity', 'loop', 'elicit']);
    // The loop and the elicit dialogue have no file to fill in.
    expect(ARTEFACTS.filter((artefact) => instructionsFor(artefact).template === '')).toEqual(['loop', 'elicit']);
  });

  test('intent describes outcomes and Out of Scope and says scenarios belong in the spec', () => {
    const i = instructionsFor('intent');
    const text = [i.purpose, ...i.contains, ...i.rules].join('\n');
    for (const word of ['Outcomes', 'Out of Scope', 'Constraints', 'scenario-in-intent']) expect(text).toContain(word);
    expect(text).not.toContain('Success Criteria');
    expect(i.template).toContain('### Outcome:');
  });

  test('spec --json has a template with CHECK: and rules for Serves, none and Assumptions', () => {
    const r = runInstructions({ cwd: project(), artefact: 'spec', json: true });
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(value.template).toContain('CHECK:');
    expect(value.template).toBe(specTemplate('<capability>'));
    const rules = [...value.contains, ...value.rules].join('\n');
    for (const word of ['Serves:', 'CHECK:', 'none (', 'Assumption', 'scenario-check-none']) {
      expect(rules).toContain(word);
    }
    expect(rules).toMatch(/scenario may not use "none/i);
  });

  test('fidelity says verify writes the report', () => {
    const i = instructionsFor('fidelity');
    expect(i.purpose).toContain('ivk verify');
    expect(i.template).toContain('| Capability | Kind | Item | Served by | Status | Changed | Class |');
  });

  test('delta names every operation and every delta issue code', () => {
    const r = runInstructions({ cwd: project(), artefact: 'delta' });
    expect(r.exitCode).toBe(0);
    for (const op of OPERATIONS) expect(r.stdout).toContain(op);
    const rules = instructionsFor('delta').rules.join('\n');
    for (const op of OPERATIONS) expect(rules).toContain(op);
    for (const code of [
      'delta-against-old-format',
      'delta-item-exists',
      'delta-item-missing',
      'delta-removal-without-reason',
      'delta-unknown-operation',
      'delta-replace-not-allowed',
      'delta-empty',
      'delta-duplicate-operation',
      'delta-for-new-capability',
      'intent-and-delta',
    ]) {
      expect(rules).toContain(code);
    }
  });

  test('an unknown artefact is a usage error that lists the artefacts', () => {
    const r = runInstructions({ cwd: project(), artefact: 'plan' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('intent, delta, spec, design, tasks, fidelity, loop');
  });

  test('outside a project is a usage error', () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'not-a-project-')));
    expect(runInstructions({ cwd: dir, artefact: 'intent' }).exitCode).toBe(2);
  });

  test('--json prints the instructions object with keys in order', () => {
    const r = runInstructions({ cwd: project(), artefact: 'design', json: true });
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(Object.keys(value)).toEqual(['artefact', 'purpose', 'contains', 'rules', 'template', 'templateSource', 'project']);
    expect(value).toEqual({ ...instructionsFor('design'), templateSource: 'built-in', project: null });
  });

  test('writes nothing', () => {
    const root = project();
    const before = snapshot(root);
    for (const artefact of ARTEFACTS) runInstructions({ cwd: root, artefact });
    expect(snapshot(root)).toEqual(before);
  });

  test('the built binary prints the delta instructions', () => {
    const r = cli(project(), ['instructions', 'delta']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('REMOVED Outcomes');
  }, 30_000);
});

const NOT_WEAKEN = 'Do not remove or weaken a check to get a pass.';

test('instructions loop prints the contract', () => {
  const root = project();
  const before = snapshot(root);
  const r = runInstructions({ cwd: root, artefact: 'loop' });
  expect(r.exitCode).toBe(0);
  for (const part of ['ivk loop', 'ivk block', 'ivk verify', 'progress.md', NOT_WEAKEN]) {
    expect(r.stdout).toContain(part);
  }
  // The goal, the exit code that means go on, and the three cases a block is for.
  expect(r.stdout).toContain('approved intent');
  expect(r.stdout).toMatch(/[Ee]xit 1 means/);
  expect(r.stdout).toContain('--reason');
  // The loop has no file to fill in.
  expect(instructionsFor('loop').template).toBe('');
  expect(r.stdout).not.toContain('Template:');

  const json = runInstructions({ cwd: root, artefact: 'loop', json: true });
  expect(json.exitCode).toBe(0);
  const value = JSON.parse(json.stdout);
  expect(Object.keys(value)).toEqual(['artefact', 'purpose', 'contains', 'rules', 'template', 'templateSource', 'project']);
  expect(value).toEqual({ ...instructionsFor('loop'), templateSource: null, project: null });
  expect([value.purpose, ...value.contains, ...value.rules].join('\n')).toContain(NOT_WEAKEN);
  expect(snapshot(root)).toEqual(before);

  const built = cli(root, ['instructions', 'loop']);
  expect(built.exitCode).toBe(0);
  expect(built.stdout).toContain('ivk loop <change>');
}, 30_000);

test('instructions loop names the queued stop', () => {
  const r = runInstructions({ cwd: project(), artefact: 'loop' });
  expect(r.exitCode).toBe(0);
  const text = words(r.stdout);
  expect(text).toContain('After "ivk archive <change> --queue"');
  expect(text).toContain('stop (queued)');
  expect(text).toMatch(/refus[a-z]+ .*fix .*in a new pull request/);
});

test('instructions spec says not to weaken a check', () => {
  const r = runInstructions({ cwd: project(), artefact: 'spec' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain(NOT_WEAKEN);
  expect(r.stdout).toContain('ivk block');
});

describe('elicit', () => {
  test('elicit tells the agent to ask one question at a time and use --no-guide', () => {
    const r = runInstructions({ cwd: project(), artefact: 'elicit' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('one question at a time');
    expect(r.stdout).toContain('wait for');
    expect(r.stdout).toContain("only from the user's answers");
    expect(r.stdout).toMatch(/ask instead of fill/i);
    expect(r.stdout).toMatch(/already answer/);
    expect(r.stdout).toContain('ivk new <id> --no-guide');
    expect(r.stdout).toContain('The questions, in order:');
    expect(r.stdout).not.toContain('Template:');
  });

  test("elicit uses the dialogue's questions", () => {
    const out = runInstructions({ cwd: project(), artefact: 'elicit' }).stdout;
    let at = 0;
    for (const step of GUIDE) {
      for (const q of step.kind === 'list' ? [step.first, step.next] : [...(step.kind === 'items' ? [step.name] : []), step.question, ...step.followUps]) {
        const found = out.indexOf(q, at);
        expect(found, q).toBeGreaterThanOrEqual(at);
        at = found + q.length;
      }
    }
  });

  test('elicit --json', () => {
    const r = runInstructions({ cwd: project(), artefact: 'elicit', json: true });
    const json = JSON.parse(r.stdout);
    expect(json.artefact).toBe('elicit');
    expect(json.template).toBe('');
    expect(GUIDE[0].kind).toBe('text');
    expect(json.contains.join('\n')).toContain(GUIDE[0].kind === 'text' ? GUIDE[0].question : '(no question)');
  });
});

describe('scenario discovery in the spec instructions', () => {
  const text = () => {
    const r = runInstructions({ cwd: project(), artefact: 'spec' });
    expect(r.exitCode).toBe(0);
    return r.stdout.replace(/\s+/g, ' ');
  };
  const json = () => {
    const r = runInstructions({ cwd: project(), artefact: 'spec', json: true });
    expect(r.exitCode).toBe(0);
    const i = JSON.parse(r.stdout) as { purpose: string; contains: string[]; rules: string[]; template: string };
    return [i.purpose, ...i.contains, ...i.rules].join(' ').replace(/\s+/g, ' ');
  };
  const AREAS = [
    'boundaries (exactly at a limit, the first value outside it)',
    'time (time zone, clock, the edges of a day)',
    'state (already done, a repeated request)',
    'errors (what the user observes, what is stored)',
    'quantities (rounding, units, zero, negative)',
    'identity and permission',
    'quality attributes, which need a number and a unit',
  ];

  test('spec carries the discovery list', () => {
    for (const out of [text(), json()]) {
      for (const area of AREAS) expect(out, area).toContain(area);
      expect(out).toMatch(/for every criterion, walk the discovery list/i);
      expect(out).toContain('where the intent answers it, write a scenario');
      expect(out).toContain('where the intent is silent and its purpose decides it, write an "### Assumption:"');
      expect(out).toContain('where it is too large to assume, run "ivk block <id> --reason <text>"');
    }
  });

  test('an area that does not apply needs nothing', () => {
    expect(text()).toContain('An area the criterion does not leave open needs nothing written');
  });

  test('spec asks for both sides of a limit', () => {
    const out = text();
    expect(out).toContain('A limit is a number or a time in a criterion that separates accepted from refused, or one behaviour from another');
    expect(out).toContain('one scenario exactly at the limit and one just outside it');
  });

  test('spec says scenarios describe what can be observed', () => {
    const out = text();
    expect(out).toContain('A scenario describes an observable outcome');
    expect(out).toContain("what a person or another system can see or receive, in the domain's own words");
    expect(out).toContain('then-names-code');
    expect(out).toMatch(/a warning, never an error/);
  });

  test('spec is one text for every harness', () => {
    const r = runInstructions({ cwd: project(), artefact: 'spec', json: true });
    const i = JSON.parse(r.stdout) as { rules: string[]; contains: string[] };
    const out = runInstructions({ cwd: project(), artefact: 'spec' }).stdout;
    for (const line of [...i.contains, ...i.rules]) expect(out).toContain(line);
    expect(out).not.toMatch(/\b(claude|codex|cursor|copilot|gemini|harness)\b/i);
  });

  test('discovery adds no file and no step', () => {
    expect([...ARTEFACTS]).toEqual(['intent', 'delta', 'spec', 'design', 'tasks', 'fidelity', 'loop', 'elicit']);
    expect(instructionsFor('spec').template).toBe(specTemplate('<capability>'));
    const discovery = instructionsFor('spec').rules.filter((r) => /discovery list|a limit is|observable outcome|then-names-code/i.test(r));
    expect(discovery.length).toBeGreaterThanOrEqual(3);
    for (const rule of discovery) expect(rule).not.toMatch(/\b(approve|accept|tick|owner)\b/i);
    const root = project();
    const before = snapshot(root);
    runInstructions({ cwd: root, artefact: 'spec' });
    expect(snapshot(root)).toEqual(before);
  });
});

test('spec and loop instructions name the red run', () => {
  for (const artefact of ['spec', 'loop'] as const) {
    const text = runInstructions({ cwd: project(), artefact }).stdout;
    expect(text).toContain('ivk verify <change> --red');
    expect(text).toContain('before writing product code');
  }
});

test('spec instructions start a correction with the reproduction', () => {
  const text = runInstructions({ cwd: project(), artefact: 'spec' }).stdout.replace(/\s+/g, ' ');
  expect(text).toContain('write the scenario that reproduces the fault first, before the code');
  expect(text).toContain('do not declare it a baseline to get past the rule');
});

test('security-promise-lists: the elicit guide asks for both lists', () => {
  const steps = GUIDE.filter((step) => step.kind === 'list');
  expect(steps.map((step) => step.element)).toEqual(['What Is Protected', 'What Is Not Protected']);
  const human = runInstructions({ cwd: project(), artefact: 'elicit' });
  const json = runInstructions({ cwd: project(), artefact: 'elicit', json: true });
  expect(human.exitCode).toBe(0);
  expect(json.exitCode).toBe(0);
  const value = JSON.parse(json.stdout) as { contains: string[]; rules: string[] };
  for (const [name, text] of [['text', words(human.stdout)], ['json', words([...value.contains, ...value.rules].join('\n'))]] as const) {
    // The dialogue's own questions, for both lists, in the dialogue's order.
    const at = steps.flatMap((step) => [step.first, step.next]).map((question) => text.indexOf(`"${question}"`));
    expect(at.every((index) => index !== -1), name).toBe(true);
    expect([...at].sort((a, b) => a - b), name).toEqual(at);
    // After the constraints, at high only, and for a delta too.
    expect(text.indexOf(GUIDE.find((step) => step.element === 'Constraints')!.question), name).toBeLessThan(at[0]);
    expect(text, name).toMatch(/What Is Protected, at risk high only, for a complete intent and for a delta/);
    expect(text, name).toMatch(/What Is Not Protected, at risk high only, for a complete intent and for a delta/);
    expect(text, name).toContain('"## REPLACED What Is Protected"');
    expect(text, name).toContain('"## REPLACED What Is Not Protected"');
    // Only from the person's words, and the placement question for what neither list names.
    expect(text, name).toMatch(/Write both lists only from the user's words/);
    expect(text, name).toContain(`"${PLACEMENT_QUESTION}"`);
    expect(text, name).toMatch(/anything the outcomes or constraints protect that neither list names/);
  }
  expect(PLACEMENT_QUESTION).toMatch(/What Is Protected or under What Is Not Protected\?$/);
});
