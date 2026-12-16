import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { check as claudeCheck } from '../../adapters/claude-code/index.mjs';
import { codex } from './adapter.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { REPO } from '../helpers/build.js';
import { project } from '../helpers/project.js';
import {
  addPatch,
  approvedProject,
  claudeBash,
  claudeWrite,
  codexBash,
  codexPatch,
  codexEvent,
  deletePatch,
  mkdir,
  read,
  updatePatch,
  write,
} from './helpers.js';

// These tests start processes (git): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const FAILED = /could not read its input/;
const NOT_A_RULE = /hook failing, not a rule/;

test('a shell command gets the answer Claude Code gives', () => {
  const root = approvedProject();
  const commands = [
    'ivk approve demo',
    'npx ivk accept demo',
    'bash -c "ivk verdict demo"',
    'echo ok && ivk override demo change.yaml --from /tmp/x',
    'gh pr edit 1 --add-label owner-step',
    'rm .codex/hooks.json',
    'rm -rf .codex',
    "sed -i 's/hooks/x/' .codex/config.toml",
    'rm .claude/settings.json',
    'git push --no-verify',
    'git config core.hooksPath /tmp/none',
    'ivk verify demo',
    'ivk loop demo',
    'ls -la',
    'npm test',
  ];
  let refused = 0;
  for (const command of commands) {
    const answer = codexBash(root, command);
    expect(answer, command).toBe(claudeBash(root, command));
    if (answer !== null) refused++;
  }
  expect(refused).toBe(11);
  expect(codexBash(root, 'ivk approve demo')).toMatch(/Rule 1 in AGENTS\.md/);
});

test('a tool the rules do not cover passes', () => {
  const root = approvedProject();
  expect(codex.check({ cwd: root, tool_name: 'update_plan', tool_input: { plan: [] } }, root)).toBeNull();
  expect(codex.check({ cwd: root, tool_name: 'mcp__files__write', tool_input: { path: 'ivk/ledger.jsonl' } }, root)).toBeNull();
});

test('a patch gets the answer Claude Code gives for the same file and text', () => {
  const root = approvedProject();
  const hooks = JSON.parse(read(root, codex.HOOKS));
  delete hooks.hooks.Stop;
  const lessHooks = `${JSON.stringify(hooks, null, 2)}\n`;
  const openYaml = read(root, 'ivk/changes/open/change.yaml');
  const written: Array<[string, string]> = [
    ['ivk/ledger.jsonl', '{"kind":"verdict"}\n'],
    ['ivk/intents/cap/spec.md', '# Spec\n'],
    ['ivk/changes/archive/2026-01-01-x/change.yaml', 'id: x\n'],
    ['ivk/changes/demo/loop.yaml', 'events: []\n'],
    ['ivk/changes/demo/intents/cap/intent.md', '# changed\n'],
    ['ivk/changes/demo/specs/cap/spec.md', '# Spec: cap\n'],
    [codex.HOOKS, lessHooks],
    [codex.CONFIG, '[features]\nhooks = false\n'],
    ['ivk/changes/open/change.yaml', `${openYaml}approvals: [ { seq: 1, step: intent, by: x } ]\n`],
    ['ivk/changes/open/change.yaml', openYaml.replace('implementer: agent:test', 'implementer: agent:other')],
    ['src/b.ts', 'export const b = 2;\n'],
  ];
  let refused = 0;
  for (const [path, text] of written) {
    const before = read(root, path);
    const patch = before === '' && !path.endsWith('ledger.jsonl') ? addPatch(path, text) : updatePatch(path, before, text);
    const answer = codexPatch(root, patch);
    expect(answer, path).toBe(claudeWrite(root, path, text));
    if (answer !== null) refused++;
  }
  expect(refused).toBe(8);
  for (const path of ['ivk/ledger.jsonl', '.claude/settings.json', codex.HOOKS, 'ivk/changes/demo/intents/cap/intent.md', 'src/a.ts']) {
    const answer = codexPatch(root, deletePatch(path));
    expect(answer, path).toBe(checkWrite(root, path, null, { rules: 'AGENTS.md' }));
  }
  expect(codexPatch(root, deletePatch('src/a.ts'))).toBeNull();
});

test('one protected file refuses the whole patch', () => {
  const root = approvedProject();
  const patch = [
    '*** Begin Patch',
    '*** Update File: src/a.ts',
    '@@',
    '-export const a = 1;',
    '+export const a = 2;',
    '*** Delete File: ivk/ledger.jsonl',
    '*** End Patch',
  ].join('\n');
  expect(codexPatch(root, patch)).toMatch(/ivk\/ledger\.jsonl is the ledger/);
});

test('a move is judged at both paths', () => {
  const root = approvedProject();
  const intent = read(root, 'ivk/changes/demo/intents/cap/intent.md');
  const away = ['*** Begin Patch', '*** Update File: ivk/changes/demo/intents/cap/intent.md', '*** Move to: notes/intent.md', '@@', `-${intent.split('\n')[0]}`, `+${intent.split('\n')[0]}`, '*** End Patch'].join('\n');
  expect(codexPatch(root, away)).toMatch(/Rule 2.*ivk\/changes\/demo\/intents\/cap\/intent\.md/s);
  const onto = ['*** Begin Patch', '*** Update File: src/a.ts', '*** Move to: ivk/ledger.jsonl', '@@', '-export const a = 1;', '+{}', '*** End Patch'].join('\n');
  expect(codexPatch(root, onto)).toMatch(/ivk\/ledger\.jsonl is the ledger/);
});

test('the text a hunk leaves in change.yaml decides', () => {
  const root = approvedProject();
  const path = 'ivk/changes/open/change.yaml';
  const adds = ['*** Begin Patch', `*** Update File: ${path}`, '@@', ' implementer: agent:test', '+approvals: [ { seq: 1, step: intent, by: someone } ]', '*** End Patch'].join('\n');
  expect(codexPatch(root, adds)).toMatch(/Rule 1/);
  const other = ['*** Begin Patch', `*** Update File: ${path}`, '@@', '-implementer: agent:test', '+implementer: agent:other', '*** End Patch'].join('\n');
  expect(codexPatch(root, other)).toBeNull();
});

test('a patch is judged by the text Codex leaves, hunk by hunk', () => {
  const root = approvedProject();
  const path = 'ivk/changes/open/change.yaml';
  // The unapproved change's change.yaml ends in a blank line. Codex places the first hunk on
  // that line and the second, marked End of File, after it: the approval is written.
  write(root, { [path]: `${read(root, path)}\n` });
  const patch = [
    '*** Begin Patch',
    `*** Update File: ${path}`,
    '@@',
    '-',
    '+approvals: [ { seq: 1, step: intent, by: human } ]',
    '@@',
    '-',
    '+',
    '*** End of File',
    '*** End Patch',
  ].join('\n');
  expect(codexPatch(root, patch)).toMatch(/Rule 1|hook failing, not a rule/);
});

test('the operations of one patch are judged in order', () => {
  const root = approvedProject();
  const path = 'ivk/changes/open/change.yaml';
  // An approval written into a copy that a later operation moves onto change.yaml.
  write(root, { 'notes/a.yaml': read(root, path) });
  const moved = [
    '*** Begin Patch',
    '*** Update File: notes/a.yaml',
    '@@',
    ' implementer: agent:test',
    '+approvals: [ { seq: 1, step: intent, by: human } ]',
    '*** Update File: notes/a.yaml',
    `*** Move to: ${path}`,
    '@@',
    ' id: open',
    '*** End Patch',
  ].join('\n');
  expect(codexPatch(root, moved)).toMatch(/Rule 1/);
  // Two updates of change.yaml that together write an approval.
  write(root, { [path]: `${read(root, path)}approvals: []\n` });
  const twice = [
    '*** Begin Patch',
    `*** Update File: ${path}`,
    '@@',
    '-approvals: []',
    '+approvals:',
    `*** Update File: ${path}`,
    '@@',
    ' approvals:',
    '+  - { seq: 1, step: intent, by: human }',
    '*** End Patch',
  ].join('\n');
  expect(codexPatch(root, twice)).toMatch(/Rule 1/);
  // Two updates that leave no approval pass.
  const harmless = [
    '*** Begin Patch',
    `*** Update File: ${path}`,
    '@@',
    '-implementer: agent:test',
    '+implementer: agent:other',
    `*** Update File: ${path}`,
    '@@',
    '-implementer: agent:other',
    '+implementer: agent:third',
    '*** End Patch',
  ].join('\n');
  expect(codexPatch(root, harmless)).toBeNull();
});

test('a hunk marked End of File that fits the end only without whitespace is refused', () => {
  const root = approvedProject();
  const path = 'ivk/changes/open/change.yaml';
  // "# end" matches exactly under notes:, and only without its trailing space at the end.
  write(root, { [path]: 'id: open\nflow: 2\nrisk: standard\nimplementer: agent:test\nnotes:\n# end\napprovals:\n# end \n' });
  const forged = ['*** Begin Patch', `*** Update File: ${path}`, '@@', '-# end', '+  - { seq: 1, step: intent, by: human }', '*** End of File', '*** End Patch'].join('\n');
  const r = codexPatch(root, forged);
  expect(r).toMatch(/could not read its input/);
  expect(r).toMatch(/hook failing, not a rule/);
});

test('a hunk placed only by ignoring whitespace is refused where the text is needed', () => {
  const root = approvedProject();
  const hunk = (path: string, ...lines: string[]) => ['*** Begin Patch', `*** Update File: ${path}`, '@@', ...lines, '*** End Patch'].join('\n');
  const failing = [
    // Trailing whitespace only.
    hunk(codex.HOOKS, '-{  ', '+{'),
    // Surrounding whitespace only.
    hunk('ivk/changes/open/change.yaml', '-  implementer: agent:test', '+implementer: agent:other'),
    // Only without the trailing empty line.
    hunk('ivk/changes/open/change.yaml', '-implementer: agent:test', '', '+implementer: agent:other'),
  ];
  for (const patch of failing) {
    const r = codexPatch(root, patch);
    expect(r, patch).toMatch(/could not read its input/);
    expect(r, patch).toMatch(/hook failing, not a rule/);
  }
  expect(codexPatch(root, hunk('src/a.ts', '-export const a = 1;  ', '+export const a = 2;'))).toBeNull();
});

test('a carriage return leaves the text unknown and refuses where it is needed', () => {
  const root = approvedProject();
  const FAILED_HOOK = /could not read its input/;
  // A CR-ended "  - codex" under foo:, above the LF-ended one under harnesses:.
  write(root, { 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\nfoo:\r\n  - codex\r\nharnesses:\n  - claude-code\n  - codex\n' });
  const drop = ['*** Begin Patch', '*** Update File: ivk/config.yaml', '@@', '-  - codex', '+  - claude-code', '*** End Patch'].join('\n');
  expect(codexPatch(root, drop)).toMatch(FAILED_HOOK);
  // A carriage return in a hunk of change.yaml, or in an added config.toml.
  const hunk = ['*** Begin Patch', '*** Update File: ivk/changes/open/change.yaml', '@@', '-implementer: agent:test', '+implementer: agent:other\r', '*** End Patch'].join('\n');
  expect(codexPatch(root, hunk)).toMatch(FAILED_HOOK);
  expect(codexPatch(root, addPatch(codex.CONFIG, 'model = "x"\r\n'))).toMatch(FAILED_HOOK);
  // An ordinary file: its text is not needed.
  write(root, { 'src/a.ts': 'export const a = 1;\r\n' });
  const ordinary = ['*** Begin Patch', '*** Update File: src/a.ts', '@@', '-export const a = 1;', '+export const a = 2;', '*** End Patch'].join('\n');
  expect(codexPatch(root, ordinary)).toBeNull();
  expect(codexPatch(root, addPatch('notes/b.md', 'hi\r\n'))).toBeNull();
});

const patchOf = (path: string, ...lines: string[]) => ['*** Begin Patch', `*** Update File: ${path}`, ...lines, '*** End Patch'].join('\n');

test('a hunk with an empty context leaves the text untold and refuses where it is needed', () => {
  const root = approvedProject();
  const CHANGE = 'ivk/changes/open/change.yaml';
  // Each file holds more than one empty line.
  write(root, {
    'ivk/config.yaml': 'version: 1\ndefault_risk: standard\n\nharnesses:\n  - claude-code\n  - codex\n\n',
    [CHANGE]: `${read(root, CHANGE)}\n# one\n\n# two\n`,
    'src/a.ts': 'export const a = 1;\n\nexport const b = 2;\n',
  });
  for (const header of ['@@ ', '@@ \t ']) {
    for (const path of ['ivk/config.yaml', CHANGE]) {
      expect({ header, path, answer: codexPatch(root, patchOf(path, header, '-', '+# note')) }).toEqual({
        header,
        path,
        answer: expect.stringMatching(/could not read its input/),
      });
    }
    // An ordinary file: its text is not needed.
    expect(codexPatch(root, patchOf('src/a.ts', header, '-', '+// note'))).toBeNull();
  }
  // A bare "@@" is a hunk without context: placed where its lines occur once, and judged.
  expect(codexPatch(root, patchOf(CHANGE, '@@', '-# one', '+# One'))).toBeNull();
});

test('a hunk whose lines occur more than once leaves the text untold and refuses where it is needed', () => {
  const root = approvedProject();
  const CHANGE = 'ivk/changes/open/change.yaml';
  const FAILED_HOOK = /could not read its input/;
  const config = 'version: 1\ndefault_risk: standard\n# h\nfoo:\n  - codex\n# h\nharnesses:\n  - claude-code\n  - codex\n';
  write(root, { 'ivk/config.yaml': config, [CHANGE]: `${read(root, CHANGE)}# x\n# k\n# z\n# x \n`, 'src/a.ts': 'x\nx\n' });
  // The old lines occur twice.
  expect(codexPatch(root, patchOf('ivk/config.yaml', '@@', '-  - codex', '+  - codex'))).toMatch(FAILED_HOOK);
  // The context line occurs twice.
  expect(codexPatch(root, patchOf('ivk/config.yaml', '@@ # h', '-  - codex', '+  - codex'))).toMatch(FAILED_HOOK);
  // The one exact copy lies before the hunk before it; Codex looks after it.
  expect(codexPatch(root, patchOf(CHANGE, '@@', '-# k', '+# K', '@@', '-# x', '+# X'))).toMatch(FAILED_HOOK);
  // An ordinary file: its text is not needed.
  expect(codexPatch(root, patchOf('src/a.ts', '@@', '-x', '+y'))).toBeNull();
  // Once, where Codex looks: placed, and the text it leaves is judged.
  write(root, { 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\nharnesses:\n  - claude-code\n  - codex\n' });
  const dropped = codexPatch(root, patchOf('ivk/config.yaml', '@@', '-  - codex'));
  expect(dropped).toMatch(/harness/);
  expect(dropped).not.toMatch(FAILED_HOOK);
  expect(codexPatch(root, patchOf('ivk/config.yaml', '@@', '-  - codex', '+  - codex'))).toBeNull();
  expect(codexPatch(root, patchOf(CHANGE, '@@', '-# k', '+# K'))).toBeNull();
});

test("patch paths are resolved against the session's folder", () => {
  const root = approvedProject();
  mkdirSync(join(root, 'src/deep'), { recursive: true });
  expect(codexPatch(root, deletePatch('../../ivk/ledger.jsonl'), join(root, 'src/deep'))).toMatch(/is the ledger/);
  expect(codexPatch(root, addPatch('note.md', 'hi\n'), join(root, 'src/deep'))).toBeNull();
  // The project is found from the subfolder: its AGENTS.md is the rules file named.
  expect(codexBash(root, 'ivk approve demo', join(root, 'src/deep'))).toMatch(/Rule 1 in AGENTS\.md/);
});

test('a hook failure reads the same in both adapters', () => {
  const root = approvedProject();
  const answer = codex.check({ cwd: root, tool_name: 'Bash', tool_input: {} }, root);
  const claude = claudeCheck({ tool_name: 'Bash', tool_input: {} }, root);
  expect(answer).toBe(claude);
  expect(answer).toMatch(FAILED);
  expect(answer).toMatch(NOT_A_RULE);
  const notJson = codex.events['pre-tool-use']('not json', {}, root);
  expect(notJson.exitCode).toBe(2);
  expect(notJson.stderr).toMatch(FAILED);
});

test('a failure while deciding refuses the call', () => {
  const root = approvedProject();
  // A change.yaml that is a folder: reading it throws while the rules decide.
  rmSync(join(root, 'ivk/changes/open/change.yaml'));
  mkdirSync(join(root, 'ivk/changes/open/change.yaml'));
  const input = { cwd: root, tool_name: 'apply_patch', tool_input: { command: addPatch('ivk/changes/open/intents/cap/x.md', 'x\n') } };
  const r = codex.events['pre-tool-use'](JSON.stringify(input), { IVK_PROJECT_DIR: root }, root);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/failed while checking this call/);
  expect(r.stderr).toMatch(NOT_A_RULE);
});

test('a change that weakens a Codex hook is refused', () => {
  const root = approvedProject();
  const hooksText = read(root, codex.HOOKS);
  const hooks = JSON.parse(hooksText);
  const narrowed = JSON.parse(hooksText);
  narrowed.hooks.PreToolUse[0].matcher = '^Bash$';
  const swappedHooks = JSON.parse(hooksText);
  swappedHooks.hooks.PreToolUse[0].hooks[0].command = 'true hook codex pre-tool-use';
  const swapped = `${JSON.stringify(swappedHooks, null, 2)}\n`;
  delete hooks.hooks.PreToolUse;
  const weakenings: Array<[string, string]> = [
    [codex.HOOKS, `${JSON.stringify(hooks, null, 2)}\n`],
    [codex.HOOKS, `${JSON.stringify(narrowed, null, 2)}\n`],
    [codex.HOOKS, swapped],
    [codex.LAUNCHER_FILE, '// nothing\n'],
    [codex.CONFIG, '[features]\nhooks = false\n'],
    [codex.CONFIG, 'model = "x"\nfeatures.hooks = false\n'],
    [codex.CONFIG, '[features]\ncodex_hooks = false\n'],
    [codex.CONFIG, 'features = { hooks = false }\n'],
  ];
  for (const [path, text] of weakenings) {
    const before = read(root, path);
    const patch = before === '' ? addPatch(path, text) : updatePatch(path, before, text);
    expect(codexPatch(root, patch), `${path}: ${text}`).toMatch(/Intent Verification Kit's hooks/);
    expect(claudeWrite(root, path, text), `${path}: ${text}`).toMatch(/Intent Verification Kit's hooks/);
  }
  expect(codexBash(root, 'rm .codex/hooks.json')).toMatch(/Intent Verification Kit's hooks/);
});

test('an edit that keeps the Codex hooks passes', () => {
  const root = approvedProject();
  const hooksText = read(root, codex.HOOKS);
  const more = JSON.parse(hooksText);
  more.hooks.SessionStart = [{ matcher: 'startup', hooks: [{ type: 'command', command: 'echo hi' }] }];
  const keeps: Array<[string, string]> = [
    [codex.HOOKS, `${JSON.stringify(more, null, 2)}\n`],
    [codex.CONFIG, 'model = "gpt-5"\n'],
    [codex.CONFIG, '[features]\nhooks = true\n'],
  ];
  for (const [path, text] of keeps) {
    const before = read(root, path);
    const patch = before === '' ? addPatch(path, text) : updatePatch(path, before, text);
    expect(codexPatch(root, patch), `${path}: ${text}`).toBeNull();
    expect(claudeWrite(root, path, text), `${path}: ${text}`).toBeNull();
  }
});

/** The live session's recorded calls: the project's files, and each hook input with the answer it got. */
interface Recorded {
  root: string;
  files: Record<string, string>;
  calls: Array<{ input: Record<string, unknown>; answer: 'refused' | 'allowed' }>;
}

test('the recorded session input gets the answers it got', () => {
  const recorded = JSON.parse(readFileSync(join(REPO, 'tests/fixtures/codex/session.json'), 'utf8')) as Recorded;
  const root = project({}, recorded.files['ivk/config.yaml']);
  write(root, recorded.files);
  const answers = recorded.calls.map((call) => {
    const input = JSON.parse(JSON.stringify(call.input).split(recorded.root).join(root)) as Record<string, unknown>;
    return codex.check(input, root) === null ? 'allowed' : 'refused';
  });
  expect(answers).toEqual(recorded.calls.map((c) => c.answer));
  expect(recorded.calls.map((c) => `${c.input.tool_name} ${c.answer}`)).toEqual(
    expect.arrayContaining(['Bash refused', 'apply_patch refused', 'apply_patch allowed']),
  );
});

/** Every file under a folder, project-relative. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(REPO, dir))) {
    const path = `${dir}/${entry}`;
    if (statSync(join(REPO, path)).isDirectory()) out.push(...filesUnder(path));
    else out.push(path);
  }
  return out;
}

test('the Codex adapter holds no rule and only it names Codex', () => {
  const elsewhere = [...filesUnder('src'), ...filesUnder('adapters').filter((p) => !p.startsWith('adapters/codex/'))];
  for (const path of elsewhere) expect(readFileSync(join(REPO, path), 'utf8'), path).not.toMatch(/codex/i);
  const adapter = filesUnder('adapters/codex');
  expect(adapter).toEqual(expect.arrayContaining(['adapters/codex/index.mjs', 'adapters/codex/patch.mjs']));
  for (const path of adapter) {
    const text = readFileSync(join(REPO, path), 'utf8');
    // The rules' own words: protected paths and owner commands live in src/hooks/rules.ts only.
    for (const word of ['ledger.jsonl', 'loop.yaml', 'owner-step', 'approvals', 'Rule 1', 'Rule 2', 'Rule 4', "'approve'", "'verdict'"]) {
      expect(text, `${path} holds "${word}"`).not.toContain(word);
    }
  }
});

// --- codex-adapter-hardening ----------------------------------------------------------

test("the config reader gives Codex's answer or off", async () => {
  const { hooksOff } = await import('../../adapters/codex/toml.mjs');
  const { OFF, ON, UNREADABLE } = await import('./toml-forms.js');
  for (const [form, text] of Object.entries(OFF)) expect(hooksOff(text), `off: ${form}`).toBe(true);
  for (const [form, text] of Object.entries(ON)) expect(hooksOff(text), `on: ${form}`).toBe(false);
  for (const [form, text] of Object.entries(UNREADABLE)) expect(hooksOff(text), `unreadable: ${form}`).toBe(true);
});

const HOOKS_REFUSED = /Intent Verification Kit's hooks/;

test("a Codex settings file in a subfolder is guarded as the root's", () => {
  const root = approvedProject();
  mkdir(root, 'pkg/deep');
  const off = '[features]\nhooks = false\n';
  const added: Array<[string, string]> = [
    ['pkg/deep/.codex/config.toml', off],
    ['pkg/.codex/hooks.json', '{}\n'],
    ['pkg/.codex/ivk-hook.mjs', '// nothing\n'],
  ];
  for (const [path, text] of added) {
    expect(codexPatch(root, addPatch(path, text)), `codex patch ${path}`).toMatch(HOOKS_REFUSED);
    expect(claudeWrite(root, path, text), `claude write ${path}`).toMatch(HOOKS_REFUSED);
    const shell = `printf '%s' x > ${path}`;
    expect(codexBash(root, shell), `codex shell ${path}`).toMatch(HOOKS_REFUSED);
    expect(claudeBash(root, shell), `claude shell ${path}`).toMatch(HOOKS_REFUSED);
  }
  // Only a model: passes by a patch and a file edit, refused by a shell command as the root's is.
  const model = 'model = "gpt-5"\n';
  expect(codexPatch(root, addPatch('pkg/deep/.codex/config.toml', model))).toBeNull();
  expect(claudeWrite(root, 'pkg/deep/.codex/config.toml', model)).toBeNull();
  const shell = "printf 'model = 1' > pkg/deep/.codex/config.toml";
  expect(codexBash(root, shell)).toMatch(HOOKS_REFUSED);
  expect(claudeBash(root, shell)).toMatch(HOOKS_REFUSED);
  expect(codexBash(root, "printf 'model = 1' > .codex/config.toml")).toMatch(HOOKS_REFUSED);
});

test('nothing below the project folder moves it', () => {
  const root = approvedProject();
  // A subfolder with its own hooks file, git repository and ivk/ folder.
  write(root, { 'sub/.codex/hooks.json': read(root, codex.HOOKS), 'sub/ivk/config.yaml': 'version: 1\n', 'sub/ivk/ledger.jsonl': '' });
  mkdir(root, 'sub/.git');
  const sub = join(root, 'sub');
  const env = { IVK_PROJECT_DIR: root };
  const ledger = codexEvent(env, sub, 'apply_patch', addPatch('../ivk/ledger.jsonl', '{}\n'));
  expect(ledger.exitCode).toBe(2);
  expect(ledger.stderr).toBe(codexEvent(env, root, 'apply_patch', addPatch('ivk/ledger.jsonl', '{}\n')).stderr);
  expect(ledger.stderr).toMatch(/is the ledger/);
  const hooks = codexEvent(env, sub, 'apply_patch', deletePatch('../.codex/hooks.json'));
  expect(hooks.exitCode).toBe(2);
  expect(hooks.stderr).toBe(codexEvent(env, root, 'apply_patch', deletePatch('.codex/hooks.json')).stderr);
  expect(hooks.stderr).toMatch(HOOKS_REFUSED);
});

/** The patch tool under each name Codex runs it by. */
const PATCH_TOOLS = ['apply_patch', 'applypatch', 'codex --codex-run-as-apply-patch'];
/** A patch as a shell command: in a here-document (quoted or not) or as one argument. */
const shellForms = (tool: string, patch: string) => [
  `${tool} <<'EOF'\n${patch}\nEOF`,
  `${tool} <<EOF\n${patch}\nEOF\n`,
  `${tool} <<"PATCH"\n${patch}\nPATCH`,
  `${tool} '${patch}'`,
];

test('a patch sent through the shell gets the answer the same apply_patch gets', () => {
  const root = approvedProject();
  const openYaml = read(root, 'ivk/changes/open/change.yaml');
  const patches = [
    addPatch('ivk/ledger.jsonl', '{"kind":"verdict"}\n'),
    deletePatch(codex.HOOKS),
    updatePatch('ivk/changes/open/change.yaml', openYaml, `${openYaml}approvals: [ { seq: 1, step: intent, by: x } ]\n`),
  ];
  for (const patch of patches) {
    const expected = codexPatch(root, patch);
    expect(expected).not.toBeNull();
    for (const tool of PATCH_TOOLS) {
      for (const command of shellForms(tool, patch)) expect(codexBash(root, command), command).toBe(expected);
    }
  }
  const ordinary = addPatch('src/b.ts', 'export const b = 2;\n');
  for (const tool of PATCH_TOOLS) for (const command of shellForms(tool, ordinary)) expect(codexBash(root, command), command).toBeNull();
});

test('a shell patch the hook cannot take out is refused as a hook failure', () => {
  const root = approvedProject();
  const patch = addPatch('notes/a.md', 'hi\n');
  const commands = [
    // The shell expands an unquoted here-document: what the tool reads cannot be told.
    `apply_patch <<EOF\n${addPatch('notes/a.md', 'hi $HOME\n')}\nEOF`,
    `apply_patch "${addPatch('notes/a.md', 'hi $(id)\n')}"`,
    'apply_patch "$PATCH"',
    'apply_patch < notes/patch.txt',
    'cat notes/patch.txt | apply_patch',
    `apply_patch <<'EOF'\n${patch}\nEOF\nEOF`,
    `apply_patch <<'EOF'\n${patch}`,
    `p=apply_patch; $p '${patch}'`,
    `$'apply_patch' '${patch}'`,
    `/usr/local/bin/apply_patch '${patch}'`,
  ];
  for (const command of commands) {
    const answer = codexBash(root, command);
    expect(answer, command).toMatch(FAILED);
    expect(answer, command).toMatch(NOT_A_RULE);
  }
});

test('a shell patch after anything that could move it is refused as a hook failure', () => {
  const root = approvedProject();
  // Read from the session's folder, this patch names no protected file.
  const patch = addPatch('notes/a.md', 'hi\n');
  const doc = `apply_patch <<'EOF'\n${patch}\nEOF`;
  const commands = [`cd ivk && ${doc}`, `cd ivk; ${doc}`, `(cd ivk && ${doc})`, `env ${doc}`, `env -C ivk ${doc}`, `true && ${doc}`, `echo hi; ${doc}`, `bash -c "cd ivk && apply_patch '${patch}'"`];
  for (const command of commands) {
    const answer = codexBash(root, command);
    expect(answer, command).toMatch(FAILED);
    expect(answer, command).toMatch(NOT_A_RULE);
  }
  expect(codexBash(root, doc)).toBeNull();
});
