import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { touchedCapabilities } from '../change/capabilities.js';
import { changeContextFiles } from '../change/hashes.js';
import { type Change, placeOf, readIfExists, reversalsOf } from '../change/load.js';
import { contextNames, contextOf } from '../context/layout.js';
import type { Issue } from '../intent/types.js';
import { type Decision, decisionSlug, nameKey, parseDecisions, scopeWords } from './design.js';
import { isCurrent } from './record.js';
import { findDecision, type PublishedDecision, publishedDecisions, recordLabel } from './records.js';
import { changeRule } from './rules.js';

/** The decisions of a change's `design.md`, and what is wrong with how they are written. None without a design. */
export function changeDecisions(change: Pick<Change, 'dir'>): { decisions: Decision[]; issues: Issue[] } {
  const text = readIfExists(join(change.dir, 'design.md'));
  return text === null ? { decisions: [], issues: [] } : parseDecisions(text);
}

/** What a change does with decisions, read from its files and the project's records. */
export interface ChangeDecisionPlan {
  added: Decision[];
  /** Each current record a decision of the change supersedes, with that decision. */
  superseded: Array<{ published: PublishedDecision; by: Decision }>;
  /** Each current record `decisions.remove` names. */
  removed: PublishedDecision[];
  /** The current records where the change applies, but those it supersedes or removes. */
  current: PublishedDecision[];
}

/**
 * The contexts a change applies to: the context of each capability it touches, where it
 * lives now and where `place:` puts it. Rule sets of a context (`rules/<context>`) count by
 * their context.
 */
export function changeContexts(change: Change): Set<string> {
  const contexts = new Set<string>();
  const place = placeOf(change);
  for (const capability of touchedCapabilities(change)) {
    const ruleSet = /^rules\/([^/]+)$/.exec(capability);
    if (ruleSet) {
      contexts.add(ruleSet[1]);
      continue;
    }
    const now = contextOf(change.root, capability);
    if (now !== null) contexts.add(now);
    const to = place[capability];
    if (to !== undefined && to !== null) contexts.add(to);
  }
  return contexts;
}

/** Whether a decision or record of a scope applies where a change applies. */
const appliesIn = (context: string | null, contexts: ReadonlySet<string>) => context === null || contexts.has(context);

/** What the change adds, supersedes and removes, and the current decisions where it applies. */
export function decisionPlan(change: Change, all: PublishedDecision[] = publishedDecisions(change.root)): ChangeDecisionPlan {
  const { decisions } = changeDecisions(change);
  const reversals = reversalsOf(change);
  const current = all.filter((p) => isCurrent(p.record));
  const superseded: ChangeDecisionPlan['superseded'] = [];
  for (const decision of decisions) {
    for (const name of decision.supersedes) {
      const published = findDecision(current, name);
      if (published && !superseded.some((s) => s.published.path === published.path)) superseded.push({ published, by: decision });
    }
  }
  const removed = reversals.remove.flatMap((name) => findDecision(current, name) ?? []);
  const gone = new Set([...superseded.map((s) => s.published.path), ...removed.map((r) => r.path)]);
  const contexts = changeContexts(change);
  return {
    added: decisions,
    superseded,
    removed,
    current: current.filter((p) => !gone.has(p.path) && appliesIn(p.record.scope?.context ?? p.context, contexts)),
  };
}

const issue = (code: string, message: string, line?: number): Issue => ({ level: 'error', code, message, ...(line === undefined ? {} : { line }) });

/** What is wrong with the decisions of a change's `design.md`, each with its line there. */
export function designDecisionIssues(change: Change, all: PublishedDecision[] = publishedDecisions(change.root)): Issue[] {
  const { decisions, issues } = changeDecisions(change);
  const out = [...issues];
  const known = new Set([...contextNames(change.root), ...changeContextFiles(change).map((c) => c.context)]);
  const named = new Set(reversalsOf(change).supersede.map(nameKey));
  const current = all.filter((p) => isCurrent(p.record));
  const seen = new Map<string, Decision>();
  for (const d of decisions) {
    const context = d.scope?.context ?? null;
    if (context !== null && !known.has(context)) {
      out.push(issue('decision-unknown-context', `Decision "${d.name}" applies to the context "${context}", which neither the project nor the change has.`, d.line));
    }
    const key = nameKey(d.name);
    const slug = decisionSlug(d.name);
    const twin = [...seen.values()].find((o) => nameKey(o.name) === key || decisionSlug(o.name) === slug);
    if (twin) {
      out.push(issue('decision-twice', `Decision "${d.name}" has the name of decision "${twin.name}" of the same design (names compare case-insensitively).`, d.line));
    } else {
      const record = all.find((p) => nameKey(p.record.name) === key || decisionSlug(p.record.name) === slug);
      if (record) {
        out.push(issue('decision-twice', `Decision "${d.name}" has the name of the published decision "${record.record.name}" (${record.path}); a name is never used again.`, d.line));
      }
    }
    seen.set(key, d);
    // A rule it gives the reason for (inherited-rules): of a rule set the change adds or alters, or a canonical one.
    if (d.rule !== null && changeRule(change, d.rule) === null) {
      out.push(issue('decision-unknown-rule', `Decision "${d.name}" names the rule "${d.rule}", which no rule set the change adds or alters and no canonical rule set has.`, d.line));
    }
    for (const name of d.supersedes) {
      if (!findDecision(current, name)) {
        out.push(issue('decision-not-current', `Decision "${d.name}" supersedes "${name}", which is no current decision (ivk decisions --all).`, d.line));
      } else if (!named.has(nameKey(name))) {
        out.push(
          issue(
            'decision-unnamed',
            `Decision "${d.name}" supersedes "${name}", which change.yaml does not name: add it under decisions: supersede: in change.yaml, which the owner approves.`,
            d.line,
          ),
        );
      }
    }
  }
  return out;
}

/** What is wrong with `decisions:` of a change's `change.yaml`. */
export function reversalIssues(change: Change, all: PublishedDecision[] = publishedDecisions(change.root)): Issue[] {
  const { decisions } = changeDecisions(change);
  const { supersede, remove } = reversalsOf(change);
  const current = all.filter((p) => isCurrent(p.record));
  const out: Issue[] = [];
  for (const [key, names] of [['supersede', supersede], ['remove', remove]] as const) {
    for (const name of names) {
      if (!findDecision(current, name)) {
        out.push(issue('decision-not-current', `decisions.${key} names "${name}", which is no current decision (ivk decisions --all).`));
        continue;
      }
      if (key === 'supersede' && !decisions.some((d) => d.supersedes.some((s) => nameKey(s) === nameKey(name)))) {
        out.push(
          issue(
            'decision-named-unused',
            `decisions.supersede names "${name}", but no decision of design.md supersedes it: add "Supersedes: ${name}" to the decision that replaces it, or name it under decisions.remove.`,
          ),
        );
      }
    }
  }
  return out;
}

/** Every decision issue of a change, as `verify` and `archive` refuse on them: `file:line code message`. */
export function decisionRefusals(change: Change): string[] {
  const all = publishedDecisions(change.root);
  const at = (file: string, i: Issue) => `ivk/changes/${change.id}/${file}${i.line === undefined ? '' : `:${i.line}`} ${i.code} ${i.message}`;
  return [
    ...designDecisionIssues(change, all).filter((i) => i.level === 'error').map((i) => at('design.md', i)),
    ...reversalIssues(change, all).filter((i) => i.level === 'error').map((i) => at('change.yaml', i)),
  ];
}

/** The decisions whose checks a change's verify runs: those it adds and the current ones where it applies. */
export interface CheckedDecision {
  name: string;
  scope: string;
  /** `added` by the change, or a `current` record. */
  from: 'added' | 'current';
  checks: Decision['checks'];
}

export function checkedDecisions(change: Change): CheckedDecision[] {
  const plan = decisionPlan(change);
  return [
    ...plan.added.map((d) => ({ name: d.name, scope: scopeWords(d.scope ?? { context: null }), from: 'added' as const, checks: d.checks })),
    ...plan.current.map((p) => ({
      name: p.record.name,
      scope: scopeWords(p.record.scope ?? { context: p.context }),
      from: 'current' as const,
      checks: p.record.checks,
    })),
  ];
}

/** The hash of the decisions a run checks: absent when none is in scope, so a run without decisions is written as before. */
export function decisionsHash(checked: CheckedDecision[]): string | undefined {
  if (checked.length === 0) return undefined;
  const value = checked.map((d) => [d.from, d.name, d.scope, d.checks.map((c) => ('command' in c ? ['command', c.command] : 'none' in c ? ['none', c.none] : ['malformed', c.malformed]))]);
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/** The path of the record a decision of the change will be published at. */
export const addedPath = (d: Decision) => recordLabel(d.scope?.context ?? null, d.name);
