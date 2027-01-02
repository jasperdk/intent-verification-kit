import { inFlight, inFlightLines } from '../change/in-flight.js';
import { contextNames } from '../context/layout.js';
import { isReservedRuleName, isRuleSetName, ruleSetContext } from '../rules/sets.js';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defaultBranch } from '../archive/default-branch.js';
import { isPerformer } from '../archive/preflight.js';
import { git } from '../change/history.js';
import { sourceDefaultRisk } from '../change/policy.js';
import { parse as parseYaml } from 'yaml';
import { canonicalDir, changesDir, isChangeId, isLinkedChangeFolder, readIfExists, reservedNameMessage } from '../change/load.js';
import { isOldFormat } from '../intent/intent-file.js';
import { findEntry, type LedgerEntry, readLedgerFile } from '../ledger.js';
import type { Risk } from '../intent/types.js';
import {
  CONFIG_PATH,
  type CommandResult,
  defaultRisk,
  loopMaxRounds,
  requireProjectRoot,
  RISKS,
  usageGuard,
  usageFailure,
  UsageError,
} from '../project.js';
import { projectTemplate } from '../guidance.js';
import { answerWords, askIntent, guidedIntent, stillEmpty } from '../guide.js';
import { INTENT_WORD_LIMIT } from '../intent/intent-file.js';
import { canonicalCapabilities } from '../change/capabilities.js';
import { capabilityOverview, README_PATH } from '../readme/render.js';
import { askValid, type Terminal } from '../prompt.js';
import { changeYaml, deltaTemplate, intentTemplate, ruleSetTemplate, withSections } from '../templates.js';
import { projectSectionsAt, riskPolicy } from '../risk-policy.js';
import { agentNext, ISSUE_FIXES, refused } from '../hints.js';

export interface NewOptions {
  cwd: string;
  id: string;
  risk?: string;
  implementer?: string;
  capabilities?: string[];
  /** Archived changes this change corrects. */
  corrects?: string[];
  /** `--max-rounds`: the round budget, as typed. Without it the project's `loop.max_rounds`, or 3. */
  maxRounds?: string;
  now?: Date;
}

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function requireCapability(path: string): string {
  if (!path.split('/').every((segment) => SEGMENT.test(segment))) {
    throw new UsageError(
      `Invalid capability "${path}": use one or more names separated by "/", ` +
        'each starting with a letter or digit',
      agentNext('name the capability with segments separated by "/", each starting with a letter or digit'),
    );
  }
  const reserved = reservedNameMessage(path);
  if (reserved) throw new UsageError(`Invalid capability "${path}": ${reserved}`, agentNext(`rename the capability: ${ISSUE_FIXES['reserved-capability-name']}`));
  return path;
}

/** Why `id` cannot be used again, or `null` when it is free. */
function usedBy(root: string, ledger: LedgerEntry[], id: string): string | null {
  if (isLinkedChangeFolder(root, id)) return `ivk/changes/${id} is a link, and a change folder is a plain folder: remove the link first`;
  if (existsSync(join(changesDir(root), id))) return `"${id}" is already an open change`;
  const archived = `"${id}" was used by an archived change`;
  if (findEntry(ledger, id)) return archived;
  // An archive folder is `YYYY-MM-DD-<id>`.
  const archive = join(changesDir(root), 'archive');
  const isArchiveOf = (name: string) => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id;
  if (existsSync(archive) && readdirSync(archive).some(isArchiveOf)) return archived;
  return null;
}

/**
 * The template for a capability: a delta against a canonical intent in the intent-driven
 * format; a complete intent for a new capability or one whose canonical intent is in
 * the old format, which a delta cannot apply to. The project's own template for that
 * artefact, when it has one, with `<capability>` filled in.
 */
function capabilityFile(root: string, capability: string, risk: Risk): [string, string] {
  const canonical = readIfExists(join(canonicalDir(root, capability), 'intent.md'));
  const artefact = canonical !== null && !isOldFormat(canonical) ? 'delta' : 'intent';
  const own = projectTemplate(root, artefact)?.text.replaceAll('<capability>', capability);
  // At high the built-in templates hold the two headings of a security promise (security-promise-lists).
  // A rule set holds rules only, so its delta gets neither (review of #771).
  const lists = risk === 'high' && !isRuleSetName(capability);
  if (artefact === 'delta') return [`intents/${capability}/delta.md`, own ?? deltaTemplate(capability, lists)];
  // A rule set holds rules only: its own template, whatever the project's intent template has.
  if (isRuleSetName(capability)) return [`intents/${capability}/intent.md`, ruleSetTemplate(capability)];
  // The project sections the risk policy requires at the change's class, as empty headings.
  const sections = projectSectionsAt(riskPolicy(root), risk);
  return [`intents/${capability}/intent.md`, own === undefined ? intentTemplate(capability, sections, lists) : withSections(own, sections)];
}

interface NewPlan {
  root: string;
  risk: Risk;
  /** The folder of the change, relative to the project root. */
  rel: string;
  /** Files to write, relative to the change folder. */
  files: Array<[string, string]>;
}

/**
 * The class of a change created without `--risk` (new-default-risk): `default_risk` on the default
 * branch, as the checkout's git has it, read from the source the gates read; the checkout's own
 * only where there is no default branch. A default branch whose class does not read refuses.
 */
function newDefaultRisk(root: string): Risk {
  const ref = defaultBranch(root)?.commit ?? null;
  if (ref === null) return defaultRisk(root);
  // The gates read a config that does not parse as `{}`; `new` refuses it rather than guess `standard`.
  const risk = isMappingOrAbsent(git(root, ['show', `${ref}:./${CONFIG_PATH}`])) ? sourceDefaultRisk({ root }) : null;
  if (risk === null) {
    throw new UsageError(
      `default_risk in ivk/config.yaml on the default branch cannot be read: use ${RISKS.join(', ')}`,
      agentNext(`run ivk new with --risk ${RISKS.join(', ')}, and tell the owner that default_risk on the default branch does not read`),
    );
  }
  return risk;
}

/** Whether a config text is missing (null) or parses as a YAML mapping. */
function isMappingOrAbsent(text: string | null): boolean {
  if (text === null) return true;
  try {
    const data: unknown = parseYaml(text);
    return data === null || (typeof data === 'object' && !Array.isArray(data));
  } catch {
    return false;
  }
}

/** Every check that can refuse `new`, and the files it would write. Writes nothing. */
function planNew(opts: NewOptions): NewPlan | CommandResult {
  const root = requireProjectRoot(opts.cwd);
  if (!isChangeId(opts.id)) {
    throw new UsageError(
      `Invalid change ID "${opts.id}": start with a letter or digit, use only letters, ` +
        'digits, ".", "_" and "-", and not "archive"',
      agentNext('give the change an ID that starts with a letter or digit and holds only letters, digits, ".", "_" and "-"'),
    );
  }
  if (opts.risk !== undefined && !(RISKS as readonly string[]).includes(opts.risk)) {
    throw new UsageError(`Invalid risk "${opts.risk}": use ${RISKS.join(', ')}`, agentNext(`run ivk new with --risk ${RISKS.join(', ')}`));
  }
  const risk = opts.risk === undefined ? newDefaultRisk(root) : (opts.risk as Risk);
  const implementer = opts.implementer ?? 'human';
  if (!isPerformer(implementer)) {
    throw new UsageError(
      `Invalid implementer "${implementer}": use "human" or "agent:<name>", never a person's name`,
      agentNext('run ivk new with --implementer human or --implementer agent:<name>'),
    );
  }
  if (opts.maxRounds !== undefined && !/^[1-9][0-9]*$/.test(opts.maxRounds)) {
    throw new UsageError(`Invalid --max-rounds "${opts.maxRounds}": use a whole number above zero`, agentNext('give --max-rounds a whole number above zero'));
  }
  const maxRounds = opts.maxRounds === undefined ? loopMaxRounds(root) : Number(opts.maxRounds);
  const capabilities = [...new Set((opts.capabilities ?? []).map(requireCapability))];
  for (const capability of capabilities) {
    // A name under `rules` is a rule set's: the project's, or that of a context the project has (inherited-rules).
    const context = ruleSetContext(capability);
    if (isReservedRuleName(capability) && (context === undefined || (context !== null && !contextNames(root).includes(context)))) {
      throw new UsageError(
        `Invalid capability "${capability}": a name reserved for rule sets, and no rule set of this project ("rules", or "rules/<context>" of a context it has)`,
        agentNext('rename the capability, or name the project rule set "rules" or a context\'s "rules/<context>"'),
      );
    }
  }
  const corrects = [...new Set(opts.corrects ?? [])];
  for (const id of corrects) {
    if (!isChangeId(id)) throw new UsageError(`Invalid change ID "${id}" for --corrects`, agentNext('give --corrects the ID of an archived change: ivk ledger lists them'));
  }

  const ledger = readLedgerFile(join(root, 'ivk', 'ledger.jsonl'));
  const refusal = usedBy(root, ledger, opts.id);
  if (refusal) return refused(refusal, agentNext(`choose another change ID; ivk status ${opts.id} shows the change that has it`));
  const unknown = corrects.find((id) => !findEntry(ledger, id));
  if (unknown !== undefined) {
    return refused(`"${unknown}" is not an archived change`, agentNext('give --corrects the ID of an archived change: ivk ledger lists them'));
  }

  const files: Array<[string, string]> = [
    [
      'change.yaml',
      changeYaml({
        id: opts.id,
        risk,
        implementer,
        created: (opts.now ?? new Date()).toISOString().slice(0, 10),
        corrects,
        maxRounds,
      }),
    ],
    ...capabilities.map((capability) => capabilityFile(root, capability, risk)),
  ];
  return { root, risk, rel: `ivk/changes/${opts.id}`, files };
}

/** Write the planned files; the change folder must not exist yet. */
function writePlan(plan: NewPlan): string[] {
  const dir = join(plan.root, ...plan.rel.split('/'));
  mkdirSync(changesDir(plan.root), { recursive: true });
  mkdirSync(dir); // not recursive: fails rather than write into a folder that exists
  for (const [path, content] of plan.files) {
    const file = join(dir, ...path.split('/'));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content, { flag: 'wx' });
  }
  return plan.files.map(([path]) => `${plan.rel}/${path}`);
}

/**
 * What `new` says after writing a change that names no capability (intent-elicitation):
 * `validate` reports it as `change-empty` until it has one, and how to add one.
 */
function noCapability(plan: NewPlan, id: string): string[] {
  if (plan.files.some(([path]) => path.startsWith('intents/'))) return [];
  return [
    `This change names no capability, so "ivk validate" reports change-empty until it has one. ` +
      `Add one: write ${plan.rel}/intents/<capability>/intent.md ("ivk instructions intent" says how), ` +
      `or remove ${plan.rel} and run "ivk new ${id} --capability <capability>".`,
  ];
}

/**
 * The changes in flight for the change just written (draft-checks): the list `status` gives,
 * printed after the files so the drafter reads it before writing the intent. Nothing when
 * no other open change shares a capability or a zone.
 */
const flying = (plan: NewPlan, id: string): string[] => inFlightLines(inFlight(plan.root, id));

/**
 * Start a `flow: 2` change: `change.yaml` and an intent or delta template per
 * capability. It writes no `design.md`, `tasks.md` or `progress.md`: a design and a task
 * list are the agent's choice. Writes nothing when it refuses.
 */
export function runNew(opts: NewOptions): CommandResult {
  return usageGuard(() => {
    const plan = planNew(opts);
    if ('exitCode' in plan) return plan;
    return { exitCode: 0, stdout: [...writePlan(plan), ...noCapability(plan, opts.id), ...flying(plan, opts.id)].join('\n'), stderr: '' };
  });
}

const INTERRUPTED: CommandResult = refused('\nInterrupted: nothing was written', agentNext('run ivk new again to start the change'));

/** A capability name as typed, checked; the reason when it is not a valid name. */
function validCapability(answer: string): string | { invalid: string } {
  try {
    return requireCapability(answer.trim());
  } catch (cause) {
    if (cause instanceof UsageError) return { invalid: cause.reason };
    throw cause;
  }
}

/**
 * Choose the capabilities a change touches (intent-elicitation): the project's canonical
 * capabilities by context, each with its line from the project README; which of them the change
 * touches; then whether it is a new one, with the change ID proposed as its name when no
 * capability has it. Nothing is chosen without an answer. `null` when interrupted.
 */
async function askCapabilities(terminal: Terminal, root: string, id: string): Promise<string[] | null> {
  const groups = capabilityOverview(root);
  const existing = canonicalCapabilities(root);
  const chosen: string[] = [];
  if (existing.length === 0) {
    terminal.write('This project has no capabilities yet.\n');
  } else {
    const lines = [`The capabilities of this project, each with its line from ${README_PATH}:`];
    for (const group of groups) {
      if (group.capabilities.length === 0) continue;
      lines.push('', group.context === null ? 'Not in a context:' : `${group.context}${group.purpose === '' ? '' : `: ${group.purpose}`}`);
      for (const { capability, sentence } of group.capabilities) lines.push(`  - ${capability}${sentence === '' ? '' : `: ${sentence}`}`);
    }
    terminal.write(`${lines.join('\n')}\n\n`);
    const picked = await askValid(
      terminal,
      'Which of these does the change touch? Name them, separated by commas; leave it empty for none of them.\nCapabilities: ',
      (answer) => {
        const names = answer.split(/[\s,]+/).filter((name) => name !== '');
        const unknown = names.find((name) => !existing.includes(name));
        if (unknown !== undefined) {
          return { invalid: `"${unknown}" is not a capability of this project: name one from the list, or give it as a new capability next.` };
        }
        return names;
      },
    );
    if (picked === null) return null;
    chosen.push(...new Set(picked));
  }
  const proposal = existing.includes(id) || typeof validCapability(id) !== 'string' ? null : id;
  const also = chosen.length > 0 ? 'also ' : '';
  const question =
    proposal === null
      ? `Is it ${also}a new capability? Give its name, or leave it empty for none.\nNew capability: `
      : `Is it ${also}a new capability? Answer "yes" to name it "${proposal}" (the change ID), give another name, ` +
        'or leave it empty for none.\nNew capability: ';
  const added = await askValid(terminal, question, (answer) => {
    const name = answer.trim();
    if (name === '') return '';
    if (name.toLowerCase() === 'yes') {
      return proposal !== null ? proposal : { invalid: 'No name is proposed here: give the new capability\'s name, or leave it empty for none.' };
    }
    return validCapability(name);
  });
  if (added === null) return null;
  if (added !== '' && !chosen.includes(added)) chosen.push(added);
  return chosen;
}

/**
 * `new` with the guided dialogue: every check of `runNew` first, then the questions for
 * each capability that gets a complete `intent.md`, then all files at once. An
 * interrupted dialogue writes nothing.
 */
export async function runNewGuided(opts: NewOptions & { terminal: Terminal }): Promise<CommandResult> {
  const { terminal } = opts;
  try {
    let plan = planNew(opts);
    if ('exitCode' in plan) return plan;
    if ((opts.capabilities ?? []).length === 0) {
      const capabilities = await askCapabilities(terminal, plan.root, opts.id);
      if (capabilities === null) return INTERRUPTED;
      if (capabilities.length > 0) {
        plan = planNew({ ...opts, capabilities });
        if ('exitCode' in plan) return plan;
      }
    }
    // Required elements left empty: of the capabilities at the change's risk, and of the rule sets.
    const empty = { capability: [] as string[], ruleSet: [] as string[] };
    // `/done` ends the dialogue: what was answered is written, the rest keeps its template.
    const state: { done?: boolean } = {};
    const words = new Map<string, number>();
    for (const entry of plan.files) {
      if (state.done) break;
      const capability = /^intents\/(.+)\/intent\.md$/.exec(entry[0])?.[1];
      if (capability === undefined) continue;
      terminal.write(
        `\nThe intent of "${capability}": answer in your own words.\n` +
          'End an answer with an empty line. An empty answer skips the question or ends the probing of an item; ' +
          `"/done" writes what you have answered so far; Ctrl+C stops without writing anything.\n`,
      );
      const policy = riskPolicy(plan.root);
      const ruleSet = isRuleSetName(capability);
      const answers = await askIntent(terminal, plan.risk, entry[1], policy, ruleSet, state);
      if (answers === null) return INTERRUPTED;
      for (const { element, words: n } of answerWords(answers)) words.set(element, (words.get(element) ?? 0) + n);
      entry[1] = guidedIntent(entry[1], answers);
      const list = ruleSet ? empty.ruleSet : empty.capability;
      for (const element of stillEmpty(answers, plan.risk, policy, ruleSet)) {
        if (!list.includes(element)) list.push(element);
      }
    }
    const total = [...words.values()].reduce((sum, n) => sum + n, 0);
    if (total > INTENT_WORD_LIMIT) {
      const longest = [...words.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([element, n]) => `${element} (${n} words)`);
      terminal.write(
        `Your answers hold ${total} words; the owner reads at most ${INTENT_WORD_LIMIT} words before approving, and ` +
          `"ivk validate" warns above that. Longest: ${longest.join(', ')}. ` +
          'To shorten it, replace an answer with a shorter one of your own in the file before it is approved.\n',
      );
    }
    const lines = [...writePlan(plan), ...noCapability(plan, opts.id), ...flying(plan, opts.id)];
    if (empty.capability.length > 0) lines.push(`Still empty, required at risk ${plan.risk}: ${empty.capability.join(', ')}`);
    if (empty.ruleSet.length > 0) lines.push(`Still empty, required in a rule set: ${empty.ruleSet.join(', ')}`);
    return { exitCode: 0, stdout: lines.join('\n'), stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return usageFailure(cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
