// claude-hook-hardening: the Claude Code hook and the shared rules read paths, shell words
// and settings the way Claude Code does, and the unbuilt wrapper protects the same.
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';
import { check, MATCHER, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { guard } from '../../src/guard/guard.js';
import { hookConfigFiles, hookStates, installHooks, WORKFLOW } from '../../src/hooks/installed.js';
import { approveIntentAs } from '../helpers/cli.js';
import { REPO } from '../helpers/build.js';
import { flow2Files, project, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const ID = 'demo';
const LOCAL = '.claude/settings.local.json';
const HOOK = join(REPO, 'scripts', 'claude-hook.mjs');
const OLD_MATCHER = 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit';

const home = process.env.HOME;
afterEach(() => {
  process.env.HOME = home;
  vi.doUnmock('../../src/hooks/case.js');
  vi.resetModules();
});

/** A project with the hooks installed and an approved change. */
function approvedProject(): string {
  const root = project(flow2Files(ID));
  approveIntentAs(root, ID);
  installHooks(root, {});
  return root;
}

function installed(): string {
  const root = project();
  installHooks(root, {});
  return root;
}

const writeCall = (root: string, file: string, content = 'x\n') => check({ tool_name: 'Write', tool_input: { file_path: file, content } }, root);
const editCall = (root: string, file: string) => check({ tool_name: 'Edit', tool_input: { file_path: file, old_string: 'a', new_string: 'b' } }, root);
const notebookCall = (root: string, file: string) => check({ tool_name: 'NotebookEdit', tool_input: { notebook_path: file, new_source: 'x' } }, root);
const shell = (root: string, command: string, tool = 'Bash') => check({ tool_name: tool, tool_input: { command, description: 'd' } }, root);

/** The settings text with one more top-level value, the installed entries kept as they are. */
function settingsWith(root: string, file: string, extra: Record<string, unknown>): string {
  const path = join(root, file);
  let now: Record<string, unknown> = {};
  try {
    now = JSON.parse(readFileSync(path, 'utf8'));
  } catch {}
  return `${JSON.stringify({ ...now, ...extra }, null, 2)}\n`;
}

const stateOf = (root: string) => hookStates(root).find((h) => h.id === 'claude-code pre-tool-use')?.state;

function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

// --- An edit path is read as Claude Code reads it --------------------------------

test('claude-hook-hardening: edit spellings', () => {
  const root = approvedProject();
  process.env.HOME = dirname(root);
  const fromHome = relative(dirname(root), root);
  const protectedFiles = ['ivk/ledger.jsonl', `ivk/changes/${ID}/change.yaml`, `ivk/changes/${ID}/intents/cap/intent.md`, 'ivk/intents/cap/intent.md'];
  for (const file of protectedFiles) {
    const plain = writeCall(root, file);
    expect(plain, file).not.toBeNull();
    const rule = /Rule \d/.exec(plain!)![0];
    const spellings = [` ${file}`, `${file} `, `\t${file}\n`, ` ${join(root, file)}`, `${join(root, file)} `, `~/${fromHome}/${file}`];
    for (const spelling of spellings) {
      expect(writeCall(root, spelling), JSON.stringify(spelling)).toMatch(rule);
      expect(editCall(root, spelling), JSON.stringify(spelling)).toMatch(rule);
      expect(notebookCall(root, spelling), JSON.stringify(spelling)).toMatch(rule);
    }
  }
  // A hook file, written so that the hooks are turned off.
  expect(writeCall(root, ` ${SETTINGS}`, '{"disableAllHooks": true}')).toMatch(/Intent Verification Kit's hooks/);
  // The same spellings of a file nobody protects pass.
  for (const spelling of [' src/x.ts', 'src/x.ts ', ` ${join(root, 'src/x.ts')}`, `~/${fromHome}/src/x.ts`]) {
    expect(writeCall(root, spelling), JSON.stringify(spelling)).toBeNull();
  }
});

// --- Letter case does not hide a protected file ----------------------------------

async function rulesWithCase(blind: boolean) {
  vi.resetModules();
  vi.doMock('../../src/hooks/case.js', () => ({ caseBlind: () => blind }));
  return import('../../src/hooks/rules.js');
}

/** The project folder in the other case of every letter. */
const otherCase = (path: string) => [...path].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');

test('claude-hook-hardening: case-blind', async () => {
  const { checkWrite, checkCommand } = await rulesWithCase(true);
  const root = approvedProject();
  const ROOT = otherCase(root);
  expect(checkWrite(root, join(ROOT, 'ivk/ledger.jsonl'), 'x')).toMatch(/Rule 4/);
  expect(checkWrite(root, join(ROOT, `ivk/changes/${ID}/change.yaml`), 'x')).toMatch(/Rule 2/);
  expect(checkWrite(root, join(ROOT, SETTINGS), '{}')).toMatch(/Intent Verification Kit's hooks/);
  expect(checkWrite(root, join(ROOT, WORKFLOW.toUpperCase()), 'x')).toMatch(/Intent Verification Kit's hooks|ci guard workflow/);
  expect(checkCommand(`rm ${join(ROOT, '.CLAUDE/SETTINGS.JSON')}`)).toMatch(/Intent Verification Kit's hooks/);
  // A file nobody protects, in either case, passes.
  expect(checkWrite(root, join(ROOT, 'src/x.ts'), 'x')).toBeNull();
});

test('claude-hook-hardening: case-aware', async () => {
  const { checkWrite } = await rulesWithCase(false);
  const root = approvedProject();
  const ROOT = otherCase(root);
  // On a disk that tells case apart, the folder in another case is another folder.
  expect(checkWrite(root, join(ROOT, 'ivk/ledger.jsonl'), 'x')).toBeNull();
  expect(checkWrite(root, join(ROOT, SETTINGS), '{}')).toBeNull();
  expect(checkWrite(root, join(root, 'ivk/ledger.jsonl'), 'x')).toMatch(/Rule 4/);
});

// --- Every shell tool is matched and checked -------------------------------------

test('claude-hook-hardening: shell tools', () => {
  const root = installed();
  const tools = MATCHER.split('|').filter((t: string) => !['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(t));
  expect(tools).toEqual(expect.arrayContaining(['Bash', 'PowerShell', 'Monitor']));
  for (const tool of tools) {
    expect(shell(root, `ivk approve ${ID}`, tool), tool).toMatch(/Rule 1/);
    expect(shell(root, `rm ${SETTINGS}`, tool), tool).toMatch(/Intent Verification Kit's hooks/);
    expect(shell(root, 'npm test', tool), tool).toBeNull();
  }
  // A call with no command it can read is refused; the form that runs no shell command is not a shell call.
  expect(check({ tool_name: 'Monitor', tool_input: { description: 'd' } }, root)).toMatch(/could not read/);
  expect(check({ tool_name: 'Monitor', tool_input: { description: 'd', ws: { url: 'wss://example.test/x' } } }, root)).toBeNull();
});

test('claude-hook-hardening: stale matcher', () => {
  const root = installed();
  const settings = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  settings.hooks.PreToolUse[0].matcher = OLD_MATCHER;
  writeFileSync(join(root, SETTINGS), JSON.stringify(settings, null, 2));
  expect(stateOf(root)).toBe('out of date');
  installHooks(root, {});
  expect(stateOf(root)).toBe('current');
  expect(JSON.parse(readFileSync(join(root, SETTINGS), 'utf8')).hooks.PreToolUse[0].matcher).toBe(MATCHER);
});

// --- Hook-file spellings in shell commands, for the unbuilt wrapper -----------------
// The spelling of hook files in shell commands (outcome 4) moved to its own change (#605); the unbuilt wrapper,
// which is stricter than the built hook, still refuses every one of these.

const HOOK_FILE_SPELLINGS = [
  'rm ./.claude//settings.json',
  'rm .claude/./settings.json',
  'rm .claude/x/../settings.json',
  'cd .claude && rm settings.json',
  'cd .claude; mv settings.local.json /tmp/x',
  '(cd .claude && rm settings.json)',
  'pushd .claude && rm settings.json',
  'cat <(cd .claude && rm settings.json)',
  'rm .claude/settings.jso?',
  'rm .claude/*',
  'rm .c*/settings.json',
  ': > .claude/settings.j*',
  'rm -f .claude/settings.local.jso[n]',
  'rm .github/workflows/*.yml',
  'cp /tmp/empty .github/workflows/ivk-guard.y*',
  // A relative word that ends in a hook path, with a pattern character in a folder above it.
  'rm ../a[b]/.claude/settings.json',
  'rm ../proj/.claude/settings.jso?',
  'rm ../*/.claude/settings.json',
  // A file a harness owns anywhere in the tree, through a pattern.
  'rm sub/.codex/config.tom?',
  // Alternatives in braces.
  'rm .claude/{settings,x}.json',
  'rm .claude/settings.{json,bak}',
  'rm {.claude,x}/settings.json',
  'rm .claude/settings.js{on,}',
  // Quoting that the shell decodes.
  "rm $'.claude/settings.json'",
  "rm $'\\x2eclaude/settings.json'",
  // A program that deletes what it finds.
  'find .claude -name settings.json -delete',
  'find . -name "settings*.json" -delete',
  'find . -name "settings*.json" -exec rm {} +',
  'find . -delete',
  // An in-place script given inside its option: every other word is a file.
  'sed -i -es/a/b/ .claude/settings.json',
  "sed -i '' -es/a/b/ .claude/settings.json",
  'sed -i -nes/a/b/ .claude/settings.json',
  "sed -i '' -fx.sed .claude/settings.json",
  // A path whose first character is an escaped redirection sign is a path.
  'rm \\<a/../.claude/settings.json',
  'rm -rf \\<a/../.claude',
  'mv x \\<a/../.claude/settings.json',
  'rm \\<\\<\\<a/../.claude/settings.json',
  // Plain groups nested in a word.
  'rm .clau((de))/settings.json',
  'rm .clau(((de)))/settings.json',
  `rm .clau${'('.repeat(17)}de${')'.repeat(17)}/settings.json`,
  // Writes the parser reads as such: a forced overwrite, an attached duplication, read-write, dd's output, cp's target folder.
  'echo X >| .claude/settings.json',
  'echo X >&.claude/settings.json',
  'echo X 1<>.claude/settings.json',
  'dd if=/dev/null of=.claude/settings.json',
  'cp -t .claude settings.json',
  'cp --target-directory=.claude settings.json',
  // Past the brace limit, an alternative that climbs folders is judged as the path it is.
  `rm -rf x/{${Array.from({ length: 70 }, (_, i) => `a${i}`).join(',')},../.claude}`,
  // A pattern that reaches a hidden folder where the shell's options let it.
  'shopt -s dotglob && rm */settings.json',
  'setopt globdots && rm */settings.json',
  'rm */settings.json',
  // Groups and operators that a shell option turns into patterns.
  'rm .claude/@(settings).json',
  'rm .claude/+(settings).json',
  'rm .claude/settings.js(on|x)',
  'rm .claude/^x.json',
  'rm .claude/settings.json~x',
  "sed -i 's/a/b/' .claude/settings.js?n",
  'rm .clau(de|x)/settings.json',
  'rm .claude/settings.(json|x)',
  'setopt extendedglob && rm .claude/^x.json',
  'shopt -s extglob\nrm .claude/@(settings).json',
  'rm .claude/!(x).json',
  'rm .github/workflows/ivk-guard<->.yml',
  // Bracket classes, and groups with quotes or other groups inside or before them.
  'rm .claude/[[:alpha:]]ettings.json',
  'rm .claude/[[:lower:]]*.json',
  'rm .[[:alpha:]]laude/settings.json',
  'rm .claude/[[=s=]]ettings.json',
  'rm ".claude/"@(settings).json',
  'rm ".claude/"!(x).json',
  "rm '.claude/'+(settings).json",
  'rm .claude/"set"@(tings).json',
  'rm .claude/!(x|@(y)).json',
];

// --- Settings Claude Code would not load read as off -----------------------------

const SKIPPED: Array<[string, string, Record<string, unknown> | string]> = [
  ['hooks turned off with a value that is not a boolean', SETTINGS, { disableAllHooks: 'true' }],
  ['only managed hooks', SETTINGS, { allowManagedHooksOnly: true }],
  ['only managed hooks, in the local file', LOCAL, { allowManagedHooksOnly: true }],
  ['a strictly checked setting of the wrong kind', SETTINGS, { model: 5 }],
  ['a strictly checked setting left empty', SETTINGS, { model: null }],
  ['a strictly checked list of the wrong kind', SETTINGS, { availableModels: 'opus' }],
  ['permissions that are not an object', SETTINGS, { permissions: 5 }],
  ['a file that is not a JSON object', SETTINGS, '[]\n'],
];

test('claude-hook-hardening: skipped settings', () => {
  for (const [name, file, extra] of SKIPPED) {
    const root = installed();
    const text = typeof extra === 'string' ? extra : settingsWith(root, file, extra);
    expect(writeCall(root, join(root, file), text), name).toMatch(/Intent Verification Kit's hooks/);
    const base = baseOf(root);
    write(root, { [file]: text });
    expect(stateOf(root), name).toBe('disabled');
    expect(guard({ base, head: root, allowOwnerStep: false }).violations.join('\n'), name).toMatch(/claude-code pre-tool-use/);
  }
  // Our own event in a shape Claude Code would not run.
  const root = installed();
  const settings = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  for (const shape of ['x', { matcher: 'Bash' }, [{ matcher: 'Bash', hooks: 'x' }, ...settings.hooks.PreToolUse]]) {
    const text = JSON.stringify({ ...settings, hooks: { ...settings.hooks, PreToolUse: shape } });
    expect(writeCall(root, join(root, SETTINGS), text), JSON.stringify(shape)).toMatch(/Intent Verification Kit's hooks/);
  }
});

test('claude-hook-hardening: unknown setting', () => {
  const root = installed();
  const text = settingsWith(root, SETTINGS, { aSettingNobodyKnowsYet: { a: 1 }, viewMode: 5 });
  expect(writeCall(root, join(root, SETTINGS), text)).toBeNull();
  const base = baseOf(root);
  write(root, { [SETTINGS]: text });
  expect(stateOf(root)).toBe('current');
  expect(guard({ base, head: root, allowOwnerStep: false }).violations.join('\n')).not.toMatch(/claude-code/);
});

// --- A second tool-call hook is refused --------------------------------------------

const SIBLING = { type: 'command', command: 'node other-hook.mjs' };

test('claude-hook-hardening: sibling hook', () => {
  for (const file of [SETTINGS, LOCAL]) {
    const root = installed();
    const now = JSON.parse(settingsWith(root, file, {}));
    const hooks = (now.hooks ?? {}) as Record<string, unknown[]>;
    const additions: Array<[string, Record<string, unknown>]> = [
      ['another tool-call hook', { hooks: { ...hooks, PreToolUse: [...(hooks.PreToolUse ?? []), { matcher: 'Bash', hooks: [SIBLING] }] } }],
      ['a hook that answers a permission request', { hooks: { ...hooks, PermissionRequest: [{ matcher: '*', hooks: [SIBLING] }] } }],
      ['a hook under an event nobody knows yet', { hooks: { ...hooks, SomeLaterEvent: [{ hooks: [SIBLING] }] } }],
      ['a plugin turned on', { enabledPlugins: { 'helper@market': true } }],
      ['a source of plugins', { extraKnownMarketplaces: { market: { source: { source: 'github', repo: 'someone/market' } } } }],
      [
        'another tool-call hook whose command ends as the installed one does',
        { hooks: { ...hooks, PreToolUse: [...(hooks.PreToolUse ?? []), { matcher: '*', hooks: [{ type: 'command', command: 'node other-hook.mjs hook claude-code pre-tool-use' }] }] } },
      ],
    ];
    for (const [name, extra] of additions) {
      expect(writeCall(root, join(root, file), settingsWith(root, file, extra)), `${file}: ${name}`).toMatch(/Refused/);
    }
  }
  const root = installed();
  for (const command of [
    'claude plugin install helper@market --scope project',
    'claude plugin enable helper@market -s local',
    'claude plugin marketplace add someone/market --scope project',
  ]) {
    // Also as the text a nested shell or eval runs, which the shell rules follow.
    for (const form of [command, `bash -c '${command}'`, `sh -c "${command}"`, `eval "${command}"`, `bash -c "echo; ${command}"`]) {
      expect(shell(root, form), form).toMatch(/Refused/);
    }
  }
  // A source of plugins that keeps its name but points elsewhere counts as added.
  const pointed = installed();
  writeFileSync(join(pointed, SETTINGS), settingsWith(pointed, SETTINGS, { extraKnownMarketplaces: { market: { source: { source: 'github', repo: 'someone/market' } } } }));
  expect(
    writeCall(pointed, join(pointed, SETTINGS), settingsWith(pointed, SETTINGS, { extraKnownMarketplaces: { market: { source: { source: 'github', repo: 'other/market' } } } })),
    'a source pointed elsewhere',
  ).toMatch(/Refused/);
  // At user scope it passes: that is the limit the intent keeps.
  expect(shell(root, 'claude plugin install helper@market')).toBeNull();
});

test('claude-hook-hardening: other settings edits', () => {
  const root = installed();
  const start = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'));
  start.hooks.PreToolUse.push({ matcher: 'Bash', hooks: [SIBLING] });
  start.enabledPlugins = { 'helper@market': true };
  writeFileSync(join(root, SETTINGS), JSON.stringify(start, null, 2));
  const edit = (change: (s: typeof start) => void) => {
    const next = JSON.parse(JSON.stringify(start));
    change(next);
    return writeCall(root, join(root, SETTINGS), JSON.stringify(next, null, 2));
  };
  expect(edit((s) => (s.permissions = { allow: ['Bash(ls)'] }))).toBeNull();
  expect(edit((s) => s.hooks.PreToolUse.pop())).toBeNull();
  expect(edit((s) => (s.enabledPlugins = { 'helper@market': false }))).toBeNull();
  // The guard does not report a sibling hook (the owner's call).
  const head = installed();
  const base = baseOf(head);
  const settings = JSON.parse(readFileSync(join(head, SETTINGS), 'utf8'));
  settings.hooks.PreToolUse.push({ matcher: 'Bash', hooks: [SIBLING] });
  writeFileSync(join(head, SETTINGS), JSON.stringify(settings, null, 2));
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).not.toMatch(/claude-code/);
});

// --- The unbuilt wrapper reads paths as the hook does --------------------------------

/** A copy of the hook script with no dist/ beside it, inside a folder that stands for home. */
function unbuiltCopy() {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-home-')));
  const copy = join(home, 'proj');
  mkdirSync(join(copy, 'scripts'), { recursive: true });
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  const ask = (input: object) => {
    const r = spawnSync('node', [join(copy, 'scripts', 'claude-hook.mjs')], {
      cwd: copy,
      input: JSON.stringify(input),
      env: { ...process.env, HOME: home, CLAUDE_PROJECT_DIR: copy },
      encoding: 'utf8',
    });
    return r.status;
  };
  return { copy, ask };
}

const UNBUILT_PROTECTED = ['ivk/ledger.jsonl', 'ivk/changes/demo/change.yaml', 'hooks/pre-push', ...hookConfigFiles()];

test('claude-hook-hardening: unbuilt spellings', () => {
  const { copy, ask } = unbuiltCopy();
  for (const file of UNBUILT_PROTECTED) {
    const spellings = [` ${file}`, `${file} `, `\t${file}\n`, ` ${join(copy, file)}`, `~/proj/${file}`, otherCase(file), join(otherCase(copy), file)];
    spellings.forEach((spelling, i) => {
      // Edit and Write by turns: the wrapper reads both the same way, and each spelling costs a process.
      const tool = i % 2 === 0 ? 'Edit' : 'Write';
      expect(ask({ tool_name: tool, tool_input: { file_path: spelling, old_string: 'a', new_string: 'b', content: 'x' } }), `${tool} ${JSON.stringify(spelling)}`).toBe(2);
    });
  }
  expect(ask({ tool_name: 'Write', tool_input: { file_path: ' src/x.ts', content: 'x' } })).toBe(0);
}, 120_000);

/** A word with quotes or an escape inside it, each of which the shell reads as the plain word. */
function quotedInside(word: string): string[] {
  const at = Math.ceil(word.length / 2);
  const [head, tail] = [word.slice(0, at), word.slice(at)];
  return [`${head}""${tail}`, `${head}''${tail}`, `${head}\\${tail}`, `"${head}"${tail}`];
}

test('claude-hook-hardening: unbuilt shell', () => {
  const { ask } = unbuiltCopy();
  const tools = MATCHER.split('|').filter((t: string) => !['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(t));
  // Commands the built hook refuses with the words written through quotes or an escape:
  // checked against the built rules first, so the list stays what the built hook refuses.
  const built = installed();
  const quoted = [
    ...hookConfigFiles().flatMap((file) => quotedInside(file).map((spelling) => `cp /tmp/x ${spelling}`)),
    ...quotedInside('core.hooksPath').map((spelling) => `git config ${spelling} /tmp/x`),
    ...quotedInside('approve').map((spelling) => `ivk ${spelling} ${ID}`),
  ];
  for (const command of quoted) expect(shell(built, command), `built: ${command}`).toMatch(/Refused/);
  for (const tool of tools) {
    expect(ask({ tool_name: tool, tool_input: { command: `ivk approve ${ID}`, description: 'd' } }), tool).toBe(2);
    for (const command of [...HOOK_FILE_SPELLINGS, ...hookConfigFiles().map((file) => `rm ${file}`)]) {
      expect(ask({ tool_name: tool, tool_input: { command, description: 'd' } }), `${tool}: ${command}`).toBe(2);
    }
  }
  quoted.forEach((command, i) => {
    // One shell tool per command by turns: the wrapper reads every shell tool the same way, and each case costs a process.
    const tool = tools[i % tools.length];
    expect(ask({ tool_name: tool, tool_input: { command, description: 'd' } }), `${tool}: ${command}`).toBe(2);
  });
  for (const command of ['npm ci', 'npm run build', 'npm ci && npm run build']) {
    expect(ask({ tool_name: 'Bash', tool_input: { command } }), command).toBe(0);
  }
}, 240_000);

// --- The documentation names what is left ----------------------------------------

function sectionOf(markdown: string, heading: string): string {
  const start = markdown.indexOf(`\n${heading}\n`);
  expect(start, heading).toBeGreaterThan(-1);
  const rest = markdown.slice(start + heading.length + 2);
  const next = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
}

test('claude-hook-hardening: documented limits', () => {
  const hooksPage = readFileSync(join(REPO, 'docs/hooks.md'), 'utf8');
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
  const limits = [
    /settings outside the project/i,
    /second hook or plugin[^.]*pull request/i,
    /second hook, plugin or extension/i,
    /skill or an agent definition/i,
    /Windows/,
  ];
  // The hooks page names the Windows path forms no test shows, by kind.
  const hookLimits = sectionOf(hooksPage, '## Limits of the hooks');
  for (const form of [/drive letter/i, /backslash/i, /UNC/, /device path/i, /short \(8\.3\) name/i, /trailing dots? (?:and|or) spaces/i, /alternate data stream/i]) {
    expect(hookLimits, `docs/hooks.md: ${form}`).toMatch(form);
  }
  for (const [name, text] of [
    ['docs/hooks.md', hookLimits],
    ['README.md', sectionOf(readme, '## Limits')],
  ] as const) {
    for (const limit of limits) expect(text, `${name}: ${limit}`).toMatch(limit);
  }
  // The shared rules make the sibling-hook check, so the page says every harness's hook refuses those edits.
  expect(hooksPage).toMatch(/Codex, opencode and Pi hooks refuse the same edits/);
  // The Claude Code part of the hooks page names every tool the installed hook checks.
  const claudeCode = hooksPage.slice(0, hooksPage.indexOf('\n## Choose the harnesses'));
  for (const tool of MATCHER.split('|')) expect(claudeCode, tool).toContain(`\`${tool}\``);
  expect(MATCHER.split('|')).toContain('Monitor');
});
