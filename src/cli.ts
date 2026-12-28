import { readFileSync } from 'node:fs';
import { Command, type CommanderError } from 'commander';
import type { Risk } from './intent/types.js';
import { FLOW2_STEPS } from './change/steps.js';
import type { CommandResult } from './project.js';
import { readBuildIdentity } from './build-identity.js';
import { agentNext, ownerNext, usage } from './hints.js';

/**
 * A command's code fails to load: told apart from a failure while the command runs, so
 * that `bin/ivk.js` refuses a hook's call when its code cannot load, as it does when the
 * CLI itself cannot (ci-cost).
 */
export class CommandLoadError extends Error {
  override name = 'CommandLoadError';
}

/**
 * The code of a command, loaded when the command runs: a start of the CLI loads the
 * command it runs and no other, so `--version`, `--help` and every single command start
 * faster (ci-cost).
 */
async function code<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    throw new CommandLoadError(error instanceof Error ? error.message : String(error), { cause: error });
  }
}

/** The name `approve`, `accept` and `verdict` record by default: git's user.name in the project. */
async function defaultNameIn(cwd: string) {
  const { findProjectRoot } = await code(() => import('./project.js'));
  const { gitUserName } = await code(() => import('./git.js'));
  return () => gitUserName(findProjectRoot(cwd) ?? cwd);
}

/** A terminal on stdin and stdout, for the commands that ask a person. */
async function openTerminal() {
  const { createTerminal } = await code(() => import('./prompt.js'));
  return createTerminal(process.stdin, process.stdout);
}

/**
 * With --json, a refusal or usage error that prints nothing on stdout also prints
 * `{ "error": { "exitCode", "message", "hint" } }` there; stderr is as without --json.
 */
export function withJson(result: CommandResult, json: boolean): CommandResult {
  if (!json || result.exitCode === 0 || result.stdout !== '' || result.hint === undefined) return result;
  const error = { exitCode: result.exitCode, message: result.message ?? result.stderr, hint: result.hint };
  return { ...result, stdout: JSON.stringify({ error }, null, 2) };
}

function finish(raw: CommandResult): void {
  const result = withJson(raw, process.argv.slice(2).includes('--json'));
  if (result.stdout) console.log(result.stdout);
  if (result.stderr) console.error(result.stderr);
  process.exitCode = result.exitCode;
}

function packageJson(): { description: string } {
  return JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { description: string };
}

/** A command as it is typed: `ivk hooks install`. */
const commandPath = (command: Command): string => (command.parent ? `${commandPath(command.parent)} ${command.name()}` : command.name());

/**
 * Wrong usage the parser finds exits 2, as a command's own usage error does: no command or
 * an unknown one, an unknown option, a missing or extra argument, an option without its
 * value. Commander exits 1 for these, which `loop` and `gate` would read as an answer.
 * `--help` and `--version` still exit 0. The parser has printed its message on stderr;
 * this adds the hint, and with `--json` the error object `withJson` gives on stdout.
 */
function parserErrorsExit2(command: Command): void {
  for (const sub of command.commands) parserErrorsExit2(sub);
  command.exitOverride((err: CommanderError) => {
    if (err.exitCode === 0) return; // help or version: commander exits 0 itself
    const path = commandPath(command);
    // Help shown as an error: a command that needs a subcommand got none.
    const noCommand = err.code === 'commander.help';
    const message = noCommand ? `error: no command given to ${path}` : err.message;
    const hint = agentNext(`run "${path} --help" for its usage`);
    process.stderr.write(`${noCommand ? `${message}\n` : ''}${hint}\n`);
    if (process.argv.slice(2).includes('--json')) process.stdout.write(`${withJson(usage(message.replace(/^error: /, ''), hint), true).stdout}\n`);
    process.exit(2);
  });
}

/** Steps as help names them: "a, b or c". */
const either = (steps: readonly string[]) => (steps.length === 1 ? steps[0] : `${steps.slice(0, -1).join(', ')} or ${steps.at(-1)}`);

export function buildProgram(): Command {
  const program = new Command();
  const pkg = packageJson();
  const build = readBuildIdentity();
  program.name('ivk').description(pkg.description);
  // `--version --json` gives the build as one object. Registered before commander's own
  // listener, which prints the version and exits; this one answers first when --json follows.
  program.on('option:version', () => {
    if (!process.argv.slice(2).includes('--json')) return;
    process.stdout.write(`${JSON.stringify(build, null, 2)}\n`);
    process.exit(0);
  });
  program.version(build.version, '-V, --version', 'output the version, with the commit of the build when it has one (--json: version, commit, modified)');
  // In a project of a version before the move every command but hook and guard stops with
  // the way to move, before it reads or writes anything: the hook keeps protecting the old
  // folder, and the guard judges the move.
  program.hook('preAction', async (_program, command) => {
    const top = command.parent === program || command.parent === null ? command : command.parent;
    if (['hook', 'guard'].includes(top.name())) return;
    const { earlierProjectError, usageFailure } = await code(() => import('./project.js'));
    const earlier = earlierProjectError(process.cwd());
    if (earlier !== null) command.action(() => finish(usageFailure(earlier)));
  });

  program
    .command('init')
    .description('Make the current folder an Intent Verification Kit project and write the agent instructions block into AGENTS.md')
    .option('--risk <class>', 'the default risk of a new project: low, standard or high', undefined)
    .option('--dry-run', 'list the files it would create or change, and write nothing')
    .option('--json', 'print the files as JSON')
    .action(async (options: { risk?: string; dryRun?: boolean; json?: boolean }) => {
      const { runInit } = await code(() => import('./commands/init.js'));
      // Named only once the CLI has a hook installer (the process-hooks change).
      const hasHooks = program.commands.some((c) => c.name() === 'hooks');
      finish(
        runInit({
          cwd: process.cwd(),
          risk: options.risk,
          dryRun: options.dryRun,
          json: options.json,
          hooksCommand: hasHooks ? 'ivk hooks install' : undefined,
        }),
      );
    });

  program
    .command('validate')
    .description('Check intent files against the elements their risk class requires')
    .argument('[path]', 'an intent file or folder; defaults to every intent in the project')
    .option('--risk <class>', 'validate at this risk class: low, standard or high')
    .option('--json', 'print results as JSON')
    .action(async (path: string | undefined, options: { risk?: string; json?: boolean }) => {
      const { runValidate } = await code(() => import('./commands/validate.js'));
      finish(
        runValidate({
          cwd: process.cwd(),
          path,
          risk: options.risk as Risk | undefined,
          json: options.json,
        }),
      );
    });

  program
    .command('new')
    .description('Start an intent-driven change: change.yaml and intent or delta templates; at a terminal, asks the intent one question at a time')
    .argument('<id>', 'the change ID')
    .option('--risk <class>', 'low, standard or high; defaults to default_risk on the default branch')
    .option('--implementer <who>', '"human" or "agent:<name>"', 'human')
    .option(
      '--capability <path>',
      'a capability the change touches; repeat for more',
      (value: string, previous: string[]) => [...previous, value],
      [] as string[],
    )
    .option(
      '--corrects <change>',
      'an archived change this change corrects; repeat for more',
      (value: string, previous: string[]) => [...previous, value],
      [] as string[],
    )
    .option('--max-rounds <n>', 'how many rounds the loop of the change gets; defaults to loop.max_rounds in config.yaml, or 3; the owner approves it in the change\'s change.yaml')
    .option('--no-guide', 'write the intent template without asking questions, even at a terminal')
    .action(
      async (
        id: string,
        options: { risk?: string; implementer: string; capability: string[]; corrects: string[]; maxRounds?: string; guide: boolean },
      ) => {
        const { runNew, runNewGuided } = await code(() => import('./commands/new.js'));
        const { interruptOnSigint, shouldGuide } = await code(() => import('./guide.js'));
        const opts = {
          cwd: process.cwd(),
          id,
          risk: options.risk,
          implementer: options.implementer,
          capabilities: options.capability,
          corrects: options.corrects,
          maxRounds: options.maxRounds,
        };
        if (!shouldGuide({ guide: options.guide, stdinTTY: process.stdin.isTTY, stdoutTTY: process.stdout.isTTY })) {
          finish(runNew(opts));
          return;
        }
        const terminal = await openTerminal();
        const undo = interruptOnSigint(terminal, process);
        try {
          finish(await runNewGuided({ ...opts, terminal }));
        } finally {
          undo();
        }
      },
    );

  program
    .command('gate')
    .description('Say whether a step of a change is open: exit 0 open, 1 closed')
    .argument('<change>', 'the change ID')
    .argument('<step>', `the step: ${either(FLOW2_STEPS)}`)
    .option('--json', 'print the result as JSON')
    .action(async (change: string, step: string, options: { json?: boolean }) => {
      const { runGate } = await code(() => import('./commands/gate.js'));
      finish(runGate({ cwd: process.cwd(), change, step, json: options.json }));
    });

  program
    .command('status')
    .description('Show where a change stands and its next step, or list every open change')
    .argument('[change]', 'the change ID; omit to list every open change')
    .option('--json', 'print the result as JSON')
    .action(async (change: string | undefined, options: { json?: boolean }) => {
      const { runStatus } = await code(() => import('./commands/status.js'));
      finish(runStatus({ cwd: process.cwd(), change, json: options.json }));
    });

  program
    .command('instructions')
    .description('Explain an artefact and print its template: intent, delta, spec, design, tasks, fidelity, loop or elicit')
    .argument('<artefact>', 'intent, delta, spec, design, tasks, fidelity, loop or elicit')
    .option('--json', 'print the instructions as JSON')
    .action(async (artefact: string, options: { json?: boolean }) => {
      const { runInstructions } = await code(() => import('./commands/instructions.js'));
      finish(runInstructions({ cwd: process.cwd(), artefact, json: options.json }));
    });

  program
    .command('show')
    .description('Outline a change (marking what it adds, modifies and removes) or a capability')
    .argument('<name>', 'a change ID or a capability path; a change wins over a capability')
    .option('--json', 'print the outline as JSON')
    .option('--prompt <step>', "with a change: print what approve, accept or verdict would show and offer the owner, and record nothing")
    .action(async (name: string, options: { json?: boolean; prompt?: string }) => {
      const { runShow } = await code(() => import('./commands/show.js'));
      finish(runShow({ cwd: process.cwd(), name, json: options.json, prompt: options.prompt }));
    });

  program
    .command('approve')
    .description(
      "Approve a change's intent, before any work is built (interactive terminal only); opens a pull request labelled owner-step",
    )
    .argument('[changes...]', 'the change ID; several are asked about one after the other, each in full; none with --all. After one change, the step: intent (it may be left out)')
    .option('--all', 'go through every intent-driven change whose intent waits for approval, one after the other')
    .option('--no-pr', 'record the approval and print the commands that publish it, instead of opening a pull request')
    .action(async (names: string[], options: { all?: boolean; pr: boolean }) => {
      const { runApprove, runApproveAll, runApproveSeveral } = await code(() => import('./commands/approve.js'));
      const cwd = process.cwd();
      const defaultName = await defaultNameIn(cwd);
      const publish = { noPr: !options.pr };
      if (options.all) {
        if (names.length > 0) {
          return finish(usage('approve --all takes no change: it asks about every change whose intent waits', ownerNext('ivk approve --all, with no change')));
        }
        const terminal = await openTerminal();
        return finish(await runApproveAll({ cwd, terminal, defaultName, publish }));
      }
      if (names.length === 0) return finish(usage('approve needs a change ID, or --all', ownerNext('ivk approve <change>, or ivk approve --all')));
      const terminal = await openTerminal();
      // `approve <change> intent`, exactly two words, keeps its meaning: the step.
      const step = names.length === 2 && names[1] === 'intent' ? 'intent' : undefined;
      if (step !== undefined || new Set(names).size === 1) {
        return finish(await runApprove({ cwd, change: names[0], step, terminal, defaultName, publish }));
      }
      finish(await runApproveSeveral({ cwd, changes: names, terminal, defaultName, publish }));
    });

  program
    .command('verify')
    .description("Run a change's checks, write fidelity.md and record the run in verify.yaml; without a change, run every canonical spec's checks")
    .argument('[change]', 'the change ID')
    .option('--json', 'print the result as JSON')
    .option('--results <path>', 'without a change: answer test selections from a JSON test report, or a folder of them, instead of running them')
    .option('--list', "with a change: print its checks and the items each serves, and run nothing")
    .option('--red', "with a change: record a red run before the code: each new item's checks must fail, each baseline's must pass")
    .option('--replay', "with a change, or with --since: run the present checks on the code at the commit of each item's red run; new ones must fail there, baselines pass")
    .option('--since <ref>', 'with --replay and no change: replay every change whose red runs the ref does not have, and record nothing; with --affected: compare with the ref (default: origin/HEAD)')
    .option('--affected', 'without a change: run only the canonical checks the changed files can affect, by the rules under verify.affected; records nothing and is never a full run')
    .action(async (change: string | undefined, options: { json?: boolean; results?: string; list?: boolean; red?: boolean; replay?: boolean; since?: string; affected?: boolean }) => {
      const { runVerify } = await code(() => import('./commands/verify.js'));
      const { json, results, list, red, replay, since, affected } = options;
      finish(runVerify({ cwd: process.cwd(), change, json, results, list, red, replay, since, affected, env: process.env }));
    });

  program
    .command('accept')
    .description('Accept the verified result of a high-risk change, before it is archived (interactive terminal only); opens a pull request labelled owner-step')
    .argument('<change>', 'the change ID')
    .option('--no-pr', 'record the answer and print the commands that publish it, instead of opening a pull request')
    .action(async (change: string, options: { pr: boolean }) => {
      const { runAccept } = await code(() => import('./commands/accept.js'));
      const cwd = process.cwd();
      const defaultName = await defaultNameIn(cwd);
      const terminal = await openTerminal();
      finish(await runAccept({ cwd, change, terminal, defaultName, publish: { noPr: !options.pr } }));
    });

  program
    .command('verdict')
    .description('Give your verdict on an archived result in use: met, partly or missed (interactive terminal only)')
    .argument('[change]', 'the archived change ID')
    .argument('[verdict]', 'met, partly or missed; left out, you pick it from a list')
    .option('--all', 'one sitting: ask about every archived change waiting for a verdict, one after the other, with skip')
    .option('--no-pr', 'record the verdict and print the commands that publish it, instead of opening a pull request')
    .action(async (change: string | undefined, verdict: string | undefined, options: { all?: boolean; pr: boolean }) => {
      const { runVerdict, runVerdictAll } = await code(() => import('./commands/verdict.js'));
      const publish = { noPr: !options.pr };
      if (options.all) {
        if (change !== undefined) {
          return finish(usage('verdict --all takes no change: it asks about every change waiting for a verdict', ownerNext('ivk verdict --all, with no change')));
        }
        const terminal = await openTerminal();
        return finish(await runVerdictAll({ cwd: process.cwd(), terminal, publish }));
      }
      if (change === undefined) return finish(usage('verdict needs an archived change ID, or --all', ownerNext('ivk verdict <change>, or ivk verdict --all')));
      const terminal = await openTerminal();
      finish(await runVerdict({ cwd: process.cwd(), change, verdict, terminal, publish }));
    });

  program
    .command('loop')
    .description('Say whether the agent working on a change may stop: exit 0 stop, exit 1 continue')
    .argument('<change>', 'the change ID')
    .option('--json', 'print the answer as JSON')
    .action(async (change: string, options: { json?: boolean }) => {
      const { runLoop } = await code(() => import('./commands/loop.js'));
      finish(runLoop({ cwd: process.cwd(), change, json: options.json }));
    });

  program
    .command('block')
    .description('Record that the agent cannot go on without the owner, or lift that block')
    .argument('<change>', 'the change ID')
    .option('--reason <text>', 'why the agent cannot go on')
    .option('--item <name>', 'the outcome, constraint, criterion or scenario the block is about')
    .option('--lift', 'end the standing block without a new approval')
    .action(async (change: string, options: { reason?: string; item?: string; lift?: boolean }) => {
      const { runBlock } = await code(() => import('./commands/block.js'));
      finish(runBlock({ cwd: process.cwd(), change, reason: options.reason, item: options.item, lift: options.lift }));
    });

  program
    .command('ledger')
    .description('List archived changes with their counts, verdicts and corrections, the totals and the figures per risk class')
    .option('--json', 'print as JSON')
    .option('--check', 'check the chain of lines and the canonical files against the ledger; exit 1 on any finding')
    .action(async (options: { json?: boolean; check?: boolean }) => {
      const { runLedger } = await code(() => import('./commands/ledger.js'));
      finish(runLedger({ cwd: process.cwd(), json: options.json, check: options.check }));
    });

  program
    .command('decisions')
    .description('List the current decisions of the project, of a context or of a change, as archive published them; reads only')
    .option('--context <context>', "the decisions that apply in a context: its own and the project's")
    .option('--change <change>', 'what an open change adds, supersedes and removes, and the current decisions where it applies')
    .option('--all', 'also superseded and removed decisions, each with its successor or the change that removed it')
    .option('--json', 'print as JSON')
    .action(async (options: { context?: string; change?: string; all?: boolean; json?: boolean }) => {
      const { runDecisions } = await code(() => import('./commands/decisions.js'));
      finish(runDecisions({ cwd: process.cwd(), ...options }));
    });

  program
    .command('archive')
    .description(
      `Publish a change once its checks pass and, where "ivk ${FLOW2_STEPS[1]}" is asked, the owner accepted it. Writes the canonical intents and specs, the archived change and one ledger event`,
    )
    .argument('<change>', 'the change ID')
    .option('--json', 'print the result as JSON')
    .option('--fresh', 'run the checks again, even when the latest verify run passed on the files as they are')
    .option('--undo', 'take back an archive that is not on the default branch: the change is open again')
    .option('--queue', 'check everything archive checks and write only the queue record: the archive job archives the change after the merge')
    .option('--results <path>', 'answer the test selections from test reports (a JSON report, or a folder of them)')
    .option('--no-run', 'with --results: run no command; a check the reports do not answer is a refusal')
    .action(async (change: string, options: { json?: boolean; fresh?: boolean; undo?: boolean; queue?: boolean; results?: string; run?: boolean }) => {
      const { runArchive } = await code(() => import('./commands/archive.js'));
      finish(
        runArchive({
          cwd: process.cwd(),
          change,
          json: options.json,
          fresh: options.fresh,
          undo: options.undo,
          queue: options.queue,
          results: options.results,
          noRun: options.run === false,
        }),
      );
    });

  program
    .command('guard')
    .description('Compare this branch with a base and report every way it breaks a process rule: exit 0 ok, 1 findings')
    .argument('<base>', 'the ref to compare with, such as origin/main; the merge base with HEAD is used')
    .option('--head <dir>', 'the project to check, read and never run (default: the current folder)')
    .action(async (base: string, options: { head?: string }) => {
      const { runGuard } = await code(() => import('./commands/guard.js'));
      finish(runGuard({ cwd: process.cwd(), base, head: options.head }));
    });

  program
    .command('hook')
    .description("Answer a harness's hook from its input on stdin (run by the harness, as \"ivk hooks install\" wired it)")
    .argument('<harness>', 'the harness, as the installed hook names it')
    .argument('<event>', 'the hook event, as the installed hook names it')
    .action(async (harness: string, event: string) => {
      const { runHook, readHookInput } = await code(() => import('./commands/hook.js'));
      finish(runHook({ cwd: process.cwd(), harness, event, input: readHookInput() }));
    });

  const hooks = program.command('hooks').description("Install Intent Verification Kit's hooks into this project, or show their state");
  hooks
    .command('install')
    .description('Write the harness hooks and the CI guard workflow, merged into what is there; with --pre-push also a git pre-push hook')
    .option('--command <prefix>', 'how the hooks run the CLI (default: "npx --no-install ivk", or the prefix already installed)')
    .option('--ci-command <prefix>', 'how the CI guard workflow runs the CLI (default: --command)')
    .option('--pre-push', 'also write a git pre-push hook that runs the guard')
    .option('--base <ref>', 'the ref the pre-push hook compares with (default: origin/<default branch>)')
    .option('--dry-run', 'show what would be written and write nothing')
    .action(async (options: { command?: string; ciCommand?: string; prePush?: boolean; base?: string; dryRun?: boolean }) => {
      const { runHooksInstall } = await code(() => import('./commands/hooks.js'));
      finish(runHooksInstall({ cwd: process.cwd(), ...options }));
    });
  hooks
    .command('status')
    .description('Show each hook as current, out of date, missing or disabled: exit 1 when one the project needs is not current')
    .option('--json', 'print the result as JSON')
    .action(async (options: { json?: boolean }) => {
      const { runHooksStatus } = await code(() => import('./commands/hooks.js'));
      finish(runHooksStatus({ cwd: process.cwd(), json: options.json }));
    });

  const skills = program.command('skills').description('Install the skill that leads an agent to the spec instructions, or show its state');
  skills
    .command('install')
    .description('Write the skill file for every harness that has a place for skills')
    .option('--dry-run', 'show what would be written and write nothing')
    .action(async (options: { dryRun?: boolean }) => {
      const { runSkillsInstall } = await code(() => import('./commands/skills.js'));
      finish(runSkillsInstall({ cwd: process.cwd(), dryRun: options.dryRun }));
    });
  skills
    .command('status')
    .description("Show each skill file as current, out of date, missing or not Intent Verification Kit's: exit 1 when one is not current")
    .action(async () => {
      const { runSkillsStatus } = await code(() => import('./commands/skills.js'));
      finish(runSkillsStatus({ cwd: process.cwd() }));
    });

  program
    .command('override')
    .description("Write the owner's own edit of an approved file a hook refuses (interactive terminal only); opens a pull request labelled owner-step")
    .argument('<change>', 'the change ID')
    .argument('<file>', 'the approved file, relative to the change folder, such as intents/<capability>/intent.md')
    .requiredOption('--from <path>', 'a file holding the new text')
    .option('--no-pr', 'write the file and print the commands that publish it, instead of opening a pull request')
    .action(async (change: string, file: string, options: { from: string; pr: boolean }) => {
      const { runOverride } = await code(() => import('./commands/override.js'));
      const terminal = await openTerminal();
      finish(await runOverride({ cwd: process.cwd(), change, file, from: options.from, terminal, publish: { noPr: !options.pr } }));
    });

  parserErrorsExit2(program);
  return program;
}
