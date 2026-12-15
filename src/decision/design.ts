import { fenceTracker } from '../intent/fence.js';
import { type Check, toCheck } from '../intent/spec-file.js';
import type { Issue } from '../intent/types.js';

/**
 * Decisions (`decision-records`): a choice about how the software is built, written in a
 * change's `design.md` as `### Decision: <name>` and published by `archive` as a record.
 * This file reads them from `design.md`; it is pure and never throws.
 */

/** Where a decision applies: the project (`context: null`) or one context. */
export interface DecisionScope {
  context: string | null;
}

export interface Decision {
  name: string;
  /** Line of the `### Decision:` heading, 1-based. */
  line: number;
  /** `null` when `Applies to:` is missing or neither `project` nor `context <name>`. */
  scope: DecisionScope | null;
  chosen: string;
  reason: string;
  rejected: string;
  supersedes: string[];
  /** The name of the rule `Rule:` names; null without one. */
  rule: string | null;
  checks: Check[];
}

export const DECISION_HEADING = /^###[ \t]+Decision:[ \t]*(.*?)[ \t#]*$/i;
/** A heading of level 1 to 3: it ends a decision. */
const ENDS = /^#{1,3}[ \t]/;
const LABEL = /^(applies to|chosen|reason|rejected|supersedes|rule):[ \t]*(.*)$/i;
const CHECK_LINE = /^\s*[-*]\s*check:\s*(.*)$/i;
const APPLIES = /^(?:project|context[ \t]+([A-Za-z0-9][A-Za-z0-9._-]*))$/i;

/** The words of a scope, as `Applies to:` gives them. */
export const scopeWords = (scope: DecisionScope) => (scope.context === null ? 'project' : `context ${scope.context}`);

/** The scope an `Applies to:` value gives; null when it is neither form. */
export function scopeOf(text: string): DecisionScope | null {
  const m = APPLIES.exec(text.trim());
  if (!m) return null;
  return { context: m[1] ?? null };
}

/** A decision's name as names are compared: case-insensitively, whitespace made one space. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** The file name of a decision's record: its name lowercased, each run of other characters one `-`. */
export const decisionSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** The decisions of a `design.md`, and what is wrong with them. A design without decisions gives none and no issue. */
export function parseDecisions(text: string): { decisions: Decision[]; issues: Issue[] } {
  const lines = text.split(/\r?\n/);
  const fenced = fenceTracker();
  const decisions: Decision[] = [];
  const issues: Issue[] = [];
  let current: (Decision & { labels: Set<string>; last: 'chosen' | 'reason' | 'rejected' | null; malformedScope: string | null }) | null = null;

  const finish = () => {
    if (current === null) return;
    const d = current;
    const missing: string[] = [];
    if (!d.labels.has('applies to')) missing.push('"Applies to:"');
    if (d.chosen === '') missing.push('"Chosen:"');
    if (d.reason === '') missing.push('"Reason:"');
    if (d.rejected === '') missing.push('"Rejected:"');
    if (d.checks.length === 0) missing.push('a "- CHECK:" line');
    if (missing.length > 0) {
      issues.push(error('decision-invalid', `Decision "${d.name}" has no ${missing.join(', ')}.`, d.line));
    }
    if (d.malformedScope !== null) {
      issues.push(
        error('decision-invalid', `Decision "${d.name}": "Applies to: ${d.malformedScope}" is neither "project" nor "context <name>".`, d.line),
      );
    }
    for (const check of d.checks) {
      if ('malformed' in check) {
        issues.push(
          error('decision-invalid', `Decision "${d.name}": "CHECK: ${check.malformed}" is neither one command in backticks nor "none (<reason>)".`, check.line),
        );
      }
    }
    if (d.name === '') issues.push(error('decision-invalid', 'A "### Decision:" heading has no name.', d.line));
    const { labels: _labels, last: _last, malformedScope: _malformed, ...decision } = d;
    decisions.push(decision);
    current = null;
  };

  lines.forEach((raw, i) => {
    const n = i + 1;
    if (fenced(raw)) {
      if (current !== null && current.last !== null) current[current.last] = `${current[current.last]}\n${raw}`.trim();
      return;
    }
    const heading = DECISION_HEADING.exec(raw);
    if (heading) {
      finish();
      current = {
        name: heading[1].trim(),
        line: n,
        scope: null,
        chosen: '',
        reason: '',
        rejected: '',
        supersedes: [],
        rule: null,
        checks: [],
        labels: new Set(),
        last: null,
        malformedScope: null,
      };
      return;
    }
    if (ENDS.test(raw)) {
      finish();
      return;
    }
    if (current === null) return;
    const check = CHECK_LINE.exec(raw);
    if (check) {
      current.checks.push(toCheck(check[1], n));
      current.last = null;
      return;
    }
    const label = LABEL.exec(raw.trim());
    if (label) {
      const key = label[1].toLowerCase();
      const value = label[2].trim();
      current.labels.add(key);
      current.last = null;
      if (key === 'applies to') {
        current.scope = scopeOf(value);
        if (current.scope === null) current.malformedScope = value;
      } else if (key === 'supersedes') {
        if (value !== '') current.supersedes.push(value);
      } else if (key === 'rule') {
        current.rule = value === '' ? null : value;
      } else {
        const field = key as 'chosen' | 'reason' | 'rejected';
        current[field] = value;
        current.last = field;
      }
      return;
    }
    // A line that continues the last of Chosen, Reason and Rejected.
    if (current.last !== null && raw.trim() !== '') current[current.last] = `${current[current.last]}\n${raw.trim()}`.trim();
  });
  finish();
  return { decisions, issues };
}

function error(code: string, message: string, line: number): Issue {
  return { level: 'error', code, message, line };
}
