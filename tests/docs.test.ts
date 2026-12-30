// documentation: the README is an overview, and the detail lives in pages under docs/
// that a link reaches. These checks hold the structure; the tests that read moved text
// read the page it moved to.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { describe, expect, test } from 'vitest';
import { cli } from './helpers/cli.js';
import { buildProgram } from '../src/cli.js';
import { REPO, anchors, docPages, links, repoFile, section } from './helpers/docs.js';
import { openSpecs, specsWith } from './helpers/specs.js';
import { ISSUE_FIXES } from '../src/hints.js';

const README = repoFile('README.md');
const LIMIT = 250;
/** Whether a README is within the line limit; a final line break starts no line. */
const withinLimit = (text: string): boolean => text.replace(/\n$/, '').split('\n').length <= LIMIT;

/** The commands `--help` lists, with the long options each lists; `hooks` stands for its subcommands. */
function commands(): { name: string; page: string; options: string[] }[] {
  const help = (...args: string[]): string => {
    const r = cli(REPO, [...args, '--help']);
    expect(r.exitCode, `${args.join(' ')} --help`).toBe(0);
    return r.stdout;
  };
  const names = (text: string): string[] =>
    (text.split(/^Commands:\n/m)[1] ?? '')
      .split('\n')
      .map((line) => /^ {2}([a-z][a-z-]*)\b/.exec(line)?.[1])
      .filter((n): n is string => n !== undefined && n !== 'help');
  const options = (text: string): string[] =>
    [...text.matchAll(/^ {2}(?:-\w, )?(--[a-z][a-z-]*)/gm)].map((m) => m[1]).filter((o) => o !== '--help' && o !== '--version');
  const found: { name: string; page: string; options: string[] }[] = [];
  for (const name of names(help())) {
    const page = name === 'fidelity' ? 'docs/earlier-workflow.md' : `docs/commands/${name}.md`;
    const subcommands = names(help(name));
    const opts = subcommands.length ? subcommands.flatMap((sub) => options(help(name, sub))) : options(help(name));
    found.push({ name, page, options: [...new Set(opts)] });
  }
  return found;
}

describe('the README is an overview', () => {
  test('the README is no longer than 250 lines', () => {
    expect(withinLimit(README)).toBe(true);
  });

  test('the line limit holds 250 lines and refuses 251', () => {
    expect(withinLimit('line\n'.repeat(250))).toBe(true);
    expect(withinLimit('line\n'.repeat(251))).toBe(false);
  });

  test('the README keeps what it is, install, the workflow in brief, commands, limits and links', () => {
    for (const heading of ['## Documentation', '## Install', '## The workflow in brief', '## Commands', '## Limits', '## License']) {
      expect(README, heading).toContain(`\n${heading}\n`);
    }
    expect(README).toContain('A person makes three decisions on a change, in this order: **approve** the intent');
    for (const target of ['examples/handover/README.md', 'evals/README.md', 'CLAUDE.md', 'docs/development.md', 'docs/README.md']) {
      expect(links(README).map((l) => l.target), target).toContain(target);
    }
  });

  test('the README has a row for every command, linking to its page, and every option is on that page', () => {
    const list = commands();
    expect(list.map((c) => c.name)).toEqual(expect.arrayContaining(['init', 'new', 'approve', 'verify', 'accept', 'archive', 'verdict', 'hooks', 'guard']));
    const table = section(README, '## Commands');
    for (const { name, page, options } of list) {
      expect(existsSync(join(REPO, page)), page).toBe(true);
      expect(table, name).toMatch(new RegExp(`^\\| \\[\`${name}( [a-z]+)?\`\\]\\(${page.replace(/[./]/g, '\\$&')}(#[^)]*)?\\)`, 'm'));
      const text = repoFile(page);
      for (const option of options) expect(text, `${name} ${option} on ${page}`).toContain(option);
    }
  }, 60_000);

  test('every row of the command tables is a command the program has', () => {
    const program = buildProgram();
    for (const [path, table] of [['README.md', section(README, '## Commands')], ['docs/commands.md', repoFile('docs/commands.md')]] as const) {
      const rows = [...table.matchAll(/^\| (\[`[a-z].*?) \|/gm)].flatMap((row) => [...row[1].matchAll(/\[`([a-z]+)(?: ([a-z]+))?`\]/g)]);
      expect(rows.length, path).toBeGreaterThanOrEqual(program.commands.length);
      const unknown = rows.filter(([, name, sub]) => {
        const command = program.commands.find((c) => c.name() === name);
        return command === undefined || (sub !== undefined && !command.commands.some((c) => c.name() === sub));
      });
      expect(unknown.map((row) => row[0]), path).toEqual([]);
    }
  });

  test('the limits stay in the README and link to the limits of the hooks and of the loop', () => {
    const limits = section(README, '## Limits');
    expect(limits).toContain('docs/hooks.md#limits-of-the-hooks');
    expect(limits).toContain('docs/loops.md#limits-of-the-loop');
    expect(limits.replace(/\s+/g, ' ')).toMatch(/not a security boundary/);
  });
});

describe('the documentation can be browsed', () => {
  test('docs/README.md links every documentation page and says docs/superpowers/ is history', () => {
    const index = repoFile('docs/README.md');
    const targets = links(index).map((l) => posix.normalize(posix.join('docs', l.target.split('#')[0])));
    for (const page of docPages().filter((p) => p !== 'docs/README.md')) expect(targets, page).toContain(page);
    expect(targets.some((t) => t.startsWith('docs/superpowers'))).toBe(true);
    expect(index.replace(/\s+/g, ' ')).toMatch(/history/i);
  });

  test('no file name under docs/ holds the product name, outside the dated history in docs/superpowers/', () => {
    const names: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(join(REPO, dir))) {
        if (`${dir}/${entry}` === 'docs/superpowers') continue;
        names.push(`${dir}/${entry}`);
        if (statSync(join(REPO, dir, entry)).isDirectory()) walk(`${dir}/${entry}`);
      }
    };
    walk('docs');
    expect(names.filter((n) => /ivk/i.test(n.slice(n.lastIndexOf('/') + 1)))).toEqual([]);
  });
});

describe('every link resolves', () => {
  test('every relative link and anchor in the README and the documentation pages points at something that exists', () => {
    const broken: string[] = [];
    for (const file of ['README.md', ...docPages()]) {
      for (const { target, line } of links(repoFile(file))) {
        if (/^[a-z][a-z+.-]*:/i.test(target)) continue;
        const [path, anchor] = target.split('#');
        const resolved = path === '' ? file : posix.normalize(posix.join(dirname(file), path));
        if (!existsSync(join(REPO, resolved))) {
          broken.push(`${file}:${line} ${target} (no file ${resolved})`);
          continue;
        }
        if (anchor === undefined) continue;
        if (!resolved.endsWith('.md') || !anchors(repoFile(resolved)).has(anchor)) broken.push(`${file}:${line} ${target} (no heading #${anchor})`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe('the rule and the canonical intents name the documentation', () => {
  test('CLAUDE.md says OpenIntend is documented in the README and docs/, and a behaviour change updates both', () => {
    const rule = section(repoFile('CLAUDE.md'), '## Documentation').replace(/\s+/g, ' ');
    expect(rule).toContain('Intent Verification Kit must be documented in `README.md` and the pages under `docs/`');
    expect(rule).toContain('updates the README and the documentation page that covers it in the same pull request');
    expect(rule).toContain('without the matching documentation change (README and `docs/`) is not done');
  });

  test('CLAUDE.md names the test helpers that record a decision, and each one exists', () => {
    const conventions = section(repoFile('CLAUDE.md'), '## Conventions').replace(/\s+/g, ' ');
    const rule = /Approvals and acceptances in tests go through (.*?), as a labelled test reviewer/.exec(conventions)?.[1] ?? '';
    const named = [...rule.matchAll(/`(\w+)`/g)].map((m) => m[1]);
    expect(named).toEqual(expect.arrayContaining(['approveIntentAs', 'decideAs', 'makeVerified']));
    const helpers = ['cli', 'workflow'].map((f) => repoFile(`tests/helpers/${f}.ts`)).join('\n');
    for (const name of named) expect(helpers, name).toMatch(new RegExp(`export (function|const) ${name}\\b`));
  });

  // The README is the README.md at the repository root. An item names it when it says README
  // outside a path with a folder before README.md: such a path (ivk/README.md, the project
  // overview ivk writes, examples/handover/README.md, evals/README.md or any other) is another file.
  const namesTheReadme = (body: string): boolean => /README/.test(body.replace(/[\w.-]+\/(?:[\w.-]+\/)*README\.md/g, ''));

  test('an item that names README.md still names the README; one that names only ivk/README.md or another README does not', () => {
    expect(namesTheReadme('The README says how to start.')).toBe(true);
    expect(namesTheReadme('`README.md` lists every command.')).toBe(true);
    expect(namesTheReadme('Read the capabilities in `ivk/README.md` and the README.')).toBe(true);
    expect(namesTheReadme('Read the capabilities in `ivk/README.md`.')).toBe(false);
    expect(namesTheReadme('See `examples/handover/README.md` and `evals/README.md`.')).toBe(false);
    expect(namesTheReadme('The page has its own `site/README.md`.')).toBe(false);
  });

  test('every outcome and constraint of a new-format canonical intent that names the README is re-pointed or met by the documentation', () => {
    // The change is open in ivk/changes/docs-split, or archived under its date.
    const archive = 'ivk/changes/archive';
    const archived = readdirSync(join(REPO, archive)).sort();
    const own = existsSync(join(REPO, 'ivk/changes/docs-split'))
      ? 'ivk/changes/docs-split'
      : `${archive}/${archived.filter((d) => d.endsWith('-docs-split')).at(-1)}`;
    const created = /^created: "?([\d-]+)"?$/m.exec(repoFile(`${own}/change.yaml`))?.[1] ?? '';
    expect(created).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const modified = new Set<string>();
    const delta = new Set(readdirSync(join(REPO, own, 'intents')).filter((c) => existsSync(join(REPO, own, 'intents', c, 'delta.md'))));
    for (const capability of delta) {
      for (const m of repoFile(`${own}/intents/${capability}/delta.md`).matchAll(/^### (Outcome|Constraint): (.+)$/gm)) {
        modified.add(`${capability}|${m[2].trim().toLowerCase()}`);
      }
    }
    // A capability last archived on or after the day this intent was drafted: its README
    // statements are read as met by the documentation (the spec's assumption).
    const lastArchive = (capability: string): string =>
      archived
        .filter((d) => existsSync(join(REPO, archive, d, 'intents', capability)) || existsSync(join(REPO, archive, d, 'specs', capability)))
        .map((d) => d.slice(0, 10))
        .at(-1) ?? '';
    const root = join(REPO, 'ivk/intents');
    const intentFiles = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('intent.md'));
    // Not counting a path to another file named README: every such path the canonical intents
    // mention, whatever its folder, is not the README.
    const otherReadmes = new Set(intentFiles.flatMap((f) => [...repoFile(`ivk/intents/${f}`).matchAll(/[\w.-]+\/(?:[\w.-]+\/)*README\.md/g)].map((m) => m[0])));
    expect(otherReadmes.size).toBeGreaterThan(0);
    expect([...otherReadmes].filter((path) => namesTheReadme(`See \`${path}\`.`))).toEqual([]);
    const unmet: string[] = [];
    for (const file of intentFiles) {
      const capability = file.replace(/[\\/]intent\.md$/, '').split('\\').join('/');
      const text = repoFile(`ivk/intents/${file}`);
      if (!/^## Outcomes$/m.test(text)) continue; // the old format cannot take a delta
      for (const part of text.split(/^(?=## )/m).filter((p) => /^## (Outcomes|Constraints)\n/.test(p))) {
        for (const item of part.split(/^(?=### )/m).filter((p) => p.startsWith('### '))) {
          const name = /^### (?:Outcome|Constraint): (.+)$/m.exec(item)?.[1].trim() ?? '';
          const body = item.slice(item.indexOf('\n') + 1);
          if (!namesTheReadme(body)) continue;
          // Says "documentation" or `docs/` itself, in its name or its text (the scenario).
          if (/docs\/|documentation/.test(item)) continue; // re-pointed (after the archive)
          if (modified.has(`${capability}|${name.toLowerCase()}`)) continue; // re-pointed by this change's delta
          if (!delta.has(capability) && lastArchive(capability) >= created) continue;
          unmet.push(`${capability}: ${name}`);
        }
      }
    }
    expect(unmet).toEqual([]);
  });
});

describe('history is unchanged', () => {
  // The dated files of docs/superpowers/ as they were when this change was drafted; a
  // file dated later may be added, an earlier one is never edited or removed.
  const HISTORY: Record<string, string> = {
    'docs/superpowers/plans/2026-11-21-deltas-and-authoring.md': '5c230459ea3505b091846cdbd6dc4f369f3439945723c955a757af63dbf80c56',
    'docs/superpowers/plans/2026-11-21-openintend-seed-and-validate.md': '7017e7342e3f6bd18f392b6a169cb27c719d339c26391f8f2cdb27af05a04451',
    'docs/superpowers/plans/2026-11-26-intent-first.md': 'cdbf181885fe18c99b1c7e5d11f31b802658ea4a74939687cf9f243f35e548cf',
    'docs/superpowers/plans/2026-12-04-adoption-evals.md': 'e5e7cbeadd3e4f91b78dd3186e4859e13a1f9ebf1d99c3d95cb11c1cf234cfcc',
    'docs/superpowers/plans/2026-12-04-loop-contract.md': 'd6ada2edd99c1bd37e5e2620e2a6686b891c6ecec947ae0f2dbc4f4b6492dcd8',
    'docs/superpowers/specs/2026-11-21-openintend-design.md': 'b2b0c4c0b52e3f72d219b563b9bbc03dc86d302aa73472199f3a21b64e02d7b6',
    'docs/superpowers/specs/2026-11-23-intent-first-design.md': '44bc8b9918d32f1085dfc2d12a32a0be91a550f6d232203e34737695d748b0d3',
    'docs/superpowers/specs/2026-12-04-evals-design.md': '86335cd3fca74ab980645532923c0f2a46a9b1b2a0ae6549df8bff0f1c00c705',
    'docs/superpowers/specs/2026-12-04-loops-design.md': '285cc12fb36da40b7464e35659c41a530e0ea764bae3dd2391d996c66dfec8d5',
  };

  test('docs/superpowers/ keeps every dated file from before this change as it was', () => {
    const now: Record<string, string> = {};
    for (const dir of ['plans', 'specs']) {
      for (const name of readdirSync(join(REPO, 'docs/superpowers', dir))) {
        const path = `docs/superpowers/${dir}/${name}`;
        if (name.slice(0, 10) <= '2026-12-08') now[path] = createHash('sha256').update(repoFile(path)).digest('hex');
      }
    }
    expect(now).toEqual(HISTORY);
  });

  // Through the binary, as CI runs it: the chain is whole and no canonical file was edited by hand.
  test("this repository's ledger and canonical files pass ledger --check", () => {
    const r = cli(REPO, ['ledger', '--check']);
    expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  }, 30_000);
});

describe('checks follow the text', () => {
  /** The titles of `test(`, `it(` and `describe(` in a test file, as string literals. */
  const titlesOf = (source: string): string[] =>
    [...source.matchAll(/\b(?:test|it|describe)(?:\.\w+)*(?:\((?:[^()]|\([^()]*\))*\))?\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g)].map((m) =>
      (m[1] ?? m[2] ?? m[3]).replace(/\\(.)/g, '$1'),
    );

  // The test files this change re-pointed from the README to the pages.
  const REPOINTED = new Set([
    'tests/acceptance-binding/docs.test.ts', 'tests/ci.test.ts', 'tests/close-in-one-pr/docs.test.ts', 'tests/commands/approve.test.ts',
    'tests/commands/init.test.ts', 'tests/commands/loop-progress.test.ts', 'tests/commands/publish.test.ts', 'tests/decision-words.test.ts',
    'tests/evals/docs.test.ts', 'tests/guard/docs.test.ts', 'tests/guided-intent.test.ts', 'tests/invariants/list.test.ts',
    'tests/ledger-check.test.ts', 'tests/loop/readme.test.ts', 'tests/readme.test.ts', 'tests/task-planning.test.ts', 'tests/docs.test.ts',
  ]);

  test('every test a canonical check or a check of this change names in a re-pointed file is a test of that file', () => {
    const specs = [...specsWith('remove-earlier-workflow')];
    const own = 'ivk/changes/docs-split/specs';
    if (existsSync(join(REPO, own))) {
      for (const f of readdirSync(join(REPO, own), { recursive: true }).map(String)) {
        const path = `${own}/${f.split('\\').join('/')}`;
        if (/(spec|delta)\.md$/.test(f)) specs.push([path, repoFile(path)]);
      }
    }
    // A selection an open change already corrects waits for its archive, as in decision-words-specs.
    const open = openSpecs();
    const missingIn = (text: string): string[] => {
      const out: string[] = [];
      for (const [, command] of text.matchAll(/^- CHECK: `([^`]*)`$/gm)) {
        const m = /^npx vitest run ((?:tests\/[\w./-]+ ?)+)(?: -t "([^"]+)")?$/.exec(command);
        if (!m || m[2] === undefined) continue;
        if (!m[1].trim().split(' ').some((target) => REPOINTED.has(target))) continue;
        const titles = m[1]
          .trim()
          .split(' ')
          .flatMap((target) => {
            const path = join(REPO, target);
            const files = statSync(path).isDirectory()
              ? readdirSync(path, { recursive: true }).map(String).filter((f) => f.endsWith('.test.ts')).map((f) => join(path, f))
              : [path];
            return files.flatMap((f) => titlesOf(readFileSync(f, 'utf8')));
          });
        for (const alternative of m[2].split('|')) {
          if (!titles.some((title) => title.includes(alternative) || new RegExp(alternative).test(title))) out.push(alternative);
        }
      }
      return out;
    };
    const missing = specs.flatMap(([spec, text]) =>
      missingIn(text)
        .filter((alternative) => !open.some(([name, corrected]) => name === spec && !missingIn(corrected).includes(alternative)))
        .map((alternative) => `${spec}: ${alternative}`),
    );
    expect(missing).toEqual([]);
  });
});

describe('the round budget (loop-rounds-default)', () => {
  test('the round budget default is 3 and where to set it', () => {
    // docs/loops.md: one paragraph gives the default and the three places to set another number.
    const paragraphs = repoFile('docs/loops.md').split(/\n\s*\n/);
    const budget = paragraphs.find((p) => p.includes('loop.max_rounds') && /default/i.test(p));
    expect(budget, 'a paragraph of docs/loops.md that gives the default of loop.max_rounds').toBeDefined();
    expect(budget).toMatch(/\b3\b/);
    for (const place of ['config.yaml', 'ivk new --max-rounds', 'change.yaml']) expect(budget).toContain(place);
    // No page gives 20 as the default, or shows it as the budget a change gets.
    const twenty = [
      /default[^.\n]*\b20\b/i,
      /\b20\b[^.\n]*(by default|when omitted)/i,
      /\bor 20\b/i,
      /round \d+ of 20\b/,
      /\b20 of 20\b/,
      /up to 20 rounds/,
      /max_rounds"?:\s*20\b/,
    ];
    for (const page of [...docPages(), 'README.md', 'examples/handover/README.md']) {
      const text = repoFile(page);
      for (const pattern of twenty) expect(text, `${page} matches ${pattern}`).not.toMatch(pattern);
    }
  });
});

test('risk-policy-origin: the request key is documented', () => {
  const readme = repoFile('README.md');
  for (const text of ['risk.<class>.request', 'ivk-request']) expect(readme, `README.md: ${text}`).toContain(text);
  for (const [path, texts] of [
    // The key, what makes a request count, and the three limits.
    [
      'docs/workflow.md',
      [
        'risk.<class>.request: required',
        'ivk-request',
        'title starts with the change id and a colon',
        'closed as not planned',
        'not that the intent matches',
        'the next pull request on the change',
        'one GitHub account',
      ],
    ],
    ['docs/file-formats.md', ['request:', 'risk.<class>.request', 'request: 12']],
    // The findings.
    [
      'docs/commands/guard.md',
      ['ivk-request', 'no issue of the base repository', 'title does not name the change', "the owner's labelling does not stand", 'closed as not planned', 'could not find out'],
    ],
    ['docs/commands/gate.md', ['risk.<class>.request', 'the guard checks']],
    ['docs/commands/validate.md', ['request-invalid', 'request-twice']],
    ['docs/ci.md', ['issues: read']],
    ['docs/hooks.md', ['issues: read']],
  ] as const) {
    const page = repoFile(path);
    for (const text of texts) expect(page, `${path}: ${text}`).toContain(text);
  }
});

describe('the refusal record (refused-record-bound)', () => {
  /** The paragraphs of a text: blocks between blank lines. */
  const paragraphs = (text: string) => text.split(/\n\s*\n/);

  test("the guard pages name refused.yaml as the archive job's", () => {
    for (const page of ['docs/commands/guard.md', 'docs/ci.md', 'docs/file-formats.md', 'CLAUDE.md', 'README.md']) {
      const named = paragraphs(repoFile(page)).some(
        (p) => p.includes('refused.yaml') && /\bguard\b/.test(p) && /archive job/.test(p) && /\b(fails|finding)\b/.test(p),
      );
      expect(named, page).toBe(true);
    }
  });

  test('the hook rules name refused.yaml beside loop.yaml', () => {
    const root = mkdtempSync(join(tmpdir(), 'ivk-init-'));
    try {
      expect(cli(root, ['init']).exitCode).toBe(0);
      const pages: Array<[string, string]> = [
        ['CLAUDE.md', repoFile('CLAUDE.md')],
        ['AGENTS.md written by ivk init', readFileSync(join(root, 'AGENTS.md'), 'utf8')],
        ['docs/hooks.md', repoFile('docs/hooks.md')],
        ['docs/commands/hook.md', repoFile('docs/commands/hook.md')],
      ];
      for (const [name, text] of pages) {
        // Every rule that names the loop record as one the agent never edits names the refusal record too.
        // A table (the code layout) states no rule.
        const rules = paragraphs(text).filter(
          (p) => !p.trimStart().startsWith('|') && p.includes('loop.yaml') && /never edit|no edit of|by hand|edits of|refuses/i.test(p),
        );
        expect(rules.length, name).toBeGreaterThan(0);
        for (const rule of rules) expect(rule, name).toContain('refused.yaml');
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

test("zone-no-match: a zone that matches no file is documented as the agent's step to go on", () => {
  // The issue-code table of validate shows the agent's step for force-high-no-match.
  const row = repoFile('docs/commands/validate.md')
    .split('\n')
    .find((line) => line.startsWith('| `force-high-no-match` |'));
  expect(row).toBeDefined();
  const hint = row!.split(' | ').at(-1)!;
  expect(hint).toMatch(/^go on with the work/);
  expect(hint).toContain('name the zone in your report or pull request');
  expect(hint).not.toMatch(/take it out of `force_high`/);
  // The zones section of the workflow page: a zone may protect a path before it exists.
  const zones = section(repoFile('docs/workflow.md'), '## Zones: the Autonomy Boundary');
  expect(zones).not.toBe('');
  expect(zones).toContain('a path that does not exist yet');
  expect(zones).toMatch(/the agent goes on[^.]*names the zone/);
  // The guard page: the emptied-zone finding, the owner's label and its limits.
  const guardPage = repoFile('docs/commands/guard.md');
  const item = guardPage.split('\n- **').find((entry) => entry.startsWith('G2.**'));
  expect(item, 'a G2 finding on the guard page').toBeDefined();
  for (const text of ['matched at least one file on the base and matches none on the head', 'owner-step', 'partly emptied', 'content moves', 'something else is left in their place', 'one new file added after every file it had was removed or moved']) {
    expect(item!.replace(/\s+/g, ' '), text).toContain(text);
  }
});

describe("a fixture's settings are its own", () => {
  test("docs: the hooks page and the README say what a test may write in a fixture's config.yaml", () => {
    const flat = (text: string) => text.replace(/\s+/g, ' ');
    const page = flat(section(repoFile('docs/hooks.md'), "## A test's fixture repository"));
    const readme = flat(repoFile('README.md'));
    expect(readme).toMatch(/\(docs\/hooks\.md#a-tests-fixture-repository\)/);
    for (const [name, text] of [['docs/hooks.md', page], ['README.md', readme]] as const) {
      // How a test builds a fixture with other settings: at run time in the temporary folder, or committed and prepared by file edit.
      expect(text, name).toMatch(/fixture[^.]*at run time in the system temporary folder/i);
      expect(text, name).toMatch(/committed[^.]*file edit/i);
      // The one shell case that passes.
      expect(text, name).toMatch(/shell[^.]*absolute path inside the system temporary folder[^.]*not the project's (own )?`?config\.yaml/i);
      // The four limits the hook does not see.
      expect(text, name).toMatch(/a program that writes the project's `?config\.yaml/i);
      expect(text, name).toMatch(/link made or swapped by a program or between calls/i);
      expect(text, name).toMatch(/whole folder that holds it/i);
      expect(text, name).toMatch(/file edit of another checkout's or clone's `?config\.yaml/i);
    }
    // fixture-dev-null: the null device may stand beside the write as a redirect, no other device file.
    expect(page).toMatch(/redirect to or from `\/dev\/null`[^.]*beside/i);
    expect(page).toMatch(/no other device file/i);
  });
});

// approve-several: the form with several changes is on the approve page, in the README's
// commands table and in docs/commands.md.
test('approve with several changes is documented', () => {
  const flat = (text: string) => text.replace(/\s+/g, ' ');
  const FORM = 'ivk approve <change> <change>...';
  const page = repoFile('docs/commands/approve.md');
  const part = flat(section(page, `## \`${FORM} [--no-pr]\``));
  // The prompt per change and the one name.
  expect(part).toMatch(/each named change[^.]*in the order named[^.]*whole prompt `ivk approve <change>` shows/);
  expect(part).toMatch(/asks your name once/);
  expect(part).toContain('2. Do not approve: nothing is recorded for this change');
  // When it stops before it asks.
  expect(part).toMatch(/Before it asks anything[^.]*checks every named change/);
  for (const reason of ['would be refused', 'nothing to approve', 'not on the default branch']) expect(part, reason).toContain(reason);
  expect(part).toMatch(/name of no change[^.]*exit(s)? `2`/);
  // Every chosen approval or none.
  expect(part).toMatch(/nothing is recorded for any change/);
  // The one pull request.
  expect(part).toMatch(/publishe[sd] in one (commit and one )?pull request labelled `owner-step`/);
  expect(part).toMatch(/only the `change\.yaml` (file )?of each/);
  expect(part).toContain('`ivk approve <change> intent`');

  // The README's commands table and docs/commands.md give the form and say when to use it.
  for (const [name, text] of [['README.md', README], ['docs/commands.md', repoFile('docs/commands.md')]] as const) {
    const row = text.split('\n').find((line) => line.startsWith('| [`approve`]'));
    expect(row, name).toBeDefined();
    expect(row!, name).toContain('<change> <change>...');
    expect(row!, name).toMatch(/#ivk-approve-change-change---no-pr\)/);
    expect(flat(row!), name).toMatch(/several drafts ready at once, each read in full/);
  }
});

test('security-promise-lists: the pages describe the lists', () => {
  const flat = (text: string) => text.replace(/\s+/g, ' ');
  const page = flat(section(repoFile('docs/intents-and-specs.md'), '### A security promise'));
  const readme = flat(README);
  expect(page).not.toBe('');
  expect(readme).toMatch(/\(docs\/intents-and-specs\.md#a-security-promise\)/);
  for (const [name, text] of [['docs/intents-and-specs.md', page], ['README.md', readme]] as const) {
    // The two elements, and what writing one means.
    expect(text, name).toContain('`## What Is Protected`');
    expect(text, name).toContain('`## What Is Not Protected`');
    expect(text, name).toMatch(/security promise/);
    // The rule: at high both or neither, list lines only, at least one, none ending open.
    expect(text, name).toMatch(/at (risk )?`high`[^.]*both/i);
    expect(text, name).toMatch(/list lines only, at least one, none ending open/);
    // The issues.
    for (const code of ['security-list-missing', 'security-list-empty', 'security-list-not-a-list', 'security-list-open']) expect(text, `${name} ${code}`).toContain(`\`${code}\``);
    // The questions `new` asks.
    expect(text, name).toMatch(/`new`[^.]*asks/);
    // Both costs.
    expect(text, name).toMatch(/high-risk intents get longer for the owner to read/);
    expect(text, name).toMatch(/a list of what is protected reads as complete/);
    expect(text, name).toMatch(/which is why the list of what is not protected goes with it/);
    // What validate does not check.
    expect(text, name).toMatch(/checks the lists' form, not that each line names a real asset/);
  }
  // The page says more: an error in a change and a warning when canonical, below high unchecked, the open endings, the delta.
  expect(page).toMatch(/error in an open change[^.]*warning in a canonical intent/);
  expect(page).toMatch(/below `high`[^.]*accepted and not checked/i);
  expect(page).toContain('"etc.", "and so on" or "…"');
  expect(page).toContain('`## REPLACED What Is Protected`');
  // The four codes are in the table of issue codes on the page of validate, each once, as an error with the fix `validate` prints.
  for (const code of ['security-list-missing', 'security-list-empty', 'security-list-not-a-list', 'security-list-open']) {
    const rows = repoFile('docs/commands/validate.md').split('\n').filter((line) => line.startsWith(`| \`${code}\` | error | `));
    expect(rows, code).toHaveLength(1);
    expect(rows[0], code).toMatch(/warning in a canonical intent/);
    expect(rows[0].split(' | ').at(-1), code).toBe(`${ISSUE_FIXES[code]} |`);
  }
  // The page of new says what it writes and asks at high.
  expect(flat(repoFile('docs/commands/new.md'))).toMatch(/`## What Is Protected`[^.]*`## What Is Not Protected`/);
});

test('ai-approver: the documentation says what an approver record proves and what it does not', () => {
  const flat = (text: string) => text.replace(/\s+/g, ' ');
  const page = flat(repoFile('docs/file-formats.md'));
  const readme = flat(README);
  for (const [name, text] of [['README.md', readme], ['docs/file-formats.md', page]] as const) {
    // What it proves.
    expect(text, name).toMatch(/approver record proves which account reviewed[^.]*and that the account did nothing else in the repository/);
    // What it does not.
    expect(text, name).toMatch(/does not prove who holds the approver's credentials/);
    expect(text, name).toMatch(/nor that the approver judged at all/);
    expect(text, name).toMatch(/may count toward the hosting service's required reviews/);
    expect(text, name).toMatch(/treated the intent text[^.]*as data/);
    expect(text, name).toMatch(/never reached a pull request/);
    expect(text, name).toMatch(/builders push as an owner's account[^.]*who named the approver or turned the setting on/);
    expect(text, name).toMatch(/person-approved change[^.]*covers a protected path or a zone for the whole pull request/);
    // The advice on credentials.
    expect(text, name).toMatch(/where no event a builder controls reaches them/);
    expect(text, name).toMatch(/never as a secret a workflow of the repository can read/);
  }
  // The settings and the record are described where the other settings are.
  for (const key of ['`approvers`', '`accept_by`', '`intent: approver`', '`approver:`']) expect(page, key).toContain(key);
  expect(page).toMatch(/Approve intent: <change-id>/);
  expect(page).toMatch(/Accept change: <change-id>/);
  // The archive job's token: the one workflow edit, the owner's.
  expect(flat(repoFile('docs/ci.md'))).toMatch(/`pull-requests: read`[^.]*`GH_TOKEN`[^.]*approver record/);
});
