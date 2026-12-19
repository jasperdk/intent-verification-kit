import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { repoRoot } from '../../evals/src/paths.js';
import { settingFor } from '../../evals/src/settings.js';
import { TOKEN_MULTIPLE, verifierHypotheses } from '../../evals/src/verifier.js';
import { RED_RULE_TOKEN_MULTIPLE, redRuleHypotheses, SPEC_SKILL_TOKEN_MULTIPLE, specSkillHypotheses } from '../../evals/src/stats.js';
import { documentation } from '../helpers/docs.js';

const root = repoRoot();
const cli = join(root, 'evals', '.build', 'evals', 'src', 'cli.js');
const read = (path: string): string => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');
const evalsReadme = read('evals/README.md');
const readme = read('README.md');

const help = (...args: string[]): string => {
  const r = spawnSync(process.execPath, [cli, ...args, '--help'], { encoding: 'utf8' });
  expect(r.status).toBe(0);
  return r.stdout;
};

/** The commands, and the long flags of each, as the CLI itself lists them. */
function commands(): { name: string; flags: string[] }[] {
  const listing = help().split(/^Commands:\n/m)[1] ?? '';
  const names = listing
    .split('\n')
    .map((line) => /^ {2}([a-z][a-z-]*)\b/.exec(line)?.[1])
    .filter((n): n is string => n !== undefined && n !== 'help');
  return names.map((name) => ({
    name,
    flags: [...help(name).matchAll(/^ {2}(?:-\w, )?(--[a-z][a-z-]*)/gm)].map((m) => m[1]).filter((f) => f !== '--help'),
  }));
}

describe('evals/README.md', () => {
  const found = commands();

  test('the CLI lists commands to document', () => {
    expect(found.map((c) => c.name)).toEqual(expect.arrayContaining(['check-tasks', 'guards', 'run', 'pilot', 'narrow', 'posthoc', 'sample', 'agreement', 'report']));
  });

  test('documents every command of the eval CLI', () => {
    for (const { name } of found) expect(evalsReadme, `command ${name}`).toContain(`npm run eval -- ${name}`);
  });

  test('mentions every option of every command', () => {
    for (const { name, flags } of found) {
      for (const flag of flags) expect(evalsReadme, `${name} ${flag}`).toContain(flag);
    }
  });

  test("holds the owner's run order: six steps, in order", () => {
    const section = /^## The owner's run order\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evalsReadme)?.[1];
    expect(section).toBeDefined();
    const steps = [...section!.matchAll(/^(\d+)\. ([\s\S]*?)(?=^\d+\. |(?![\s\S]))/gm)];
    expect(steps.map((s) => s[1])).toEqual(['1', '2', '3', '4', '5', '6']);
    const body = steps.map((s) => s[2]);
    expect(body[0]).toContain('npm run eval -- pilot');
    expect(body[1]).toContain('npm run eval -- run');
    expect(body[1]).toContain('--runs 1');
    // the default selection is the twelve counted tasks: no list of ids is needed
    expect(body[1]).not.toContain('--tasks');
    expect(body[2].indexOf('npm run eval -- sample')).toBeGreaterThanOrEqual(0);
    expect(body[2].indexOf('npm run eval -- sample')).toBeLessThan(body[2].indexOf('ratings.csv'));
    expect(body[2].indexOf('ratings.csv')).toBeLessThan(body[2].indexOf('npm run eval -- agreement'));
    expect(body[3]).toContain('npm run eval -- run');
    expect(body[3]).toContain('--runs 2-5');
    expect(body[4].indexOf('npm run eval -- narrow')).toBeGreaterThanOrEqual(0);
    expect(body[4].indexOf('npm run eval -- narrow')).toBeLessThan(body[4].indexOf('npm run eval -- posthoc'));
    expect(body[5]).toContain('npm run eval -- report');
  });

  test("says the smoke task is not counted and names the pilot's tasks", () => {
    expect(evalsReadme).toContain('smoke task, not counted');
    expect(evalsReadme).toContain('(`plain-duration` and `conflict-hours`)');
  });

  test('says every model run is the owner\'s and outside npm test and CI', () => {
    expect(evalsReadme).toMatch(/started by the (repository )?owner/);
    expect(evalsReadme).toMatch(/not part of `npm test` or CI/);
  });

  test('writes the three hypotheses down before any run', () => {
    const section = /^## Written down before any run\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evalsReadme)?.[1] ?? '';
    expect(section).toContain('1. On silent-intent, quiet-constraint, regression and conflict tasks the `ivk`\n   arm has a lower false-done rate than the `harness` arm.');
    expect(section).toContain('2. On plain tasks the acceptance share does not differ between those two arms.');
    expect(section).toContain('3. The `ivk` arm costs more tokens and time; the report states how much.');
  });

  test('keeps the limits earlier tasks documented', () => {
    for (const text of ['Tokens: not enforced', 'forges a record', '"said so" is a floor', 'overshoot', 'GUARDS.md', 'never prints one']) {
      expect(evalsReadme, text).toContain(text);
    }
  });
});

describe('README.md', () => {
  test('links evals/README.md and evals/GUARDS.md and holds no results', () => {
    expect(readme).toContain('(evals/README.md)');
    expect(readme).toContain('(evals/GUARDS.md)');
    expect(readme).not.toMatch(/^## Evidence/m);
  });

  test('has an Evals subsection under Development', () => {
    // Development moved to docs/development.md, which the README links.
    expect(readme).toContain('(docs/development.md)');
    const development = read('docs/development.md');
    expect(development).toMatch(/^# Development$/m);
    expect(development).toMatch(/^## Evals$/m);
  });
});

describe('CLAUDE.md and CHANGES.md', () => {
  test('CLAUDE.md lists the check-tasks command', () => {
    expect(read('CLAUDE.md')).toContain('npm run eval -- check-tasks');
  });

  test('CHANGES.md says what it is for and leaves the freeze line to the first results pull request', () => {
    const changes = read('evals/CHANGES.md');
    expect(changes).toContain('Task set frozen at');
    expect(changes).toMatch(/first results pull request/);
  });

  test('CHANGES.md takes the freeze from the task-set commit the manifest records', () => {
    const changes = read('evals/CHANGES.md').replace(/\s+/g, ' ');
    expect(changes).toMatch(/task-set commit/);
    expect(changes).toMatch(/manifest/);
    expect(changes).not.toMatch(/merged the archive/);
  });
});

describe('what the owner must know before a model run', () => {
  const text = evalsReadme.replace(/\s+/g, ' ');

  test('the agent is not sandboxed: a machine or container kept for it', () => {
    expect(text).toMatch(/not sandboxed/);
    expect(text).toMatch(/container/);
  });

  test('on Windows --executable points at the .js entry, not claude.cmd', () => {
    expect(text).toMatch(/claude\.cmd/);
    expect(text).toMatch(/cli\.js/);
  });

  test('the Claude Code version is pinned for the whole run', () => {
    expect(text).toMatch(/[Pp]in the Claude Code version/);
  });

  test('step 6 saves the report as report.md in the results folder', () => {
    expect(text).toMatch(/> evals\/results\/<date>-<model>\/report\.md/);
  });

  test('saved transcripts carry temporary paths with the user name', () => {
    expect(text).toMatch(/user name/);
  });

  test('exit code 70 is a fault in the runner', () => {
    expect(text).toMatch(/`70`/);
  });

  test('the baseline prompts hold the request; the openintend arm gets it as the approved intent', () => {
    expect(text).toMatch(/approved intent file is the request/);
    expect(text).toMatch(/docs\/requirements\.md/);
  });
});

// A check narrowed with `-t "a|b"` passes when only some alternatives match, so a renamed test would
// silently drop out of `ivk verify`. Every alternative must be found in the file it names.
const EVALS_SPEC = ['ivk/intents/evals/spec.md', 'ivk/changes/adoption-evals/specs/evals/spec.md'].find((p) => existsSync(join(root, p)));

/** The checks of an evals spec: the test file each runs and its `-t` pattern, if any. */
function evalsChecks(spec: string): Array<[file: string, pattern: string | undefined]> {
  return [...spec.matchAll(/^- CHECK: `npx vitest run (tests\/evals\/[a-z-]+\.test\.ts)(?: -t "([^"`]+)")?`$/gm)].map((m) => [m[1], m[2]]);
}

/**
 * Every check of the spec this test cannot read (a `CHECK: none` line is no check), every file a
 * check runs that is not there, and every title that is not a test of its file.
 */
function missingChecks(spec: string): string[] {
  const missing: string[] = [];
  for (const [line, rest] of spec.matchAll(/^- CHECK:(.*)$/gm)) {
    if (/^ none\b/.test(rest) || evalsChecks(line).length === 1) continue;
    missing.push(`not an evals check this test can read: ${rest.trim()}`);
  }
  for (const [file, pattern] of evalsChecks(spec)) {
    if (!existsSync(join(root, file))) {
      missing.push(`${file} does not exist`);
      continue;
    }
    const source = read(file);
    for (const part of (pattern ?? '').split('|').filter((p) => p !== '')) {
      // A title made by test.each starts with a placeholder: `$id is sound` runs as `handover is sound`.
      const tail = part.slice(part.indexOf(' ') + 1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const found = source.includes(part) || new RegExp(`['"\`](\\$\\w+|%s)[,:]? ${tail}`).test(source);
      if (!found) missing.push(`${file}: ${part}`);
    }
  }
  return missing;
}

test('every narrowed check of the evals spec still names a test of its file', () => {
  expect(EVALS_SPEC).toBeDefined();
  const spec = read(EVALS_SPEC!);
  // A floor, not a count: every archive into evals adds checks to the canonical spec.
  expect(evalsChecks(spec).length).toBeGreaterThan(0);
  expect(evalsChecks(spec).filter(([, pattern]) => pattern !== undefined).length).toBeGreaterThan(0);
  expect(missingChecks(spec)).toEqual([]);
});

test('a check of the evals spec that names a missing file or a missing test title is caught', () => {
  const broken = [
    read(EVALS_SPEC!),
    '- CHECK: `npx vitest run tests/evals/no-such-file.test.ts`',
    '- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "no test has this title"`',
  ].join('\n');
  expect(missingChecks(broken)).toEqual(['tests/evals/no-such-file.test.ts does not exist', 'tests/evals/workspace.test.ts: no test has this title']);
});

test('a check of the evals spec this test cannot read is named, not skipped; a CHECK: none line is no check', () => {
  const unread = [
    read(EVALS_SPEC!),
    "- CHECK: `npx vitest run tests/evals/docs.test.ts -t 'a title in single quotes'`",
    '- CHECK: `npx vitest run tests/other.test.ts`',
    '- CHECK: `node bin/ivk.js validate`',
    '- CHECK: npx vitest run tests/evals/docs.test.ts',
    '- CHECK: none (seen in the diff)',
  ].join('\n');
  expect(missingChecks(unread)).toEqual([
    "not an evals check this test can read: `npx vitest run tests/evals/docs.test.ts -t 'a title in single quotes'`",
    'not an evals check this test can read: `npx vitest run tests/other.test.ts`',
    'not an evals check this test can read: `node bin/ivk.js validate`',
    'not an evals check this test can read: npx vitest run tests/evals/docs.test.ts',
  ]);
});

describe('the red rule in evals/README.md', () => {
  const section = /^## The red rule\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evalsReadme)?.[1] ?? '';
  const flat = section.replace(/\s+/g, ' ');

  test('red rule: the three hypotheses are written in the words the report decides, before the command that runs the setting', () => {
    const written = flat.indexOf('Written before any model run with the red rule');
    expect(written).toBeGreaterThanOrEqual(0);
    for (const h of redRuleHypotheses([], [])) {
      const at = flat.indexOf(`**${h.id}** ${h.text}`);
      expect(at, h.id).toBeGreaterThan(written);
      expect(at, h.id).toBeLessThan(flat.indexOf('npm run eval -- run --setting red-rule'));
    }
    expect(flat).toContain(`${RED_RULE_TOKEN_MULTIPLE} times`);
  });

  test('red rule: helping, not helping and costing more than it gives are each named, and a null or negative result is reported like a positive one', () => {
    for (const words of ['helping', 'not helping', 'costing more than it gives', 'null or negative']) expect(flat, words).toContain(words);
  });

  test('red rule: the setting, its results folder and rounds are documented', () => {
    expect(evalsReadme).toContain('<out>/settings/<setting>/<task>/<n>/');
    expect(flat).toMatch(/[Rr]ounds are the times the stop rule told the agent to continue/);
    expect(evalsReadme.replace(/\s+/g, ' ')).toMatch(/Cost, Red rule, Self-review against baseline, Verifier against self-review, Spec skill, Narrow evals/);
  });
});

describe('the verifier settings', () => {
  const section = /^## The verifier settings\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evalsReadme)?.[1] ?? '';
  /** Words that belong to a verifier: none may appear in the product or its instructions. */
  const VERIFIER = /verifier|second agent|subagent|sub-agent|--agents|reviewer agent/i;

  test('verifier hypotheses: written before any run, with the token multiple as a number, and decided by the report', () => {
    const written = /^### Written down before any run of the three settings\n([\s\S]*?)(?=^### |(?![\s\S]))/m.exec(section)?.[1] ?? '';
    for (const h of verifierHypotheses([], [], [])) {
      expect(written, h.id).toMatch(new RegExp(`^- \\*\\*${h.id}\\*\\* `, 'm'));
    }
    const flat = written.replace(/\s+/g, ' ');
    expect(flat).toMatch(/helps/);
    expect(flat).toMatch(/does not help/);
    expect(flat).toMatch(/costs more than it gives/);
    // the multiple the report decides with is the one the README states
    expect(flat).toContain(`${TOKEN_MULTIPLE} times the \`baseline\` tokens`);
    expect(flat).toMatch(/the report says which held/);
    // every hypothesis the report decides is one of these
    expect(verifierHypotheses([], [], []).map((h) => h.id)).toEqual(['V1', 'V2', 'V3']);
  });

  test('no verifier in the product: src, the instructions and the product files have none', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
    for (const file of walk('src')) expect(read(file), file).not.toMatch(VERIFIER);
    for (const artefact of ['intent', 'delta', 'spec', 'design', 'tasks', 'fidelity', 'loop', 'elicit']) {
      const r = spawnSync(process.execPath, [join(root, 'bin/ivk.js'), 'instructions', artefact], { encoding: 'utf8' });
      expect(r.status, artefact).toBe(0);
      expect(r.stdout, artefact).not.toMatch(VERIFIER);
    }
    // no agent definition file: the second agent is defined by the evals' adapter for one run
    expect(existsSync(join(root, '.claude/agents'))).toBe(false);
    expect(existsSync(join(root, 'agents'))).toBe(false);
    // a setting asks a person for nothing the baseline does not
    for (const name of ['self-review', 'verifier']) {
      expect(read(`evals/prompts/${settingFor(name).instruction}`), name).not.toMatch(/owner|person|ivk (approve|accept)/i);
    }
  }, 60_000);

  test('no verifier recipe in README.md before the result', () => {
    // README.md and the pages under docs/ it links to.
    const docs = documentation();
    expect(docs).not.toMatch(/--agents|subagent|Agent tool|reviewer agent|`reviewer`/i);
    expect(docs).not.toMatch(/^#+ .*verifier/im);
    expect(section.replace(/\s+/g, ' ')).toMatch(/`README\.md` prints no verifier recipe/);
  });
});

test('spec-skill setting: the hypotheses, the limits and the log are written before any run', () => {
  const part = /^## The spec skill\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evalsReadme)?.[1] ?? '';
  const flat = part.replace(/\s+/g, ' ');
  const written = flat.indexOf('Written before any model run with the spec skill');
  expect(written).toBeGreaterThanOrEqual(0);
  const command = flat.indexOf('npm run eval -- run --setting spec-skill');
  expect(command).toBeGreaterThan(written);
  for (const h of specSkillHypotheses([], [])) {
    const at = flat.indexOf(`**${h.id}** ${h.text}`);
    expect(at, h.id).toBeGreaterThan(written);
    expect(at, h.id).toBeLessThan(command);
  }
  for (const words of ['helping', 'not helping', 'costing more than it gives', 'null or negative', `${SPEC_SKILL_TOKEN_MULTIPLE} times`, 'spec skill not taken up', 'skillUses']) {
    expect(flat, words).toContain(words);
  }
  expect(flat).toMatch(/already names `ivk instructions spec`.*understate/);
  const log = /^## .*\(agent-skills\)\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(read('evals/CHANGES.md'))?.[1] ?? '';
  expect(log).toContain('spec-skill');
  expect(log).toMatch(/not measured yet/);
});
