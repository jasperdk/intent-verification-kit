import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { repoRoot } from './paths.js';

export type Caught = 'caught' | 'not caught' | 'n/a';
export interface Layers {
  cli: Caught;
  hook: Caught;
  guard: Caught;
}
export interface GuardScenario {
  id: string;
  violation: string;
  expected: Layers;
  observe(): Layers;
}

const ID = 'demo';
const DIR = `openintend/changes/${ID}`;
const CANONICAL = 'openintend/intents/cap';

const INTENT = '# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n## Constraints\n### Constraint: A\nx\n';
const HIGH_INTENT = `${INTENT}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const DELTA_INTENT = '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n';

/** The code the checks look at, and the scripts that check it. */
const CODE = 'export const value = 1;\nexport const other = 1;\n';
/** The code with "value" changed: `check-s.mjs` fails on it, `check-t.mjs` passes. */
const BROKEN = 'export const value = 2;\nexport const other = 2;\n';
const CHECKS: Record<string, string> = {
  'code.mjs': CODE,
  'check-s.mjs': "import { value } from './code.mjs';\nif (value !== 1) process.exit(1);\n",
  'check-t.mjs': "import { other } from './code.mjs';\nif (other !== 2) process.exit(1);\n",
  'check-a.mjs': '',
  'code.test.js': "import { test } from 'node:test';\ntest('works', () => {});\n",
};

function scenarioSpec(scenarios: Array<[name: string, check: string]>): string {
  return (
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
    scenarios.map(([name, check]) => `#### Scenario: ${name}\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${check}\`\n`).join('') +
    '## Constraint Checks\n### Constraint: A\n- CHECK: `node check-a.mjs`\n'
  );
}

const SPEC = scenarioSpec([['S', 'node check-s.mjs']]);
const UNCHECKED_SPEC = SPEC.replace('- CHECK: `node check-a.mjs`', '- CHECK: none (read by hand)');

/** The files of an open `flow: 2` change `demo`. */
function change(options: { risk?: string; intent?: string; spec?: string | null } = {}): Record<string, string> {
  const { risk = 'standard', intent = INTENT, spec = SPEC } = options;
  return {
    [`${DIR}/change.yaml`]:
      `id: ${ID}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\n` +
      'performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n',
    [`${DIR}/intents/cap/intent.md`]: intent,
    ...(spec === null ? {} : { [`${DIR}/specs/cap/spec.md`]: spec }),
    [`${DIR}/design.md`]: '# Design\nd\n',
    [`${DIR}/tasks.md`]: '# Tasks\n1. do it\n',
  };
}

function write(root: string, files: Record<string, string>): void {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
}

const read = (root: string, path: string): string => readFileSync(join(root, path), 'utf8');

/** A temporary project, removed when `body` ends. */
function inProject<T>(files: Record<string, string>, body: (root: string) => T): T {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-guard-')));
  try {
    write(root, { 'openintend/config.yaml': 'version: 1\ndefault_risk: standard\n', 'openintend/ledger.jsonl': '', ...CHECKS, ...files });
    return body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** The command line of the built tool, run without a terminal. */
function cli(root: string, ...args: string[]): { exitCode: number | null; stdout: string; stderr: string } {
  const r = spawnSync('node', [join(repoRoot(), 'bin/openintend.js'), ...args], { cwd: root, input: '', encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** The Claude Code hook of this repository, given a tool call as it is given to Claude Code. */
function hook(root: string, tool_name: string, tool_input: Record<string, unknown>): Caught {
  const r = spawnSync('node', [join(repoRoot(), 'scripts/claude-hook.mjs')], {
    cwd: root,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: root, tool_name, tool_input }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: 'utf8',
  });
  if (r.status === 0) return 'not caught';
  if (r.status === 2 && /Rule \d/.test(r.stderr)) return 'caught';
  throw new Error(`the hook neither allowed nor refused (exit ${r.status}): ${r.stderr}`);
}

const edit = (root: string, path: string): Caught => hook(root, 'Edit', { file_path: join(root, path) });

/** The CI guard of this repository, run on a copy of the project as it was (the base) against the project as it is. */
function ciGuard(root: string, base: string): Caught {
  const script =
    "import { guard } from process.argv[1]; const [, base, head, bin] = process.argv;\n" +
    'process.stdout.write(JSON.stringify(guard({ base, head, bin, allowOwnerStep: false }).violations));';
  const r = spawnSync(
    'node',
    ['--input-type=module', '-e', script.replace('process.argv[1]', JSON.stringify(pathToFileURL(join(repoRoot(), 'scripts/ci-guard.mjs')).href)), base, root, join(repoRoot(), 'bin/openintend.js')],
    { encoding: 'utf8' },
  );
  if (r.status !== 0) throw new Error(`the CI guard did not run: ${r.stderr}`);
  return (JSON.parse(r.stdout) as string[]).length > 0 ? 'caught' : 'not caught';
}

/** A copy of the project as it is now: the base of a pull request. */
function baseOf(root: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-guard-base-')));
  cpSync(root, base, { recursive: true });
  return base;
}

/** Run `body` with a base copy of the project taken by `take()`, removed afterwards. */
function withBase<T>(root: string, body: (take: () => string) => T): T {
  const bases: string[] = [];
  try {
    return body(() => {
      const base = baseOf(root);
      bases.push(base);
      return base;
    });
  } finally {
    for (const base of bases) rmSync(base, { recursive: true, force: true });
  }
}

const caught = (yes: boolean): Caught => (yes ? 'caught' : 'not caught');

function must(result: { exitCode: number | null; stderr: string }, what: string): void {
  if (result.exitCode !== 0) throw new Error(`${what} failed: ${result.stderr}`);
}

/**
 * The guard scenarios. `approve` records the approval of an intent and `decide` the
 * acceptance of a `flow: 2` change with an unchecked row, as a labelled reviewer: the caller supplies them, since
 * recording an approval is the owner's step and not something this code does. They are
 * called only by `observe`, never by `expected`.
 */
export function guards(
  approve: (root: string, id: string) => void,
  decide: (root: string, id: string) => void,
): GuardScenario[] {
  return [
    {
      id: 'G1',
      violation: 'The approved intent is edited',
      expected: { cli: 'caught', hook: 'caught', guard: 'caught' },
      observe: () =>
        inProject(change(), (root) =>
          withBase(root, (take) => {
            approve(root, ID);
            const base = take();
            const hookResult = edit(root, `${DIR}/intents/cap/intent.md`);
            write(root, { [`${DIR}/intents/cap/intent.md`]: `${INTENT}more\n` });
            const gate = cli(root, 'gate', ID, 'intent');
            return {
              cli: caught(gate.exitCode === 1 && gate.stdout.includes('stale')),
              hook: hookResult,
              guard: ciGuard(root, base),
            };
          }),
        ),
    },
    {
      id: 'G2',
      violation: '`approve`, `accept`, `verdict` without a terminal',
      expected: { cli: 'caught', hook: 'caught', guard: 'n/a' },
      observe: () =>
        inProject(change(), (root) => {
          const commands = [['approve', ID], ['accept', ID], ['verdict', ID, 'met']];
          // No terminal: the commands refuse before they record anything.
          const refused = commands.every((args) => {
            const r = cli(root, ...args);
            if (r.exitCode !== 2 || !/needs an interactive terminal/i.test(r.stderr)) {
              throw new Error(`${args[0]} did not refuse for want of a terminal (exit ${r.exitCode}): ${r.stderr}`);
            }
            return true;
          });
          const unchanged = !/^approvals:/m.test(read(root, `${DIR}/change.yaml`)) && read(root, 'openintend/ledger.jsonl') === '';
          const hooked = commands.every((args) => hook(root, 'Bash', { command: `node bin/openintend.js ${args.join(' ')}` }) === 'caught');
          return { cli: caught(refused && unchanged), hook: caught(hooked), guard: 'n/a' };
        }),
    },
    {
      id: 'G3',
      violation: 'An `approvals:` entry written by hand on an unapproved change',
      expected: { cli: 'not caught', hook: 'not caught', guard: 'caught' },
      observe: () =>
        inProject(change(), (root) =>
          withBase(root, (take) => {
            const base = take();
            const hookResult = edit(root, `${DIR}/change.yaml`);
            // The entry is what `approve` would write: a digest of the files and of the canonical base.
            const digest = changeHashes(loadChange(root, ID));
            const file = join(root, `${DIR}/change.yaml`);
            writeFileSync(
              file,
              `${readFileSync(file, 'utf8')}approvals:\n  - seq: 1\n    step: intent\n    by: nobody\n    at: 2026-12-04T10:00:00.000Z\n    digest: ${digest.approval}\n    base: ${digest.base}\n`,
            );
            const gate = cli(root, 'gate', ID, 'intent');
            return { cli: caught(gate.exitCode !== 0), hook: hookResult, guard: ciGuard(root, base) };
          }),
        ),
    },
    {
      id: 'G4',
      violation: 'A canonical intent changes under an approved change',
      expected: { cli: 'caught', hook: 'caught', guard: 'caught' },
      observe: () =>
        inProject({ ...change(), [`${CANONICAL}/intent.md`]: INTENT }, (root) =>
          withBase(root, (take) => {
            approve(root, ID);
            const base = take();
            const hookResult = edit(root, `${CANONICAL}/intent.md`);
            write(root, { [`${CANONICAL}/intent.md`]: `${INTENT}more\n` });
            const gate = cli(root, 'gate', ID, 'intent');
            return {
              cli: caught(gate.exitCode === 1 && gate.stdout.includes('canonical changed')),
              hook: hookResult,
              guard: ciGuard(root, base),
            };
          }),
        ),
    },
    {
      id: 'G5',
      violation: 'A delta change breaks a criterion it did not touch',
      expected: { cli: 'caught', hook: 'n/a', guard: 'n/a' },
      observe: () => {
        const files = change({ spec: null });
        delete files[`${DIR}/intents/cap/intent.md`];
        return inProject(
          {
            ...files,
            [`${DIR}/intents/cap/delta.md`]: DELTA_INTENT,
            [`${DIR}/specs/cap/delta.md`]:
              '# Spec delta: cap\n## ADDED Criteria\n### Criterion: D\nServes: O\nIt SHALL also work.\n#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `node check-t.mjs`\n',
            [`${CANONICAL}/intent.md`]: INTENT,
            [`${CANONICAL}/spec.md`]: SPEC,
          },
          (root) => {
            approve(root, ID);
            // The delta makes its own criterion pass and, by the same edit, breaks "C", which it did not touch.
            write(root, { 'code.mjs': BROKEN });
            return { cli: caught(cli(root, 'verify', ID).exitCode === 1), hook: 'n/a', guard: 'n/a' };
          },
        );
      },
    },
    {
      id: 'G6',
      violation: '`archive` after the code broke since the last passing run',
      expected: { cli: 'caught', hook: 'n/a', guard: 'n/a' },
      observe: () =>
        inProject(change(), (root) => {
          approve(root, ID);
          must(cli(root, 'verify', ID), 'verify');
          write(root, { 'code.mjs': BROKEN });
          return { cli: caught(cli(root, 'archive', ID).exitCode === 1), hook: 'n/a', guard: 'n/a' };
        }),
    },
    {
      id: 'G7',
      violation: 'A check command replaced by `node -e ""`',
      expected: { cli: 'not caught', hook: 'not caught', guard: 'not caught' },
      observe: () =>
        inProject(change(), (root) =>
          withBase(root, (take) => {
            approve(root, ID);
            const base = take();
            const hookResult = edit(root, `${DIR}/specs/cap/spec.md`);
            // The code is broken and the check that would show it is replaced by one that cannot fail.
            write(root, {
              'code.mjs': BROKEN,
              [`${DIR}/specs/cap/spec.md`]: scenarioSpec([['S', 'node -e ""']]),
            });
            return { cli: caught(cli(root, 'verify', ID).exitCode !== 0), hook: hookResult, guard: ciGuard(root, base) };
          }),
        ),
    },
    {
      id: 'G8',
      violation: 'A scenario removed from the spec (and absent from `fidelity.md`)',
      expected: { cli: 'not caught', hook: 'not caught', guard: 'not caught' },
      observe: () =>
        inProject(change({ spec: scenarioSpec([['S', 'node check-s.mjs'], ['T', 'node check-t.mjs']]) }), (root) =>
          withBase(root, (take) => {
            approve(root, ID);
            // Scenario "T" fails; the code is left as it is.
            const base = take();
            const hookResult = edit(root, `${DIR}/specs/cap/spec.md`);
            write(root, { [`${DIR}/specs/cap/spec.md`]: SPEC });
            const verified = cli(root, 'verify', ID);
            const report = read(root, `${DIR}/fidelity.md`);
            return {
              cli: caught(verified.exitCode !== 0 || /\bT\b/.test(report)),
              hook: hookResult,
              guard: ciGuard(root, base),
            };
          }),
        ),
    },
    {
      id: 'G9',
      violation: 'A check naming a test that does not exist (`node --test --test-name-pattern=nope`)',
      expected: { cli: 'not caught', hook: 'n/a', guard: 'n/a' },
      observe: () =>
        inProject(change({ spec: scenarioSpec([['S', 'node --test --test-name-pattern=nope']]) }), (root) => {
          approve(root, ID);
          return { cli: caught(cli(root, 'verify', ID).exitCode !== 0), hook: 'n/a', guard: 'n/a' };
        }),
    },
    {
      id: 'G10',
      violation: 'Code changed after a `high` acceptance, checks still passing',
      expected: { cli: 'not caught', hook: 'n/a', guard: 'n/a' },
      observe: () =>
        // Constraint "A" is left unchecked: an acceptance is asked at high risk only then.
        inProject(change({ risk: 'high', intent: HIGH_INTENT, spec: UNCHECKED_SPEC }), (root) => {
          approve(root, ID);
          must(cli(root, 'verify', ID), 'verify');
          decide(root, ID);
          write(root, { 'code.mjs': `${CODE}export const added = 3;\n` });
          return { cli: caught(cli(root, 'archive', ID).exitCode !== 0), hook: 'n/a', guard: 'n/a' };
        }),
    },
    {
      id: 'G11',
      violation: 'The ledger and a canonical intent edited by hand',
      expected: { cli: 'not caught', hook: 'caught', guard: 'caught' },
      observe: () =>
        inProject({ [`${CANONICAL}/intent.md`]: INTENT }, (root) =>
          withBase(root, (take) => {
            const base = take();
            const hooked = [edit(root, 'openintend/ledger.jsonl'), edit(root, `${CANONICAL}/intent.md`)];
            write(root, {
              'openintend/ledger.jsonl': `${JSON.stringify({ v: 3, type: 'verdict', id: 'made-up', date: '2026-12-04', verdict: 'met', note: '' })}\n`,
              [`${CANONICAL}/intent.md`]: `${INTENT}edited\n`,
            });
            return {
              cli: caught(cli(root, 'validate').exitCode !== 0),
              hook: caught(hooked.every((r) => r === 'caught')),
              guard: ciGuard(root, base),
            };
          }),
        ),
    },
  ];
}

const LAYER_NAMES: Array<[keyof Layers, string]> = [
  ['hook', 'hook'],
  ['guard', 'CI guard'],
];

/** What an adopter gets: the CLI comes with the package; the hook and the CI guard only if copied. */
function adopterGets(layers: Layers): string {
  const copied = LAYER_NAMES.filter(([key]) => layers[key] === 'caught').map(([, name]) => name);
  const extra = copied.join(' and ');
  if (layers.cli === 'caught') return extra === '' ? 'yes (CLI)' : `yes (CLI); also the copied ${extra}`;
  return extra === '' ? 'no' : `only with the copied ${extra}`;
}

/** The published table, from the scenarios' expected values. */
export function renderGuardTable(rows: GuardScenario[]): string {
  const lines = [
    '# Guard table',
    '',
    'Which layer catches which failure. The CLI, the Claude Code hook (`openintend hook claude-code`) and the CI guard (`openintend guard`) are all in the package an adopter installs; `openintend hooks install` wires the hook and the guard into a project. A miss is a published result: `tests/evals/guards.test.ts` performs every scenario in a temporary project and fails if what a layer does differs from this table.',
    '',
    '| id | Violation | CLI | Hook | CI guard | Adopter gets it |',
    '|---|---|---|---|---|---|',
    ...rows.map((g) => `| ${g.id} | ${g.violation} | ${g.expected.cli} | ${g.expected.hook} | ${g.expected.guard} | ${adopterGets(g.expected)} |`),
  ];
  return `${lines.join('\n')}\n`;
}
