import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { type NewOptions, runNew, runNewGuided } from '../../src/commands/new.js';
import { runValidate } from '../../src/commands/validate.js';
import { INTENT_SCHEMA, isOldFormat, parseIntentFile } from '../../src/intent/intent-file.js';
import { BUILT_IN_SECTIONS } from '../../src/risk-policy.js';
import { deltaTemplate, intentTemplate } from '../../src/templates.js';
import { GUIDE } from '../../src/guide.js';
import { cli, fakeTerminal, words } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, snapshot } from '../helpers/project.js';
import { withoutHint } from '../helpers/hints.js';

const NOW = new Date('2026-11-21T12:00:00Z');
const COMPLETE = readFileSync(new URL('../fixtures/complete.md', import.meta.url), 'utf8');
/** A new-format canonical intent: a change to it is written as a delta. */
const CANONICAL = { 'ivk/intents/reports/intent.md': INTENT_OK };
/** An old-format canonical intent: a change to it needs a complete intent. */
const OLD_CANONICAL = { 'ivk/intents/reports/intent.md': COMPLETE };
const ARCHIVED = (id: string) => ({
  'ivk/ledger.jsonl': `{"v":2,"id":"${id}","date":"2026-11-01"}\n`,
});

/** Replace every HTML comment with one line of text. */
/** A template filled in: every comment made text, and the placeholder outcome named (newcomer-fixes). */
const fill = (template: string) => template.replace(/<!--[\s\S]*?-->/g, 'Filled in.').replace('### Outcome: <name>', '### Outcome: Totals add up');

const changePath = (root: string, id: string, rel = '') =>
  join(root, 'ivk', 'changes', id, rel);

describe('A change can be started with one command', () => {
  test('a new capability gets an intent template in the intent-driven format with the six element headings', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'monthly-report', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    const file = changePath(root, 'monthly-report', 'intents/reports/intent.md');
    const text = readFileSync(file, 'utf8');
    expect(text).toBe(intentTemplate('reports'));
    const doc = parseIntentFile(text).doc;
    // The six elements every class gets; the two lists of a security promise are written at high only (security-promise-lists).
    expect(doc.sections.map((s) => s.name)).toEqual([...BUILT_IN_SECTIONS]);
    expect(INTENT_SCHEMA.sections.map((s) => s.name).filter((name) => !doc.sections.some((found) => found.name === name))).toEqual(['What Is Protected', 'What Is Not Protected']);
    expect(text).toContain('## Outcomes');
    expect(text).toContain('## Out of Scope');
    expect(isOldFormat(text)).toBe(false);
    expect(doc.title).toBe('reports');
    expect(existsSync(changePath(root, 'monthly-report', 'change.yaml'))).toBe(true);
    // A task list and a design are the agent's choice: `new` writes neither, nor a progress file.
    for (const name of ['design.md', 'tasks.md', 'progress.md']) {
      expect(existsSync(changePath(root, 'monthly-report', name))).toBe(false);
    }
    expect(existsSync(changePath(root, 'monthly-report', 'specs'))).toBe(false);
    const change = loadChange(root, 'monthly-report');
    expect(change.flow).toBe(2);
    expect(change.approvals).toEqual([]);
    expect(change.corrects).toEqual([]);
  });

  test('change.yaml has flow 2 right after risk', () => {
    const root = project();
    expect(runNew({ cwd: root, id: 'x', risk: 'low', now: NOW }).exitCode).toBe(0);
    const yaml = readFileSync(changePath(root, 'x', 'change.yaml'), 'utf8');
    expect(yaml.split('\n').slice(0, 3)).toEqual(['id: "x"', 'risk: "low"', 'flow: 2']);
  });

  test('a new-format capability gets a delta template naming the intent-driven operations', () => {
    const root = project(CANONICAL);
    const r = runNew({ cwd: root, id: 'fix-totals', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    const text = readFileSync(changePath(root, 'fix-totals', 'intents/reports/delta.md'), 'utf8');
    expect(text).toBe(deltaTemplate('reports'));
    for (const op of [
      'ADDED Outcomes',
      'MODIFIED Outcomes',
      'REMOVED Outcomes',
      'ADDED Constraints',
      'MODIFIED Constraints',
      'REMOVED Constraints',
      'REPLACED',
    ]) {
      expect(text).toContain(op);
    }
    expect(text).not.toContain('Criteria');
    expect(existsSync(changePath(root, 'fix-totals', 'intents/reports/intent.md'))).toBe(false);
  });

  test('an old-format capability gets a complete intent in the intent-driven format, not a delta', () => {
    const root = project(OLD_CANONICAL);
    const r = runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(readFileSync(changePath(root, 'x', 'intents/reports/intent.md'), 'utf8')).toBe(intentTemplate('reports'));
    expect(existsSync(changePath(root, 'x', 'intents/reports/delta.md'))).toBe(false);
  });

  test('risk and implementer are recorded with an empty approvals list', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', risk: 'high', implementer: 'agent:claude', now: NOW });
    expect(r.exitCode).toBe(0);
    const change = loadChange(root, 'x');
    expect(change.risk).toBe('high');
    expect(change.implementer).toBe('agent:claude');
    expect(change.approvals).toEqual([]);
    const yaml = readFileSync(changePath(root, 'x', 'change.yaml'), 'utf8');
    expect(yaml).toContain('approvals: []');
    expect(yaml).toContain('created: "2026-11-21"');
    expect(yaml).not.toContain('performers');
    expect(yaml).not.toContain('corrects');
  });

  test('IDs that YAML would read as a number or a boolean still load', () => {
    for (const id of ['123', 'true', 'null', '1e3', '0x1F']) {
      const root = project();
      expect(runNew({ cwd: root, id, now: NOW }).exitCode).toBe(0);
      expect(loadChange(root, id).id).toBe(id);
    }
  });

  test('defaults are the project default risk and a human implementer', () => {
    const root = project({}, 'version: 1\ndefault_risk: low\n');
    expect(runNew({ cwd: root, id: 'x', now: NOW }).exitCode).toBe(0);
    const change = loadChange(root, 'x');
    expect(change.risk).toBe('low');
    expect(change.implementer).toBe('human');
  });

  test('stdout lists the created paths, project-relative', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    expect(r.stdout.split('\n')).toEqual([
      'ivk/changes/x/change.yaml',
      'ivk/changes/x/intents/reports/intent.md',
    ]);
  });
});

describe('--corrects names archived changes', () => {
  test('an archived change is written as corrects', () => {
    const root = project(ARCHIVED('done'));
    const r = runNew({ cwd: root, id: 'x', corrects: ['done', 'done'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(loadChange(root, 'x').corrects).toEqual(['done']);
    const yaml = readFileSync(changePath(root, 'x', 'change.yaml'), 'utf8');
    expect(yaml).toContain('corrects: ["done"]');
  });

  test('a v3 archive line counts as archived', () => {
    const root = project({
      'ivk/ledger.jsonl': '{"v":3,"type":"archive","id":"done","date":"2026-12-01"}\n',
    });
    expect(runNew({ cwd: root, id: 'x', corrects: ['done'], now: NOW }).exitCode).toBe(0);
  });

  test.each([
    ['an ID nobody used', {}, 'nope'],
    ['an open change', flow2Files('open'), 'open'],
    [
      'a verdict without an archive line',
      {
        'ivk/ledger.jsonl':
          '{"v":2,"id":"done","date":"2026-11-01"}\n' +
          '{"v":3,"type":"verdict","id":"v","date":"2026-12-01","verdict":"met"}\n',
      },
      'v',
    ],
  ])('%s is refused with exit 1 and nothing written', (_label, files, id) => {
    const root = project({ ...ARCHIVED('done'), ...files });
    const before = snapshot(root);
    const r = runNew({ cwd: root, id: 'x', corrects: ['done', id], now: NOW });
    expect(r.exitCode).toBe(1);
    expect(withoutHint(r.stderr)).toBe(`"${id}" is not an archived change`);
    expect(snapshot(root)).toEqual(before);
  });

  test('an invalid ID is a usage error', () => {
    const root = project();
    const before = snapshot(root);
    expect(runNew({ cwd: root, id: 'x', corrects: ['a b'], now: NOW }).exitCode).toBe(2);
    expect(snapshot(root)).toEqual(before);
  });

  test('the built binary takes --corrects more than once', () => {
    const root = project({
      'ivk/ledger.jsonl':
        '{"v":2,"id":"a","date":"2026-11-01"}\n{"v":2,"id":"b","date":"2026-11-02"}\n',
    });
    const r = cli(root, ['new', 'x', '--corrects', 'a', '--corrects', 'b']);
    expect(r.exitCode).toBe(0);
    expect(loadChange(root, 'x').corrects).toEqual(['a', 'b']);
    const refused = cli(root, ['new', 'y', '--corrects', 'c']);
    expect(refused.exitCode).toBe(1);
    expect(withoutHint(refused.stderr).trim()).toBe('"c" is not an archived change');
  }, 30_000);
});

describe('Starting never overwrites', () => {
  const refuses = (files: Record<string, string>, id: string, message: string) => {
    const root = project(files);
    const before = snapshot(root);
    const r = runNew({ cwd: root, id, capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain(message);
    expect(snapshot(root)).toEqual(before);
  };

  test('an open change ID', () => {
    refuses(flow2Files('monthly-report'), 'monthly-report', '"monthly-report" is already an open change');
  });

  test('an ID in the ledger', () => {
    refuses(
      { 'ivk/ledger.jsonl': '{"v":2,"id":"monthly-report","date":"2026-11-01"}\n' },
      'monthly-report',
      '"monthly-report" was used by an archived change',
    );
  });

  test('an ID with an archive folder but no ledger event', () => {
    refuses(
      { 'ivk/changes/archive/2026-11-01-monthly-report/change.yaml': 'id: monthly-report\n' },
      'monthly-report',
      '"monthly-report" was used by an archived change',
    );
  });

  test('an archive folder of a longer ID does not count', () => {
    const root = project({
      'ivk/changes/archive/2026-11-01-old-monthly-report/change.yaml': 'id: old-monthly-report\n',
    });
    expect(runNew({ cwd: root, id: 'monthly-report', now: NOW }).exitCode).toBe(0);
  });

  const usage: Array<[string, Partial<NewOptions>]> = [
    ['an ID with a space', { id: 'a b' }],
    ['an ID starting with a dot', { id: '.hidden' }],
    ['the ID archive', { id: 'archive' }],
    ['an unknown risk', { risk: 'extreme' }],
    ['a person as implementer', { implementer: 'Jasper' }],
    ['an implementer with more after the agent name', { implementer: 'agent:x\nreviews: []' }],
    ['an implementer with a space', { implementer: 'agent:x y' }],
    ['an implementer agent: with no name', { implementer: 'agent:' }],
    ['a capability going up', { capabilities: ['../x'] }],
    ['an absolute capability', { capabilities: ['/abs'] }],
    ['a capability with an empty segment', { capabilities: ['a//b'] }],
    ['a capability with a trailing slash', { capabilities: ['a/'] }],
  ];
  test.each(usage)('%s is a usage error and writes nothing', (_label, options) => {
    const root = project();
    const before = snapshot(root);
    const r = runNew({ cwd: root, id: 'x', now: NOW, ...options });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).not.toBe('');
    expect(snapshot(root)).toEqual(before);
  });
});

describe('capabilities', () => {
  test('the same capability twice is created once', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', capabilities: ['a', 'a'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.split('\n').filter((line) => line.includes('intents/a/'))).toHaveLength(1);
  });

  test('a nested capability creates nested folders', () => {
    const root = project();
    expect(runNew({ cwd: root, id: 'x', capabilities: ['billing/invoices'], now: NOW }).exitCode).toBe(0);
    expect(existsSync(changePath(root, 'x', 'intents/billing/invoices/intent.md'))).toBe(true);
  });
});

describe('A fresh change is not yet valid', () => {
  test('a new capability fails validate with empty required elements', () => {
    const root = project();
    runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    const r = runValidate({ cwd: root });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain('empty-element');
  }, 30_000);

  test('a delta for a new-format capability fails validate as delta-empty', () => {
    const root = project(CANONICAL);
    runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    const r = runValidate({ cwd: root });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain('delta-empty');
  }, 30_000);

  test('a high-risk new capability fails validate too', () => {
    const root = project();
    runNew({ cwd: root, id: 'x', risk: 'high', capabilities: ['reports'], now: NOW });
    expect(runValidate({ cwd: root }).exitCode).toBe(1);
  }, 30_000);

  test('the intent template passes validate at low once each comment is one line of text', () => {
    const root = project();
    runNew({ cwd: root, id: 'x', risk: 'low', capabilities: ['reports'], now: NOW });
    const file = changePath(root, 'x', 'intents/reports/intent.md');
    writeFileSync(file, fill(readFileSync(file, 'utf8')));
    const r = runValidate({ cwd: root });
    expect(r.stdout).not.toMatch(/ error /);
    expect(r.exitCode).toBe(0);
  }, 30_000);

  test('for an old-format capability the filled intent leaves only the missing spec to report', () => {
    const root = project(OLD_CANONICAL);
    runNew({ cwd: root, id: 'x', risk: 'low', capabilities: ['reports'], now: NOW });
    const file = changePath(root, 'x', 'intents/reports/intent.md');
    writeFileSync(file, fill(readFileSync(file, 'utf8')));
    const errors = runValidate({ cwd: root }).stdout.split('\n').filter((l) => / error /.test(l));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('old-format-needs-complete-files');
  }, 30_000);

  test('the delta template passes validate at low once its one-outcome example is filled in', () => {
    const root = project(CANONICAL);
    runNew({ cwd: root, id: 'x', risk: 'low', capabilities: ['reports'], now: NOW });
    const file = changePath(root, 'x', 'intents/reports/delta.md');
    const filled = readFileSync(file, 'utf8').replace(
      /<!--[\s\S]*?-->/,
      '## ADDED Outcomes\n\n### Outcome: Totals add up\nThe report totals match its lines.',
    );
    writeFileSync(file, filled);
    const r = runValidate({ cwd: root });
    expect(r.stdout).not.toMatch(/ error /);
    expect(r.exitCode).toBe(0);
  }, 30_000);
  test('the delta template passes validate with its comment kept above the filled-in operation', () => {
    const root = project(CANONICAL);
    runNew({ cwd: root, id: 'x', risk: 'low', capabilities: ['reports'], now: NOW });
    const file = changePath(root, 'x', 'intents/reports/delta.md');
    writeFileSync(
      file,
      `${readFileSync(file, 'utf8')}\n## ADDED Outcomes\n\n### Outcome: Totals add up\nThe report totals match its lines.\n`,
    );
    const r = runValidate({ cwd: root });
    expect(r.stdout).not.toMatch(/ error /);
    expect(r.exitCode).toBe(0);
  }, 30_000);
});

describe('reserved capability names', () => {
  const RESERVED = ['intent.md', 'delta.md', 'spec.md', 'capability.yaml'];

  test.each(RESERVED)('a capability segment named %s is a usage error and writes nothing', (name) => {
    for (const capabilities of [[name], [`zed/${name}`], [`${name}/zed`]]) {
      const root = project();
      const before = snapshot(root);
      const r = runNew({ cwd: root, id: 'x', capabilities, now: NOW });
      expect(r.exitCode).toBe(2);
      expect(withoutHint(r.stderr)).toBe(
        `Invalid capability "${capabilities[0]}": "${name}" is a file name Intent Verification Kit uses in a capability folder and cannot be a capability name`,
      );
      expect(snapshot(root)).toEqual(before);
    }
  });

  test('a reserved name in another case is refused, named as written', () => {
    const root = project();
    const before = snapshot(root);
    const r = runNew({ cwd: root, id: 'x', capabilities: ['zed', 'zed/Intent.md'], now: NOW });
    expect(r.exitCode).toBe(2);
    expect(withoutHint(r.stderr)).toBe(
      'Invalid capability "zed/Intent.md": "Intent.md" is a file name Intent Verification Kit uses in a capability folder and cannot be a capability name',
    );
    expect(snapshot(root)).toEqual(before);
  });

  test.each([
    [['zed', 'zed/intent.md']],
    [['zed/intent.md', 'zed']],
    [['zed', 'zed/capability.yaml']],
    [['zed', 'zed/Intent.md']],
    [['zed', 'zed/CAPABILITY.yaml']],
  ])('%j exits 2 with one line and creates no change folder', (capabilities) => {
    const root = project();
    const r = cli(root, ['new', 'c3', ...capabilities.flatMap((c) => ['--capability', c])]);
    expect(r.exitCode).toBe(2);
    expect(withoutHint(r.stderr).trim().split('\n')).toHaveLength(1);
    expect(r.stderr).not.toMatch(/\bat \S+:\d+/);
    expect(existsSync(changePath(root, 'c3'))).toBe(false);
  }, 30_000);
});

describe('the round budget of a new change', () => {
  const yamlOf = (root: string, id: string) => readFileSync(changePath(root, id, 'change.yaml'), 'utf8');

  test('new writes the budget from the config or the default', () => {
    const plain = project();
    expect(runNew({ cwd: plain, id: 'x', capabilities: ['c'], now: NOW }).exitCode).toBe(0);
    expect(yamlOf(plain, 'x')).toContain('flow: 2\nloop:\n  max_rounds: 3\n');
    expect(loadChange(plain, 'x').maxRounds).toBe(3);

    const configured = project({}, 'version: 1\ndefault_risk: standard\nloop:\n  max_rounds: 5\n');
    expect(runNew({ cwd: configured, id: 'x', capabilities: ['c'], now: NOW }).exitCode).toBe(0);
    expect(yamlOf(configured, 'x')).toContain('loop:\n  max_rounds: 5\n');
    expect(loadChange(configured, 'x').maxRounds).toBe(5);
  });

  test('new --max-rounds sets the budget', () => {
    const root = project({}, 'version: 1\nloop:\n  max_rounds: 5\n');
    expect(runNew({ cwd: root, id: 'x', maxRounds: '3', now: NOW }).exitCode).toBe(0);
    expect(yamlOf(root, 'x')).toContain('loop:\n  max_rounds: 3\n');
    const r = cli(root, ['new', 'y', '--max-rounds', '12']);
    expect(r.exitCode).toBe(0);
    expect(loadChange(root, 'y').maxRounds).toBe(12);
  }, 30_000);

  test('the max-rounds help gives the default 3', () => {
    const r = cli(project(), ['new', '--help']);
    expect(r.exitCode).toBe(0);
    const help = r.stdout.replace(/\s+/g, ' ');
    const option = help.slice(help.indexOf('--max-rounds'), help.indexOf('--', help.indexOf('--max-rounds') + 2));
    expect(option).toContain('loop.max_rounds in config.yaml');
    expect(option).toMatch(/\b3\b/);
    expect(option).not.toMatch(/\b20\b/);
  });

  test('a budget that is not a positive integer creates nothing', () => {
    for (const maxRounds of ['0', 'x', '-1', '2.5', '', ' 3', '1e2']) {
      const root = project();
      const before = snapshot(root);
      const r = runNew({ cwd: root, id: 'x', maxRounds, now: NOW });
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toContain('--max-rounds');
      expect(snapshot(root)).toEqual(before);
    }
    for (const value of ['0', 'many', '-4', '1.5', '[3]']) {
      const root = project({}, `version: 1\nloop:\n  max_rounds: ${value}\n`);
      const before = snapshot(root);
      const r = runNew({ cwd: root, id: 'x', now: NOW });
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toContain('loop.max_rounds');
      expect(r.stderr).toContain('ivk/config.yaml');
      expect(snapshot(root)).toEqual(before);
    }
    // The option wins, so a bad config value is not read when it is given.
    const root = project({}, 'version: 1\nloop:\n  max_rounds: 0\n');
    expect(runNew({ cwd: root, id: 'x', maxRounds: '4', now: NOW }).exitCode).toBe(0);
  });
});

describe('the built binary', () => {
  test('new creates a change', () => {
    const root = project();
    const r = cli(root, ['new', 'x', '--capability', 'reports', '--capability', 'other']);
    expect(r.exitCode).toBe(0);
    expect(existsSync(changePath(root, 'x', 'intents/reports/intent.md'))).toBe(true);
    expect(existsSync(changePath(root, 'x', 'intents/other/intent.md'))).toBe(true);
  }, 30_000);

  test('outside a project exits 2', () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-none-')));
    mkdirSync(join(dir, 'sub'));
    const r = cli(join(dir, 'sub'), ['new', 'x']);
    expect(r.exitCode).toBe(2);
    expect(existsSync(join(dir, 'sub', 'ivk'))).toBe(false);
  }, 30_000);
});

/** One empty answer per element, so no outcome or constraint is named, and one for what the person would refuse, asked at standard risk under Out of Scope (intent-elicitation). */
const ALL_EMPTY = ['', '', '', '', '', '', ''];

describe('guided', () => {
  test('guided: an invalid capability name is asked again', async () => {
    const root = project();
    const terminal = fakeTerminal(['bad name!', 'reports', ...ALL_EMPTY]);
    const r = await runNewGuided({ cwd: root, id: 'x', now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    expect(terminal.output()).toContain('Invalid capability "bad name!"');
    expect(existsSync(changePath(root, 'x', 'intents/reports/intent.md'))).toBe(true);
  });

  test('guided: a capability that takes a delta is not asked about', async () => {
    const root = project(CANONICAL);
    const terminal = fakeTerminal([]);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    expect(terminal.output()).toBe('');
    expect(readFileSync(changePath(root, 'x', 'intents/reports/delta.md'), 'utf8')).toBe(deltaTemplate('reports'));
  });

  test('guided: end of input writes nothing and exits 1', async () => {
    const root = project();
    const before = snapshot(root);
    const terminal = fakeTerminal(['Why it exists.']);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW, terminal });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('nothing was written');
    expect(existsSync(changePath(root, 'x'))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  test('guided: a refusal comes before the first question', async () => {
    const root = project(flow2Files('x'));
    const terminal = fakeTerminal(ALL_EMPTY);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW, terminal });
    expect(r.exitCode).toBe(1);
    expect(terminal.output()).toBe('');
  });

  test('guided: writes the change from the answers', async () => {
    const root = project();
    const said = [
      'Reports take a day to make by hand.', 'Managers get one each month without asking.', 'Finance has to chase people.',
      'Report: the monthly summary of sales.', 'A sale means a paid invoice.',
      'Sent on time', 'The report reaches every manager on the first day.', '', 'Managers say they got it.',
      'No personal data', 'The report names no customer.', '', 'A customer name in the report.',
      'Charts in the report.', 'Writing what the numbers mean.',
      'Managers and finance staff.', 'A wrong number could mislead a decision.', 'Yes, it saves a day each month.',
    ];
    const terminal = fakeTerminal([
      said[0], '', said[1], '', said[2], '',
      said[3], '', said[4], '',
      // At high risk each outcome and constraint is probed for its counter-case (intent-elicitation); an empty reply declines it.
      said[5], said[6], '', said[8], '', '', '',
      said[9], said[10], '', said[12], '', '', '',
      // At high the dialogue asks what the change promises to protect (security-promise-lists); an empty answer declines it.
      '',
      said[13], '', said[14], '',
      said[15], '', said[16], '', said[17], '',
    ]);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'high', now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    const text = readFileSync(changePath(root, 'x', 'intents/reports/intent.md'), 'utf8');
    for (const answer of said.filter((a) => a !== '')) expect(text).toContain(answer);
    const added = text.split('\n').filter((line) => line.trim() !== '' && !said.includes(line));
    expect(added.every((line) => line.startsWith('#'))).toBe(true);
    expect(runValidate({ cwd: root, path: 'ivk/changes/x' }).exitCode).toBe(0);
    expect(r.stdout).not.toContain('Still empty');
  });

  test('guided: says which required elements are still empty', async () => {
    const root = project();
    const terminal = fakeTerminal(['Why it exists.', '', '', '', ...ALL_EMPTY.slice(1)]);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'standard', now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('Still empty, required at risk standard: Domain Context, Outcomes');
  });

  test("without a terminal new writes today's template and asks nothing", () => {
    const guided = project();
    const plain = project();
    const r = cli(guided, ['new', 'x', '--capability', 'reports'], 'reports\nanswer\n');
    // The same day the binary wrote, so midnight UTC between the two runs changes nothing.
    const created = /^created: "?(\d{4}-\d{2}-\d{2})/m.exec(readFileSync(changePath(guided, 'x', 'change.yaml'), 'utf8'))![1];
    const today = runNew({ cwd: plain, id: 'x', capabilities: ['reports'], now: new Date(`${created}T12:00:00Z`) });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.trim()).toBe(today.stdout);
    expect(r.stderr).toBe('');
    expect(snapshot(guided)).toEqual(snapshot(plain));
  }, 30_000);

  test("the --no-guide option writes today's template", () => {
    const root = project();
    const r = cli(root, ['new', 'x', '--capability', 'reports', '--no-guide']);
    expect(r.exitCode).toBe(0);
    expect(readFileSync(changePath(root, 'x', 'intents/reports/intent.md'), 'utf8')).toBe(intentTemplate('reports'));
  }, 30_000);
});

test('new binds the change to red before green', () => {
  const root = project();
  expect(runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW }).exitCode).toBe(0);
  expect(readFileSync(changePath(root, 'x', 'change.yaml'), 'utf8')).toMatch(/^red: required$/m);
  expect(loadChange(root, 'x').red).toBe('required');
});

describe('security-promise-lists', () => {
  /** The `##` headings of a file outside comments, in order. */
  const headings = (text: string) =>
    text.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((line) => line.startsWith('## ')).map((line) => line.slice(3));
  /** The comment under a `##` heading, or `''`. */
  const commentUnder = (text: string, heading: string) => /^\s*<!--([\s\S]*?)-->/.exec(text.split(`${heading}\n`)[1] ?? '')?.[1].replace(/\s+/g, ' ') ?? '';
  const codes = (root: string, path: string) => {
    const { files } = JSON.parse(runValidate({ cwd: root, json: true }).stdout) as { files: Array<{ path: string; issues: Array<{ code: string; message: string }> }> };
    return files.filter((file) => file.path === path).flatMap((file) => file.issues);
  };

  test('security-promise-lists: the high-risk template asks for both lists', () => {
    const root = project(CANONICAL);
    expect(runNew({ cwd: root, id: 'h', risk: 'high', capabilities: ['billing', 'reports'], now: NOW }).exitCode).toBe(0);
    expect(runNew({ cwd: root, id: 's', risk: 'standard', capabilities: ['billing', 'reports'], now: NOW }).exitCode).toBe(0);
    expect(runNew({ cwd: root, id: 'l', risk: 'low', capabilities: ['billing', 'reports'], now: NOW }).exitCode).toBe(0);

    // A new capability at high: both headings after Constraints, each with the comment.
    const intent = readFileSync(changePath(root, 'h', 'intents/billing/intent.md'), 'utf8');
    expect(headings(intent)).toEqual(['Intent', 'Domain Context', 'Outcomes', 'Constraints', 'What Is Protected', 'What Is Not Protected', 'Out of Scope', 'Ethical Considerations']);
    // An existing capability at high: both as REPLACED headings, each with the comment.
    const delta = readFileSync(changePath(root, 'h', 'intents/reports/delta.md'), 'utf8');
    expect(headings(delta)).toEqual(['REPLACED What Is Protected', 'REPLACED What Is Not Protected']);
    for (const [text, prefix] of [[intent, '## '], [delta, '## REPLACED ']] as const) {
      for (const name of ['What Is Protected', 'What Is Not Protected']) {
        const comment = commentUnder(text, `${prefix}${name}`);
        expect(comment, `${prefix}${name}`).toMatch(/fill (in )?both[^.]*promises that something is protected/i);
        expect(comment, `${prefix}${name}`).toMatch(/delete both[^.]*does not/i);
      }
    }

    // A rule set holds rules only: at high its delta gets neither heading (review of #771).
    const rules = project({ ...CANONICAL, 'ivk/rules/intent.md': '# rules\n\n## Intent\n\nWhy.\n\n## Constraints\n\n### Constraint: R\n\nIt holds.\n' });
    expect(runNew({ cwd: rules, id: 'r', risk: 'high', capabilities: ['rules'], now: NOW }).exitCode).toBe(0);
    const ruleDelta = readFileSync(changePath(rules, 'r', 'intents/rules/delta.md'), 'utf8');
    expect(ruleDelta).toBe(deltaTemplate('rules'));
    expect(ruleDelta).not.toMatch(/What Is (Not )?Protected/);

    // Below high neither: the templates are the ones every class had.
    for (const id of ['s', 'l']) {
      const plain = readFileSync(changePath(root, id, 'intents/billing/intent.md'), 'utf8');
      const plainDelta = readFileSync(changePath(root, id, 'intents/reports/delta.md'), 'utf8');
      expect(plain).toBe(intentTemplate('billing'));
      expect(plainDelta).toBe(deltaTemplate('reports'));
      expect(plain + plainDelta).not.toMatch(/What Is (Not )?Protected/i);
    }

    // Left empty, the headings are reported as an empty list: the author decides once.
    const intentPath = 'ivk/changes/h/intents/billing/intent.md';
    const deltaPath = 'ivk/changes/h/intents/reports/delta.md';
    expect(codes(root, intentPath).filter((issue) => issue.code === 'security-list-empty').map((issue) => /"## ([^"]+)"/.exec(issue.message)?.[1])).toEqual([
      'What Is Protected',
      'What Is Not Protected',
    ]);
    expect(codes(root, deltaPath).filter((issue) => issue.code === 'delta-empty').map((issue) => /"## ([^"]+)"/.exec(issue.message)?.[1])).toEqual([
      'REPLACED What Is Protected',
      'REPLACED What Is Not Protected',
    ]);
    // Deleted, nothing about them is left.
    const without = (text: string) => text.replace(/^## (?:REPLACED )?What Is (?:Not )?Protected\n\n<!--[\s\S]*?-->\n\n?/gm, '');
    writeFileSync(changePath(root, 'h', 'intents/billing/intent.md'), without(intent));
    writeFileSync(changePath(root, 'h', 'intents/reports/delta.md'), without(delta));
    expect(readFileSync(changePath(root, 'h', 'intents/billing/intent.md'), 'utf8')).toBe(intentTemplate('billing'));
    // The delta's headings are its last lines: what is left differs from the plain template by a blank line at most.
    expect(`${readFileSync(changePath(root, 'h', 'intents/reports/delta.md'), 'utf8').trimEnd()}\n`).toBe(deltaTemplate('reports'));
    expect(codes(root, intentPath).filter((issue) => issue.code.startsWith('security-list-'))).toEqual([]);

    // The instructions describe the two elements and the rule, for an intent and for a delta.
    const said = words(cli(root, ['instructions', 'intent']).stdout);
    expect(said).toContain('What Is Protected: ');
    expect(said).toContain('What Is Not Protected: ');
    expect(said).toMatch(/Writing either one marks the intent as making a security promise/);
    expect(said).toMatch(/At risk high "ivk validate" then requires both/);
    for (const code of ['security-list-missing', 'security-list-empty', 'security-list-not-a-list', 'security-list-open']) expect(said).toContain(code);
    expect(said).toMatch(/"etc\.", "and so on" or "…"/);
    const saidDelta = words(cli(root, ['instructions', 'delta']).stdout);
    expect(saidDelta).toContain('"## REPLACED What Is Protected"');
    expect(saidDelta).toContain('"## REPLACED What Is Not Protected"');
    expect(saidDelta).toMatch(/adds the element where the canonical intent has none/);
  });

  /** Empty answers up to the lists: Intent, Domain Context, no outcome, no constraint. */
  const BEFORE = ['', '', '', ''];
  /** Empty answers after them: Out of Scope, Ethical Considerations. */
  const AFTER = ['', ''];
  const [PROTECTED, NOT_PROTECTED] = GUIDE.filter((step) => step.kind === 'list');

  test('security-promise-lists: the dialogue asks for both lists', async () => {
    expect(PROTECTED?.element).toBe('What Is Protected');
    expect(NOT_PROTECTED?.element).toBe('What Is Not Protected');
    // Answered: two protected files and one limit, each written as given, as a list line.
    const root = project();
    const terminal = fakeTerminal([...BEFORE, 'ivk/ledger.jsonl', '  every file under ivk/intents/ ', '', 'a file a program writes', '', ...AFTER]);
    const r = await runNewGuided({ cwd: root, id: 'x', capabilities: ['reports'], risk: 'high', now: NOW, terminal });
    expect(r.exitCode).toBe(0);
    const text = readFileSync(changePath(root, 'x', 'intents/reports/intent.md'), 'utf8');
    expect(text).toContain('## What Is Protected\n\n- ivk/ledger.jsonl\n- every file under ivk/intents/\n\n## What Is Not Protected\n\n- a file a program writes\n\n## Out of Scope\n');
    const codesOf = (dir: string) => codes(dir, 'ivk/changes/x/intents/reports/intent.md').map((issue) => issue.code).filter((code) => code.startsWith('security-list-'));
    expect(codesOf(root)).toEqual([]);
    // Asked after the constraints and before Out of Scope, what is protected first.
    const asked = words(terminal.output());
    const at = (question: string) => asked.indexOf(words(question));
    const order = [GUIDE.find((step) => step.element === 'Constraints')!.name, PROTECTED.first, PROTECTED.next, NOT_PROTECTED.first, NOT_PROTECTED.next, GUIDE.find((step) => step.element === 'Out of Scope')!.question].map(at);
    expect(order.every((index) => index !== -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);

    // Declined: an empty first answer writes neither element, and asks nothing about limits.
    const declined = project();
    const second = fakeTerminal([...BEFORE, '', ...AFTER]);
    expect((await runNewGuided({ cwd: declined, id: 'x', capabilities: ['reports'], risk: 'high', now: NOW, terminal: second })).exitCode).toBe(0);
    const none = readFileSync(changePath(declined, 'x', 'intents/reports/intent.md'), 'utf8');
    expect(none).not.toMatch(/What Is (Not )?Protected/);
    expect(none).toBe(intentTemplate('reports'));
    expect(words(second.output())).toContain(words(PROTECTED.first));
    expect(words(second.output())).not.toContain(words(NOT_PROTECTED.first));
    expect(codesOf(declined)).toEqual([]);

    // Protected named and no limit: the dialogue says validate will report it, and fills nothing in.
    const half = project();
    const third = fakeTerminal([...BEFORE, 'ivk/ledger.jsonl', '', '', ...AFTER]);
    expect((await runNewGuided({ cwd: half, id: 'x', capabilities: ['reports'], risk: 'high', now: NOW, terminal: third })).exitCode).toBe(0);
    const partly = readFileSync(changePath(half, 'x', 'intents/reports/intent.md'), 'utf8');
    expect(partly).toContain('## What Is Protected\n\n- ivk/ledger.jsonl\n');
    expect(partly.split('## What Is Not Protected')[1].split('## Out of Scope')[0].replace(/<!--[\s\S]*?-->/g, '').trim()).toBe('');
    expect(words(third.output())).toMatch(/"ivk validate" will report/);
    expect(codesOf(half)).toEqual(['security-list-empty']);

    // Below high the dialogue asks neither question.
    const standard = project();
    const fourth = fakeTerminal(ALL_EMPTY);
    expect((await runNewGuided({ cwd: standard, id: 'x', capabilities: ['reports'], risk: 'standard', now: NOW, terminal: fourth })).exitCode).toBe(0);
    expect(words(fourth.output())).not.toContain(words(PROTECTED.first));

    // A delta gets no terminal questions at high either: its template asks instead.
    const existing = project(CANONICAL);
    const fifth = fakeTerminal([]);
    expect((await runNewGuided({ cwd: existing, id: 'x', capabilities: ['reports'], risk: 'high', now: NOW, terminal: fifth })).exitCode).toBe(0);
    expect(fifth.output()).toBe('');
    expect(readFileSync(changePath(existing, 'x', 'intents/reports/delta.md'), 'utf8')).toContain('## REPLACED What Is Protected');
  });
});
