import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { check, MATCHER, preToolUseEntry, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { checkList, judgePull } from '../../scripts/pending-reinstall.mjs';
import { REPO } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';

const tool = (root: string, tool_name: string, tool_input: Record<string, unknown>) => check({ tool_name, tool_input }, root);

test('PowerShell: a command is checked by the same rules as Bash', () => {
  const root = project();
  expect(tool(root, 'PowerShell', { command: 'ivk approve demo' })).toMatch(/Rule 1/);
  expect(tool(root, 'PowerShell', { command: 'npx ivk verdict demo; Write-Host done' })).toMatch(/Rule 1/);
  expect(tool(root, 'PowerShell', { command: 'gh pr edit 3 --add-label owner-step' })).toMatch(/owner-step/);
  expect(tool(root, 'PowerShell', { command: 'npm test' })).toBeNull();
});

/** The tools Claude Code offers, as far as the hook could care. */
const TOOLS = [
  'Bash',
  'PowerShell',
  'Monitor',
  'Edit',
  'Write',
  'MultiEdit',
  'NotebookEdit',
  'Read',
  'NotebookRead',
  'Glob',
  'Grep',
  'LS',
  'WebFetch',
  'WebSearch',
  'Task',
  'Agent',
  'TodoWrite',
  'BashOutput',
  'KillShell',
  'Skill',
  'SlashCommand',
  'ExitPlanMode',
];

const names = (matcher: unknown) => new Set(String(matcher).split('|'));

test('matcher: the tools the adapter refuses for are the tools every matcher names', () => {
  const root = project();
  // A call each kind of tool would be refused for: an owner command, an edit of the ledger.
  const refused = {
    command: 'ivk approve demo',
    file_path: join(root, 'ivk/ledger.jsonl'),
    notebook_path: join(root, 'ivk/ledger.jsonl'),
    content: 'x',
    old_string: '',
    new_string: 'x',
    edits: [{ old_string: '', new_string: 'x' }],
  };
  const checked = new Set(TOOLS.filter((name) => tool(root, name, refused) !== null));
  expect(checked).toEqual(new Set(['Bash', 'PowerShell', 'Monitor', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']));
  expect(names(MATCHER)).toEqual(checked);
  expect(names(preToolUseEntry('npx --no-install openintend').matcher)).toEqual(checked);

  // This repository's settings: the entry that runs Intent Verification Kit's tool-call hook names them all.
  const settings = JSON.parse(readFileSync(join(REPO, SETTINGS), 'utf8'));
  const ours = settings.hooks.PreToolUse.filter((entry: { hooks: Array<{ command: string }> }) =>
    entry.hooks.some((h) => / hook claude-code pre-tool-use$/.test(h.command)),
  );
  expect(ours).toHaveLength(1);

  // Every checked tool but the ones whose reinstall is pending (hook-reinstall-lag).
  const list: Array<{ tool: string; until: string }> = JSON.parse(readFileSync(join(REPO, PENDING), 'utf8'));
  const pending = new Set(list.map((entry) => entry.tool));
  const settingsTools = names(ours[0].matcher);
  expect(settingsTools).toEqual(new Set([...checked].filter((name) => !pending.has(name))));
  expect(realListProblems(list, [...checked], [...settingsTools])).toEqual([]);
  // A checked tool the settings lack and the list does not name is not let through.
  const lacking = [...checked].filter((name) => name !== 'PowerShell');
  const gap: string[] = checkList([], { checked: [...checked], settings: lacking, today: TODAY });
  expect(gap).toHaveLength(1);
  expect(gap[0]).toMatch(/PowerShell/);
  expect(checkList([{ tool: 'PowerShell', until: TODAY }], { checked: [...checked], settings: lacking, today: TODAY })).toEqual([]);
});

/**
 * The rule as the matcher test applies it to this repository's own list: judged on the
 * day of the run, as CI's script is, so the 14 days count from the clock, not a fixed date.
 */
function realListProblems(list: unknown[], checked: string[], settings: string[]): string[] {
  return checkList(list, { checked, settings, today: new Date().toISOString().slice(0, 10) });
}

test('matcher: the real list is judged on the day of the run, also a year from now', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2027-12-18T12:00:00Z'));
    const lacking = CHECKED.filter((name) => name !== 'Monitor');
    expect(realListProblems([{ tool: 'Monitor', until: '2027-12-30' }], CHECKED, lacking)).toEqual([]);
    expect(realListProblems([{ tool: 'Monitor', until: '2028-01-02' }], CHECKED, lacking).join('\n')).toMatch(/more than 14 days ahead \(latest 2028-01-01\)/);
  } finally {
    vi.useRealTimers();
  }
});

const PENDING = 'tests/hooks/pending-reinstall.json';
const SCRIPT = join(REPO, 'scripts/pending-reinstall.mjs');
const TODAY = '2026-12-18';
const CHECKED = ['Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Monitor'];
const SETTINGS_TOOLS = ['Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

test('hook-reinstall-lag: pending: a listed tool is one the adapter checks and the settings lack, due within 14 days', () => {
  const judge = (tool: string, until: string) => checkList([{ tool, until }], { checked: CHECKED, settings: SETTINGS_TOOLS, today: TODAY });
  const inSettings = judge('Bash', '2026-12-20');
  expect(inSettings).toHaveLength(2); // Bash, and Monitor which is then not listed
  expect(inSettings.join('\n')).toMatch(/Bash: .*settings already name it/);
  expect(judge('Grep', '2026-12-20').join('\n')).toMatch(/Grep: .*not a tool the adapter checks/);
  const far = judge('Monitor', '2027-01-02');
  expect(far).toHaveLength(1);
  expect(far[0]).toMatch(/Monitor: .*2027-01-02 is more than 14 days ahead/);
  expect(judge('Monitor', '2026-12-01')).toEqual([]); // a date that has passed fails no test
  expect(judge('Monitor', '2027-01-01')).toEqual([]); // exactly 14 days ahead
  expect(judge('Monitor', 'soon').join('\n')).toMatch(/Monitor: .*not a date/);
  // A day that does not exist in its month is not a date, also where Date.parse rolls it over.
  expect(judge('Monitor', '2026-12-32').join('\n')).toMatch(/Monitor: .*not a date/);
  expect(judge('Monitor', '2027-02-29').join('\n')).toMatch(/Monitor: .*2027-02-29.* not a date/);
  expect(judge('Monitor', '2026-11-31').join('\n')).toMatch(/Monitor: .*2026-11-31.* not a date/);
  expect(checkList([{ tool: 'Monitor', until: '2028-02-29' }], { checked: CHECKED, settings: SETTINGS_TOOLS, today: '2028-02-20' })).toEqual([]);
  // A tool is listed once: a second entry, with another date or the same, is refused.
  const twice = (entries: unknown[]) => checkList(entries, { checked: CHECKED, settings: SETTINGS_TOOLS, today: TODAY });
  const moved = twice([{ tool: 'Monitor', until: '2026-12-01' }, { tool: 'Monitor', until: '2026-12-30' }]);
  expect(moved).toHaveLength(1);
  expect(moved[0]).toMatch(/Monitor: .*listed more than once/);
  expect(twice([{ tool: 'Monitor', until: '2026-12-20' }, { tool: 'Monitor', until: '2026-12-20' }]).join('\n')).toMatch(/Monitor: .*listed more than once/);
});

/** A git repository whose list holds `list`, with the files the overdue rule looks at. */
function repo(list: unknown[]): string {
  const root = mkdtempSync(join(tmpdir(), 'ivk-pending-'));
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'test');
  write(root, {
    [PENDING]: `${JSON.stringify(list)}\n`,
    'adapters/claude-code/index.mjs': 'export const MATCHER = "Bash";\n',
    '.claude/settings.json': '{}\n',
    '.github/workflows/ivk-guard.yml': 'name: guard\n',
    'README.md': '# demo\n',
  });
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  return root;
}

const run = (root: string, ...args: string[]) => {
  const r = spawnSync('node', [SCRIPT, ...args], { cwd: root, encoding: 'utf8' });
  return { exitCode: r.status, out: `${r.stdout}${r.stderr}` };
};

const OVERDUE = { tool: 'Monitor', until: '2026-01-01' };

test('hook-reinstall-lag: warning: an overdue entry prints a warning annotation and exits 0', () => {
  const r = run(repo([OVERDUE]));
  expect(r.exitCode).toBe(0);
  expect(r.out).toMatch(/^::warning[^:]*::.*Monitor.*2026-01-01/m);
  // Run through a linked path, the script still runs.
  const link = join(mkdtempSync(join(tmpdir(), 'ivk-pending-link-')), 'pending-reinstall.mjs');
  symlinkSync(SCRIPT, link);
  const linked = spawnSync('node', [link], { cwd: repo([OVERDUE]), encoding: 'utf8' });
  expect(linked.status).toBe(0);
  expect(linked.stdout).toMatch(/^::warning[^:]*::.*Monitor.*2026-01-01/m);
  // An entry without a date is reported too.
  const undated = run(repo([{ tool: 'Monitor', until: 'soon' }]));
  expect(undated.exitCode).toBe(0);
  expect(undated.out).toMatch(/^::warning[^:]*::.*Monitor.*not a date/m);
  const due = run(repo([{ tool: 'Monitor', until: '2999-01-01' }]));
  expect(due.exitCode).toBe(0);
  expect(due.out).not.toMatch(/::warning/);
});

test('hook-reinstall-lag: overdue: a base with an overdue entry stops only a pull request that does hook work and leaves the list', () => {
  const root = repo([OVERDUE]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const pull = (name: string, files: Record<string, string>) => {
    git('checkout', '-q', '-b', name, 'main');
    write(root, files);
    git('add', '-A');
    git('commit', '-q', '-m', name);
    const r = run(root, '--base', 'main');
    git('checkout', '-q', 'main');
    return r;
  };
  const list = (entries: unknown[]) => ({ [PENDING]: `${JSON.stringify(entries)}\n` });
  const cases: Array<[string, Record<string, string>, number]> = [
    ['other-files', { 'README.md': '# changed\n', 'src/x.ts': 'export {};\n' }, 0],
    ['move-date', list([{ tool: 'Monitor', until: '2026-12-30' }]), 1],
    ['add-entry', list([OVERDUE, { tool: 'Agent', until: '2026-12-30' }]), 1],
    ['adapter', { 'adapters/claude-code/index.mjs': 'export const MATCHER = "Bash|Edit";\n' }, 1],
    ['hook-file', { '.github/workflows/ivk-guard.yml': 'name: guard 2\n' }, 1],
    ['reinstall', { '.claude/settings.json': settingsNaming([...SETTINGS_TOOLS, 'Monitor']), ...list([]) }, 0],
  ];
  for (const [name, files, exitCode] of cases) {
    const r = pull(name, files);
    expect(r.exitCode, `${name}: ${r.out}`).toBe(exitCode);
    if (exitCode === 1) expect(r.out, name).toMatch(/Monitor/);
  }
  // The rule itself, without git.
  expect(judgePull({ baseList: [OVERDUE], headList: [OVERDUE], changed: ['README.md'], today: TODAY })).toEqual([]);
  expect(judgePull({ baseList: [], headList: [OVERDUE], changed: ['.claude/settings.json'], today: TODAY })).toEqual([]);
  expect(judgePull({ baseList: [OVERDUE], headList: [OVERDUE], changed: [PENDING], today: TODAY })).toHaveLength(1);
  // A base entry whose date is not a date is reported, not skipped.
  const undated = judgePull({ baseList: [{ tool: 'Monitor', until: 'soon' }], headList: [OVERDUE], changed: [PENDING], today: TODAY });
  expect(undated).toHaveLength(1);
  expect(undated[0]).toMatch(/Monitor.*not a date/);
  const fresh = repo([{ tool: 'Monitor', until: 'soon' }]);
  execFileSync('git', ['checkout', '-q', '-b', 'adapter'], { cwd: fresh });
  write(fresh, { 'adapters/claude-code/index.mjs': 'export const MATCHER = "Bash|Edit";\n' });
  execFileSync('git', ['commit', '-qam', 'adapter'], { cwd: fresh });
  const r = run(fresh, '--base', 'main');
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/Monitor.*not a date/);
});

test('pending-reinstall-renewal: later: no pull request moves the date of a listed tool later than the base gives it', () => {
  const PENDING_ENTRY = { tool: 'Monitor', until: '2999-01-10' };
  const root = repo([PENDING_ENTRY]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const pull = (name: string, files: Record<string, string>) => {
    git('checkout', '-q', '-b', name, 'main');
    write(root, files);
    git('add', '-A');
    git('commit', '-q', '-m', name);
    const r = run(root, '--base', 'main');
    git('checkout', '-q', 'main');
    return r;
  };
  const list = (entries: unknown[]) => ({ [PENDING]: `${JSON.stringify(entries)}\n` });
  const later = pull('later', list([{ tool: 'Monitor', until: '2999-01-20' }]));
  expect(later.exitCode, later.out).toBe(1);
  expect(later.out).toMatch(/Monitor.*2999-01-10.*2999-01-20|Monitor.*2999-01-20.*2999-01-10/);
  const cases: Array<[string, Record<string, string>]> = [
    ['keep', { 'README.md': '# changed\n' }],
    ['earlier', list([{ tool: 'Monitor', until: '2999-01-05' }])],
    ['reinstall', { '.claude/settings.json': settingsNaming([...SETTINGS_TOOLS, 'Monitor']), ...list([]) }],
    ['new-tool', list([PENDING_ENTRY, { tool: 'Agent', until: daysAhead(14) }])],
  ];
  for (const [name, files] of cases) {
    const r = pull(name, files);
    expect(r.exitCode, `${name}: ${r.out}`).toBe(0);
  }
  // The rule itself, without git: a later date is refused also when another entry or a
  // non-date hides it, and the base's earliest date for a tool is the one that binds.
  const judge = (baseList: unknown[], headList: unknown[]) => judgePull({ baseList, headList, changed: [PENDING], today: TODAY });
  const base = [{ tool: 'Monitor', until: '2026-12-20' }];
  expect(judge(base, [{ tool: 'Monitor', until: '2026-12-21' }])).toHaveLength(1);
  expect(judge(base, [{ tool: 'Monitor', until: '2026-12-20' }])).toEqual([]);
  expect(judge(base, [{ tool: 'Monitor', until: '2026-12-19' }])).toEqual([]);
  expect(judge(base, [{ tool: 'Monitor', until: '2026-12-19' }, { tool: 'Monitor', until: '2026-12-25' }])).toHaveLength(1);
  expect(judge(base, [{ tool: 'Monitor', until: 'later' }]).join('\n')).toMatch(/Monitor.*2026-12-20.*not a date/);
  expect(judge([...base, { tool: 'Monitor', until: '2026-12-25' }], [{ tool: 'Monitor', until: '2026-12-22' }])).toHaveLength(1);
});

/** Settings whose Intent Verification Kit tool-call hook entry names `tools`. */
function settingsNaming(tools: string[]): string {
  const entry = { matcher: tools.join('|'), hooks: [{ type: 'command', command: 'npx --no-install ivk hook claude-code pre-tool-use' }] };
  return `${JSON.stringify({ hooks: { PreToolUse: [entry] } })}\n`;
}

/** The date `days` after the day of the run, as the script counts it (UTC). */
function daysAhead(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** A pull request on a branch of `root` cut from main, judged by the script with `--base main`. */
function pullOn(root: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  return (name: string, files: Record<string, string>) => {
    git('checkout', '-q', '-b', name, 'main');
    write(root, files);
    git('add', '-A');
    git('commit', '-q', '-m', name);
    const r = run(root, '--base', 'main');
    git('checkout', '-q', 'main');
    return r;
  };
}

const listFile = (entries: unknown[]) => ({ [PENDING]: `${JSON.stringify(entries)}\n` });

test('pending-reinstall-judge: not a date: an until that is not a date counts as a later date', () => {
  const pull = pullOn(repo([{ tool: 'Monitor', until: '2999-01-10' }]));
  for (const until of ['soon', '2999-02-30', '']) {
    const r = pull(`undated-${until || 'empty'}`, listFile([{ tool: 'Monitor', until }]));
    expect(r.exitCode, r.out).toBe(1);
    expect(r.out).toMatch(/Monitor.*2999-01-10.*not a date/);
  }
});

test('pending-reinstall-judge: relisting: a tool the base lists stays listed until the settings name it', () => {
  const pull = pullOn(repo([{ tool: 'Monitor', until: '2999-01-10' }]));
  const dropped = pull('dropped', listFile([]));
  expect(dropped.exitCode, dropped.out).toBe(1);
  expect(dropped.out).toMatch(/Monitor.*settings/);
  const unchecked = pull('unchecked', { 'adapters/claude-code/index.mjs': 'export const MATCHER = "Bash|Edit";\n', ...listFile([]) });
  expect(unchecked.exitCode, unchecked.out).toBe(1);
  expect(unchecked.out).toMatch(/Monitor/);
  // Dropped and listed again in the same pull request with a fresh date: the renewal rule still binds.
  const renamed = pull('renamed', listFile([{ tool: 'Monitor', until: '2999-02-01' }]));
  expect(renamed.exitCode, renamed.out).toBe(1);
  const reinstalled = pull('reinstalled', { '.claude/settings.json': settingsNaming([...SETTINGS_TOOLS, 'Monitor']), ...listFile([]) });
  expect(reinstalled.exitCode, reinstalled.out).toBe(0);
  // The rule itself: another hook entry naming the tool is not the reinstall.
  const other = { hooks: { PreToolUse: [{ matcher: 'Monitor', hooks: [{ type: 'command', command: 'echo other' }] }] } };
  const pullOther = pullOn(repo([{ tool: 'Monitor', until: '2999-01-10' }]));
  const elsewhere = pullOther('elsewhere', { '.claude/settings.json': `${JSON.stringify(other)}\n`, ...listFile([]) });
  expect(elsewhere.exitCode, elsewhere.out).toBe(1);
  const broken = pullOther('broken', { '.claude/settings.json': '{ not json\n', ...listFile([]) });
  expect(broken.exitCode, broken.out).toBe(1);
});

test('pending-reinstall-judge: new entry: a tool the base does not list is due within 14 days of the run', () => {
  const pull = pullOn(repo([]));
  const fits = pull('fits', listFile([{ tool: 'Monitor', until: daysAhead(14) }]));
  expect(fits.exitCode, fits.out).toBe(0);
  const far = pull('far', listFile([{ tool: 'Monitor', until: daysAhead(15) }]));
  expect(far.exitCode, far.out).toBe(1);
  expect(far.out).toMatch(/Monitor.*more than 14 days ahead/);
  const undated = pull('undated', listFile([{ tool: 'Monitor', until: 'soon' }]));
  expect(undated.exitCode, undated.out).toBe(1);
  expect(undated.out).toMatch(/Monitor.*not a date/);
  // A base entry without a date gives no bound: the pull request's entry is judged as new.
  const pullUndated = pullOn(repo([{ tool: 'Monitor', until: 'soon' }]));
  const renewed = pullUndated('renewed', listFile([{ tool: 'Monitor', until: '2999-01-10' }]));
  expect(renewed.exitCode, renewed.out).toBe(1);
  expect(renewed.out).toMatch(/Monitor.*more than 14 days ahead/);
});

test('pending-reinstall-judge: base: on a pull request CI runs the base branch\'s copy of the script', () => {
  const ci = parseYaml(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8'));
  const steps: Array<{ id?: string; name?: string; run?: string; env?: Record<string, string> }> = ci.jobs.verify.steps;
  const scope = steps.findIndex((s) => s.id === 'scope');
  const at = steps.findIndex((s) => s.name === 'pending hook reinstall');
  expect(at).toBeGreaterThan(scope);
  const step = steps[at];
  expect(step.env?.JUDGE).toBe(steps[scope].env?.JUDGE);
  expect(step.env?.BASE_REF).toBe('${{ github.base_ref }}');

  // A pull request that moves a pending date later and makes its own copy of the script pass everything.
  const root = repo([{ tool: 'Monitor', until: '2999-01-10' }]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  // origin is a configured remote, as in CI's checkout: origin/main names its remote-tracking branch (strict-base).
  git('remote', 'add', 'origin', join(root, '.no-such-remote'));
  git('update-ref', 'refs/remotes/origin/main', 'main');
  git('checkout', '-q', '-b', 'weakened');
  write(root, { 'scripts/pending-reinstall.mjs': 'process.exit(0);\n', ...listFile([{ tool: 'Monitor', until: '2999-02-01' }]) });
  git('add', '-A');
  git('commit', '-q', '-m', 'weakened');
  // The judge: the base's script beside its build, as the class step leaves it.
  const judge = mkdtempSync(join(tmpdir(), 'ivk-judge-'));
  mkdirSync(join(judge, 'scripts'));
  copyFileSync(SCRIPT, join(judge, 'scripts/pending-reinstall.mjs'));
  symlinkSync(join(REPO, 'dist'), join(judge, 'dist'));
  const runStep = (env: Record<string, string>) => {
    const r = spawnSync('bash', ['-e', '-c', step.run!], { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } });
    return { exitCode: r.status, out: `${r.stdout}${r.stderr}` };
  };
  const judged = runStep({ BASE_REF: 'main', JUDGE: judge });
  expect(judged.exitCode, judged.out).toBe(1);
  expect(judged.out).toMatch(/Monitor.*2999-01-10.*2999-02-01/);
  const noJudge = runStep({ BASE_REF: 'main', JUDGE: mkdtempSync(join(tmpdir(), 'ivk-no-judge-')) });
  expect(noJudge.exitCode, noJudge.out).not.toBe(0);
  expect(noJudge.out).toMatch(/base branch's .*could not be run/);
  const push = runStep({ BASE_REF: '', JUDGE: judge });
  expect(push.exitCode, push.out).toBe(0);
});

test('hook-reinstall-lag: status: settings that lack a checked tool are out of date until the reinstall', () => {
  const root = project();
  expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
  const path = join(root, SETTINGS);
  writeFileSync(path, readFileSync(path, 'utf8').replace(MATCHER, MATCHER.replace('|PowerShell', '')));
  const before = cli(root, ['hooks', 'status']);
  expect(before.stdout).toMatch(/claude-code pre-tool-use\s+out of date/);
  expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
  expect(cli(root, ['hooks', 'status']).stdout).toMatch(/claude-code pre-tool-use\s+current/);
});

const DIR = 'ivk/changes/demo';
const CHANGE = `${DIR}/change.yaml`;
const APPROVAL = 'approvals:\n  - seq: 1\n    step: intent\n    by: human\n    at: 2026-12-08T10:00:00.000Z\n    digest: abc\n';

test('change.yaml: approvals and reviews written by hand are refused, before any approval', () => {
  const root = project(flow2Files('demo'));
  const file = join(root, CHANGE);
  const text = readFileSync(file, 'utf8');
  const refusals = [
    tool(root, 'Edit', { file_path: file, old_string: 'risk: standard\n', new_string: `risk: standard\n${APPROVAL}` }),
    tool(root, 'MultiEdit', { file_path: file, edits: [{ old_string: 'flow: 2\n', new_string: 'flow: 2\napprovals: [ { seq: 1, step: intent } ]\n' }] }),
    tool(root, 'Write', { file_path: file, content: `${text}${APPROVAL}` }),
    tool(root, 'Write', { file_path: file, content: `${text}reviews:\n  - seq: 1\n    decision: accept\n` }),
    tool(root, 'Write', { file_path: join(root, 'ivk/changes/other/change.yaml'), content: `id: other\nflow: 2\n${APPROVAL}` }),
    tool(root, 'Write', { file_path: file, content: `${text}"approvals": [ {seq: 1} ` }),
    tool(root, 'NotebookEdit', { notebook_path: file, new_source: APPROVAL }),
  ];
  for (const [i, refusal] of refusals.entries()) {
    // The project has neither AGENTS.md nor CLAUDE.md: the refusal names no file that is not there (first-run).
    expect(refusal, `call ${i}`).toMatch(/Refused by Rule 1 in the rules that "ivk init" writes into AGENTS\.md/);
    expect(refusal, `call ${i}`).toMatch(/approvals or reviews/);
  }
  expect(tool(root, 'Edit', { file_path: file, old_string: 'risk: standard', new_string: 'risk: high' })).toBeNull();
  expect(tool(root, 'Write', { file_path: join(root, 'ivk/changes/new/change.yaml'), content: 'id: new\nflow: 2\n' })).toBeNull();
  expect(tool(root, 'Write', { file_path: join(root, 'ivk/changes/new/change.yaml'), content: 'id: new\napprovals: []\n' })).toBeNull();
});
