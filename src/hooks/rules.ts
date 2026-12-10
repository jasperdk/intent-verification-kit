import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import * as YAML from 'yaml';
import { hookConfigDirs, hookConfigFiles, type HookFiles, prePushPath, readHookFiles, weakened } from './installed.js';
import { addsOwnerStepLabel, commandWords, openintendCall, SHELLS, simpleCommands } from './shell.js';
import { movedUnderApproval } from '../change/binding.js';
import { answerOf, loadChange } from '../change/load.js';
import { agentNext, ownerNext } from '../hints.js';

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
 *   - a shell command that runs `openintend approve`, `accept`, `fidelity --review`,
 *     `verdict`, `override` or `review` (the old name of `accept`) (rule 1);
 *   - an edit of the ledger, a canonical intent or the archive (rule 4), of a change's
 *     `loop.yaml` (rule 4), or of the approved files of a change that has an approval
 *     (rule 2): change.yaml and intents/**, and for a change without `flow: 2` also
 *     design.md and tasks.md. Once another archive moved an item the approval was bound
 *     to, intents/** may be edited: the gate is closed and a person approves again;
 *   - an edit that changes the `approvals:` or `reviews:` of an open change's
 *     `change.yaml`, whether or not the change has an approval yet (rule 1);
 *   - an edit or shell command that removes, weakens or turns off OpenIntend's installed
 *     hooks, skips the pre-push hook, or moves git's hooks folder.
 * `openintend new`, `archive`, `loop`, `block` and `hooks install` write protected
 * paths themselves; they are shell commands, not edits, and pass.
 */

export { simpleCommands } from './shell.js';

const CHANGES = 'openintend/changes';

export interface RuleOptions {
  /** The file that lists the rules, named in each refusal; "the project's rules" by default. */
  rules?: string;
}

const rulesOf = (opts: RuleOptions) => opts.rules ?? "the project's rules";
const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

type Yaml = Pick<typeof YAML, 'parseDocument' | 'isMap'>;

function ownerOnly(command: string, args: string[], rules: string): string | null {
  const called = ['openintend', command, ...args].join(' ');
  const refuse = (what: string, cmd: string) =>
    `Refused by Rule 1 in ${rules}: never record ${what}. "openintend ${cmd}" belongs to the ` +
    `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run. ` +
    ownerNext(called);
  if (command === 'approve') return refuse('an approval', 'approve');
  if (command === 'fidelity' && args.some((a) => a === '--review' || a.startsWith('--review='))) {
    return refuse('a review', 'fidelity --review');
  }
  if (command === 'accept' || command === 'review') return refuse('an acceptance', command);
  if (command === 'verdict') return refuse('a verdict', 'verdict');
  if (command === 'override') {
    return (
      `Refused by Rule 1 in ${rules}: never apply an owner override. "openintend override" lets an edit through ` +
      `that the owner has decided on, and needs the owner at an interactive terminal. ${STOP} ` +
      'Write the proposed file outside the change and name the command the owner needs to run. ' +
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
  const match = (name: string) => w === name || w.endsWith(`/${name}`);
  return configFiles().some(match) || hookConfigDirs().some(match);
}

/** The files a simple command redirects its output into. */
function redirectTargets(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const m = /^\d*(?:>>?|>\||&>>?)(.*)$/.exec(words[i]);
    if (!m) continue;
    const target = m[1] !== '' ? m[1] : (words[i + 1] ?? '');
    if (!target.startsWith('&')) out.push(target);
  }
  return out;
}

const HOOKS_REFUSAL = (what: string) =>
  `Refused: ${what}, which wires OpenIntend's hooks. Agents never remove or weaken the hooks; ` +
  `"openintend hooks install" adds or updates them, and the owner changes them by hand. ${STOP} ` +
  agentNext('run openintend hooks install when a hook is missing or out of date; any other change to the hooks is the owner\'s');

/** A refusal when a simple command would remove, rewrite or bypass the hooks. */
function checkHookCommand(words: string[]): string | null {
  for (const target of redirectTargets(words)) {
    if (namesConfig(target)) return HOOKS_REFUSAL(`this command writes to ${target}`);
  }
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  const rest = w.slice(1);
  if (WRITERS.includes(program)) {
    const named = rest.find(namesConfig);
    if (named) return HOOKS_REFUSAL(`"${program}" would remove or change ${named}`);
  }
  if (COPIERS.includes(program)) {
    const target = rest.filter((a) => !a.startsWith('-')).at(-1);
    if (target && namesConfig(target)) return HOOKS_REFUSAL(`"${program}" would overwrite ${target}`);
  }
  if (IN_PLACE.includes(program) && rest.some((a) => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) {
    const named = rest.find(namesConfig);
    if (named) return HOOKS_REFUSAL(`"${program}" would edit ${named} in place`);
  }
  if (program === 'git') {
    const args: string[] = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '-c' && /^core\.hookspath=/i.test(rest[i + 1] ?? '')) {
        return 'Refused: setting core.hooksPath moves git away from the OpenIntend pre-push guard. ' + STOP;
      }
      if (a === '-c' || a === '-C') {
        i++;
        continue;
      }
      args.push(a);
    }
    const sub = args.find((a) => !a.startsWith('-'));
    if (sub === 'config' && args.some((a) => /^core\.hookspath$/i.test(a))) {
      return 'Refused: setting core.hooksPath moves git away from the OpenIntend pre-push guard. ' + STOP;
    }
    if (sub === 'push' && args.includes('--no-verify')) {
      return 'Refused: "git push --no-verify" skips the OpenIntend pre-push guard. ' + STOP;
    }
    if (['rm', 'mv', 'checkout', 'restore'].includes(sub ?? '')) {
      const named = args.find(namesConfig);
      if (named) return HOOKS_REFUSAL(`"git ${sub}" would remove or change ${named}`);
    }
  }
  return null;
}

/** The refusal for a shell command, or null to let it through. */
export function checkCommand(command: string, opts: RuleOptions = {}, depth = 0): string | null {
  for (const words of simpleCommands(command)) {
    // `bash -c "<script>"` and `bash <<EOF`: look inside the script too.
    const program = commandWords(words);
    if (SHELLS.includes(basename(program[0] ?? '')) && depth < 3) {
      const flag = program.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
      const scripts = flag !== -1 && program[flag + 1] ? [program[flag + 1]] : (words.heredocs ?? []);
      for (const script of scripts) {
        const inner = checkCommand(script, opts, depth + 1);
        if (inner) return inner;
      }
    }
    if (addsOwnerStepLabel(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never add the label "owner-step". It tells CI that a pull request ` +
        "holds the owner's own decision, and only an owner step run by the owner at a terminal adds it. " +
        `${STOP} ` +
        ownerNext('the owner step run at a terminal adds the label')
      );
    }
    const call = openintendCall(words);
    if (call) {
      const refusal = ownerOnly(call.command, call.args, rulesOf(opts));
      if (refusal) return refusal;
      continue;
    }
    const hooks = checkHookCommand(words);
    if (hooks) return hooks;
  }
  return null;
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
        return Array.isArray(data.approvals) ? data.approvals.length > 0 : false;
      }
    } catch {}
  }
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)approvals\1[ \t]*:([^\n]*)/g)];
  return keys.some((m) => m[2].replace(/\s#.*$/, '').trim() !== '[]');
}

/**
 * True when change.yaml text says `flow: 2`. Without the `yaml` package (`null`), or
 * when the text does not parse, it answers false: the change then counts as old-flow,
 * which protects more files.
 */
export function isFlow2(text: string, yaml: Yaml | null = YAML): boolean {
  if (!yaml) return false;
  try {
    const doc = yaml.parseDocument(text);
    if (doc.errors.length > 0 || !yaml.isMap(doc.contents)) return false;
    return (doc.toJS() as Record<string, unknown>).flow === 2;
  } catch {
    return false;
  }
}

/**
 * Whether the agent may correct the intents of a `flow: 2` change: another archive gave
 * an item its latest approval was bound to another canonical text. Only what was approved
 * decides that, never the files as they are, so an edit cannot make it true. A change the
 * person sent back with `revise-intent` was closed by that answer. Anything that cannot
 * be read answers no.
 */
function movedItem(root: string, id: string): boolean {
  try {
    const change = loadChange(root, id);
    const approval = change.approvals
      .filter((a) => a.step === 'intent')
      .reduce<(typeof change.approvals)[number] | undefined>((best, a) => (!best || a.seq > best.seq ? a : best), undefined);
    if (change.flow !== 2 || !approval) return false;
    if (change.decisions.some((d) => answerOf(d.decision) === 'revise-intent' && d.seq >= approval.seq)) return false;
    return (movedUnderApproval(change, approval) ?? []).length > 0;
  } catch {
    return false;
  }
}

/** The approved-file pattern of a change that has an approval, or null when it has none. */
export function protectedFiles(root: string, id: string): RegExp | null {
  const path = join(root, CHANGES, id, 'change.yaml');
  if (!existsSync(path)) return null;
  const text = readFileSync(path, 'utf8');
  if (!approved(text)) return null;
  if (!isFlow2(text)) return /^(change\.yaml|design\.md|tasks\.md|intents\/.+)$/;
  return movedItem(root, id) ? /^change\.yaml$/ : /^(change\.yaml|intents\/.+)$/;
}

/** The path relative to a project folder, with forward slashes, or null when outside it. */
function projectPath(root: string, abs: string): string | null {
  const rel = relative(root, abs);
  return rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel.split(sep).join('/') : null;
}

/** Where an edit really lands: symlinks resolved, through the nearest existing ancestor for a new file. */
function destination(abs: string): string {
  let dir = abs;
  const rest: string[] = [];
  for (;;) {
    try {
      return join(realpathSync(dir), ...rest);
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) return abs;
    rest.unshift(basename(dir));
    dir = parent;
  }
}

function checkProjectPath(root: string, path: string, rules: string): string | null {
  const rule4 = (what: string, by: string, next: string) =>
    `Refused by Rule 4 in ${rules}: ${path} is ${what} and is never edited by hand; ${by}. ${STOP} ${next}`;
  const archiveWrites = agentNext('leave it as it is: openintend archive writes it when a verified change is archived');
  if (path === 'openintend/ledger.jsonl') return rule4('the ledger', 'only "openintend archive" appends to it', archiveWrites);
  if (path.startsWith('openintend/intents/')) return rule4('a canonical intent', 'only "openintend archive" writes it', archiveWrites);
  if (path.startsWith(`${CHANGES}/archive/`)) return rule4('in the archive', 'only "openintend archive" writes it', archiveWrites);

  const m = path.match(/^openintend\/changes\/([^/]+)\/(.+)$/);
  if (m && m[2] === 'loop.yaml') {
    return rule4(
      'the record of a loop',
      'only "openintend loop" and "openintend block" write it',
      agentNext(`run openintend loop ${m[1]}, or openintend block ${m[1]} --reason "<text>"`),
    );
  }
  if (m && protectedFiles(root, m[1])?.test(m[2])) {
    return (
      `Refused by Rule 2 in ${rules}: ${path} is an approved file of the open change "${m[1]}", which has ` +
      `an approval. Any edit closes its gates. ${STOP} ` +
      `${agentNext('write the proposed file outside the change, then stop')} ` +
      ownerNext(`openintend override ${m[1]} ${m[2]} --from <path>`)
    );
  }
  return null;
}

/** Where a file the hooks live in is: a project path, the pre-push hook, or null when it wires no hook. */
function hookTarget(root: string, file: string): { path: string | 'pre-push'; shown: string } | null {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  let realRoot = root;
  try {
    realRoot = realpathSync(root);
  } catch {}
  const real = destination(abs);
  const config = hookConfigFiles();
  for (const path of [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)]) {
    if (path !== null && config.includes(path)) return { path, shown: path };
  }
  const prePush = prePushPath(root);
  if (prePush !== null && (abs === prePush || real === destination(prePush))) return { path: 'pre-push', shown: 'the git pre-push hook' };
  return null;
}

/** Whether a file wires one of the hooks: an adapter asks before working out what an edit leaves in it. */
export function isHookConfig(root: string, file: string): boolean {
  return hookTarget(root, file) !== null;
}

/** The project paths an edit of this file lands on: as given and at its real destination. */
function landsOn(root: string, file: string): Set<string> {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  let realRoot = root;
  try {
    realRoot = realpathSync(root);
  } catch {}
  const real = destination(abs);
  return new Set(
    [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)].filter((p): p is string => p !== null),
  );
}

const CHANGE_YAML = /^openintend\/changes\/(?!archive\/)[^/]+\/change\.yaml$/;

/**
 * Whether the rules judge an edit of this file by the text it leaves: a file that wires
 * a hook, or an open change's change.yaml. An adapter works that text out for these.
 */
export function needsText(root: string, file: string): boolean {
  return isHookConfig(root, file) || [...landsOn(root, file)].some((p) => CHANGE_YAML.test(p));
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

function checkRecords(root: string, path: string, after: string | null | undefined, rules: string): string | null {
  if (after === null) return null;
  const refusal =
    `Refused by Rule 1 in ${rules}: never write approvals or reviews into a change.yaml by hand` +
    (after === undefined ? `, and it cannot be told what this edit leaves in ${path}` : ` (${path})`) +
    '. Only the repository owner records an approval, an acceptance or a review, with "openintend approve", ' +
    `"openintend accept" or "openintend fidelity --review". ${STOP} Name the command the owner needs to run.`;
  if (after === undefined) return refusal;
  const abs = join(root, path);
  const before = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  return records(before) === records(after) ? null : refusal;
}

function checkHookWrite(root: string, target: { path: string; shown: string }, after: string | null | undefined): string | null {
  if (after === undefined) return HOOKS_REFUSAL(`it cannot be told what this edit leaves in ${target.shown}`);
  const before = readHookFiles(root);
  const next: HookFiles =
    target.path === 'pre-push' ? { ...before, prePush: after } : { ...before, files: { ...before.files, [target.path]: after } };
  const hit = weakened(before, next).map((h) => h.id);
  return hit.length === 0 ? null : HOOKS_REFUSAL(`this edit of ${target.shown} would remove, change or turn off ${hit.join(', ')}`);
}

/**
 * The refusal for writing a file, or null to let it through. `after` is the text the
 * file would be left with: null when it is removed, undefined when it cannot be told.
 * Paths are checked as given and at their real destination (symlinks resolved).
 */
export function checkWrite(root: string, file: string, after?: string | null, opts: RuleOptions = {}): string | null {
  const paths = landsOn(root, file);
  for (const path of paths) {
    const refusal = checkProjectPath(root, path, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    if (!CHANGE_YAML.test(path)) continue;
    const refusal = checkRecords(root, path, after, rulesOf(opts));
    if (refusal) return refusal;
  }
  const target = hookTarget(root, file);
  return target === null ? null : checkHookWrite(root, target, after);
}
