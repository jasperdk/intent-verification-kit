import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { repoRoot } from '../../evals/src/paths.js';
import { RED_RULE_TOKEN_MULTIPLE, redRuleHypotheses } from '../../evals/src/stats.js';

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
    expect(section).toContain('1. On silent-intent, quiet-constraint, regression and conflict tasks the `openintend`\n   arm has a lower false-done rate than the `harness` arm.');
    expect(section).toContain('2. On plain tasks the acceptance share does not differ between those two arms.');
    expect(section).toContain('3. The `openintend` arm costs more tokens and time; the report states how much.');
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
    const development = readme.slice(readme.indexOf('\n## Development\n'), readme.indexOf('\n## License'));
    expect(development).toMatch(/^### Evals$/m);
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
// silently drop out of `openintend verify`. Every alternative must be found in the file it names.
test('every narrowed check of the evals spec still names a test of its file', () => {
  const spec = ['openintend/intents/evals/spec.md', 'openintend/changes/adoption-evals/specs/evals/spec.md'].find((p) => existsSync(join(root, p)));
  expect(spec).toBeDefined();
  const checks = [...read(spec!).matchAll(/^- CHECK: `npx vitest run (tests\/evals\/[a-z-]+\.test\.ts)(?: -t "([^"`]+)")?`$/gm)];
  expect(checks.length).toBe(21);
  const missing: string[] = [];
  for (const [, file, pattern] of checks) {
    const source = read(file);
    for (const part of (pattern ?? '').split('|').filter((p) => p !== '')) {
      // A title made by test.each starts with a placeholder: `$id is sound` runs as `handover is sound`.
      const tail = part.slice(part.indexOf(' ') + 1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const found = source.includes(part) || new RegExp(`['"\`](\\$\\w+|%s)[,:]? ${tail}`).test(source);
      if (!found) missing.push(`${file}: ${part}`);
    }
  }
  expect(missing).toEqual([]);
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
    expect(evalsReadme).toMatch(/Cost, Red rule, Narrow evals/);
  });
});
