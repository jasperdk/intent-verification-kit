// The change intent-budget: `validate` tells the agent when the intent it drafts asks the
// owner to read more than 800 words in `approve`, and nothing else notices.
import { expect, test } from 'vitest';
import { loadChange } from '../src/change/load.js';
import { intentPrompt } from '../src/commands/approve.js';
import { runGate } from '../src/commands/gate.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runStatus } from '../src/commands/status.js';
import { type FileReport, runValidate } from '../src/commands/validate.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, project, write } from './helpers/project.js';

const CHANGE = 'openintend/changes/c1/change.yaml';
const INTENT = (capability: string) => `openintend/changes/c1/intents/${capability}/intent.md`;

/** `n` words, wrapped over lines as a person writes them. */
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}${i % 12 === 11 ? '\n' : ' '}`).join('').trim();

/** An intent of which `approve` prints `n` words: a purpose of one, and one outcome with its name of one. */
const intentOf = (n: number, rest = '') =>
  `# T\n\n## Intent\n\nwhy\n\n## Domain Context\n\nd\n\n## Outcomes\n\n### Outcome: O\n${words(n - 2)}\n${rest}`;

const draft = (intent: string, capability = 'cap') => flow2Files('c1', { intent, capability, spec: null });

function warnings(root: string, path?: string) {
  const r = runValidate({ cwd: root, path, json: true });
  const { files } = JSON.parse(r.stdout) as { files: FileReport[] };
  return files.flatMap((f) => f.issues.filter((i) => i.code === 'intent-too-long').map((i) => ({ ...i, path: f.path })));
}

test('800 words is within the limit, 801 is over it', () => {
  expect(warnings(project(draft(intentOf(800))))).toEqual([]);
  const over = warnings(project(draft(intentOf(801))));
  expect(over).toHaveLength(1);
  expect(over[0]).toMatchObject({ level: 'warning', path: CHANGE });
  expect(over[0].message).toContain('801 words');
});

test('the words of all capabilities of a change are added up', () => {
  const root = project({ ...draft(intentOf(500), 'a'), ...draft(intentOf(400), 'b') });
  const found = warnings(root);
  expect(found).toHaveLength(1);
  expect(found[0].message).toMatch(/900 words.*limit is 800.*a 500, b 400/);
});

test('a delta counts only the text it adds or alters', () => {
  const canonical = intentOf(1900, `\n### Outcome: P\n${words(99)}\n`);
  const withDelta = (delta: string) => {
    const files = draft('');
    delete files[INTENT('cap')];
    return project({
      ...files,
      'openintend/intents/cap/intent.md': canonical,
      'openintend/changes/c1/intents/cap/delta.md': `# Delta: cap\n\n${delta}`,
    });
  };
  expect(warnings(withDelta(`## MODIFIED Outcomes\n\n### Outcome: P\n${words(98)} other\n`))).toEqual([]);
  const found = warnings(withDelta(`## ADDED Outcomes\n\n### Outcome: Q\n${words(449)}\n\n### Outcome: R\n${words(449)}\n`));
  expect(found).toHaveLength(1);
  expect(found[0].message).toContain('900 words');
  // A purpose the delta rewrites is read again too.
  expect(warnings(withDelta(`## REPLACED Intent\n\n${words(801)}\n`))[0]?.message ?? '').toContain('801 words');
});

test('only words approve prints are counted', () => {
  const policy = 'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    sections: [Intent, Domain Context, Security]\n';
  const unseen = `<!-- ${words(200)} -->\n\n## Out of Scope\n\n${words(150)}\n`;
  const intent = (security: string) =>
    intentOf(700, unseen).replace('\nd\n', `\n${words(150)}\n`) + `\n## Security\n\n${security}\n`;
  expect(warnings(project(draft(intent(words(100))), policy))).toEqual([]);
  expect(warnings(project(draft(intent(words(200))), policy))[0]?.message ?? '').toContain('900 words');
});

test('validating one intent file reports the whole change', () => {
  const root = project({ ...draft(intentOf(500), 'a'), ...draft(intentOf(400), 'b') });
  for (const path of [INTENT('a'), INTENT('b'), 'openintend/changes/c1', undefined]) {
    const found = warnings(root, path);
    expect(found, path).toHaveLength(1);
    expect(found[0], path).toMatchObject({ path: CHANGE });
    expect(found[0].message, path).toContain('900 words');
  }
});

test('the hint names three ways to shorten and what must stay', () => {
  const root = project(draft(intentOf(900)));
  const hint = warnings(root)[0]?.hint ?? '';
  expect(hint).toMatch(/^Next \(agent\): /);
  expect(hint).toMatch(/say each thing once/);
  expect(hint).toMatch(/move how the change is built to `design\.md`/);
  expect(hint).toMatch(/split the change/);
  expect(hint).toMatch(/keep every decision the owner is making in the purpose, the outcomes and the constraints/);
  expect(hint).not.toMatch(/approve c1|owner\)/);
  expect(runValidate({ cwd: root }).stdout).toContain(hint);
});

test('instructions for intent and delta state the limit', () => {
  const plain = project();
  const own = project({ 'openintend/templates/intent.md': '# <capability>\n\n## Intent\n\n## Outcomes\n' });
  for (const root of [plain, own]) {
    for (const artefact of ['intent', 'delta']) {
      const text = runInstructions({ cwd: root, artefact }).stdout;
      const { rules } = JSON.parse(runInstructions({ cwd: root, artefact, json: true }).stdout) as { rules: string[] };
      const rule = rules.find((r) => r.includes('intent-too-long')) ?? '';
      expect(rule, artefact).toContain('800 words');
      expect(rule, artefact).toMatch(/purpose, the outcomes, the constraints/);
      expect(rule, artefact).toMatch(/before the owner is asked to approve/);
      expect(text, artefact).toContain(rule);
    }
  }
});

test('a draft over the limit is approved like any other', () => {
  const root = project(draft(intentOf(900)));
  expect(warnings(root)).toHaveLength(1);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
  const status = runStatus({ cwd: root, change: 'c1' });
  const prompt = intentPrompt(loadChange(root, 'c1'), false, 80);
  for (const shown of [status.stdout + status.stderr, prompt]) expect(shown).not.toMatch(/intent-too-long|\b[89]00 words/);
  approveIntentAs(root, 'c1');
  expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode).toBe(0);
});

test('an approved change gets no warning, nor when its gate closes', () => {
  const files = draft('');
  delete files[INTENT('cap')];
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': intentOf(50),
    'openintend/changes/c1/intents/cap/delta.md': `# Delta: cap\n\n## MODIFIED Outcomes\n\n### Outcome: O\n${words(900)}\n`,
  });
  expect(warnings(root)).toHaveLength(1);
  approveIntentAs(root, 'c1');
  expect(warnings(root)).toEqual([]);
  write(root, { 'openintend/intents/cap/intent.md': intentOf(60) });
  expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).stdout).toContain('canonical changed');
  expect(warnings(root)).toEqual([]);
});

test('a canonical intent gets no warning', () => {
  const root = project({ ...draft(intentOf(900)), 'openintend/intents/other/intent.md': intentOf(900) });
  expect(warnings(root).map((w) => w.path)).toEqual([CHANGE]);
});
