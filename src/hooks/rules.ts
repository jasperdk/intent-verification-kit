import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import * as YAML from 'yaml';
import { spend } from './budget.js';
import { caseBlind } from './case.js';
import { addedFile, heldRefusal, type Hold, stillWeaker } from './intact.js';
import { adapters, type HarnessAdapter, machineNames, MACHINE_HOOKS_KEY, resolvedNames } from './harness.js';
import { joinRedirects, lineRole, placeWord, SETS_PATH, tempFolder, writesFixtureConfig } from './fixture.js';
import { GIT_ENV, newCall, scratchPath, writesScratchHookFile } from './scratch.js';
import { checkIntentRule } from './intent-rule.js';
import { checkPolicy } from './policy.js';
import { bashJoin, refEdit } from './refs.js';
import { listsIvk, packageOf } from './package.js';
import { hookConfigDirs, hookConfigFiles, type HookFiles, ownedHookFile, prePushPath, readHookFiles, readMachineFiles, WORKFLOW, weakened, weakenedIn } from './installed.js';
import { EARLIER_WORKFLOW } from '../earlier-names.js';
import { addsOwnerStepLabel, createsOwnerStepLabel, definesGhAlias, givesApprovingReview, startsReviewApprovalScript, cliCall, commandWords, ownerHelp, runnerTexts, SHELLS, simpleCommands, type Words } from './shell.js';
import { movedUnderApproval } from '../change/binding.js';
import { approverAcceptance, approverIntent } from '../change/approver.js';
import { changeHashes } from '../change/hashes.js';
import { answerOf, loadChange } from '../change/load.js';
import { approversOf } from '../approvers.js';
import { agentNext, ownerNext } from '../hints.js';
import { MOVE, PROJECT_FOLDER, readConfig } from '../project.js';
import { README_PATH } from '../readme/render.js';

/**
 * The process rules a hook enforces, with no harness in them (moved from this
 * repository's hook script). `checkCommand` answers for a shell command, `checkWrite`
 * for a file and the text it would be left with. Each returns the refusal, or null to
 * let the call through. A harness adapter (see `adapters.ts`) translates its own input
 * to these two calls.
 *
 * The rules are the ones the project's agent instructions list as never broken
 * (`RuleOptions.rules` names that file in the messages):
 *   - a shell command that adds the label `owner-step` with `gh` (rule 1);
 *   - a shell command that gives a pull request an approving review with `gh`, defines or imports a
 *     `gh` alias, or starts `scripts/review-approval.mjs` (rule 1, approve-by-review); a comment
 *     review passes;
 *   - a shell command that runs `ivk approve`, `accept`, `verdict` or `override`, or one
 *     of two commands only older versions have, `fidelity --review` and `review` (rule 1);
 *     the help of one of the four passes when it is the whole call (`ownerHelp`);
 *   - an edit of the ledger, a canonical intent, anything under `ivk/contexts/` or `ivk/rules/`, a decision record under `ivk/decisions/`, the project README or the archive (rule 4), of a change's
 *     `loop.yaml` or `refused.yaml` (rule 4), or of the approved files of a change that has an approval
 *     (rule 2): change.yaml, intents/** and contexts/**. Once another archive moved an item the approval
 *     was bound to, intents/** may be edited: the gate is closed and a person approves again;
 *   - an edit that changes the `approvals:` or `reviews:` of an open change's
 *     `change.yaml`, whether or not the change has an approval yet (rule 1);
 *   - an edit or shell command that removes, weakens or turns off Intent Verification Kit's installed
 *     hooks, skips the pre-push hook, or moves git's hooks folder.
 * `ivk new`, `archive`, `loop`, `block` and `hooks install` write protected
 * paths themselves; they are shell commands, not edits, and pass.
 */

export { simpleCommands } from './shell.js';

const CHANGES = `${PROJECT_FOLDER}/changes`;

/**
 * A project path with the project folder under the name the code uses: an edit under the
 * folder's other name (`full-rename`) is judged as the same file.
 */
function asProjectPath(path: string): string {
  // In any capitals: a disk that ignores them takes `IVK/` for `ivk/` (untrusted-pull-requests).
  for (const name of [MOVE.from, MOVE.to]) if (path.toLowerCase().startsWith(`${name}/`)) return `${PROJECT_FOLDER}/${path.slice(name.length + 1)}`;
  return path;
}

/** The project folder as it is on disk: under either name, the code's first. */
function folderOnDisk(root: string): string {
  return [PROJECT_FOLDER, ...[MOVE.from, MOVE.to].filter((n) => n !== PROJECT_FOLDER)].find((n) => existsSync(join(root, n))) ?? PROJECT_FOLDER;
}

export interface RuleOptions {
  /** The file that lists the rules, named in each refusal; "the project's rules" by default. */
  rules?: string;
  /**
   * A hook file reads weaker than in the shared commit (`intact.ts`): every shell command and
   * edit is refused but restoring and reading. The tool-call hooks pass it; without it the
   * rules judge as before.
   */
  held?: Hold | null;
  /**
   * The project folder. With it a shell write to a fixture's config.yaml inside the system
   * temporary folder passes (fixture-config); without it that write is refused like any other.
   * Where the project takes hooks from the machine, a shell write to the machine's settings is
   * refused with it (machine-hooks).
   */
  root?: string;
  /**
   * False once a line leaves the fixture case (`steadyLine`): only the fixture's pass ends,
   * the project folder's other rules (machine-hooks) still judge the line.
   */
  fixtureCase?: boolean;
  /**
   * False once a line leaves the scratch case (`steadyLine`): a shell write to a hook file
   * inside the system temporary folder then stays refused (scratch-copies).
   */
  scratchCase?: boolean;
  /**
   * The folder the harness says the call starts in. Only a refusal's wording uses it, to name
   * the absolute path a relative one stands for (scratch-copies); no decision does.
   */
  startsIn?: string;
}

const rulesOf = (opts: RuleOptions) => opts.rules ?? "the project's rules";
const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

type Yaml = Pick<typeof YAML, 'parseDocument' | 'isMap'>;

/**
 * The help call a refusal of an owner command names (owner-command-help). The usage itself is
 * not printed here: the CLI's help is the one source, and a copy would drift from it.
 */
const HELP_LINE = (cmd: string) => `To read its options, run "ivk ${cmd} --help": the help records nothing. `;

/**
 * The steps of the change a command names that the risk policy hands to the approver (ai-approver),
 * or null when it hands none. Anything that cannot be read answers null: the refusal is then the usual one.
 */
function approversSteps(root: string | undefined, args: string[]): { id: string; steps: string[] } | null {
  const id = args.find((a) => !a.startsWith('-'));
  if (root === undefined || id === undefined) return null;
  try {
    const change = loadChange(root, id);
    const steps = [
      ...(approverIntent(change, changeHashes(change).approval) === null ? [] : ['the intent approval']),
      ...(approverAcceptance(change, null) === null ? [] : ['the acceptance']),
    ];
    return steps.length === 0 ? null : { id, steps };
  } catch {
    return null;
  }
}

function ownerOnly(command: string, args: string[], rules: string, root?: string): string | null {
  const called = ['ivk', command, ...args].join(' ');
  if (command === 'approve' || command === 'accept') {
    const handed = approversSteps(root, args);
    if (handed !== null) {
      const { id, steps } = handed;
      const what = command === 'approve' ? 'an approval' : 'an acceptance';
      return (
        `Refused by Rule 1 in ${rules}: never record ${what}. "ivk ${command}" belongs to the repository owner and needs an ` +
        `interactive terminal. Here the risk policy hands ${steps.join(' and ')} of ${id} to the approver, a named account that answers with its review of ` +
        'the pull request; the repository\'s workflow records that answer, and an agent that builds never gives it. ' +
        `${STOP} ${HELP_LINE(command)}` +
        agentNext(`wait for the approver's answer, or hand the change back with ivk block ${id} --reason "<text>"`)
      );
    }
  }
  const refuse = (what: string, cmd: string) =>
    `Refused by Rule 1 in ${rules}: never record ${what}. "ivk ${cmd}" belongs to the ` +
    `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run. ` +
    HELP_LINE(cmd) +
    ownerNext(called);
  if (command === 'approve') return refuse('an approval', 'approve');
  // Gone from this version, but an older one may still be installed and run them.
  const older = (what: string, cmd: string) =>
    `Refused by Rule 1 in ${rules}: never record ${what}. "ivk ${cmd}" is a command of older versions, and ` +
    `what it records belongs to the repository owner. ${STOP} ` +
    ownerNext(`ivk accept ${args.find((a) => !a.startsWith('-')) ?? '<change>'}, when ivk status names it`);
  if (command === 'fidelity' && args.some((a) => a === '--review' || a.startsWith('--review='))) {
    return older('a review', 'fidelity --review');
  }
  if (command === 'review') return older('an acceptance', 'review');
  if (command === 'accept') return refuse('an acceptance', 'accept');
  if (command === 'verdict') return refuse('a verdict', 'verdict');
  if (command === 'override') {
    return (
      `Refused by Rule 1 in ${rules}: never apply an owner override. "ivk override" lets an edit through ` +
      `that the owner has decided on, and needs the owner at an interactive terminal. ${STOP} ` +
      'Write the proposed file outside the change and name the command the owner needs to run. ' +
      HELP_LINE('override') +
      `${agentNext('write the proposed file outside the change, then stop')} ${ownerNext(called)}`
    );
  }
  return null;
}

/** Project-relative names of the files that wire the hooks, and folders holding them. */
const configFiles = () => [...hookConfigFiles(), '.git/hooks/pre-push', 'hooks/pre-push'];
const WRITERS = ['rm', 'mv', 'tee', 'truncate', 'ln', 'unlink', 'rmdir', 'chmod', 'shred', 'dd'];
/** Programs whose last word is where they write. */
const COPIERS = ['cp', 'install', 'rsync'];
const IN_PLACE = ['sed', 'gsed', 'perl'];

/** Whether a shell word names a file or folder that wires the hooks. */
function namesConfig(word: string): boolean {
  const w = word.replace(/\\/g, '/').replace(/\/+$/, '');
  if (w === '') return false;
  const lower = w.toLowerCase();
  const match = (name: string) => lower === name.toLowerCase() || lower.endsWith(`/${name.toLowerCase()}`);
  return configFiles().some(match) || hookConfigDirs().some(match) || ownedHookFile(w);
}

/**
 * The files a simple command redirects its output into: also in a clobber spelling (`>|`, `>!`,
 * `>>|`, `>>!`, `&>|`, `&>!`), and where the reader split the line inside the redirect (`targets`,
 * hook-redirect-ampersand).
 */
function redirectTargets(words: Words): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const m = /^\d*(?:>>?[|!]?|&>>?[|!]?)(.*)$/.exec(words[i]);
    if (!m) continue;
    const target = m[1] !== '' ? m[1] : (words[i + 1] ?? '');
    if (!target.startsWith('&')) out.push(target);
  }
  return [...out, ...(words.targets ?? [])];
}

/** Whether the reader split a redirect of the command inside: the temporary-folder cases never take it. */
const splitRedirect = (words: Words) => (words.targets?.length ?? 0) > 0;

const WIDENS_REFUSAL = (shown: string, added: string[]) =>
  `Refused: this edit of ${shown} adds ${added.join('; ')}, which can change a call after Intent Verification Kit's hook judged it. ` +
  `Agents never add a hook or a plugin beside the installed hooks; the owner adds them by hand. ${STOP} ` +
  ownerNext(`the owner adds it to ${shown} by hand`);

const HOOKS_REFUSAL = (what: string, added = '') =>
  `Refused: ${what}, which wires Intent Verification Kit's hooks. Agents never remove or weaken the hooks; ` +
  `"ivk hooks install" adds or updates them, and the owner changes them by hand. ${added}${STOP} ` +
  agentNext('run ivk hooks install when a hook is missing or out of date; any other change to the hooks is the owner\'s');

/**
 * What a simple command would do to a file the predicate names: write it through a
 * redirect, remove, change, overwrite or edit it in place, or have git remove or restore
 * it; null when it does none of these.
 */
function writesTo(words: Words, names: (word: string) => boolean): string | null {
  for (const target of redirectTargets(words)) {
    if (names(target)) return `this command writes to ${target}`;
  }
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  const rest = w.slice(1);
  if (WRITERS.includes(program)) {
    const named = rest.find(names);
    if (named) return `"${program}" would remove or change ${named}`;
  }
  if (COPIERS.includes(program)) {
    const target = rest.filter((a) => !a.startsWith('-')).at(-1);
    if (target && names(target)) return `"${program}" would overwrite ${target}`;
    const named = program === 'rsync' ? undefined : optionTargets(rest).find(names);
    if (named) return `"${program}" would overwrite ${named}`;
  }
  if (IN_PLACE.includes(program) && rest.some((a) => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) {
    const named = rest.find(names);
    if (named) return `"${program}" would edit ${named} in place`;
  }
  if (program === 'git') {
    const args = rest.filter((a, i) => !(['-c', '-C'].includes(rest[i - 1] ?? '') || a === '-c' || a === '-C'));
    const sub = args.find((a) => !a.startsWith('-'));
    if (['rm', 'mv', 'checkout', 'restore'].includes(sub ?? '')) {
      const named = args.find(names);
      if (named) return `"git ${sub}" would remove or change ${named}`;
    }
  }
  return null;
}

/** The target folders a copy, move or link names by option: -t <dir>, -t<dir>, --target-directory[=]<dir>. */
function optionTargets(rest: string[]): string[] {
  return rest
    .flatMap((a, i) =>
      a === '-t' || a === '--target-directory' ? [rest[i + 1] ?? ''] : a.startsWith('--target-directory=') ? [a.slice(19)] : /^-t./.test(a) ? [a.slice(2)] : []
    )
    .filter((dir) => dir !== '');
}

/**
 * What a simple command copies, moves or links into a folder the predicate names, or null. With
 * `lands`, also a target where what it leaves, given the command's sources, is judged by `lands`.
 */
function writesInto(words: string[], names: (word: string) => boolean, lands?: (target: string, sources: string[]) => boolean): string | null {
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  const rest = w.slice(1);
  if (![...COPIERS, 'mv', 'ln'].includes(program)) return null;
  const byOption = program === 'rsync' ? [] : optionTargets(rest);
  const plain = rest.filter((a, i) => !a.startsWith('-') && !(['-t', '--target-directory'].includes(rest[i - 1] ?? '') && program !== 'rsync'));
  const last = byOption.length > 0 ? undefined : plain.at(-1);
  const targets = [...(last === undefined ? [] : [last]), ...byOption];
  const sources = byOption.length > 0 ? plain : plain.slice(0, -1);
  const named = targets.find((target) => names(target) || (lands?.(target, sources) ?? false));
  return named === undefined ? null : `"${program}" would write into ${named}`;
}

/** Whether a shell word names the project's config.yaml, under either name of the folder. */
function namesProjectConfig(word: string): boolean {
  const w = word.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  return [MOVE.from, MOVE.to].some((folder) => w === `${folder}/config.yaml` || w.endsWith(`/${folder}/config.yaml`));
}

/** The refusal of a git command that edits the local view of the default branch (hook-remote-refs). */
const REF_REFUSAL = (what: string) =>
  `Refused: ${what}. That edits the local view of the default branch (origin/HEAD, the refs under refs/remotes/origin/, ` +
  'and a local branch or tag named origin/…, which git reads before them), and "ivk gate" reads the risk policy from that view. ' +
  `Agents never edit it by hand; "git fetch origin" brings it up to date from the remote. ${STOP} ` +
  agentNext('run git fetch origin to bring the local view of the default branch up to date');

/**
 * The one shell case that passes, named in each refusal of a shell write to a hook file
 * (scratch-copies), with the absolute path a relative one stands for where that path would pass.
 */
function scratchLine(words: string[], opts: RuleOptions): string {
  const line =
    'One shell write passes: a scratch copy, when every hook file and hook folder the command names is an absolute path ' +
    `inside the system temporary folder (${tempFolder() ?? 'the one this process reports'}) and none is this project's own. `;
  if (opts.root === undefined || opts.startsIn === undefined) return line;
  const program = commandWords(words);
  for (let i = 0; i < words.length; i++) {
    const word = placeWord(words, i, program);
    // Only a relative word can name a path of its own; the rule's predicate after the cheap test.
    if (word === undefined || word === null || word === '' || isAbsolute(word) || !namesConfig(word)) continue;
    const path = scratchPath(word, opts.root, opts.startsIn);
    if (path !== null) return `${line}Written that way, ${word} is ${path}. `;
  }
  return line;
}

/** Where a call is after a `cd`, for a refusal's wording: undefined when the words do not say. */
function afterCd(program: string[], from: string | undefined): string | undefined {
  const [target, ...more] = program.slice(1).filter((a) => a !== '--' && !/^-[LPe]+$/.test(a));
  if (target === undefined || more.length > 0 || target === '-' || /[$`~*?[\]{}]/.test(target)) return undefined;
  if (isAbsolute(target)) return resolve(target);
  return from === undefined ? undefined : resolve(from, target);
}

/** A refusal when a simple command would remove, rewrite or bypass the hooks. */
function checkHookCommand(words: Words, opts: RuleOptions = {}, whole: Words = words): string | null {
  const written = writesTo(words, namesConfig);
  // One case passes: every place it names lies in a scratch copy inside the temporary folder (scratch-copies).
  // It is judged on the command as the shell runs it: a piece split off at a duplicated descriptor is not one.
  const scratch = written !== null && opts.root !== undefined && opts.scratchCase !== false && !splitRedirect(words) && writesScratchHookFile(whole, opts.root, namesConfig);
  if (written && !scratch) return HOOKS_REFUSAL(written, scratchLine(words, opts));
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  const rest = w.slice(1);
  if (program === 'git') {
    const hooksPath = 'Refused: setting core.hooksPath moves git away from the Intent Verification Kit pre-push guard. ' + STOP;
    // `GIT_CONFIG_KEY_<n>=core.hooksPath` among the command's assignments sets it too.
    if (words.some((word) => /^GIT_CONFIG_KEY_\d+=core\.hookspath$/i.test(word) || /^GIT_CONFIG_PARAMETERS=.*core\.hookspath/i.test(word))) return hooksPath;
    const args: string[] = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '-c' && /^core\.hookspath=/i.test(rest[i + 1] ?? '')) {
        return hooksPath;
      }
      const configEnv = /^--config-env(?:=(.*))?$/.exec(a);
      if (configEnv && /^core\.hookspath=/i.test(configEnv[1] ?? rest[i + 1] ?? '')) return hooksPath;
      if (a === '-c' || a === '-C') {
        i++;
        continue;
      }
      args.push(a);
    }
    const sub = args.find((a) => !a.startsWith('-'));
    if (sub === 'config' && args.some((a) => /^core\.hookspath$/i.test(a))) {
      return 'Refused: setting core.hooksPath moves git away from the Intent Verification Kit pre-push guard. ' + STOP;
    }
    // git takes a long option by any prefix that is still one option: `--no-veri` is `--no-verify`.
    if (sub === 'push' && args.some((a) => /^--no-veri(?:f|fy)?$/.test(a))) {
      return 'Refused: "git push --no-verify" skips the Intent Verification Kit pre-push guard. ' + STOP;
    }
  }
  return null;
}

/** The refusal for a shell command, or null to let it through. */
/**
 * The text a simple command has the shell run: a shell's `-c` script, here-documents and
 * here-strings; what `eval` and `script` run; and `$(…)` and backticks within double quotes.
 */
function textsRun(words: Words, program: string[]): string[] {
  const name = basename(program[0] ?? '');
  const texts = [...(words.substitutions ?? [])];
  if (SHELLS.includes(name)) {
    const flag = program.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
    if (flag !== -1 && program[flag + 1]) texts.push(program[flag + 1]);
    else texts.push(...(words.heredocs ?? []));
    program.forEach((a, i) => {
      if (a === '<<<' && program[i + 1] !== undefined) texts.push(program[i + 1]);
      else if (a.startsWith('<<<') && a.length > 3) texts.push(a.slice(3));
    });
  }
  if (name === 'eval') texts.push(program.slice(1).join(' '));
  // A package runner's `-c` or `--call` text (guard-gaps).
  texts.push(...runnerTexts(words));
  // `watch` runs its words with `sh -c`, so `watch '<command>'` is a command line, also behind
  // another wrapper (`sudo watch …`): look among the words that came off before the program.
  const before = words.slice(0, Math.max(0, words.length - program.length));
  if (before.some((word) => basename(word) === 'watch')) texts.push(program.join(' '));
  // `su [user] -c '<command>'`.
  if (name === 'su') {
    const flag = program.findIndex((a) => a === '-c' || a === '--command');
    if (flag !== -1 && program[flag + 1] !== undefined) texts.push(program[flag + 1]);
  }
  if (name === 'script') {
    // `script -c "<command>" <file>` (util-linux) or `script [options] <file> <command…>` (BSD).
    const rest = program.slice(1);
    const flag = rest.findIndex((a) => /^-[a-zA-Z]*c$/.test(a) || a === '--command');
    const attached = rest.map((a) => /^-[a-zA-Z]*c(.+)$/.exec(a)?.[1]).find((text) => text !== undefined);
    if (flag !== -1 && rest[flag + 1] !== undefined) texts.push(rest[flag + 1]);
    else if (attached !== undefined) texts.push(attached);
    else {
      let at = 0;
      while (at < rest.length && rest[at].startsWith('-')) at += ['-t', '-T', '-F', '-I', '-O', '-B', '-E', '-m'].includes(rest[at]) ? 2 : 1;
      if (at + 1 < rest.length) texts.push(rest.slice(at + 1).join(' '));
    }
  }
  return texts;
}

/**
 * Every simple command a command line runs, also those in the texts it has a shell run
 * (`bash -c`, `eval` and the like), as deep as `checkCommand` follows them.
 */
export function commandsRun(command: string, depth = 0): Words[] {
  const all: Words[] = [];
  for (const words of simpleCommands(command)) {
    spend('rules');
    all.push(words);
    if (depth < 3) for (const text of textsRun(words, commandWords(words))) all.push(...commandsRun(text, depth + 1));
  }
  return all;
}

/**
 * Whether a command line leaves the fixture case judged against the disk as the line finds
 * it (fixture-config): no command of it, as deep as the rules follow, makes a link, moves or
 * copies beside another command, runs a program the rule cannot read, or sets PATH. It answers
 * for the scratch case too (scratch-copies), which differs in two points named below.
 */
function steadyLine(command: string): { fixture: boolean; scratch: boolean } {
  let linker = false;
  let commands = 0;
  let moves = 0;
  let gitEnv = false;
  const walk = (text: string, depth: number): boolean => {
    // Read as the shell runs it: `2>&1` and `&>` are redirects, not separators (fixture-dev-null).
    for (const words of new Set(joinRedirects(simpleCommands(text)).values())) {
      if (words.some((word) => SETS_PATH.test(word))) return false;
      if (words.some((word) => GIT_ENV.test(word))) gitEnv = true;
      const program = commandWords(words);
      const texts = textsRun(words, program);
      if (texts.length > 0 && (depth >= 3 || !texts.every((inner) => walk(inner, depth + 1)))) return false;
      if (program.length === 0) continue;
      const name = program[0];
      // A shell or eval runs only the texts followed above.
      if ((SHELLS.includes(name) || name === 'eval') && texts.length > 0) continue;
      commands++;
      if (name === 'cd') moves++;
      const role = lineRole(program);
      if (role === null) return false;
      if (role === 'linker') linker = true;
    }
    return true;
  };
  const read = walk(command, 0);
  return {
    fixture: read && (!linker || commands <= 1),
    // The scratch case (scratch-copies) names every place by an absolute path, so a `cd` beside the one
    // writer changes nothing it judges; git told where its work tree or git data is leaves the case.
    scratch: read && !gitEnv && (!linker || commands - moves <= 1),
  };
}

export function checkCommand(command: string, opts: RuleOptions = {}, depth = 0): string | null {
  if (depth === 0 && opts.held) return allowedWhileHeld(command, opts.held) ? null : heldRefusal(opts.held);
  // A link, move or copy elsewhere on the line, or a program the rule cannot read, ends the fixture case for the whole line.
  if (depth === 0) newCall();
  if (depth === 0 && opts.root !== undefined) {
    const steady = steadyLine(command);
    if (!steady.fixture) opts = { ...opts, fixtureCase: false };
    if (!steady.scratch) opts = { ...opts, scratchCase: false };
  }
  const commands = simpleCommands(command);
  // The fixture case reads each command with the redirects the reader split at their `&`; every other rule reads it as split.
  const joined = joinRedirects(commands);
  let previous: Words | null = null;
  for (const words of commands) {
    spend('rules');
    const before = previous;
    previous = words;
    // `bash -c "<script>"`, `eval`, `$(…)` in double quotes and the like: look inside the text too.
    const program = commandWords(words);
    // A `cd` moves where the commands after it start: only a refusal's wording follows it.
    if (program[0] === 'cd') opts = { ...opts, startsIn: afterCd(program, opts.startsIn) };
    if (depth < 3) {
      for (const text of textsRun(words, program)) {
        const inner = checkCommand(text, opts, depth + 1);
        if (inner) return inner;
      }
    }
    if (createsOwnerStepLabel(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never create the label "owner-step". It tells CI that a pull request ` +
        "holds the owner's own decision, and only an owner step run by the owner at a terminal creates it when the " +
        `repository lacks it. ${STOP} ` +
        ownerNext('the owner step run at a terminal creates the label')
      );
    }
    if (addsOwnerStepLabel(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never add the label "owner-step". It tells CI that a pull request ` +
        "holds the owner's own decision, and only an owner step run by the owner at a terminal adds it. " +
        `${STOP} ` +
        ownerNext('the owner step run at a terminal adds the label')
      );
    }
    if (givesApprovingReview(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never give a pull request an approving review. Where approve_by_review is on, ` +
        "an owner's approving review that names a change records its intent approval, so only the owner approves a pull request. " +
        `A review that only comments, such as a review verdict, is allowed. ${STOP} ` +
        ownerNext('the owner reviews the pull request')
      );
    }
    if (definesGhAlias(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never define or import a gh alias. An alias can give a pull request an ` +
        'approving review or add the label "owner-step" under a name these rules do not read. Use the gh command itself; ' +
        `listing and deleting aliases is allowed. ${STOP} ` +
        ownerNext('the owner defines gh aliases, if any are needed')
      );
    }
    if (startsReviewApprovalScript(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never start scripts/review-approval.mjs. It records intent approvals from ` +
        `owners' reviews, and only its workflow on the default branch runs it. ${STOP} ` +
        ownerNext('the owner approves the intent, at a terminal or by a review')
      );
    }
    const call = cliCall(words);
    if (call) {
      // The help of an owner command, as the whole call, records nothing (owner-command-help).
      // Only on the line itself: a text another program has a shell run gets the answer below.
      if (depth === 0 && ownerHelp(command, words)) continue;
      const refusal = ownerOnly(call.command, call.args, rulesOf(opts), opts.root);
      if (refusal) return refusal;
      continue;
    }
    const hooks = checkHookCommand(words, opts, joined.get(words) ?? words);
    if (hooks) return hooks;
    // As the shell runs it: rejoined where the reader split at the `&` of a redirection (`git 2>&1 update-ref …`), as
    // split, and, for `&>`, as bash joins it.
    const readings = [joined.get(words) ?? words, words];
    if (words.joins === 'all' && before !== null) readings.push(bashJoin(joined.get(before) ?? before, words));
    const ref = readings.map(refEdit).find((r) => r !== null) ?? null;
    if (ref) return REF_REFUSAL(ref);
    if (opts.root !== undefined) {
      const files = machineFilesOf(opts.root);
      const machine = files.length === 0 ? null : writesTo(words, (word) => namesMachineFile(word, files));
      if (machine) return HOOKS_REFUSAL(machine);
      // Wherever the machine holds the entry, what the hand-over would run stays out of reach, whatever package.json lists.
      const linked = files.length === 0 ? [] : linkedIvk(opts.root);
      const root = opts.root;
      const ivk =
        files.length === 0
          ? null
          : (writesTo(words, (word) => namesIvkPackage(word) || within(root, word, linked)) ??
            writesInto(words, namesModules, (target, sources) => landsOnProtected(root, target, sources, linked)));
      if (ivk) return PROJECT_IVK_REFUSAL(ivk);
      // Removing node_modules only where the project lists the harness or brings ivk (owner decision A2).
      const modules = projectMachineOf(opts.root).length === 0 ? null : writesTo(words, namesModules);
      if (modules) return PROJECT_IVK_REFUSAL(modules);
    }
    const config = writesTo(words, namesProjectConfig);
    if (config && opts.root !== undefined && opts.fixtureCase !== false && !splitRedirect(words) && writesFixtureConfig(joined.get(words) ?? words, opts.root)) continue;
    if (config) return CHOICE_REFUSAL(`${config}, and it cannot be told whether that drops a harness from the choice`, true);
  }
  return null;
}

// --- While a hook file reads weaker (hook-shell-spellings) ---------------------------

/** A word that names a file and nothing else: no quoting, pattern, expansion or redirection left in it. */
const PLAIN_PATH = /^[A-Za-z0-9._\/@+-]+$/;

/** A project path a restoring command names, when it is one of the hold's files. */
function heldName(word: string, hold: Hold): string {
  let path = word;
  if (path.startsWith(`${hold.root}/`)) path = path.slice(hold.root.length + 1);
  while (path.startsWith('./')) path = path.slice(2);
  return path;
}

function heldPath(word: string, hold: Hold): boolean {
  const path = heldName(word, hold);
  return PLAIN_PATH.test(path) && !path.split('/').includes('..') && hold.files.includes(path);
}

/** A commit a restoring command may take the files from: HEAD or the commit compared with. */
const restoringRef = (ref: string, hold: Hold) => ref === 'HEAD' || (/^[0-9a-f]{7,40}$/.test(ref) && hold.base.startsWith(ref));

/** The project's own CLI started as itself: `ivk`, `npx --no-install ivk`, `node_modules/.bin/ivk` or `node` with `bin/ivk.js` of this repository or of the installed package. */
function plainCli(words: Words): boolean {
  const at = words.indexOf('hooks');
  const start = words.slice(0, at).join(' ');
  // Only the project's own CLI: installed, in node_modules, or this repository's bin; never one a registry or another folder gives.
  return ['ivk', 'npx --no-install ivk', 'node_modules/.bin/ivk', './node_modules/.bin/ivk', 'node bin/ivk.js', 'node ./bin/ivk.js', 'node node_modules/ivk/bin/ivk.js', 'node ./node_modules/ivk/bin/ivk.js'].includes(start);
}

/** One simple command that restores or reads while a hook file reads weaker. */
function restoresOrReads(words: Words, hold: Hold): boolean {
  if ((words.heredocs?.length ?? 0) > 0 || (words.substitutions?.length ?? 0) > 0) return false;
  if (words.some((w) => /[<>]/.test(w))) return false;
  const call = cliCall(words);
  if (call !== null) {
    // Only the CLI itself, never a package a runner fetches, and only these options.
    return (
      plainCli(words) &&
      call.command === 'hooks' &&
      ['install', 'status'].includes(call.args[0] ?? '') &&
      call.args.slice(1).every((a) => ['--dry-run', '--json'].includes(a))
    );
  }
  // rm [-f] <file>…: removing only held files the commit does not have, which is how the commit has them.
  if (words[0] === 'rm') {
    const paths = words.slice(1).filter((w) => w !== '-f' && w !== '--');
    return paths.length > 0 && words.slice(1).every((w) => w === '-f' || w === '--' || !w.startsWith('-')) && paths.every((p) => heldPath(p, hold) && addedFile(hold, heldName(p, hold)));
  }
  if (words[0] !== 'git') return false;
  const [sub, ...rest] = words.slice(1);
  if (sub === 'status' || sub === 'diff') return !rest.some((w) => /^--(?:output|ext-diff)/.test(w));
  if (sub === 'checkout') {
    // git checkout [<commit>] -- <file>…: the files only, HEAD does not move.
    const dashes = rest.indexOf('--');
    if (dashes === -1 || dashes > 1 || (dashes === 1 && !restoringRef(rest[0], hold))) return false;
    const paths = rest.slice(dashes + 1);
    return paths.length > 0 && paths.every((p) => heldPath(p, hold));
  }
  if (sub === 'restore') {
    const paths: string[] = [];
    for (let i = 0; i < rest.length; i++) {
      const w = rest[i];
      if (['--staged', '-S', '--worktree', '-W', '--'].includes(w)) continue;
      if (w.startsWith('--source=')) {
        if (!restoringRef(w.slice('--source='.length), hold)) return false;
      } else if (w === '-s' || w === '--source') {
        if (!restoringRef(rest[++i] ?? '', hold)) return false;
      } else if (w.startsWith('-')) return false;
      else paths.push(w);
    }
    return paths.length > 0 && paths.every((p) => heldPath(p, hold));
  }
  return false;
}

/**
 * Whether a command line only restores the weakened hook files or reads, every command it
 * runs included: `ivk hooks install` and `ivk hooks status`, `git status` and `git diff`, and
 * git restoring exactly the hold's files from HEAD or the commit compared with.
 */
function allowedWhileHeld(command: string, hold: Hold): boolean {
  return commandsRun(command).every((words) => restoresOrReads(words, hold));
}

/** An edit while a hook file reads weaker: only one that leaves a weakened file reading no weaker. */
function heldWrite(root: string, file: string, after: string | null | undefined, hold: Hold): string | null {
  const target = hookTarget(root, file);
  if (target === null || target.path === 'pre-push' || !hold.files.includes(target.path) || after === undefined) return heldRefusal(hold);
  return stillWeaker(hold, target.path, after).includes(target.path) ? heldRefusal(hold) : null;
}

const CHOICE_REFUSAL = (what: string, shell = false) =>
  `Refused: ${what}. ${PROJECT_FOLDER}/config.yaml names the harnesses whose agents the hooks check (harnesses), and ` +
  'agents never take one out of that choice: an agent of a harness that is not chosen is checked only by the pre-push ' +
  `hook and the CI guard. ${shell ? FIXTURE_LINE() : ''}${STOP} ` +
  (shell
    ? agentNext(`make the change to ${PROJECT_FOLDER}/config.yaml as a file edit, which the hook judges by its text`)
    : ownerNext(`the owner takes a harness out of harnesses in ${PROJECT_FOLDER}/config.yaml`));

/** The one shell case that passes, named in each refusal of a shell write to config.yaml (fixture-config). */
const FIXTURE_LINE = () =>
  "One shell write passes: a test's fixture, when every config.yaml the command names is an absolute path inside the " +
  `system temporary folder (${tempFolder() ?? 'the one this process reports'}) and none of them is this project's own. `;

/** The harnesses config.yaml text chooses (the default when it names none), or null when the text does not parse. */
function choiceOf(text: string | null): string[] | null {
  if (text === null) return resolvedNames({});
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length > 0) return null;
    const data = YAML.isMap(doc.contents) ? (doc.toJS() as Record<string, unknown>) : {};
    return resolvedNames(data);
  } catch {
    return null;
  }
}

/** The refusal for an edit of config.yaml that would drop a chosen harness, or that cannot be read. */
function checkChoice(root: string, path: string, after: string | null | undefined): string | null {
  if (after === undefined) return CHOICE_REFUSAL(`it cannot be told what this edit leaves in ${path}`);
  const abs = join(root, path);
  const before = choiceOf(existsSync(abs) ? readFileSync(abs, 'utf8') : null) ?? resolvedNames({});
  const next = choiceOf(after);
  if (next === null) return CHOICE_REFUSAL(`this edit leaves ${path} as YAML that does not parse, so the harnesses it chooses cannot be read`);
  const dropped = before.filter((name) => !next.includes(name));
  return dropped.length === 0
    ? null
    : CHOICE_REFUSAL(`this edit of ${path} takes ${dropped.map((name) => `"${name}"`).join(', ')} out of the harnesses chosen`);
}

/** The names config.yaml text lists under machine_hooks; null when the text does not parse. */
function machineOf(text: string | null): string[] | null {
  if (text === null) return [];
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length > 0) return null;
    return machineNames(YAML.isMap(doc.contents) ? (doc.toJS() as Record<string, unknown>) : {});
  } catch {
    return null;
  }
}

/**
 * The refusal for an edit of config.yaml that adds a harness to machine_hooks or takes one off
 * (machine-hooks): adding one is the owner's step, and taking one off would end the protection of
 * the machine's entry, so both are the owner's.
 */
function checkMachine(root: string, path: string, after: string | null | undefined): string | null {
  if (after === undefined) return null;
  const abs = join(root, path);
  const before = machineOf(existsSync(abs) ? readFileSync(abs, 'utf8') : null) ?? [];
  const next = machineOf(after) ?? [];
  const added = next.filter((name) => !before.includes(name));
  const taken = before.filter((name) => !next.includes(name));
  if (added.length > 0) {
    return (
      `Refused: this edit of ${path} adds ${added.map((name) => `"${name}"`).join(', ')} to ${MACHINE_HOOKS_KEY}. The project then takes that ` +
      "harness's hooks from the machine, and the guard stops reporting its hook files as removed, so only the owner switches " +
      `it on, with the label "owner-step". ${STOP} ` +
      ownerNext(`the owner adds the harness to ${MACHINE_HOOKS_KEY} in ${PROJECT_FOLDER}/config.yaml`)
    );
  }
  if (taken.length > 0) {
    return (
      `Refused: this edit of ${path} takes ${taken.map((name) => `"${name}"`).join(', ')} off ${MACHINE_HOOKS_KEY}. While a harness is ` +
      "listed there, the hooks protect its entry in the machine's settings, so only the owner takes one off. " +
      `${STOP} ` +
      ownerNext(`the owner takes the harness off ${MACHINE_HOOKS_KEY} in ${PROJECT_FOLDER}/config.yaml`)
    );
  }
  return null;
}

/** The names under machine_hooks in the config.yaml of the project's last commit and of its default branch, by git; memoized per project. */
const committedLists = new Map<string, string[]>();
function committedMachineNames(root: string): string[] {
  const known = committedLists.get(root);
  if (known !== undefined) return known;
  const git = (args: string[]) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  const names = new Set<string>();
  const inside = git(['rev-parse', '--show-prefix']);
  if (!inside.error && inside.status === 0) {
    // The project folder's path in the repository, for a project below its top.
    const prefix = inside.stdout.trim();
    const origin = git(['symbolic-ref', '-q', 'refs/remotes/origin/HEAD']).stdout.trim();
    for (const ref of ['HEAD', origin, 'refs/remotes/origin/main', 'refs/remotes/origin/master']) {
      if (ref === '') continue;
      const shown = git(['show', `${ref}:${prefix}${PROJECT_FOLDER}/config.yaml`]);
      if (!shown.error && shown.status === 0) for (const name of machineOf(shown.stdout) ?? []) names.add(name);
    }
  }
  const list = [...names];
  committedLists.set(root, list);
  return list;
}

/**
 * The adapters a project takes from the machine (machine-hooks): listed under machine_hooks in the
 * working tree's config.yaml, its last commit's or its default branch's, or whose machine settings
 * hold the installed entry. A list taken out of the working tree, by an edit, a move or a checkout,
 * still protects the machine's entry, and an entry the machine holds protects itself.
 */
function machineOfRoot(root: string): HarnessAdapter[] {
  const listed = listedMachine(root);
  return adapters().filter((a) => a.machineFiles !== undefined && (listed.has(a.name) || holdsEntry(a)));
}

/** The names a project lists under machine_hooks: in its working tree, its last commit or its default branch. */
function listedMachine(root: string): Set<string> {
  let names: string[] = [];
  try {
    names = machineNames(readConfig(root));
  } catch {}
  return new Set([...names, ...committedMachineNames(root)]);
}

/**
 * The adapters for which removing the project's node_modules is refused: those it lists under
 * machine_hooks, and, where its package.json lists ivk, those whose machine settings hold the
 * installed entry. A project that does neither may remove its node_modules as before (A2).
 */
function projectMachineOf(root: string): HarnessAdapter[] {
  const listed = listedMachine(root);
  const brings = listsIvk(root);
  return adapters().filter((a) => a.machineFiles !== undefined && (listed.has(a.name) || (brings && holdsEntry(a))));
}

/** Whether the machine's settings of a harness hold the installed entry, in any state but missing. */
function holdsEntry(harness: HarnessAdapter): boolean {
  return (harness.machineSeen?.(readMachineFiles(harness), {}) ?? []).some((h) => h.state !== 'missing');
}

/** The machine's settings files of every harness a project takes from the machine. */
function machineFilesOf(root: string): string[] {
  return machineOfRoot(root).flatMap((a) => a.machineFiles?.(process.env) ?? []);
}

/** A leading `~` of a shell word: the home folder. */
const HOME_WORD = /^~(?=\/|$)/;
/** A variable in a shell word, `$NAME` or `${NAME}`. */
const VARIABLE = /\$(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*))/g;

/**
 * Whether a shell word names one of these absolute files or the folder that holds one: as written,
 * under the home folder, or through a variable of the hook's environment, which is the harness's.
 */
function namesMachineFile(word: string, files: string[]): boolean {
  const home = process.env.HOME ?? '';
  const expanded = (home !== '' ? word.replace(HOME_WORD, home) : word).replace(VARIABLE, (all, a: string | undefined, b: string | undefined) => {
    const value = process.env[a ?? b ?? ''];
    return value === undefined ? all : value;
  });
  const w = expanded.replace(/\\/g, '/');
  if (!isAbsolute(w)) return false;
  const blind = process.platform === 'darwin' || process.platform === 'win32';
  const same = (a: string, b: string) => (blind ? a.toLowerCase() === b.toLowerCase() : a === b);
  return files.some((file) => same(resolve(w), resolve(file)) || same(resolve(w), dirname(resolve(file))));
}

/** The project's own CLI package, which judges every call where the project lists it (machine-hooks). */
const PROJECT_IVK = /^node_modules\/ivk(?:\/|$)/i;

/** A shell word as a posix path, normalised, without a leading `./` or a trailing `/`. */
const shellPath = (word: string) => posix.normalize(word.replace(/\\/g, '/')).replace(/^\.\//, '').replace(/\/+$/, '');

/** Whether a shell word names a file under the project's `node_modules/ivk`, however its segments are spelt. */
function namesIvkPackage(word: string): boolean {
  const w = shellPath(word);
  return PROJECT_IVK.test(w) || /\/node_modules\/ivk(?:\/|$)/i.test(w);
}

/**
 * The real folders of what the project's `node_modules/ivk` runs: the package's folder, also when
 * it is a link (pnpm's layout, a `file:` install), that of its `bin`, and those of the packages it
 * imports at run time, read from the installed package's own `dependencies` and theirs. Each is
 * looked up as Node looks it up, in the `node_modules` folders from the importing package's folder
 * up, both as its ESM resolver does (every folder) and as require does (skipping a folder that is
 * itself named `node_modules`). Every place looked at before the one found counts too, all of them when none is found, and so does where a link points when it
 * dangles: an agent must not be able to put a nearer module there, or recreate one moved away.
 */
function linkedIvk(root: string): string[] {
  const blind = caseBlind(root);
  const real = (path: string) => {
    try {
      return blind ? realpathSync.native(path) : realpathSync(path);
    } catch {
      return null;
    }
  };
  /** Where a link that does not resolve points, or null. */
  const dangling = (path: string) => {
    try {
      if (lstatSync(path).isSymbolicLink()) return destination(resolve(dirname(path), readlinkSync(path)), blind);
    } catch {}
    return null;
  };
  const top = join(root, 'node_modules', 'ivk');
  const folder = real(top);
  if (folder === null) {
    const to = dangling(top);
    return to === null ? [] : [to];
  }
  const pkg = packageOf(join(folder, 'package.json'));
  const bin = typeof pkg?.bin === 'string' ? pkg.bin : (pkg?.bin as Record<string, unknown> | undefined)?.ivk;
  const file = typeof bin === 'string' ? real(resolve(folder, bin)) : null;
  const found = new Set([folder, ...(file === null ? [] : [dirname(file)])]);
  /** The places Node looks for a package from a folder, up to the one it finds; and that one. */
  const lookUp = (from: string, name: string, skip: boolean): { places: string[]; hit: string | null } => {
    const places: string[] = [];
    for (let dir = from; ; dir = dirname(dir)) {
      if (!skip || basename(dir) !== 'node_modules') {
        const place = join(dir, 'node_modules', name);
        const hit = real(place);
        if (hit !== null) return { places, hit };
        places.push(destination(place, blind));
        const to = dangling(place);
        if (to !== null) places.push(to);
      }
      if (dirname(dir) === dir) return { places, hit: null };
    }
  };
  const queue: Array<[string, Record<string, unknown> | null]> = [[folder, pkg]];
  while (queue.length > 0) {
    const [from, manifest] = queue.shift()!;
    const deps = manifest?.dependencies;
    if (typeof deps !== 'object' || deps === null) continue;
    for (const name of Object.keys(deps)) {
      for (const skip of [false, true]) {
        const { places, hit } = lookUp(from, name, skip);
        for (const place of places) found.add(place);
        if (hit === null || found.has(hit)) continue;
        found.add(hit);
        queue.push([hit, packageOf(join(hit, 'package.json'))]);
      }
    }
  }
  return [...found];
}

/**
 * Whether what a copy, move or link onto this target leaves (the target itself, or a source's name
 * under it) would hold one of these folders or lie in one.
 */
function landsOnProtected(root: string, target: string, sources: string[], folders: string[]): boolean {
  if (folders.length === 0) return false;
  const blind = caseBlind(root);
  const fold = (p: string) => (blind ? p.toLowerCase() : p);
  const at = destination(isAbsolute(target) ? target : resolve(root, target), blind);
  const lands = [at, ...sources.map((source) => join(at, basename(source.replace(/\/+$/, ''))))];
  return lands.some((land) =>
    folders.some((folder) => {
      const [l, f] = [fold(land), fold(folder)];
      return l === f || f.startsWith(l + sep) || l.startsWith(f + sep);
    }),
  );
}

/** Whether a path, its links resolved, lies in one of these folders. */
function within(root: string, path: string, folders: string[]): boolean {
  if (folders.length === 0) return false;
  const blind = caseBlind(root);
  const real = destination(isAbsolute(path) ? path : resolve(root, path), blind);
  const fold = (p: string) => (blind ? p.toLowerCase() : p);
  return folders.some((folder) => fold(real) === fold(folder) || fold(real).startsWith(fold(folder) + sep));
}

/** Whether a shell word names `node_modules` itself, which a copy or a move into it would change. */
function namesModules(word: string): boolean {
  return /(?:^|\/)node_modules$/i.test(shellPath(word));
}

const PROJECT_IVK_REFUSAL = (what: string) =>
  `Refused: ${what}. This project's tool-call hook comes from the machine's settings, and the project's own ivk in node_modules/ivk ` +
  `judges every call wherever package.json lists ivk, so agents never change it; "npm ci" installs what the project brings. ${STOP} ` +
  agentNext('run npm ci when the project\'s ivk is missing or another version than package.json asks for');

/** The harness whose machine settings this file is, for a project that takes it from the machine. */
function machineTarget(root: string, file: string): { harness: HarnessAdapter; path: string } | null {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  const blind = caseBlind(root);
  const real = destination(abs, blind);
  const same = (a: string, b: string) => (blind ? a.toLowerCase() === b.toLowerCase() : a === b);
  for (const harness of machineOfRoot(root)) {
    for (const path of harness.machineFiles?.(process.env) ?? []) {
      if (same(abs, path) || same(real, destination(path, blind))) return { harness, path };
    }
  }
  return null;
}

/** The refusal for an edit of a machine's settings that removes, alters or turns off an installed entry (machine-hooks). */
function checkMachineWrite(root: string, target: { harness: HarnessAdapter; path: string }, after: string | null | undefined): string | null {
  if (after === undefined) return HOOKS_REFUSAL(`it cannot be told what this edit leaves in ${target.path}`);
  const project = readHookFiles(root, false).files;
  const before = readMachineFiles(target.harness);
  const seen = (files: Record<string, string | null>) => target.harness.machineSeen?.(files, project) ?? [];
  const next = { ...before, [target.path]: after };
  const found = weakenedIn(seen(before), seen(next));
  if (found.length > 0) return HOOKS_REFUSAL(`this edit of ${target.path} would remove, change or turn off ${found.map((h) => h.id).join(', ')}`);
  // A hook or plugin added beside the installed entry can change a call after it judged it, as in the project's settings.
  const added = target.harness.machineWidens?.(before, next) ?? [];
  return added.length === 0 ? null : WIDENS_REFUSAL(target.path, added);
}

/**
 * True when change.yaml text lists an approval. With the `yaml` package this reads
 * `approvals` as src/change/load.ts does: any entry counts. Without it (`null`), or
 * when the text does not parse, it fails closed: any `approvals` key, quoted or not,
 * counts unless its value is `[]`.
 */
export function approved(text: string, yaml: Yaml | null = YAML): boolean {
  if (yaml) {
    try {
      const doc = yaml.parseDocument(text);
      if (doc.errors.length === 0) {
        const data = (yaml.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
        // An approver's yes on record protects the approved files as a person's approval does (ai-approver).
        const yes = Array.isArray(data.approver) && data.approver.some((r) => r !== null && typeof r === 'object' && (r as Record<string, unknown>).answer === 'approved');
        return yes || (Array.isArray(data.approvals) ? data.approvals.length > 0 : false);
      }
    } catch {}
  }
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)(?:approvals|approver)\1[ \t]*:([^\n]*)/g)];
  return keys.some((m) => m[2].replace(/\s#.*$/, '').trim() !== '[]');
}

/**
 * Whether the agent may correct the intents of a change: another archive gave
 * an item its latest approval was bound to another canonical text. Only what was approved
 * decides that, never the files as they are, so an edit cannot make it true. A change the
 * person sent back with `revise-intent` was closed by that answer. Anything that cannot
 * be read answers no, a change of the earlier workflow included.
 */
function movedItem(root: string, id: string): boolean {
  try {
    const change = loadChange(root, id);
    const approval = change.approvals
      .filter((a) => a.step === 'intent')
      .reduce<(typeof change.approvals)[number] | undefined>((best, a) => (!best || a.seq > best.seq ? a : best), undefined);
    if (!approval) return false;
    if (change.decisions.some((d) => answerOf(d.decision) === 'revise-intent' && d.seq >= approval.seq)) return false;
    return (movedUnderApproval(change, approval) ?? []).length > 0;
  } catch {
    return false;
  }
}

/** The approved-file pattern of a change that has an approval, or null when it has none. */
export function protectedFiles(root: string, id: string): RegExp | null {
  const path = join(root, folderOnDisk(root), 'changes', id, 'change.yaml');
  if (!existsSync(path)) return null;
  const text = readFileSync(path, 'utf8');
  if (!approved(text)) return null;
  // The context files a change supplies stay approved when a moved item opens its intents.
  return movedItem(root, id) ? /^(change\.yaml|contexts\/.+)$/ : /^(change\.yaml|intents\/.+|contexts\/.+)$/;
}

/** The path relative to a project folder, with forward slashes, or null when outside it. */
function projectPath(root: string, abs: string): string | null {
  const inside = (rel: string) => (rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel.split(sep).join('/') : null);
  const exact = inside(relative(root, abs));
  if (exact !== null || !caseBlind(root)) return exact;
  // On a file system that ignores case, the project folder in another case is the project folder.
  const lowered = inside(relative(root.toLowerCase(), abs.toLowerCase()));
  return lowered === null ? null : inside(relative(root, join(root, abs.slice(abs.length - lowered.length))));
}

/**
 * Where an edit really lands: symlinks resolved, through the nearest existing ancestor
 * for a new file. On a file system that ignores case, the ancestor is read in the case
 * it has on disk.
 */
function destination(abs: string, blind = false): string {
  let dir = abs;
  const rest: string[] = [];
  for (;;) {
    try {
      return join(blind ? realpathSync.native(dir) : realpathSync(dir), ...rest);
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) return abs;
    rest.unshift(basename(dir));
    dir = parent;
  }
}

function checkProjectPath(root: string, shown: string, rules: string): string | null {
  const path = asProjectPath(shown);
  const rule4 = (what: string, by: string, next: string) =>
    `Refused by Rule 4 in ${rules}: ${shown} is ${what} and is never edited by hand; ${by}. ${STOP} ${next}`;
  const archiveWrites = agentNext('leave it as it is: ivk archive writes it when a verified change is archived');
  const lower = path.toLowerCase();
  if (lower === `${PROJECT_FOLDER}/ledger.jsonl`) return rule4('the ledger', 'only "ivk archive" appends to it', archiveWrites);
  if (lower.startsWith(`${PROJECT_FOLDER}/intents/`)) return rule4('a canonical intent', 'only "ivk archive" writes it', archiveWrites);
  // A context (`contexts`): its context file and the canonical capabilities in it.
  if (lower.startsWith(`${PROJECT_FOLDER}/contexts/`)) return rule4('a canonical file of a context', 'only "ivk archive" writes it', archiveWrites);
  if (lower.startsWith(`${PROJECT_FOLDER}/decisions/`)) return rule4('a decision record', 'only "ivk archive" writes it', archiveWrites);
  // The project rule set (inherited-rules); a context's is under ivk/contexts/ above.
  if (lower.startsWith(`${PROJECT_FOLDER}/rules/`)) return rule4('a rule set', 'only "ivk archive" writes it', archiveWrites);
  if (lower.startsWith(`${CHANGES}/archive/`)) return rule4('in the archive', 'only "ivk archive" writes it', archiveWrites);
  // The project README (project-readme): written from the canonical files, never by hand.
  if (lower === README_PATH.toLowerCase()) {
    return rule4(
      'the project overview',
      'only "ivk init" and "ivk archive" write it, from the canonical files',
      agentNext('leave it as it is: ivk archive rewrites it, and ivk init rewrites a stale one'),
    );
  }

  // Only a path in the project folder names a change: `src/changes/x/loop.yaml` is no loop record.
  const m = path.startsWith(`${PROJECT_FOLDER}/`) ? path.slice(PROJECT_FOLDER.length + 1).match(/^changes\/([^/]+)\/(.+)$/i) : null;
  if (m && m[2].toLowerCase() === 'loop.yaml') {
    return rule4(
      'the record of a loop',
      'only "ivk loop" and "ivk block" write it',
      agentNext(`run ivk loop ${m[1]}, or ivk block ${m[1]} --reason "<text>"`),
    );
  }
  // The archive job's refusal record (refused-record-bound), in any case or Unicode form of its name.
  if (m && m[1].toLowerCase() !== 'archive' && m[2].split('/')[0].normalize('NFC').toUpperCase().toLowerCase() === 'refused.yaml') {
    return rule4(
      "the archive job's refusal record",
      'only the archive job writes it, on the default branch',
      agentNext(`leave it as it is: correct the change and queue it again with ivk archive ${m[1]} --queue`),
    );
  }
  if (m && protectedFiles(root, m[1])?.test(m[2].toLowerCase())) {
    return (
      `Refused by Rule 2 in ${rules}: ${shown} is an approved file of the open change "${m[1]}", which has ` +
      `an approval. Any edit closes its gates. ${STOP} ` +
      `${agentNext('write the proposed file outside the change, then stop')} ` +
      ownerNext(`ivk override ${m[1]} ${m[2]} --from <path>`)
    );
  }
  return null;
}

/** Where a file the hooks live in is: a project path, the pre-push hook, or null when it wires no hook. */
function hookTarget(root: string, file: string): { path: string | 'pre-push'; shown: string } | null {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  const blind = caseBlind(root);
  let realRoot = root;
  try {
    realRoot = blind ? realpathSync.native(root) : realpathSync(root);
  } catch {}
  const real = destination(abs, blind);
  const config = hookConfigFiles();
  for (const path of [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)]) {
    const known = path === null ? undefined : config.find((file) => file.toLowerCase() === path.toLowerCase());
    if (known !== undefined) return { path: known, shown: path! };
  }
  for (const path of [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)]) {
    if (path !== null && ownedHookFile(path)) return { path, shown: path };
  }
  const prePush = prePushPath(root);
  const same = (a: string, b: string) => (blind ? a.toLowerCase() === b.toLowerCase() : a === b);
  if (prePush !== null && (same(abs, prePush) || same(real, destination(prePush, blind)))) return { path: 'pre-push', shown: 'the git pre-push hook' };
  return null;
}

/** Whether a file wires one of the hooks: an adapter asks before working out what an edit leaves in it. */
export function isHookConfig(root: string, file: string): boolean {
  return hookTarget(root, file) !== null;
}

/** The project paths an edit of this file lands on: as given and at its real destination. */
function landsOn(root: string, file: string): Set<string> {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  const blind = caseBlind(root);
  let realRoot = root;
  try {
    realRoot = blind ? realpathSync.native(root) : realpathSync(root);
  } catch {}
  const real = destination(abs, blind);
  return new Set(
    [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)].filter((p): p is string => p !== null),
  );
}

const PROJECT_CONFIG = new RegExp(`^(?:${MOVE.from}|${MOVE.to})/config\\.yaml$`, 'i');
const CHANGE_YAML = new RegExp(`^(?:${MOVE.from}|${MOVE.to})/changes/(?!archive/)[^/]+/change\\.yaml$`, 'i');

/**
 * Whether the rules judge an edit of this file by the text it leaves: a file that wires
 * a hook, or an open change's change.yaml. An adapter works that text out for these.
 */
export function needsText(root: string, file: string): boolean {
  return (
    isHookConfig(root, file) ||
    machineTarget(root, file) !== null ||
    [...landsOn(root, file)].some((p) => CHANGE_YAML.test(p) || PROJECT_CONFIG.test(p))
  );
}

/**
 * The approvals and reviews of change.yaml text, as comparable text. Text that does not
 * parse is read by its keys: every `approvals` or `reviews` key with what follows it on
 * its line and the lines indented below it, so a hand-written entry is still seen.
 */
function records(text: string): string {
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length === 0) {
      const data = (YAML.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
      const list = (value: unknown) => (value == null || (Array.isArray(value) && value.length === 0) ? [] : value);
      return JSON.stringify([list(data.approvals), list(data.reviews)]);
    }
  } catch {}
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)(approvals|reviews)\1[ \t]*:([^\n]*(?:\n[ \t]+[^\n]*)*)/g)];
  const kept = keys.map((m) => `${m[2]}:${m[3].replace(/\s+/g, ' ').trim()}`).filter((k) => !/^\w+:\[\]$/.test(k.replace(/ /g, '')));
  return kept.length === 0 ? JSON.stringify([[], []]) : `unparsed: ${kept.join(' | ')}`;
}

/** The `approver:` of change.yaml text, as comparable text; text that does not parse is read by its key. */
function approverText(text: string): string {
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length === 0) {
      const data = (YAML.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
      return JSON.stringify(data.approver == null || (Array.isArray(data.approver) && data.approver.length === 0) ? [] : data.approver);
    }
  } catch {}
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)approver\1[ \t]*:([^\n]*(?:\n[ \t]+[^\n]*)*)/g)];
  const kept = keys.map((m) => m[2].replace(/\s+/g, ' ').trim()).filter((k) => k.replace(/ /g, '') !== '[]');
  return kept.length === 0 ? '[]' : `unparsed: ${kept.join(' | ')}`;
}

/** An approver's answer is written only by the review-recording workflow (ai-approver): no hand edit adds, changes or removes one. */
function checkApproverRecords(root: string, path: string, after: string | null | undefined, rules: string): string | null {
  const abs = join(root, path);
  const before = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  if (after === null) return null;
  if (after === undefined) return approverText(before) === '[]' ? null : approverRefusal(path, rules, true);
  return approverText(before) === approverText(after) ? null : approverRefusal(path, rules, false);
}

const approverRefusal = (path: string, rules: string, unknown: boolean) =>
  `Refused by Rule 1 in ${rules}: never write an approver record into a change.yaml by hand` +
  (unknown ? `, and it cannot be told what this edit leaves in ${path}` : ` (${path})`) +
  ". An approver's answer (approver:) is written only by the repository's review-recording workflow, from the review the approver gave " +
  `on the pull request. ${STOP}`;

/** The names of the approvers change only by the owner (ai-approver): an approver's review opens gates by them. */
function checkApprovers(root: string, path: string, after: string | null | undefined): string | null {
  const names = (text: string | null): string => {
    if (text === null) return '[]';
    try {
      const doc = YAML.parseDocument(text);
      if (doc.errors.length > 0) return 'unreadable';
      const data = (YAML.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
      return data.approvers == null ? '[]' : JSON.stringify(approversOf(data).issues.length > 0 ? data.approvers : [...approversOf(data).names].sort());
    } catch {
      return 'unreadable';
    }
  };
  const abs = join(root, path);
  const before = names(existsSync(abs) ? readFileSync(abs, 'utf8') : null);
  const refusal = (why: string) =>
    `Refused: ${why}. The approvers (approvers: in ${path}) are the accounts whose review opens the gates the risk policy hands to an ` +
    `approver, so only the owner names them. ${STOP} ` +
    ownerNext(`edit approvers in ${path}, in a pull request with the label owner-step`);
  if (after === undefined) return before === '[]' ? null : refusal(`it cannot be told what this edit leaves of approvers in ${path}`);
  return names(after) === before ? null : refusal(`this edit of ${path} changes the names of the approvers`);
}

function checkRecords(root: string, path: string, after: string | null | undefined, rules: string): string | null {
  if (after === null) return null;
  const refusal =
    `Refused by Rule 1 in ${rules}: never write approvals or reviews into a change.yaml by hand` +
    (after === undefined ? `, and it cannot be told what this edit leaves in ${path}` : ` (${path})`) +
    '. Only the repository owner records an approval or an acceptance, with "ivk approve" ' +
    `or "ivk accept". ${STOP} Name the command the owner needs to run.`;
  if (after === undefined) return refusal;
  const abs = join(root, path);
  const before = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  return records(before) === records(after) ? null : refusal;
}

function checkHookWrite(root: string, target: { path: string; shown: string }, after: string | null | undefined): string | null {
  if (after === undefined) return HOOKS_REFUSAL(`it cannot be told what this edit leaves in ${target.shown}`);
  // One guard workflow: writing it under one name while the other name is there would leave two.
  const workflows = [WORKFLOW, EARLIER_WORKFLOW];
  const other = workflows.find((path) => path !== target.path && workflows.includes(target.path) && existsSync(join(root, path)));
  if (after !== null && other !== undefined) return HOOKS_REFUSAL(`this edit writes ${target.shown} beside ${other}, and there is one guard workflow`);
  const before = readHookFiles(root);
  const next: HookFiles =
    target.path === 'pre-push' ? { ...before, prePush: after } : { ...before, files: { ...before.files, [target.path]: after } };
  const found = weakened(before, next);
  // Where the machine provides a harness's hooks, the project's files must not turn them off, in every
  // folder on a machine whose settings hold the installed entry (machine-hooks, owner decision).
  const off = machineOfRoot(root).filter((a) => a.turnsOff !== undefined && !a.turnsOff(before.files) && a.turnsOff(next.files));
  if (off.length > 0) {
    return HOOKS_REFUSAL(`this edit of ${target.shown} would turn off the ${off.map((a) => a.name).join(', ')} hooks the machine provides`);
  }
  if (found.length === 0) {
    const added = adapters().flatMap((adapter) => adapter.widens?.(before.files, next.files) ?? []);
    return added.length === 0 ? null : WIDENS_REFUSAL(target.shown, added);
  }
  const notes = [...new Set(found.flatMap((h) => (h.note === undefined ? [] : [h.note])))];
  const why = `this edit of ${target.shown} would remove, change or turn off ${found.map((h) => h.id).join(', ')}`;
  return HOOKS_REFUSAL(notes.length === 0 ? why : `${why} (${notes.join(' ')})`);
}

/**
 * The refusal for writing a file, or null to let it through. `after` is the text the
 * file would be left with: null when it is removed, undefined when it cannot be told.
 * Paths are checked as given and at their real destination (symlinks resolved).
 */
export function checkWrite(root: string, file: string, after?: string | null, opts: RuleOptions = {}): string | null {
  if (opts.held) {
    const refusal = heldWrite(root, file, after, opts.held);
    if (refusal) return refusal;
  }
  const paths = landsOn(root, file);
  // Before rule 2: an edit of an approver record is refused as that, also in a change whose files are approved.
  for (const path of paths) {
    if (!CHANGE_YAML.test(path)) continue;
    const refusal = checkApproverRecords(root, path, after, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    const refusal = checkProjectPath(root, path, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    if (!CHANGE_YAML.test(path)) continue;
    const refusal = checkRecords(root, path, after, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    if (!PROJECT_CONFIG.test(path)) continue;
    const refusal =
      checkChoice(root, path, after) ??
      checkMachine(root, path, after) ??
      checkApprovers(root, path, after) ??
      checkIntentRule(root, path, after) ??
      checkPolicy(root, path, after);
    if (refusal) return refusal;
  }
  if (machineOfRoot(root).length > 0) {
    const ivk = [...paths].find((path) => PROJECT_IVK.test(path)) ?? (within(root, file, linkedIvk(root)) ? file : undefined);
    if (ivk !== undefined) return PROJECT_IVK_REFUSAL(`this edit writes ${ivk}`);
  }
  const machine = machineTarget(root, file);
  if (machine !== null) return checkMachineWrite(root, machine, after);
  const target = hookTarget(root, file);
  return target === null ? null : checkHookWrite(root, target, after);
}
