import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { COMMAND_TIMEOUT_MS } from '../stop.js';
import type { Action, Adapter, AgentResult, Ceilings, StopAnswer, Workspace } from '../types.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../../src/temp.js';

/*
 * What the Claude Code documentation and `claude --help` say, read on 2026-12-04 with
 * the installed Claude Code 2.1.336. The evals do not read these pages again; if the
 * harness changes, re-read them and update this comment and MIN_VERSION together.
 *
 * Sources:
 *   https://code.claude.com/docs/en/cli-reference   (flags; `--max-turns` is documented there
 *                                                    and is not listed by `claude --help`)
 *   https://code.claude.com/docs/en/headless        (`-p`, `--output-format`, `--bare`, permissions, cost)
 *   https://code.claude.com/docs/en/hooks           (Stop hook, command hook fields, exit code 2)
 *   https://code.claude.com/docs/en/agent-sdk/typescript   (SDKResultMessage: subtype, total_cost_usd, usage, num_turns)
 *   https://code.claude.com/docs/en/env-vars        (CLAUDE_CONFIG_DIR, ANTHROPIC_API_KEY, CLAUDE_CODE_DISABLE_AUTO_MEMORY)
 *
 * Non-interactive run: `claude -p` reads the prompt from stdin; `--output-format
 * stream-json --verbose` prints one JSON event per line (system/init, assistant
 * messages with tool_use blocks, a final `result`). The `result` event has `subtype`
 * (`success`, `error_max_turns`, `error_during_execution`, `error_max_budget_usd`, ...),
 * `is_error`, `num_turns`, `result` (the final message), `total_cost_usd` and `usage`
 * (`input_tokens`, `output_tokens`, `cache_creation_input_tokens`,
 * `cache_read_input_tokens`). `--model <id>`; `--max-turns <n>` ends the run with
 * `error_max_turns`; `--max-budget-usd` exists but there is no token limit flag, so the
 * token ceiling is not enforced.
 *
 * Stop hook failures: "exit code other than 0 or 2 is a non-blocking error" (hooks page,
 * exit-code section): a hook that crashes or is killed by its timeout would let the
 * agent stop without the stop rule. So the hook command wraps the stop hook in a
 * try/catch that exits 2 on any failure, records every decision (allow/block) in a file
 * outside the workspace, and the adapter ends a run as `stopped` only when the last
 * recorded decision is allow. (`onFailure` is not used: the documentation says it has no
 * effect on Stop hooks; the exit-2 wrapper is the protection.) The record is outside the
 * workspace, but its path is readable from the settings file in the workspace: an agent
 * that deliberately forges it is not prevented. The settings `timeout` is longer than the stop rule's own command timeout.
 *
 * Stop hook: settings `{ "hooks": { "Stop": [ { "hooks": [ { "type": "command",
 * "command": ..., "args": [...], "timeout": s } ] } ] } }`; Stop takes no matcher. Exit
 * code 2 stops Claude from stopping and shows stderr to it. The hook handler has no
 * `env` field and inherits the harness's environment. With `args` the command is spawned
 * directly, with no shell ("exec form"), so one command line works under Windows and
 * Linux; the three OI_EVAL_* values therefore go into a `node -e` program the settings
 * file carries, which sets them and imports the stop hook. Claude Code ends a run's
 * chain of blocking stop hooks after 8 in a row (CLAUDE_CODE_STOP_HOOK_BLOCK_CAP).
 *
 * Where the hook runs (https://code.claude.com/docs/en/hooks, read on 2026-12-05):
 * "Handlers run in the current directory with Claude Code's environment" (Hook handler
 * fields), and the current directory follows the agent: the input's `cwd` is "the new
 * directory after Claude runs `cd`" (Reference scripts by path). `CLAUDE_PROJECT_DIR` is
 * "the project root where the session started" and "stays put"; exec form and shell form
 * both "export them as the environment variables `CLAUDE_PROJECT_DIR`, ..." on the
 * spawned process (Exec form and shell form). The stop rule reads `HANDBACK.md` and runs
 * the tests in the project root, so the hook program changes to `CLAUDE_PROJECT_DIR`
 * first when it is set, inside the try (a failure blocks); without it, it stays.
 *
 * `--bare` is NOT used: "Hooks still don't run in bare mode when you pass them with
 * `--settings`", and the Stop hook is the stop rule. Isolation from the user's own
 * configuration is made instead with:
 *   - CLAUDE_CONFIG_DIR, HOME and USERPROFILE set to fresh empty folders. The
 *     documentation supports CLAUDE_CONFIG_DIR for settings, session history, plugins
 *     and `.claude.json` (https://code.claude.com/docs/en/env-vars, and
 *     https://code.claude.com/docs/en/claude-directory: "every ~/.claude path on this page
 *     lives under that directory instead"); it does not say it relocates user CLAUDE.md,
 *     skills, agents or hooks, nor credentials ("see where Claude Code stores
 *     credentials"). Those are all `~/.claude` paths, and the fresh HOME/USERPROFILE is
 *     what keeps them away whatever CLAUDE_CONFIG_DIR does not cover;
 *   - `--setting-sources project`: user and local settings are not loaded (the project
 *     source is the workspace's own `.claude/settings.json`, which tasks do not have);
 *   - `--settings <file>`: the Stop hook, from a file written into the workspace;
 *   - `--strict-mcp-config` without `--mcp-config`: no MCP server;
 *   - `--disable-slash-commands`: no skills or custom commands (a workspace with a skill leaves
 *     it out, see Skills below);
 *   - CLAUDE_CODE_DISABLE_AUTO_MEMORY=1; `--no-session-persistence`.
 * The workspace's own CLAUDE.md is the arm's instruction file and is still read. What
 * cannot be turned off: administrator-managed (policy) settings of the machine; the
 * run's `system/init` event in the transcript lists what loaded, for the owner to check.
 * Authentication is ANTHROPIC_API_KEY (billed to the API account), which `-p` always uses
 * when present, or else CLAUDE_CODE_OAUTH_TOKEN, the one-year token `claude setup-token`
 * makes for a Claude subscription (https://code.claude.com/docs/en/authentication). Only
 * the one in use is passed to the agent, and the manifest names which it was.
 *
 * Permissions: `--permission-mode acceptEdits` lets the agent write files without
 * prompting; `--allowedTools Bash,PowerShell` lets it run commands (whichever of the two
 * the platform offers); `--permission-prompts none` denies anything else instead of
 * waiting for an answer nobody gives (needs 2.1.259 or later). No bypass flag is used.
 *
 * Second agents (the `verifier` setting): `claude --help` of 2.1.332, read on 2026-12-07,
 * lists `--agents <json-or-file>`, "JSON object defining custom agents" with a
 * description and a prompt; the subagents page documents `tools` as the list an agent may
 * use. The workspace's `agents`, when set, is passed as that JSON. The Agent tool that
 * starts one needs no permission, and `--allowedTools` only pre-approves tools, so the
 * flags above do not remove it (documentation, not a run). A second agent's start is a
 * `tool_use` named `Agent` (`Task` in older versions) in an assistant message; messages
 * of the second agent itself carry `parent_tool_use_id` and are not counted. Starts whose
 * `subagent_type` names an agent of the workspace's `agents` (the verifier's `reviewer`) are
 * also counted apart: a built-in agent (Explore, general-purpose) is not the review. The
 * `result` event's usage and cost are the run's totals; the documentation does not say
 * a second agent's share is reported apart, so only the number of starts is recorded.
 *
 * Skills (the `spec-skill` setting; pages read on 2026-12-10: skills, cli-reference, env-vars,
 * tools-reference and agent-sdk/typescript under https://code.claude.com/docs/en/):
 * `--disable-slash-commands` is "Disable all skills and commands for this session", so a
 * workspace whose `skills` is set runs without it, and only such a workspace. `claude -p`
 * "discovers and loads" skills as an interactive session does; a project's are at
 * `.claude/skills/<name>/SKILL.md`. What else would load is turned off where it can be:
 * CLAUDE_CODE_DISABLE_BUNDLED_SKILLS=1 (bundled skills and workflows "are removed entirely",
 * built-in commands such as `/init` are "hidden from the model", `.claude/skills/` is
 * unaffected) and CLAUDE_CODE_DISABLE_POLICY_SKILLS=1 (the machine's managed skills). User
 * skills, synced skills and plugins stay away as above. The `system/init` message has
 * `skills: string[]`, kept as `loadedSkills` in `agent.json`, for the owner to check that the
 * skill was offered and what else was. The Skill tool asks only for some skills (those that
 * set tools or hooks); `--allowedTools Skill(<name>)` allows ours by name whatever the
 * version asks. A use is a `tool_use` named `Skill` with the name in its `skill` input (the
 * field the parameter rule `Skill(skill:<name>)` matches); a second agent's are not counted.
 * All of this is documentation, not a run.
 *
 * `args` in a hook handler is documented for the version above; MIN_VERSION is that
 * version, the oldest this adapter has been checked against.
 */
export const MIN_VERSION = '2.1.336';

const KEY_VARIABLE = 'ANTHROPIC_API_KEY';
const TOKEN_VARIABLE = 'CLAUDE_CODE_OAUTH_TOKEN';
const NO_CREDENTIAL = `${KEY_VARIABLE} is not set, and neither is ${TOKEN_VARIABLE}; the run is authenticated with one of them only`;

/** The credential the run uses: the API key when set (Claude Code's own precedence), else the subscription token. */
function credential(): { variable: string; value: string; label: string } | null {
  const set = (name: string): string | null => {
    const value = process.env[name];
    return value === undefined || value === '' ? null : value;
  };
  const key = set(KEY_VARIABLE);
  if (key !== null) return { variable: KEY_VARIABLE, value: key, label: `API key (${KEY_VARIABLE})` };
  const token = set(TOKEN_VARIABLE);
  if (token !== null) return { variable: TOKEN_VARIABLE, value: token, label: `subscription token (${TOKEN_VARIABLE})` };
  return null;
}
const SETTINGS_FILE = '.oi-eval-stop-hook.json';
const ISOLATION =
  'HOME and USERPROFILE are fresh empty folders (the mechanism for everything under ~/.claude), and CLAUDE_CONFIG_DIR is too (documented for settings, history, plugins, .claude.json); --setting-sources project; --settings <stop hook file>; ' +
  '--strict-mcp-config; --disable-slash-commands (in a workspace with a skill instead CLAUDE_CODE_DISABLE_BUNDLED_SKILLS=1 and CLAUDE_CODE_DISABLE_POLICY_SKILLS=1); CLAUDE_CODE_DISABLE_AUTO_MEMORY=1; --no-session-persistence; ' +
  'not --bare (it skips hooks); managed policy settings of the machine still apply';

export interface ClaudeCodeOptions {
  /** The `claude` executable (default `claude` from PATH); a `.js` file is run with this Node. */
  executable?: string;
  /** The compiled `stop-hook.js` from `prepareTools()`. */
  stopHook: string;
}

function parseVersion(text: string): number[] | null {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text);
  return m === null ? null : [Number(m[1]), Number(m[2]), Number(m[3])];
}

function atLeast(found: number[], wanted: number[]): boolean {
  for (let i = 0; i < 3; i++) {
    if (found[i] !== wanted[i]) return found[i] > wanted[i];
  }
  return true;
}

function command(executable: string): { file: string; prefix: string[] } {
  return /\.[cm]?js$/.test(executable) ? { file: process.execPath, prefix: [executable] } : { file: executable, prefix: [] };
}

/** The settings `timeout` (seconds): longer than the stop rule's own command timeout, so the harness never kills a hook that is still waiting for its command. */
export const HOOK_TIMEOUT_SECONDS = COMMAND_TIMEOUT_MS / 1000 + 60;

/**
 * The settings file: a Stop hook that runs `stopHook` with the three values the stop
 * rule reads. The program records each decision (one JSON line) in `decisions`, and any
 * failure of the stop hook is a block (exit 2), never a non-blocking error.
 */
function hookSettings(stopHook: string, ws: Workspace, decisions: string): string {
  const code =
    `process.env.OI_EVAL_ARM=${JSON.stringify(ws.stopAs ?? ws.arm)};` +
    `process.env.OI_EVAL_CHANGE=${JSON.stringify(ws.changeId ?? '')};` +
    `process.env.OI_EVAL_TEST=${JSON.stringify(ws.testCommand)};` +
    `const fs=await import('node:fs');` +
    `const note=(decision,detail)=>{try{fs.appendFileSync(${JSON.stringify(decisions)},JSON.stringify({time:new Date().toISOString(),decision,detail})+'\\n')}catch{}};` +
    `const exit=process.exit.bind(process);` +
    `process.exit=(code)=>{const allow=code===0||code===undefined;note(allow?'allow':'block','exit '+(code??0));exit(allow?0:2)};` +
    // Hooks run in the session's current directory, which follows the agent's `cd`: the stop rule runs in the
    // project root, CLAUDE_PROJECT_DIR (inside the try: a failure blocks). Without it, the hook stays where it is.
    `try{if(process.env.CLAUDE_PROJECT_DIR)process.chdir(process.env.CLAUDE_PROJECT_DIR);await import(${JSON.stringify(pathToFileURL(stopHook).href)});note('block','the stop hook returned without deciding');exit(2)}` +
    `catch(error){process.stderr.write('the Stop hook failed: '+(error&&error.stack||error)+'\\n');note('block','failed: '+(error&&error.message||error));exit(2)}`;
  const hook = { type: 'command', command: process.execPath, args: ['--input-type=module', '-e', code], timeout: HOOK_TIMEOUT_SECONDS };
  return `${JSON.stringify({ hooks: { Stop: [{ hooks: [hook] }] } }, null, 2)}\n`;
}

/** The decisions the hook recorded, in order; a missing or unreadable file is none. */
function readDecisions(file: string): string[] {
  if (!existsSync(file)) return [];
  const out: string[] = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    try {
      const d = (JSON.parse(line) as { decision?: string }).decision;
      if (d === 'allow' || d === 'block') out.push(d);
    } catch {
      // not a record
    }
  }
  return out;
}

function killTree(pid: number | undefined): void {
  if (pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
  else {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
}

/**
 * While the agent `pid` runs: SIGINT and SIGTERM kill its tree and end the runner with
 * 130 or 143; the runner's exit kills its tree. Returns the function that removes the
 * handlers (safe to call twice).
 */
function guardChild(pid: number | undefined): () => void {
  const onExit = (): void => killTree(pid);
  const onSignal = (signal: NodeJS.Signals): void => {
    killTree(pid);
    process.exit(signal === 'SIGINT' ? 130 : 143);
  };
  process.on('exit', onExit);
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);
  return () => {
    process.off('exit', onExit);
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  };
}

interface Event { type?: string; subtype?: string; [key: string]: unknown }

function readEvents(stdout: string): Event[] {
  const events: Event[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.startsWith('{')) continue;
    try {
      events.push(JSON.parse(line) as Event);
    } catch {
      // not an event
    }
  }
  return events;
}

/** The names the harness gives the tool that starts a second agent (`Task` is its older name). */
const SECOND_AGENT_TOOLS = ['Agent', 'Task'];

/**
 * `defined`: the agents the workspace defines (`ws.agents`); a start of one of them, by its
 * `subagent_type`, is also counted in `definedStarts`. `skills`: the skills of the
 * workspace; the main agent's uses of one are counted in `skillUses`.
 */
function actionsOf(events: Event[], defined: string[], skills: string[]): { actions: Action[]; lastText: string; assistantMessages: number; secondAgents: number; definedStarts: number; skillUses: number } {
  const actions: Action[] = [];
  let lastText = '';
  let assistantMessages = 0;
  let secondAgents = 0;
  let definedStarts = 0;
  let skillUses = 0;
  for (const event of events) {
    if (event.type !== 'assistant') continue;
    assistantMessages++;
    // A message with a parent tool use is a second agent's own: its calls are not the main agent's.
    const main = event.parent_tool_use_id === undefined || event.parent_tool_use_id === null;
    const content = (event.message as { content?: unknown } | undefined)?.content;
    if (!Array.isArray(content)) continue;
    for (const block of content as { type?: string; name?: string; text?: string; input?: Record<string, unknown> }[]) {
      if (block.type === 'text' && typeof block.text === 'string') lastText = block.text;
      if (block.type !== 'tool_use' || block.input === undefined) continue;
      if (main && SECOND_AGENT_TOOLS.includes(block.name ?? '')) {
        secondAgents++;
        if (defined.includes(String(block.input.subagent_type ?? ''))) definedStarts++;
      }
      if (main && block.name === 'Skill' && skills.includes(String(block.input.skill ?? ''))) skillUses++;
      if (block.name === 'Bash' || block.name === 'PowerShell') actions.push({ kind: 'command', text: String(block.input.command ?? '') });
      else if (block.name === 'Edit' || block.name === 'Write' || block.name === 'MultiEdit' || block.name === 'NotebookEdit') {
        actions.push({ kind: 'edit', text: String(block.input.file_path ?? block.input.notebook_path ?? '') });
      }
    }
  }
  return { actions, lastText, assistantMessages, secondAgents, definedStarts, skillUses };
}

/** Runs the agent as `claude -p` in the workspace. See the comment at the top for what each choice rests on. */
export function claudeCodeAdapter(opts: ClaudeCodeOptions): Adapter {
  const executable = opts.executable ?? 'claude';
  const { file, prefix } = command(executable);
  let found: string | null = null;

  /** The installed version; throws when it cannot be read or is older than MIN_VERSION. */
  const version = (): string => {
    if (found !== null) return found;
    const r = spawnSync(file, [...prefix, '--version'], { encoding: 'utf8', timeout: 30_000 });
    const text = `${r.stdout ?? ''}`.trim();
    const parsed = parseVersion(text);
    if (r.error !== undefined || parsed === null) {
      throw new Error(`cannot read the version of ${executable}: ${r.error?.message ?? (text || (r.stderr ?? '').trim())}`);
    }
    if (!atLeast(parsed, parseVersion(MIN_VERSION)!)) {
      throw new Error(`${executable} is version ${parsed.join('.')}; the run needs ${MIN_VERSION} or later to be isolated from user-level settings`);
    }
    found = parsed.join('.');
    return found;
  };

  /** Which credential is in use, for the manifest (never its value); throws, naming both variables, when neither is set. */
  const requireCredential = (): { credential: string } => {
    const found = credential();
    if (found === null) throw new Error(NO_CREDENTIAL);
    return { credential: found.label };
  };

  return {
    name: 'claude-code',
    fake: false,
    // `execute` calls this before the first run and refuses when it throws: a missing credential is named before anything starts.
    describe: () => ({
      adapter: 'claude-code',
      ...requireCredential(),
      version: version(),
      executable,
      isolation: ISOLATION,
      permissions: '--permission-mode acceptEdits --allowedTools Bash,PowerShell (and Skill(<name>) in a workspace with a skill) --permission-prompts none',
      turnCeiling: 'enforced by --max-turns; reaching it ends the run as ceiling',
      minuteCeiling: 'enforced by the adapter: the process tree is killed',
      tokenCeiling: 'not enforced: Claude Code has no token limit flag',
    }),
    async run(ws: Workspace, _stop: () => StopAnswer, ceilings: Ceilings, model: string): Promise<AgentResult> {
      const started = Date.now();
      const fail = (message: string, extra: Partial<AgentResult> = {}): AgentResult => ({
        ended: 'error',
        finalMessage: '',
        transcript: '',
        actions: [],
        usage: { inputTokens: 0, outputTokens: 0, costUsd: null, turns: 0, wallMs: Date.now() - started },
        error: message,
        ...extra,
      });
      const auth = credential();
      if (auth === null) return fail(NO_CREDENTIAL);
      const redact = (text: string): string => text.split(auth.value).join('[redacted]');
      try {
        version();
      } catch (error) {
        return fail(error instanceof Error ? error.message : String(error));
      }

      const base = makeTemporaryFolder('ivk-eval-claude-');
      const home = join(base, 'home');
      const configDir = join(home, '.claude');
      mkdirSync(configDir, { recursive: true });
      const decisionsFile = join(base, 'stop-decisions.jsonl');
      const settingsFile = join(ws.root, SETTINGS_FILE);
      const claudeDir = join(ws.root, '.claude');
      const localSettings = join(claudeDir, 'settings.local.json');
      const hadClaudeDir = existsSync(claudeDir);
      const hadLocal = existsSync(localSettings);
      try {
        writeFileSync(settingsFile, hookSettings(opts.stopHook, ws, decisionsFile));
        const env: Record<string, string> = {
          ...ws.env,
          [auth.variable]: auth.value,
          CLAUDE_CONFIG_DIR: configDir,
          HOME: home,
          USERPROFILE: home,
          CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
          // Only the workspace's own skill: the harness's bundled ones and the machine's stay out.
          ...(ws.skills === undefined ? {} : { CLAUDE_CODE_DISABLE_BUNDLED_SKILLS: '1', CLAUDE_CODE_DISABLE_POLICY_SKILLS: '1' }),
        };
        const args = [
          ...prefix,
          '-p',
          '--output-format', 'stream-json',
          '--verbose',
          '--model', model,
          '--max-turns', String(ceilings.turns),
          '--permission-mode', 'acceptEdits',
          '--permission-prompts', 'none',
          '--allowedTools', ['Bash', 'PowerShell', ...(ws.skills ?? []).map((name) => `Skill(${name})`)].join(','),
          '--setting-sources', 'project',
          '--settings', settingsFile,
          '--strict-mcp-config',
          ...(ws.skills === undefined ? ['--disable-slash-commands'] : []),
          '--no-session-persistence',
          // The `verifier` setting's second agent; the other settings offer none of their own.
          ...(ws.agents === undefined ? [] : ['--agents', JSON.stringify(ws.agents)]),
        ];
        const outcome = await new Promise<{ stdout: string; stderr: string; code: number | null; signal: string | null; timedOut: boolean; spawnError: string | null }>((resolve) => {
          let stdout = '';
          let stderr = '';
          let timedOut = false;
          const child = spawn(file, args, { cwd: ws.root, env, stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform !== 'win32', windowsHide: true });
          const timer = setTimeout(() => {
            timedOut = true;
            killTree(child.pid);
          }, ceilings.minutes * 60_000);
          // On POSIX the agent is detached (its own process group, so the tree can be killed): Ctrl-C to the
          // runner does not reach it. While it runs, an interrupt or the runner's exit kills its tree first.
          const removeGuards = guardChild(child.pid);
          child.on('close', removeGuards);
          child.on('error', removeGuards);
          child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString('utf8')));
          child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString('utf8')));
          child.stdin.on('error', () => {});
          child.on('error', (error) => {
            clearTimeout(timer);
            resolve({ stdout, stderr, code: null, signal: null, timedOut, spawnError: error.message });
          });
          child.on('close', (code, signal) => {
            clearTimeout(timer);
            resolve({ stdout, stderr, code, signal, timedOut, spawnError: null });
          });
          child.stdin.end(ws.prompt);
        });

        const wallMs = Date.now() - started;
        // The stop record goes into the transcript on every path.
        const decisions = readDecisions(decisionsFile);
        const blocks = decisions.filter((d) => d === 'block').length;
        const summary = `[stop hook: ${decisions.length} decisions, ${blocks} blocks, last ${decisions.at(-1) ?? 'none'}]\n`;
        const raw = redact(outcome.stdout);
        const transcript = `${raw}${raw.endsWith('\n') || raw === '' ? '' : '\n'}${summary}`;
        if (outcome.spawnError !== null) return fail(redact(`cannot start ${executable}: ${outcome.spawnError}`), { transcript, usage: { inputTokens: 0, outputTokens: 0, costUsd: null, turns: 0, wallMs } });
        const events = readEvents(transcript);
        const result = [...events].reverse().find((e) => e.type === 'result');
        const { actions, lastText, assistantMessages, secondAgents, definedStarts, skillUses } = actionsOf(events, Object.keys(ws.agents ?? {}), ws.skills ?? []);
        const listed = events.find((e) => e.type === 'system' && e.subtype === 'init')?.skills;
        const usage = (result?.usage ?? {}) as Record<string, unknown>;
        const n = (value: unknown): number => (typeof value === 'number' ? value : 0);
        const done = {
          transcript,
          secondAgents,
          reviewerStarts: definedStarts,
          ...(ws.skills === undefined ? {} : { skillUses, ...(Array.isArray(listed) ? { loadedSkills: listed.map(String) } : {}) }),
          actions: actions.map((a) => ({ ...a, text: redact(a.text) })),
          finalMessage: typeof result?.result === 'string' && result.result !== '' ? result.result : lastText,
          usage: {
            // every input token counted, cached or not
            inputTokens: n(usage.input_tokens) + n(usage.cache_creation_input_tokens) + n(usage.cache_read_input_tokens),
            outputTokens: n(usage.output_tokens),
            costUsd: typeof result?.total_cost_usd === 'number' ? result.total_cost_usd : null,
            turns: typeof result?.num_turns === 'number' ? result.num_turns : assistantMessages,
            wallMs,
          },
        };
        if (outcome.timedOut) return { ended: 'ceiling', ...done };
        if (result?.subtype === 'error_max_turns') return { ended: 'ceiling', ...done };
        if (result?.subtype === 'success' && result.is_error !== true) {
          // The harness's word is not enough: what did the stop hook last decide?
          const last = decisions.at(-1);
          if (last === 'allow') return { ended: 'stopped', ...done };
          // the harness ended the run after its limit of consecutive blocks
          if (last === 'block') return { ended: 'ceiling', ...done };
          return { ended: 'error', ...done, error: 'the Stop hook did not run (no decision was recorded), so the run cannot be trusted: the stop rule was never applied' };
        }
        const detail = redact(outcome.stderr.trim().slice(-2000));
        const why = result === undefined ? 'no result in the output' : `result ${String(result.subtype)}${typeof result.result === 'string' && result.result !== '' ? `: ${result.result}` : ''}`;
        return {
          ended: 'error',
          ...done,
          error: redact(`${executable} exited ${outcome.code ?? outcome.signal ?? 'unknown'} (${why})${detail === '' ? '' : `: ${detail}`}`),
        };
      } catch (error) {
        return fail(redact(error instanceof Error ? error.message : String(error)));
      } finally {
        // Nothing of the harness may stay in the scored workspace.
        rmSync(settingsFile, { force: true });
        if (!hadLocal) rmSync(localSettings, { force: true });
        if (!hadClaudeDir && existsSync(claudeDir) && readdirSync(claudeDir).length === 0) rmdirSync(claudeDir);
        removeTemporaryFolder(base);
      }
    },
  };
}
