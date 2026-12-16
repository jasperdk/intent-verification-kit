import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runInit } from '../src/commands/init.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runNew, runNewGuided } from '../src/commands/new.js';
import { runValidate as validate } from '../src/commands/validate.js';
import { withCurrentReadme } from './helpers/readme.js';
import { ARTEFACTS, instructionsFor } from '../src/templates.js';
import { cli, fakeTerminal } from './helpers/cli.js';
import { INTENT_OK, project, snapshot } from './helpers/project.js';

/** validate, with a current project README (project-readme): the issues are those of the files each test is about. */
const runValidate = (opts: Parameters<typeof validate>[0]) => {
  withCurrentReadme(opts.cwd);
  return validate(opts);
};

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const NOW = new Date('2026-12-09T12:00:00Z');
const changeFile = (root: string, id: string, path: string) =>
  readFileSync(join(root, 'ivk', 'changes', id, ...path.split('/')), 'utf8');

const PROJECT_INTENT =
  '# <capability>\n\nHouse template for <capability>.\n\n## Intent\n\n<!-- why -->\n\n' +
  '## Domain Context\n\n<!--\n## Rollout\nName the rollout plan.\n-->\n\n' +
  '## Outcomes\n\n### Outcome: <name>\n\n<!-- what is true -->\n\n## Constraints\n\n<!-- limits -->\n';

describe('A project can replace a template', () => {
  test('new writes the project intent template', () => {
    const root = project({ 'ivk/templates/intent.md': PROJECT_INTENT });
    const r = runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(changeFile(root, 'x', 'intents/reports/intent.md')).toBe(PROJECT_INTENT.replaceAll('<capability>', 'reports'));
  });

  test('new writes the project intent template through the binary with --no-guide', () => {
    const root = project({ 'ivk/templates/intent.md': PROJECT_INTENT });
    const r = cli(root, ['new', 'x', '--capability', 'reports', '--no-guide']);
    expect(r.exitCode).toBe(0);
    expect(changeFile(root, 'x', 'intents/reports/intent.md')).toBe(PROJECT_INTENT.replaceAll('<capability>', 'reports'));
  }, 30_000);

  test('new writes the project delta template', () => {
    const delta = '# Delta: <capability>\n\n<!-- house delta for <capability> -->\n';
    const root = project({
      'ivk/intents/reports/intent.md': INTENT_OK,
      'ivk/templates/delta.md': delta,
    });
    const r = runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(changeFile(root, 'x', 'intents/reports/delta.md')).toBe(delta.replaceAll('<capability>', 'reports'));
  });

  test("the guided dialogue asks only the template's elements", async () => {
    const template =
      '# <capability>\n\nOur house intent.\n\n## Intent\n\n<!-- why -->\n\n' +
      '## domain context\n\n<!-- terms -->\n\nKeep this line.\n\n## Outcomes\n\n<!-- outcomes -->\n';
    const root = project({ 'ivk/templates/intent.md': template });
    const terminal = fakeTerminal([
      'Because.', '', '', '', // Intent, then its two follow-ups
      'Term: meaning.', '', '', // Domain Context, then its follow-up
      'Works', 'It works.', '', '', // one outcome, its follow-up
      '', // its counter-case, declined (intent-elicitation probes each outcome at standard risk)
      '', // no other outcome
    ]);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    const out = terminal.output();
    expect(out).toContain('1/3 Intent');
    expect(out).toContain('2/3 Domain Context');
    expect(out).toContain('3/3 Outcomes');
    expect(out).not.toContain('Constraints');
    expect(out).not.toContain('Ethical');
    expect(changeFile(root, 'x', 'intents/reports/intent.md')).toBe(
      '# reports\n\nOur house intent.\n\n## Intent\n\nBecause.\n\n' +
        '## domain context\n\nTerm: meaning.\n\n## Outcomes\n\n### Outcome: Works\n\nIt works.\n',
    );
  });

  test('instructions shows the project template', () => {
    const spec = '# Spec: <capability>\n\n## Criteria\n\n<!-- house rule: one criterion per endpoint -->\n';
    const root = project({ 'ivk/templates/spec.md': spec, 'ivk/templates/intent.md': PROJECT_INTENT });
    const r = runInstructions({ cwd: root, artefact: 'spec' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain(`Template (ivk/templates/spec.md):\n\n${spec}`);
    expect(r.stdout).not.toContain(instructionsFor('spec').template);
    expect(r.stdout).not.toMatch(/^Template:$/m);
    const intent = runInstructions({ cwd: root, artefact: 'intent' });
    expect(intent.stdout).toContain(`Template (ivk/templates/intent.md):\n\n${PROJECT_INTENT}`);
    expect(intent.stdout).not.toMatch(/^Template:$/m);
  });

  test('fidelity cannot be replaced', () => {
    const root = project({ 'ivk/templates/fidelity.md': '# Mine\n' });
    const r = runInstructions({ cwd: root, artefact: 'fidelity' });
    expect(r.stdout).toContain(`Template:\n\n${instructionsFor('fidelity').template}`);
    expect(r.stdout).not.toContain('# Mine');
    const json = JSON.parse(runInstructions({ cwd: root, artefact: 'fidelity', json: true }).stdout);
    expect(json.templateSource).toBe('built-in');
  });
});

describe('A project can add to the instructions', () => {
  test('project instructions follow the built-in rules', () => {
    const house = 'Name the endpoint in every criterion.\n\nUse the staging database.\n';
    const root = project({ 'ivk/instructions/spec.md': house });
    const r = runInstructions({ cwd: root, artefact: 'spec' });
    expect(r.exitCode).toBe(0);
    const builtIn = instructionsFor('spec');
    const lastRule = r.stdout.indexOf(`- ${builtIn.rules.at(-1)}`);
    const heading = r.stdout.indexOf('Project instructions (ivk/instructions/spec.md):');
    const template = r.stdout.indexOf('Template:');
    for (const rule of builtIn.rules) expect(r.stdout).toContain(`- ${rule}`);
    expect(lastRule).toBeGreaterThan(-1);
    expect(heading).toBeGreaterThan(lastRule);
    expect(template).toBeGreaterThan(heading);
    expect(r.stdout).toContain(
      'Project instructions (ivk/instructions/spec.md):\n\nName the endpoint in every criterion.\n\nUse the staging database.\n\nTemplate:',
    );
  });

  test('project instructions for loop and elicit', () => {
    const root = project({
      'ivk/instructions/loop.md': 'Run the linter each round.\n',
      'ivk/instructions/elicit.md': 'Ask in Danish.\n',
    });
    const loop = runInstructions({ cwd: root, artefact: 'loop' });
    expect(loop.stdout.endsWith('Project instructions (ivk/instructions/loop.md):\n\nRun the linter each round.')).toBe(true);
    expect(loop.stdout.indexOf('Rules:')).toBeLessThan(loop.stdout.indexOf('Project instructions'));
    const elicit = runInstructions({ cwd: root, artefact: 'elicit' });
    expect(elicit.stdout).toContain('Project instructions (ivk/instructions/elicit.md):\n\nAsk in Danish.');
  });
});

describe('The source of every part is shown', () => {
  test('json without project files', () => {
    const root = project();
    for (const artefact of ARTEFACTS) {
      const json = JSON.parse(runInstructions({ cwd: root, artefact, json: true }).stdout);
      expect(Object.keys(json)).toEqual(['artefact', 'purpose', 'contains', 'rules', 'template', 'templateSource', 'project']);
      expect(json.templateSource).toBe(artefact === 'loop' || artefact === 'elicit' ? null : 'built-in');
      expect(json.project).toBeNull();
      expect(json.template).toBe(instructionsFor(artefact).template);
    }
  });

  test('json with project files', () => {
    const root = project({
      'ivk/templates/intent.md': PROJECT_INTENT,
      'ivk/instructions/intent.md': 'Every intent names its rollout plan.\n',
    });
    const r = cli(root, ['instructions', 'intent', '--json']);
    expect(r.exitCode).toBe(0);
    const json = JSON.parse(r.stdout);
    expect(json.template).toBe(PROJECT_INTENT);
    expect(json.templateSource).toBe('ivk/templates/intent.md');
    expect(json.project).toEqual({
      path: 'ivk/instructions/intent.md',
      text: 'Every intent names its rollout plan.\n',
    });
  }, 30_000);
});

describe("validate checks the project's files", () => {
  test('the built-in templates as project templates are valid', () => {
    const files: Record<string, string> = {};
    for (const artefact of ['intent', 'delta', 'spec', 'design', 'tasks'] as const) {
      files[`ivk/templates/${artefact}.md`] = instructionsFor(artefact).template;
    }
    for (const artefact of ARTEFACTS) files[`ivk/instructions/${artefact}.md`] = 'A house rule.\n';
    const root = project(files);
    const r = runValidate({ cwd: root, json: true });
    expect(JSON.parse(r.stdout).files).toEqual([]);
    expect(r.exitCode).toBe(0);
  }, 30_000);

  test('unknown files in the folders are errors', () => {
    const root = project({
      'ivk/templates/fidelity.md': '# Mine\n',
      'ivk/templates/notes.txt': 'notes\n',
      'ivk/instructions/review.md': 'x\n',
      'ivk/instructions/spec.md': 'fine\n',
    });
    mkdirSync(join(root, 'ivk', 'templates', 'old'));
    const r = runValidate({ cwd: root, json: true });
    expect(r.exitCode).toBe(1);
    const files = JSON.parse(r.stdout).files as Array<{ path: string; issues: Array<{ code: string; level: string }> }>;
    expect(files.map((f) => f.path).sort()).toEqual([
      'ivk/instructions/review.md',
      'ivk/templates/fidelity.md',
      'ivk/templates/notes.txt',
      'ivk/templates/old',
    ]);
    for (const f of files) {
      expect(f.issues).toMatchObject([
        {
          level: 'error',
          code: 'guidance-unknown-file',
          hint: 'Next (agent): rename the file to an artefact the folder accepts, or remove it',
        },
      ]);
    }
    const human = runValidate({ cwd: root });
    expect(human.stdout).toMatch(/ivk\/templates\/fidelity\.md.*error guidance-unknown-file/);
  }, 30_000);

  test('unreadable templates are errors', () => {
    const root = project({
      'ivk/templates/intent.md': '# <capability>\n\n## Intent\n\n<!-- why -->\n\n## Rollout Plan\n\nx\n',
      'ivk/templates/delta.md': '# Delta: <capability>\n\n## CHANGED Outcomes\n\n### Outcome: x\ny\n',
      'ivk/templates/spec.md':
        '# Spec: <capability>\n\n## Criteria\n\n<!-- c -->\n\n## Notes\n\nn\n\n### Scenario: x\n',
      'ivk/templates/design.md': '# Anything\n\n## Goes here\n',
    });
    const r = runValidate({ cwd: root, json: true });
    expect(r.exitCode).toBe(1);
    const files = JSON.parse(r.stdout).files as Array<{
      path: string;
      issues: Array<{ code: string; level: string; line: number; message: string }>;
    }>;
    const byPath = Object.fromEntries(files.map((f) => [f.path, f.issues]));
    expect(Object.keys(byPath).sort()).toEqual([
      'ivk/templates/delta.md',
      'ivk/templates/intent.md',
      'ivk/templates/spec.md',
    ]);
    expect(byPath['ivk/templates/intent.md']).toEqual([
      expect.objectContaining({ level: 'error', code: 'template-unreadable', line: 7, message: expect.stringContaining('## Rollout Plan') }),
    ]);
    expect(byPath['ivk/templates/delta.md']).toEqual([
      expect.objectContaining({ level: 'error', code: 'template-unreadable', line: 3, message: expect.stringContaining('is not an operation') }),
    ]);
    expect(byPath['ivk/templates/spec.md']).toEqual([
      expect.objectContaining({ level: 'error', code: 'template-unreadable', line: 7, message: expect.stringContaining('## Notes') }),
      expect.objectContaining({ level: 'error', code: 'template-unreadable', line: 11, message: expect.stringContaining('### Scenario: x') }),
    ]);
    for (const issue of Object.values(byPath).flat()) {
      expect(issue).toMatchObject({
        hint: 'Next (agent): rename or move the heading the message names so the parser can place it, or remove it',
      });
    }
    const human = runValidate({ cwd: root }).stdout;
    expect(human).toContain('ivk/templates/intent.md:7 error template-unreadable');
    expect(human).toContain('Next (agent): rename or move the heading the message names');
  }, 30_000);

  test('validate of a path does not check the folders', () => {
    const root = project({
      'ivk/templates/notes.txt': 'x\n',
      'ivk/intents/reports/intent.md': INTENT_OK,
    });
    const r = runValidate({ cwd: root, path: 'ivk/intents/reports/intent.md' });
    expect(r.stdout).not.toContain('guidance-unknown-file');
  });
});

describe('The documentation describes the two folders', () => {
  test('the documentation describes the two folders', () => {
    const pages = ['README.md', 'docs/commands/instructions.md', 'docs/commands/new.md', 'docs/commands/validate.md'];
    const all = pages.map(read).join('\n');
    for (const page of pages) {
      expect(read(page)).toContain('ivk/templates/');
    }
    for (const text of [
      'ivk/instructions/',
      'templateSource',
      'Project instructions (',
      'guidance-unknown-file',
      'template-unreadable',
    ]) {
      expect(all).toContain(text);
    }
    expect(read('docs/commands/validate.md')).toMatch(/\| `guidance-unknown-file` \| error \|/);
    expect(read('docs/commands/validate.md')).toMatch(/\| `template-unreadable` \| error \|/);
  });
});

describe('Constraints', () => {
  test('without the folders every command prints what it prints today', () => {
    const root = project();
    for (const artefact of ARTEFACTS) {
      const i = instructionsFor(artefact);
      const r = runInstructions({ cwd: root, artefact });
      expect(r.stdout).not.toContain('Project instructions');
      expect(r.stdout).not.toContain('Template (');
      if (i.template !== '') expect(r.stdout.endsWith(`Template:\n\n${i.template}`)).toBe(true);
      else expect(r.stdout.endsWith(`- ${i.rules.at(-1)}`)).toBe(true);
    }
    expect(runValidate({ cwd: root, json: true }).stdout).toBe(JSON.stringify({ files: [], errors: 0, warnings: 0 }, null, 2));
  }, 30_000);

  test('new and init write nothing into the folders', () => {
    const fresh = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-')));
    expect(runInit({ cwd: fresh }).exitCode).toBe(0);
    expect(existsSync(join(fresh, 'ivk', 'templates'))).toBe(false);
    expect(existsSync(join(fresh, 'ivk', 'instructions'))).toBe(false);
    expect(runNew({ cwd: fresh, id: 'x', capabilities: ['reports'], now: NOW }).exitCode).toBe(0);
    expect(existsSync(join(fresh, 'ivk', 'templates'))).toBe(false);
    expect(existsSync(join(fresh, 'ivk', 'instructions'))).toBe(false);
  });

  test('a change from a template without a required section is refused', () => {
    const template = '# <capability>\n\n## Intent\n\n<!-- why -->\n\n## Outcomes\n\n<!-- o -->\n';
    const root = project({ 'ivk/templates/intent.md': template });
    expect(runValidate({ cwd: root }).exitCode).toBe(0);
    expect(runNew({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'standard', now: NOW }).exitCode).toBe(0);
    const r = runValidate({ cwd: root, json: true });
    expect(r.exitCode).toBe(1);
    const codes = (JSON.parse(r.stdout).files as Array<{ issues: Array<{ code: string; message: string }> }>).flatMap((f) =>
      f.issues.map((i) => `${i.code} ${i.message}`),
    );
    expect(codes.some((c) => c.startsWith('missing-element') && c.includes('Domain Context'))).toBe(true);
  }, 30_000);

  test('instructions writes nothing', () => {
    const root = project({
      'ivk/templates/intent.md': PROJECT_INTENT,
      'ivk/instructions/intent.md': 'x\n',
    });
    const before = snapshot(root);
    for (const artefact of ARTEFACTS) {
      runInstructions({ cwd: root, artefact });
      runInstructions({ cwd: root, artefact, json: true });
    }
    expect(snapshot(root)).toEqual(before);
  });

  test('no new runtime dependency', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
    const guidance = read('src/guidance.ts');
    const imports = [...guidance.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.every((i) => i.startsWith('node:') || i.startsWith('./'))).toBe(true);
    expect(guidance).not.toMatch(/claude|codex|cursor/i);
  });
});
