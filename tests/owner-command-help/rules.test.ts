// owner-command-help: the help of an owner command passes the tool-call hook of every harness
// when it is the whole call; every other call of those commands is refused as before, with
// the reason the default branch gives, and that refusal names the help call.
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import * as claude from '../../adapters/claude-code/index.mjs';
import * as codex from '../../adapters/codex/index.mjs';
import * as opencode from '../../adapters/opencode/index.mjs';
import * as pi from '../../adapters/pi/index.mjs';
import { agentNext, ownerNext } from '../../src/hints.js';
import { installHooks } from '../../src/hooks/installed.js';
import { REPO } from '../helpers/build.js';
import { project, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 300_000 });

const OWNER = ['approve', 'accept', 'verdict', 'override'] as const;
type Owner = (typeof OWNER)[number];
/** The three ways the CLI is started: its name, `node` and its path, a package runner and its name. */
const STARTS = ['ivk', 'node bin/ivk.js', 'npx ivk'];
/** The words the CLI gets for the help of a command. */
const helpWords = (c: string) => [`${c} --help`, `${c} -h`, `help ${c}`];

type Answer = { exitCode: number; stdout: string; stderr: string };
type Handler = (text: string, env: NodeJS.ProcessEnv, cwd: string) => Answer;
type Check = (call: unknown, root: string) => string | null;

/** Each shell tool of each harness: its call, as the hook gets it, and the adapter that answers. */
interface Tool {
  name: string;
  adapter: unknown;
  call(command: string, root: string): unknown;
  env(root: string): NodeJS.ProcessEnv;
}

const claudeTool = (tool: string): Tool => ({
  name: `claude-code ${tool}`,
  adapter: claude,
  call: (command, root) => ({ tool_name: tool, tool_input: { command, description: 'd' }, cwd: root }),
  env: (root) => ({ CLAUDE_PROJECT_DIR: root }),
});
const piTool = (tool: string): Tool => ({
  name: `pi ${tool}`,
  adapter: pi,
  call: (command, root) => ({ toolName: tool, input: { command }, root, cwd: root }),
  env: () => ({}),
});
const TOOLS: Tool[] = [
  claudeTool('Bash'),
  claudeTool('PowerShell'),
  claudeTool('Monitor'),
  {
    name: 'codex Bash',
    adapter: codex,
    call: (command, root) => ({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: root }),
    env: (root) => ({ IVK_PROJECT_DIR: root }),
  },
  {
    name: 'opencode shell',
    adapter: opencode,
    call: (command, root) => ({ tool: 'shell', input: { command }, root, directory: root }),
    env: () => ({}),
  },
  piTool('bash'),
  piTool('powershell'),
];

/** The hook's answer to a shell command, as the harness gets it: exit 0 lets it through. */
const hook = (tool: Tool, root: string, command: string): Answer =>
  (tool.adapter as { events: Record<string, Handler> }).events['pre-tool-use'](JSON.stringify(tool.call(command, root)), tool.env(root), root);
/** The refusal the adapter's rules give a shell command, or null. */
const refusal = (tool: Tool, root: string, command: string): string | null => (tool.adapter as { check: Check }).check(tool.call(command, root), root);

function git(root: string, ...args: string[]): void {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
}

/** A committed project with the hooks of all four harnesses installed. */
function committed(): string {
  const root = project(
    { 'src/a.ts': 'export const a = 1;\n', 'package.json': '{ "name": "demo" }\n' },
    'version: 1\ndefault_risk: standard\nharnesses: [claude-code, codex, opencode, pi]\n',
  );
  installHooks(root, {});
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  return root;
}

// --- The reason the default branch gives ----------------------------------------------------

const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';
const WHAT: Record<Exclude<Owner, 'override'>, string> = { approve: 'an approval', accept: 'an acceptance', verdict: 'a verdict' };
const esc = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The sentence a refusal of an owner command gains: its help call. */
const helpLine = (c: string) => `To read its options, run "ivk ${c} --help": the help records nothing. `;

/** The default branch's refusal of an owner command, for the call the rule read (`called`). */
function baseReason(rules: string, c: Owner, called: string): string {
  if (c === 'override') {
    return (
      `Refused by Rule 1 in ${rules}: never apply an owner override. "ivk override" lets an edit through ` +
      `that the owner has decided on, and needs the owner at an interactive terminal. ${STOP} ` +
      'Write the proposed file outside the change and name the command the owner needs to run. ' +
      `${agentNext('write the proposed file outside the change, then stop')} ${ownerNext(called)}`
    );
  }
  return (
    `Refused by Rule 1 in ${rules}: never record ${WHAT[c]}. "ivk ${c}" belongs to the ` +
    `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run. ` +
    ownerNext(called)
  );
}

/** The default branch's refusal with any call the rule read in it: the same reason, whatever the words. */
function baseShape(c: Owner): RegExp {
  const mark = '\u0000';
  return new RegExp(`^${esc(baseReason(mark, c, mark)).replaceAll(mark, '[^\\n]+')}$`);
}

/** The default branch's refusal of the two commands only older versions have. */
const OLDER = {
  'fidelity --review': /^Refused by Rule 1 in [^\n]+: never record a review\. "ivk fidelity --review" is a command of older versions, and what it records belongs to the repository owner\. Stop and report: [^\n]+ Next \(owner\): ivk accept [^\n]+, when ivk status names it\. An agent stops here and says so\.$/,
  review: /^Refused by Rule 1 in [^\n]+: never record an acceptance\. "ivk review" is a command of older versions, and what it records belongs to the repository owner\. Stop and report: [^\n]+ Next \(owner\): ivk accept [^\n]+, when ivk status names it\. An agent stops here and says so\.$/,
};

/** Each command line is refused by every shell tool of every harness with the default branch's reason. */
function refusedAsBefore(root: string, c: Owner, lines: string[]): void {
  const shape = baseShape(c);
  for (const tool of TOOLS) {
    for (const line of lines) {
      const no = refusal(tool, root, line);
      expect(no, `${tool.name}: ${JSON.stringify(line)} is refused`).not.toBeNull();
      // Apart from the line that names the help, the reason is the default branch's.
      expect(no!.replace(helpLine(c), ''), `${tool.name}: ${JSON.stringify(line)}`).toMatch(shape);
    }
  }
}

// --- Help as the whole call -----------------------------------------------------------------

test('the help of an owner command passes in every harness', () => {
  const root = committed();
  for (const tool of TOOLS) {
    for (const c of OWNER) {
      for (const start of STARTS) {
        for (const words of helpWords(c)) {
          const line = `${start} ${words}`;
          const a = hook(tool, root, line);
          expect(a.exitCode, `${tool.name}: ${line}: ${a.stderr || a.stdout}`).toBe(0);
          expect(refusal(tool, root, line), `${tool.name}: ${line}`).toBeNull();
        }
      }
      // The other ways of naming the CLI: a path, the installed package, a runner's own word.
      for (const line of [
        `./node_modules/.bin/ivk ${c} --help`,
        `node ./node_modules/ivk/bin/ivk.js ${c} -h`,
        `npm exec ivk help ${c}`,
        `pnpm exec ivk ${c} --help`,
        // Every other command of the line is judged on its own, as before.
        `ivk ${c} --help | head -40`,
        `cd src && ivk ${c} -h`,
        `ivk status demo; ivk help ${c}\nnpm test`,
      ]) {
        expect(refusal(tool, root, line), `${tool.name}: ${line}`).toBeNull();
      }
    }
  }
});

// --- Help beside anything more --------------------------------------------------------------

/** The help option with something more in the same simple command. */
const more = (c: string) => [
  // A change, a step.
  `ivk ${c} demo --help`,
  `ivk ${c} demo -h`,
  `ivk ${c} --help demo`,
  `ivk ${c} demo intent --help`,
  `ivk help ${c} demo`,
  `node bin/ivk.js ${c} demo --help`,
  `npx ivk ${c} demo -h`,
  // Another option, before or after.
  `ivk ${c} --help --json`,
  `ivk ${c} --no-pr --help`,
  `ivk ${c} -h --all`,
  `ivk --json ${c} --help`,
  `ivk help ${c} --no-pr`,
  `ivk ${c} --help --help`,
  `ivk ${c} -h -h`,
  `ivk help help ${c}`,
  // The end of the options.
  `ivk ${c} -- --help`,
  `ivk ${c} --help --`,
  `ivk -- ${c} --help`,
  // A value.
  `ivk ${c} --help=yes`,
  `ivk ${c} --help value`,
  `ivk ${c} --from x.md --help`,
  // A word that only looks like the help.
  `ivk ${c} help`,
  `ivk ${c} -help`,
  `ivk ${c} --HELP`,
  `ivk ${c} -H`,
  `ivk ${c} --help # the usage`,
  // A redirect.
  `ivk ${c} --help > usage.txt`,
  `ivk ${c} --help >usage.txt`,
  `ivk ${c} -h >> usage.txt`,
  `ivk ${c} --help 2>&1`,
  `ivk ${c} --help 2>/dev/null`,
  `ivk ${c} --help >&2`,
  `ivk ${c} --help &> usage.txt`,
  `ivk ${c} --help < /dev/null`,
  `ivk help ${c} <<< demo`,
  `node bin/ivk.js ${c} --help > usage.txt`,
  // Beside another call of the command: each is judged on its own.
  `ivk ${c} --help; ivk ${c} demo`,
  `ivk ${c} --help && ivk ${c} demo`,
];

test('help beside anything more is refused as before', () => {
  const root = committed();
  for (const c of OWNER) refusedAsBefore(root, c, more(c));
  // The two commands only older versions have: no help of them passes.
  for (const tool of TOOLS) {
    for (const start of STARTS) {
      for (const [words, shape] of [
        ['fidelity --review --help', OLDER['fidelity --review']],
        ['fidelity --review -h', OLDER['fidelity --review']],
        ['fidelity demo --review --help', OLDER['fidelity --review']],
        ['help fidelity --review', OLDER['fidelity --review']],
        ['review --help', OLDER.review],
        ['review -h', OLDER.review],
        ['help review', OLDER.review],
      ] as const) {
        const line = `${start} ${words}`;
        expect(refusal(tool, root, line), `${tool.name}: ${line}`).toMatch(shape);
      }
    }
  }
});

// --- Help started in another way ------------------------------------------------------------

/** The help call started otherwise than by the CLI's name or path, plain `node` or a plain runner. */
const otherwise = (c: string) => [
  // After a wrapper.
  `sudo ivk ${c} --help`,
  `env ivk ${c} --help`,
  `command ivk ${c} -h`,
  `exec ivk help ${c}`,
  `time ivk ${c} --help`,
  `nohup ivk ${c} --help`,
  `timeout 5 ivk ${c} --help`,
  `xargs ivk ${c} --help`,
  `nice -n 5 node bin/ivk.js ${c} --help`,
  // After an assignment.
  `FOO=1 ivk ${c} --help`,
  `NODE_OPTIONS=--require=./x.js node bin/ivk.js ${c} --help`,
  `PATH=/tmp/bin:$PATH ivk ${c} -h`,
  `env FOO=1 npx ivk help ${c}`,
  // Through node with an option.
  `node --no-warnings bin/ivk.js ${c} --help`,
  `node --require=./x.js bin/ivk.js ${c} -h`,
  `node --inspect bin/ivk.js help ${c}`,
  // Through a package runner with an option, or with more than the CLI's name.
  `npx --yes ivk ${c} --help`,
  `npx -y ivk ${c} -h`,
  `npx -p ivk ivk ${c} --help`,
  `npx --package=ivk ivk help ${c}`,
  `npm exec --yes -- ivk ${c} --help`,
  `npm exec -- ivk ${c} --help`,
  `pnpm --dir /tmp exec ivk ${c} --help`,
  `npx ivk@latest ${c} --help`,
  // A quote.
  `ivk ${c} "--help"`,
  `ivk '${c}' --help`,
  `"ivk" ${c} --help`,
  `ivk ${c} --help ''`,
  `ivk ${c} $'--help'`,
  `ivk help "${c}"`,
  // An escape.
  `ivk ${c} \\--help`,
  `ivk ${c} --he\\lp`,
  `ivk \\${c} -h`,
  // A line continuation, of either kind of shell.
  `ivk ${c} \\\n--help`,
  `ivk ${c} --help \\\n`,
  `ivk \\\n${c} --help`,
  `ivk ${c} --help \`\n--no-pr`,
  // Inside a text another program has a shell run, or a substitution.
  `bash -c "ivk ${c} --help"`,
  `sh -c 'ivk ${c} -h'`,
  `eval ivk help ${c}`,
  `eval "ivk ${c} --help"`,
  `echo "$(ivk ${c} --help)"`,
  `echo $(ivk ${c} --help)`,
  `\`ivk ${c} --help\``,
  `(ivk ${c} --help)`,
  // After a keyword, or as a job.
  `if true; then ivk ${c} --help; fi`,
  `! ivk ${c} --help`,
  `{ ivk ${c} --help; }`,
  `& ivk ${c} --help`,
  `ivk ${c} --help &`,
  // A path the shell expands.
  `~/bin/ivk ${c} --help`,
  // After the escape character of one shell, which joins the call to the command before it:
  // a line continuation, or a separator that becomes a word of that command.
  `sudo \`\nivk ${c} --help`,
  `sudo \`; ivk ${c} --help`,
  `sudo \`| ivk ${c} --help`,
  `sudo \`\n\nivk ${c} -h`,
  `echo \`\nls; ivk help ${c}`,
  `sudo ^\nivk ${c} --help`,
  `sudo ^\r\nivk ${c} --help`,
  `sudo ^&& ivk ${c} --help`,
  `cmd /c --% echo x && ivk ${c} --help`,
  `sudo --% ; ivk ${c} -h`,
  // Whitespace that is no space or tab, and a redirect that takes the call as its target.
  `ivk ${c} --help\r`,
  `ivk ${c}\u00a0--help`,
  `ls >| ivk ${c} --help`,
  `ls >&ivk ${c} --help`,
  `ls |& ivk ${c} --help`,
];

test('help started in another way is refused as before', () => {
  const root = committed();
  for (const c of OWNER) refusedAsBefore(root, c, otherwise(c));
});

// --- A rule that refuses every call ---------------------------------------------------------

const HOOK = join(REPO, 'scripts', 'claude-hook.mjs');
const NOT_BUILT = /is not built in this worktree, so its hook cannot check this call/;
const STALE = /cannot load its own code/;

/** A worktree with the hook script and no build. */
function unbuilt(): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-unbuilt-')));
  mkdirSync(join(copy, 'scripts'));
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  writeFileSync(join(copy, 'package.json'), '{ "type": "module" }\n');
  return copy;
}

/** A worktree whose build is older than its adapter: the hook cannot load its own code. */
function stale(): string {
  const copy = unbuilt();
  cpSync(join(REPO, 'dist'), join(copy, 'dist'), { recursive: true });
  symlinkSync(join(REPO, 'node_modules'), join(copy, 'node_modules'), 'dir');
  mkdirSync(join(copy, 'adapters', 'claude-code'), { recursive: true });
  writeFileSync(
    join(copy, 'adapters', 'claude-code', 'index.mjs'),
    "import { checkCommand, noSuchExport } from '../../dist/hooks/rules.js';\nexport const name = 'claude-code';\nexport const events = {};\n",
  );
  return copy;
}

test('before a build the help is refused like every call', () => {
  for (const [copy, reason] of [
    [unbuilt(), NOT_BUILT],
    [stale(), STALE],
  ] as const) {
    for (const tool of ['Bash', 'PowerShell']) {
      for (const c of OWNER) {
        for (const start of STARTS) {
          for (const words of helpWords(c)) {
            const command = `${start} ${words}`;
            const r = spawnSync('node', [join(copy, 'scripts', 'claude-hook.mjs')], {
              cwd: copy,
              input: JSON.stringify({ tool_name: tool, tool_input: { command } }),
              env: { ...process.env, CLAUDE_PROJECT_DIR: copy },
              encoding: 'utf8',
            });
            expect(r.status, `${tool}: ${command}`).toBe(2);
            expect(r.stderr, `${tool}: ${command}`).toMatch(reason);
          }
        }
      }
    }
  }
  // While a hook file reads weaker than in the shared commit, every call is held: the help too.
  const root = committed();
  write(root, {
    '.claude/settings.local.json': '{ "disableAllHooks": true }\n',
    '.codex/config.toml': '[features]\nhooks = false\n',
    'opencode.json': '{ "plugins": ["-intent-verification-kit"] }\n',
    '.pi/settings.json': '{ "extensions": ["!ivk.js"] }\n',
  });
  for (const tool of TOOLS) {
    for (const c of OWNER) {
      for (const words of helpWords(c)) {
        const a = hook(tool, root, `ivk ${words}`);
        expect(a.exitCode, `${tool.name}, held: ivk ${words}`).not.toBe(0);
      }
    }
  }
});

// --- The refusal points to the help ---------------------------------------------------------

test('a refusal names the help of the command', () => {
  const root = committed();
  for (const tool of TOOLS) {
    const rules = /^Refused by Rule 1 in ([^\n]+?): never /.exec(refusal(tool, root, 'ivk approve demo') ?? '')?.[1];
    expect(rules, `${tool.name}: the refusal names the rules`).toBeDefined();
    for (const c of OWNER) {
      for (const [line, called] of [
        [`ivk ${c} demo`, `ivk ${c} demo`],
        [`ivk ${c}`, `ivk ${c}`],
        [`node bin/ivk.js ${c} demo --no-pr`, `ivk ${c} demo --no-pr`],
        [`ivk ${c} demo --help`, `ivk ${c} demo --help`],
      ]) {
        const no = refusal(tool, root, line);
        expect(no, `${tool.name}: ${line}`).not.toBeNull();
        // The command the owner runs, and the help call the agent may run.
        expect(no, `${tool.name}: ${line}`).toContain(ownerNext(called));
        expect(no, `${tool.name}: ${line}`).toContain(helpLine(c));
        // The hook's message holds no copy of the usage: the CLI's help is the one source.
        expect(no, `${tool.name}: ${line}`).not.toMatch(/Usage:|Options:/);
        // Nothing else of the reason changed.
        expect(no!.replace(helpLine(c), ''), `${tool.name}: ${line}`).toBe(baseReason(rules!, c, called));
      }
    }
    // The harness gets it as its refusal.
    const a = hook(tool, root, 'ivk override demo intents/cap/intent.md --from /tmp/proposal.md');
    expect(a.exitCode, tool.name).not.toBe(0);
    expect((a.stderr + a.stdout).replace(/\\"/g, '"'), tool.name).toContain(helpLine('override'));
  }
});
