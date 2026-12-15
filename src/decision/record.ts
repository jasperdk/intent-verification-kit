import { type Check, toCheck } from '../intent/spec-file.js';
import { type Decision, type DecisionScope, scopeOf, scopeWords } from './design.js';

/**
 * A decision record (`decision-records`): one published decision, written by `archive` to
 * `ivk/decisions/<slug>.md` or `ivk/contexts/<context>/decisions/<slug>.md`. It names the
 * change it came from and the date, never a person. A later archive adds one line after
 * `Date:` when it supersedes or removes the decision, and changes nothing else. Pure; the
 * parser never throws.
 */
export interface DecisionRecord {
  name: string;
  change: string;
  date: string;
  /** `null` when `Applies to:` cannot be read. */
  scope: DecisionScope | null;
  supersedes: string[];
  /** The `Rule:` line's value as written: `<name> (<rule set>)`. */
  rule: string | null;
  /** The text after `Superseded by:`; null for a record that is not superseded. */
  supersededBy: string | null;
  /** The text after `Removed by:`; null for a record that is not removed. */
  removedBy: string | null;
  chosen: string;
  reason: string;
  rejected: string;
  checks: Check[];
}

/** A record no later one supersedes and no change removed. */
export const isCurrent = (record: Pick<DecisionRecord, 'supersededBy' | 'removedBy'>) => record.supersededBy === null && record.removedBy === null;

/** The name of the successor a `Superseded by:` line gives: the text before ` (change `. */
export const successorName = (supersededBy: string) => supersededBy.replace(/ \(change [^)]*\)$/, '');

const checkText = (check: Check) => ('command' in check ? `\`${check.command}\`` : 'none' in check ? `none (${check.none})` : check.malformed);

/** The bytes of a new record for a decision of the change `change`, archived on `date`; `rule` the rule's line value. */
export function renderRecord(decision: Decision, change: string, date: string, rule: string | null): string {
  return (
    `# Decision: ${decision.name}\n\n` +
    `Change: ${change}\n` +
    `Date: ${date}\n` +
    `Applies to: ${scopeWords(decision.scope ?? { context: null })}\n` +
    decision.supersedes.map((s) => `Supersedes: ${s}\n`).join('') +
    (rule === null ? '' : `Rule: ${rule}\n`) +
    `\n## Chosen\n${decision.chosen}\n\n## Reason\n${decision.reason}\n\n## Rejected\n${decision.rejected}\n\n` +
    `## Checks\n${decision.checks.map((c) => `- CHECK: ${checkText(c)}`).join('\n')}\n`
  );
}

/** The record with one line added after `Date:`: the record is then superseded or removed. */
export function markRecord(text: string, line: string): string {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^Date:/.test(l));
  lines.splice(at === -1 ? 1 : at + 1, 0, line);
  return lines.join('\n');
}

/** The line that marks a record superseded by `successor` of the change `change` on `date`. */
export const supersededLine = (successor: string, change: string, date: string) => `Superseded by: ${successor} (change ${change}, ${date})`;
/** The line that marks a record removed by the change `change` on `date`. */
export const removedLine = (change: string, date: string) => `Removed by: change ${change} (${date})`;

const HEADER = /^(change|date|applies to|supersedes|rule|superseded by|removed by):[ \t]*(.*)$/i;

/** A record's text, read. */
export function parseRecord(text: string): DecisionRecord {
  const lines = text.split(/\r?\n/);
  const record: DecisionRecord = {
    name: '',
    change: '',
    date: '',
    scope: null,
    supersedes: [],
    rule: null,
    supersededBy: null,
    removedBy: null,
    chosen: '',
    reason: '',
    rejected: '',
    checks: [],
  };
  let section: string | null = null;
  const body: Record<string, string[]> = {};
  lines.forEach((line, i) => {
    const title = /^#[ \t]+Decision:[ \t]*(.*)$/i.exec(line);
    if (title && record.name === '') {
      record.name = title[1].trim();
      return;
    }
    const heading = /^##[ \t]+(.*)$/.exec(line);
    if (heading) {
      section = heading[1].trim().toLowerCase();
      body[section] = [];
      return;
    }
    if (section !== null) {
      if (section === 'checks') {
        const check = /^\s*[-*]\s*check:\s*(.*)$/i.exec(line);
        if (check) record.checks.push(toCheck(check[1], i + 1));
      } else body[section].push(line);
      return;
    }
    const m = HEADER.exec(line);
    if (!m) return;
    const value = m[2].trim();
    switch (m[1].toLowerCase()) {
      case 'change':
        record.change = value;
        break;
      case 'date':
        record.date = value;
        break;
      case 'applies to':
        record.scope = scopeOf(value);
        break;
      case 'supersedes':
        record.supersedes.push(value);
        break;
      case 'rule':
        record.rule = value;
        break;
      case 'superseded by':
        record.supersededBy = value;
        break;
      case 'removed by':
        record.removedBy = value;
        break;
    }
  });
  const text_ = (name: string) => (body[name] ?? []).join('\n').trim();
  record.chosen = text_('chosen');
  record.reason = text_('reason');
  record.rejected = text_('rejected');
  return record;
}
