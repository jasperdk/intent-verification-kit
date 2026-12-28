// @ts-check
// The Claude Code adapter of Intent Verification Kit's hooks.
//
// It ships in the package beside dist/, outside src/: everything that names Claude Code
// lives here, so the product under src/ stays the same whatever the harness. The CLI
// loads it by name for `ivk hook claude-code <event>` and for `ivk hooks
// install`/`status` (src/hooks/harness.ts describes what it provides). It translates
// Claude Code's hook input and output to the harness-neutral rules, and writes and reads
// its hooks in `.claude/settings.json`.
//
// PreToolUse: exit 2 blocks the call and shows stderr to the agent. Claude Code lets a
// call through when a hook fails any other way, so this hook fails closed: input it
// cannot read, or a failure while it decides, is exit 2 too. Stop: exit 2 keeps the
// agent working and shows it stderr.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { checkCommand, checkWrite, commandsRun, needsText } from '../../dist/hooks/rules.js';
import { failedWhileChecking, unreadable } from '../../dist/hooks/answers.js';
import { isOutOfTime } from '../../dist/hooks/budget.js';
import { heldStop, holdOf } from '../../dist/hooks/intact.js';
import { BLOCK_BEGIN_MARK } from '../../dist/process-rules.js';
import { outdatedPrefix, upgradedPrefix } from '../../dist/earlier-names.js';
import { LAUNCHER, LAUNCHER_COMMAND, LAUNCHER_FILE } from './launcher.mjs';

export const name = 'claude-code';
/** Chosen when a project names no harness in ivk/config.yaml (harness-choice). */
export const byDefault = true;
export const SETTINGS = '.claude/settings.json';
export const LOCAL_SETTINGS = '.claude/settings.local.json';
/**
 * The built-in tools that run a command line: their `command` is checked as a shell
 * command. `scripts/claude-hook.mjs` keeps its own copy for a worktree with no build, and
 * a test holds the two equal (claude-hook-hardening).
 */
export const SHELL_TOOLS = ['Bash', 'PowerShell', 'Monitor'];
/** The tools that write a file: their file is checked, with the text they leave where the rules need it. */
export const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];
/** The PreToolUse matcher: every tool the hook has rules for, and only those. */
export const MATCHER = [...SHELL_TOOLS, ...EDIT_TOOLS].join('|');
export const files = [SETTINGS, LOCAL_SETTINGS, LAUNCHER_FILE];
export const dirs = ['.claude'];

/**
 * The file a refusal names for the numbered rules: AGENTS.md when it holds the block
 * `ivk init` writes, else CLAUDE.md when the project has one, else the block itself,
 * which `ivk init` would write. A refusal never names a file that is not there (first-run).
 * @param {string} root
 */
function rulesOf(root) {
  const text = (/** @type {string} */ name) => {
    try {
      return readFileSync(resolve(root, name), 'utf8');
    } catch {
      return null;
    }
  };
  if (text('AGENTS.md')?.includes(BLOCK_BEGIN_MARK)) return { rules: 'AGENTS.md' };
  if (existsSync(resolve(root, 'CLAUDE.md'))) return { rules: 'CLAUDE.md' };
  return { rules: 'the rules that "ivk init" writes into AGENTS.md' };
}
const PRE_TOOL_USE = 'claude-code pre-tool-use';
const STOP = 'claude-code stop';
const PRE_TOOL_USE_TAIL = 'hook claude-code pre-tool-use';
const STOP_TAIL = 'hook claude-code stop';

/** @typedef {Record<string, unknown>} Json */
/** @typedef {{ exitCode: 0 | 1 | 2, stdout: string, stderr: string, failedWhileDeciding?: true }} CommandResult */

/** @param {unknown} value @returns {value is Json} */
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** @param {unknown} a @param {unknown} b */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- Skills -----------------------------------------------------------------------

/**
 * A project skill (https://code.claude.com/docs/en/skills). The frontmatter is read only
 * when it starts on line 1, so the marker comes after it. No shell injection (`!` and a
 * command in backticks): when the command fails, so does the whole skill.
 * @param {{ name: string, description: string, body: string }} skill @param {string} mark
 */
export function skillFile(skill, mark) {
  return {
    path: `.claude/skills/${skill.name}/SKILL.md`,
    // A JSON string is a quoted YAML string, whatever the text holds.
    text: `---\nname: ${skill.name}\ndescription: ${JSON.stringify(skill.description)}\n---\n\n<!-- ${mark} -->\n\n${skill.body}`,
  };
}

// --- The hook input ---------------------------------------------------------------

/**
 * The text one replacement leaves; the text unchanged when the old text is not there
 * (the edit fails).
 * @param {string} text
 * @param {{ old_string?: unknown, new_string?: unknown, replace_all?: unknown }} edit
 */
function replace(text, edit) {
  const from = typeof edit.old_string === 'string' ? edit.old_string : '';
  const to = typeof edit.new_string === 'string' ? edit.new_string : '';
  if (from === '') return text === '' ? to : text;
  if (!text.includes(from)) return text;
  return edit.replace_all === true ? text.split(from).join(to) : text.replace(from, () => to);
}

/**
 * What an Edit, MultiEdit or Write call would leave in its file; undefined when it
 * cannot be told.
 * @param {string} tool @param {Json} args @param {string} abs
 * @returns {string | undefined}
 */
function after(tool, args, abs) {
  if (tool === 'Write') return typeof args.content === 'string' ? args.content : undefined;
  const now = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  if (tool === 'Edit') return replace(now, args);
  if (tool === 'MultiEdit' && Array.isArray(args.edits)) {
    return args.edits.reduce((text, edit) => replace(text, isObject(edit) ? edit : {}), now);
  }
  return undefined;
}

/**
 * The absolute path Claude Code writes for an edit tool's path (claude-hook-hardening):
 * the steps Claude Code applies before it resolves a path, in its order, then resolved
 * against the project folder. Null when no one path can be told.
 * @param {string} file @param {string} root
 * @returns {string | null}
 */
export function claudePath(file, root) {
  let path = file.trim();
  if (path === '' || path.includes('\0')) return null;
  if (path === '~') path = homedir();
  else if (path.startsWith('~/') || (process.platform === 'win32' && path.startsWith('~\\'))) path = resolve(homedir(), path.slice(2));
  if (process.platform === 'win32') {
    const drive = /^\/([A-Za-z])(?:\/|$)(.*)$/.exec(path);
    if (drive) path = `${drive[1].toUpperCase()}:\\${drive[2].replace(/\//g, '\\')}`;
  }
  return isAbsolute(path) ? resolve(path) : resolve(root, path);
}

/** Whether a scope argument names the project's own settings. @param {string[]} args */
function projectScope(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const value = a === '--scope' || a === '-s' ? args[i + 1] : /^--scope=(.*)$/.exec(a)?.[1] ?? /^-s(.+)$/.exec(a)?.[1];
    if (value !== undefined && ['project', 'local'].includes(value.toLowerCase())) return true;
  }
  return false;
}

/**
 * The refusal for Claude Code's own plugin command when it turns on a plugin or adds a
 * source of plugins in the project's settings (claude-hook-hardening); null otherwise.
 * @param {string} command
 */
function pluginCommand(command) {
  // Also inside a nested shell or eval, as the shell rules follow them.
  for (const words of commandsRun(command)) {
    const at = words.findIndex((w) => /(?:^|\/)claude(?:\.exe)?$/i.test(w));
    if (at === -1) continue;
    const rest = words.slice(at + 1);
    const sub = rest.filter((w) => !w.startsWith('-'));
    if (!['plugin', 'plugins'].includes(sub[0] ?? '')) continue;
    const adds = ['install', 'i', 'enable'].includes(sub[1] ?? '') || (sub[1] === 'marketplace' && sub[2] === 'add');
    if (adds && projectScope(rest)) {
      return (
        'Refused: this command turns on a plugin or adds a source of plugins in the project\'s Claude Code settings. ' +
        "A plugin can bring a hook that changes a call after Intent Verification Kit's hook judged it. " +
        'Agents never add a hook or a plugin beside the installed hooks; the owner adds them by hand. ' +
        'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.'
      );
    }
  }
  return null;
}

/**
 * Check one PreToolUse call against the rules. Input it cannot read for a tool it has
 * rules for is refused.
 * With `intact`, the hook files are compared with the commit the branch shares with the
 * default branch first (hook-shell-spellings): while one reads weaker, only restoring and
 * reading pass.
 * @param {{ tool_name?: unknown, tool_input?: unknown, cwd?: string }} input
 * @param {string} root the project folder
 * @param {{ intact?: boolean }} [opts]
 * @returns {string | null} the refusal, or null to let the call through
 */
export function check(input, root, opts = {}) {
  const tool = input?.tool_name;
  if (typeof tool !== 'string' || tool === '') return unreadable('it names no tool');
  if (!SHELL_TOOLS.includes(tool) && !EDIT_TOOLS.includes(tool)) return null;
  const args = input.tool_input;
  if (!isObject(args)) return unreadable(`the ${tool} call has no input`);
  const rules = { ...rulesOf(root), held: opts.intact ? holdOf(root) : null };
  if (SHELL_TOOLS.includes(tool)) {
    if (typeof args.command !== 'string') {
      // A watch over a socket runs no shell command; anything else without a command cannot be read.
      if (tool === 'Monitor' && args.command === undefined && isObject(args.ws)) return null;
      return unreadable(`the ${tool} call has no command`);
    }
    // The folder the call starts in words a refusal only (scratch-copies); the rules decide without it.
    const startsIn = typeof input.cwd === 'string' && isAbsolute(input.cwd) ? input.cwd : undefined;
    return pluginCommand(args.command) ?? checkCommand(args.command, { ...rules, root, startsIn });
  }
  const file = args.file_path ?? args.notebook_path;
  if (typeof file !== 'string') return unreadable(`the ${tool} call names no file`);
  const abs = claudePath(file, root);
  if (abs === null) return unreadable(`the ${tool} call names no file it can read as one path`);
  // A file the rules judge by its text (hook configuration, a change.yaml) is compared by what the call leaves in it.
  return checkWrite(root, abs, needsText(root, abs) ? after(tool, args, abs) : undefined, rules);
}

/** @param {string} text */
function parse(text) {
  try {
    const value = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

/** The project folder Claude Code means: its environment, the input's cwd, or the process's. */
/** @param {Json} input @param {NodeJS.ProcessEnv} env @param {string} cwd */
const projectDir = (input, env, cwd) => env.CLAUDE_PROJECT_DIR || (typeof input.cwd === 'string' ? input.cwd : '') || cwd;

/**
 * PreToolUse: exit 2 with the refusal, or 0. Input it cannot read, and a failure while
 * it decides, are refused: the hook's failure is never why a call goes through.
 * @param {string} text @param {NodeJS.ProcessEnv} env @param {string} cwd
 * @returns {CommandResult}
 */
function preToolUse(text, env, cwd) {
  const input = parse(text);
  if (input === null) return { exitCode: 2, stdout: '', stderr: unreadable('it is not a JSON object') };
  let refusal;
  try {
    refusal = check(input, projectDir(input, env, cwd), { intact: true });
  } catch (error) {
    // Running out of time is a refusal of the call, not the hook failing.
    if (isOutOfTime(error)) return { exitCode: 2, stdout: '', stderr: failedWhileChecking(error) };
    // Marked, so that the repository's hook script can let its recovery commands through.
    return { exitCode: 2, stdout: '', stderr: failedWhileChecking(error), failedWhileDeciding: true };
  }
  return refusal === null ? { exitCode: 0, stdout: '', stderr: '' } : { exitCode: 2, stdout: '', stderr: refusal };
}

/**
 * Stop: while a hook file reads weaker than in the shared commit, the agent keeps working
 * (exit 2) until it is restored (hook-shell-spellings). Otherwise, without IVK_CHANGE the agent
 * may stop; with it `ivk loop` answers: its continue (exit 1) becomes exit 2 with its line,
 * which keeps the agent working; a stop, or no answer, lets it stop.
 * @param {string} text @param {NodeJS.ProcessEnv} env @param {string} cwd
 * @returns {CommandResult}
 */
function stop(text, env, cwd) {
  const held = holdOf(projectDir(parse(text) ?? {}, env, cwd));
  if (held !== null) return { exitCode: 2, stdout: '', stderr: heldStop(held) };
  const change = env.IVK_CHANGE;
  if (!change) return { exitCode: 0, stdout: '', stderr: '' };
  // Loaded only here: a PreToolUse call runs before every tool call and needs none of it.
  /** @type {{ runLoop: (opts: { cwd: string, change: string }) => CommandResult }} */
  const { runLoop } = createRequire(import.meta.url)('../../dist/commands/loop.js');
  const r = runLoop({ cwd: projectDir(parse(text) ?? {}, env, cwd), change });
  if (r.exitCode === 1) return { exitCode: 2, stdout: '', stderr: r.stderr || r.stdout };
  return { exitCode: 0, stdout: r.stdout, stderr: r.exitCode === 2 ? r.stderr : '' };
}

export const events = { 'pre-tool-use': preToolUse, stop };

// --- The settings ----------------------------------------------------------------

/** The PreToolUse entry install writes. @param {string} prefix @returns {Json} */
export function preToolUseEntry(prefix) {
  return { matcher: MATCHER, hooks: [{ type: 'command', command: `${prefix} ${PRE_TOOL_USE_TAIL}`, timeout: 10 }] };
}

/** The Stop entry install writes. @param {string} prefix @returns {Json} */
export function stopEntry(prefix) {
  return { hooks: [{ type: 'command', command: `${prefix} ${STOP_TAIL}` }] };
}

/** @param {unknown} command @param {string} tail */
function prefixOf(command, tail) {
  if (typeof command !== 'string') return null;
  const text = command.trim();
  return text.endsWith(` ${tail}`) ? text.slice(0, -(tail.length + 1)) : null;
}

/** The settings as an object, or null when missing or not a JSON object. @param {string | null | undefined} text */
function parseSettings(text) {
  return text == null ? null : parse(text);
}

/**
 * Intent Verification Kit's entry under an event: where it is, and its command prefix.
 * @param {Json | null} settings @param {'PreToolUse' | 'Stop'} event @param {string} tail
 */
function findEntry(settings, event, tail) {
  const hooks = settings?.hooks;
  const entries = isObject(hooks) ? hooks[event] : undefined;
  if (!Array.isArray(entries)) return null;
  for (const [index, entry] of entries.entries()) {
    const list = isObject(entry) ? entry.hooks : undefined;
    if (!Array.isArray(list)) continue;
    for (const hook of list) {
      const prefix = isObject(hook) ? prefixOf(hook.command, tail) : null;
      if (prefix !== null) return { index, entry, prefix };
    }
  }
  return null;
}

// The top-level Claude Code settings whose value of the wrong kind makes Claude Code skip the
// whole settings file, hooks included (claude-hook-hardening). Taken from the settings
// schema of Claude Code 2.1.332: each is checked without a fallback, so a wrong kind is an
// error, and "files with errors are skipped entirely". A setting whose wrong kind drops only
// that value is not listed, and a setting not listed is not read: one a later Claude Code
// adds leaves the hooks as they are read.

/** @type {{ boolean: string[], string: string[], number: string[], strings: string[] }} */
const STRICT_KINDS = {
  boolean: [
  'respectGitignore', 'syncClaudeAiSkills', 'syncClaudeAiPlugins', 'wslInheritsWindowsSettings',
  'includeCoAuthoredBy', 'includeGitInstructions', 'enforceAvailableModels', 'enableAllProjectMcpServers',
  'disableClaudeAiConnectors', 'disableBundledSkills', 'disableAllHooks', 'disableReplyCheck',
  'disableAgentView', 'disableRemoteControl', 'disableWorkflows', 'disableArtifact', 'enableArtifact',
  'enableWorkflows', 'workflowKeywordTriggerEnabled', 'disableSkillShellExecution',
  'disableWindowsBashCommandSplit', 'bashEditDiffEnabled', 'respondToBashCommands', 'allowManagedHooksOnly',
  'allowManagedPermissionRulesOnly', 'allowManagedMcpServersOnly', 'allowAllClaudeAiMcps',
  'allowClaudeInChromeWithManagedMcp', 'disableCommandPluginSources', 'disableSideloadFlags',
  'allowNestedModelAccessUnderForceLogin', 'forceRemoteSettingsRefresh', 'skipWebFetchPreflight',
  'spinnerTipsEnabled', 'clawdFileProgressEnabled', 'syntaxHighlightingDisabled', 'terminalTitleFromRename',
  'alwaysThinkingEnabled', 'fastMode', 'fastModePerSessionOptIn', 'promptSuggestionEnabled',
  'emojiCompletionEnabled', 'awaySummaryEnabled', 'responseComparisonEnabled',
  'showClearContextOnPlanAccept', 'channelsEnabled', 'prefersReducedMotion', 'doneMeansMerged',
  'totalTokensReminderAfterUserTurn', 'autoMemoryEnabled', 'autoDreamEnabled', 'showThinkingSummaries',
  'skipDangerousModePermissionPrompt', 'skipWorkflowUsageWarning', 'verbose', 'autoCompactEnabled',
  'precomputeCompactionEnabled', 'idleCompaction', 'switchModelsOnFlag', 'autoContinueAtUsageLimit',
  'autoScrollEnabled', 'wheelScrollAccelerationEnabled', 'fileCheckpointingEnabled', 'showTurnDuration',
  'showMessageTimestamps', 'terminalProgressBarEnabled', 'todoFeatureEnabled', 'remoteControlAtStartup',
  'isolatePeerMachines', 'autoUploadSessions', 'inputNeededNotifEnabled', 'agentPushNotifEnabled',
  ],
  string: [
  'apiKeyHelper', 'proxyAuthHelper', 'awsCredentialExport', 'awsAuthRefresh', 'gcpAuthRefresh',
  'processWrapper', 'attributionProject', 'model', 'modelCatalogUrl', 'prUrlTemplate', 'otelHeadersHelper',
  'outputStyle', 'language', 'advisorModel', 'agent', 'minimumVersion', 'requiredMinimumVersion',
  'requiredMaximumVersion', 'downloadsMirrorUrl', 'plansDirectory', 'timeZone', 'autoMemoryDirectory',
  'claudeMd', 'pluginTrustMessage',
  ],
  number: [
  'cleanupPeriodDays', 'desktopSessionCleanupPeriodDays', 'skillListingMaxDescChars',
  'skillListingBudgetFraction', 'feedbackSurveyRate', 'totalTokensReminderBudget',
  ],
  strings: [
  'fallbackModel', 'availableModels', 'deniedModels', 'enabledMcpjsonServers', 'disabledMcpjsonServers',
  'allowedHttpHookUrls', 'httpHookAllowedEnvVars', 'pluginSuggestionMarketplaces', 'companyAnnouncements',
  'claudeMdExcludes',
  ],
};

/** Settings that must be a JSON object when present. */
const STRICT_OBJECTS = ['permissions', 'hooks', 'env', 'sandbox', 'enabledPlugins', 'extraKnownMarketplaces'];

/** The two settings that turn hooks off, or keep only managed ones, unless they say `false`. */
const SWITCHES = ['disableAllHooks', 'allowManagedHooksOnly'];

/** @param {Json | null} settings */
const disabled = (settings) => settings !== null && SWITCHES.some((key) => key in settings && settings[key] !== false);

/** @param {unknown} value @param {'boolean' | 'string' | 'number' | 'strings'} kind */
function ofKind(value, kind) {
  if (kind === 'strings') return Array.isArray(value) && value.every((v) => typeof v === 'string');
  return typeof value === kind;
}

/** Whether a list under a hook event has the shape Claude Code runs: objects with a list of hooks with a type. @param {unknown} list */
const runnable = (list) =>
  Array.isArray(list) &&
  list.every((entry) => isObject(entry) && Array.isArray(entry.hooks) && entry.hooks.every((hook) => isObject(hook) && typeof hook.type === 'string'));

/**
 * Whether Claude Code would not run the hooks of the settings file that holds them
 * (claude-hook-hardening): it would skip the file (not a JSON object, or a strictly
 * checked setting of the wrong kind), a hooks setting or one of our two events is of a
 * shape it would not run, or a switch turns hooks off. A setting it does not know is
 * not read.
 * @param {string | null | undefined} text
 */
function skipped(text) {
  if (text == null) return false;
  const settings = parse(text);
  if (settings === null) return true;
  if (disabled(settings)) return true;
  for (const [kind, keys] of Object.entries(STRICT_KINDS)) {
    for (const key of keys) {
      // Claude Code takes a missing value, not `null`: an empty one is of the wrong kind too.
      if (key in settings && !ofKind(settings[key], /** @type {'boolean'} */ (kind))) return true;
    }
  }
  if (STRICT_OBJECTS.some((key) => key in settings && !isObject(settings[key]))) return true;
  const hooks = settings.hooks;
  if (isObject(hooks)) {
    for (const event of ['PreToolUse', 'Stop']) if (event in hooks && !runnable(hooks[event])) return true;
  }
  return false;
}

/**
 * Its two hooks as the settings files hold them.
 * @param {Record<string, string | null>} texts
 */
export function seen(texts) {
  const settings = parseSettings(texts[SETTINGS]);
  // Claude Code skipping the local file leaves our entries in force; its switches still count.
  const off = skipped(texts[SETTINGS]) || disabled(parseSettings(texts[LOCAL_SETTINGS]));
  /** @param {string} id @param {'PreToolUse' | 'Stop'} event @param {string} tail @param {(prefix: string) => Json} make */
  const one = (id, event, tail, make) => {
    const found = findEntry(settings, event, tail);
    const prefix = found?.prefix ?? null;
    // Through the launcher, the hook is the entry and the launcher's text together (first-run).
    const launcher = prefix === LAUNCHER_COMMAND ? (texts[LAUNCHER_FILE] ?? null) : undefined;
    const text = JSON.stringify({ entry: found?.entry ?? null, off, ...(launcher === undefined ? {} : { launcher }) });
    const fits = found !== null && same(found.entry, make(found.prefix)) && (launcher === undefined || launcher === LAUNCHER);
    // A prefix that runs a removed command, or asks a registry, is out of date however it reads (first-run).
    const outdated = prefix !== null && outdatedPrefix(prefix);
    /** @type {'current' | 'out of date' | 'missing' | 'disabled'} */
    // A settings file that is there but would be skipped turns off what it held.
    const state = found === null ? (texts[SETTINGS] != null && off ? 'disabled' : 'missing') : off ? 'disabled' : fits && !outdated ? 'current' : 'out of date';
    return { id, file: SETTINGS, state, text, prefix, ...(outdated ? { upgrade: upgradedPrefix(prefix, LAUNCHER_COMMAND) } : {}) };
  };
  return [one(PRE_TOOL_USE, 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry), one(STOP, 'Stop', STOP_TAIL, stopEntry)];
}

/**
 * Hook events at which a hook can neither change a call's input nor answer for the call.
 * Every other event, one this list does not know included, counts (claude-hook-hardening).
 */
const INERT_EVENTS = ['Notification', 'SessionEnd', 'Stop', 'StopFailure', 'SubagentStop', 'PreCompact', 'PostCompact', 'MessageDisplay'];

/**
 * What the settings files hold that can change a call after our hook judged it: the hooks
 * under every event other than ours, the plugins turned on and the sources of plugins.
 * @param {Record<string, string | null>} texts
 */
function wideners(texts) {
  /** @type {Set<string>} */
  const out = new Set();
  for (const file of [SETTINGS, LOCAL_SETTINGS]) {
    const settings = parseSettings(texts[file]);
    if (settings === null) continue;
    // Ours is the one installed entry, exactly as install writes it; any other hook counts, however its command ends.
    const found = file === SETTINGS ? findEntry(settings, 'PreToolUse', PRE_TOOL_USE_TAIL) : null;
    const installed = found !== null && same(found.entry, preToolUseEntry(found.prefix)) ? found.entry : null;
    const hooks = isObject(settings.hooks) ? settings.hooks : {};
    for (const [event, list] of Object.entries(hooks)) {
      if (INERT_EVENTS.includes(event) || !Array.isArray(list)) continue;
      for (const entry of list) {
        if (event === 'PreToolUse' && installed !== null && entry === installed) continue;
        const inner = isObject(entry) && Array.isArray(entry.hooks) ? entry.hooks : [entry];
        for (const hook of inner) out.add(`a hook under ${event} (${JSON.stringify(hook)})`);
      }
    }
    if (isObject(settings.enabledPlugins)) {
      for (const [plugin, on] of Object.entries(settings.enabledPlugins)) if (on !== false) out.add(`the plugin ${plugin}`);
    }
    for (const key of ['extraKnownMarketplaces', 'additionalMarketplaces']) {
      // A source counts with where it points: the same name pointed elsewhere is a new source.
      if (isObject(settings[key])) for (const [source, where] of Object.entries(settings[key])) out.add(`the source of plugins ${source} (${JSON.stringify(where)})`);
    }
  }
  return out;
}

/**
 * What an edit adds that can change a call after our hook judged it (claude-hook-hardening).
 * @param {Record<string, string | null>} before @param {Record<string, string | null>} after
 */
export function widens(before, after) {
  const was = wideners(before);
  return [...wideners(after)].filter((item) => !was.has(item));
}

/**
 * Its two entries merged into `.claude/settings.json`: every key and entry it did not
 * write is kept in order; its own entry, when out of date, is replaced where it is.
 * @param {Record<string, string | null>} texts
 * @param {{ command?: string, defaultCommand: string, rename?: (prefix: string) => string }} opts
 *   `rename` gives an installed prefix that runs the CLI under an earlier name its present one.
 */
export function install(texts, opts) {
  /** @type {Record<string, string>} */
  const writes = {};
  /** @type {Array<{ id: string, file: string, action: 'added' | 'updated' | 'unchanged', detail?: string }>} */
  const lines = [];
  /** @type {string[]} */
  const notes = [];
  /** @type {string[]} */
  const refused = [];
  const text = texts[SETTINGS] ?? null;
  const settings = text === null ? {} : parseSettings(text);
  if (settings === null) {
    refused.push(`${SETTINGS}: not a JSON object; left unchanged. Fix it, then run "ivk hooks install" again.`);
    return { writes, lines, notes, refused };
  }
  if (settings.hooks !== undefined && !isObject(settings.hooks)) {
    refused.push(`${SETTINGS}: "hooks" is not an object; left unchanged.`);
    return { writes, lines, notes, refused };
  }
  const hooks = isObject(settings.hooks) ? settings.hooks : {};
  let changed = false;
  /** @param {string} id @param {'PreToolUse' | 'Stop'} event @param {string} tail @param {(prefix: string) => Json} make */
  const place = (id, event, tail, make) => {
    const found = findEntry(settings, event, tail);
    // The launcher by default; an out-of-date prefix gets what replaces it, a project's own is kept (first-run).
    const kept = found === null ? null : outdatedPrefix(found.prefix) ? upgradedPrefix(found.prefix, LAUNCHER_COMMAND) : found.prefix;
    const entry = make(opts.command ?? kept ?? LAUNCHER_COMMAND);
    if (found !== null && same(found.entry, entry)) {
      lines.push({ id, file: SETTINGS, action: 'unchanged' });
      return;
    }
    const list = Array.isArray(hooks[event]) ? [...hooks[event]] : [];
    if (found === null) list.push(entry);
    else list[found.index] = entry;
    hooks[event] = list;
    settings.hooks = hooks;
    changed = true;
    lines.push({ id, file: SETTINGS, action: found === null ? 'added' : 'updated', detail: JSON.stringify(entry) });
  };
  place(PRE_TOOL_USE, 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry);
  place(STOP, 'Stop', STOP_TAIL, stopEntry);
  // The launcher the entries run, written whenever one of them uses it (first-run).
  const usesLauncher = ['PreToolUse', 'Stop'].some((event) =>
    (settings.hooks?.[event] ?? []).some((/** @type {Json} */ entry) => JSON.stringify(entry).includes(LAUNCHER_COMMAND.replace(/"/g, '\\"'))),
  );
  if (usesLauncher && texts[LAUNCHER_FILE] !== LAUNCHER) {
    writes[LAUNCHER_FILE] = LAUNCHER;
    lines.push({ id: 'claude-code launcher', file: LAUNCHER_FILE, action: texts[LAUNCHER_FILE] == null ? 'added' : 'updated' });
  }
  if (seen(texts)[0].state === 'disabled') {
    notes.push(`${SETTINGS}: note: the settings turn hooks off, or Claude Code would skip them; install does not change that`);
  }
  if (changed) writes[SETTINGS] = `${JSON.stringify(settings, null, 2)}\n`;
  return { writes, lines, notes, refused };
}

// --- The machine's settings (machine-hooks) ------------------------------------------

/** Claude Code's managed settings, at the fixed path of each platform. */
const MANAGED = {
  darwin: '/Library/Application Support/ClaudeCode/managed-settings.json',
  linux: '/etc/claude-code/managed-settings.json',
  win32: 'C:\\Program Files\\ClaudeCode\\managed-settings.json',
};

/**
 * Where Claude Code reads settings outside any project: the user settings (in
 * `CLAUDE_CONFIG_DIR`, else `~/.claude`), then the managed settings.
 * @param {NodeJS.ProcessEnv} env
 */
export function machineFiles(env) {
  const user = env.CLAUDE_CONFIG_DIR ? join(env.CLAUDE_CONFIG_DIR, 'settings.json') : join(env.HOME || homedir(), '.claude', 'settings.json');
  const managed = /** @type {Record<string, string>} */ (MANAGED)[process.platform];
  return managed === undefined ? [user] : [user, managed];
}

/**
 * Whether the project's own settings turn Claude Code's hooks off wherever they are installed.
 * A project file Claude Code skips drops only what it holds, so it does not count.
 * @param {Record<string, string | null>} texts
 */
export function turnsOff(texts) {
  return [SETTINGS, LOCAL_SETTINGS].some((file) => disabled(parseSettings(texts[file])));
}

/** The text to put in the machine's settings: the two entries, running ivk from the path. */
export function machineEntry() {
  return JSON.stringify({ hooks: { PreToolUse: [preToolUseEntry('ivk')], Stop: [stopEntry('ivk')] } });
}

/**
 * Its two hooks as the machine's settings hold them. The launcher is the project's, so an entry
 * through it is out of date on a machine. A machine file that turns hooks off, the managed
 * settings keeping only their own when the entry is elsewhere, or the project's own switches,
 * turn them off.
 * @param {Record<string, string | null>} machine @param {Record<string, string | null>} project
 */
export function machineSeen(machine, project) {
  const paths = Object.keys(machine);
  const managed = paths.slice(1);
  /** @param {string} id @param {'PreToolUse' | 'Stop'} event @param {string} tail @param {(prefix: string) => Json} make */
  const one = (id, event, tail, make) => {
    let at = paths[0] ?? '';
    /** @type {{ index: number, entry: unknown, prefix: string } | null} */
    let found = null;
    for (const path of paths) {
      found = findEntry(parseSettings(machine[path]), event, tail);
      if (found !== null) {
        at = path;
        break;
      }
    }
    const off =
      turnsOff(project) ||
      paths.some((path) => {
        const settings = parseSettings(machine[path]);
        if (settings === null) return false;
        if ('disableAllHooks' in settings && settings.disableAllHooks !== false) return true;
        return 'allowManagedHooksOnly' in settings && settings.allowManagedHooksOnly !== false && !managed.includes(at);
      }) ||
      (found !== null && skipped(machine[at]));
    const prefix = found?.prefix ?? null;
    const fits = found !== null && same(found.entry, make(found.prefix)) && found.prefix !== LAUNCHER_COMMAND && !outdatedPrefix(found.prefix);
    const text = JSON.stringify({ entry: found?.entry ?? null, off });
    /** @type {'current' | 'out of date' | 'missing' | 'disabled'} */
    const state = found === null ? 'missing' : off ? 'disabled' : fits ? 'current' : 'out of date';
    return { id, file: at, state, text, prefix };
  };
  return [one(PRE_TOOL_USE, 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry), one(STOP, 'Stop', STOP_TAIL, stopEntry)];
}

/**
 * What an edit of the machine's settings adds beside the installed entry that can change a call
 * after it judged it: each machine file is read as the project settings are.
 * @param {Record<string, string | null>} before @param {Record<string, string | null>} after
 */
export function machineWidens(before, after) {
  return Object.keys(after).flatMap((path) => widens({ [SETTINGS]: before[path] ?? null }, { [SETTINGS]: after[path] ?? null }));
}

/** The project folder a hook call is for. @param {string} text @param {NodeJS.ProcessEnv} env @param {string} cwd */
export function projectRoot(text, env, cwd) {
  return projectDir(parse(text) ?? {}, env, cwd);
}

/**
 * The answer when the CLI that should judge is not installed, as the launcher gives it: the stop
 * hook lets the agent stop; every other call is refused but a shell command that is exactly `npm ci`.
 * @param {string} event @param {string} text @param {string} message
 * @returns {CommandResult}
 */
export function withoutCli(event, text, message) {
  if (event === 'stop') return { exitCode: 0, stdout: '', stderr: `${message}\n` };
  const call = parse(text);
  const args = call?.tool_input;
  const command = call !== null && SHELL_TOOLS.includes(String(call.tool_name)) && isObject(args) && typeof args.command === 'string' ? args.command.trim() : null;
  if (command === 'npm ci') return { exitCode: 0, stdout: '', stderr: '' };
  return { exitCode: 2, stdout: '', stderr: `Refused: ${message} Only "npm ci" passes until then.\n` };
}
