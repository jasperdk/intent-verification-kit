import { INTENT_SCHEMA, parseIntentFile } from './intent-file.js';
import { parseSectionDelta } from './section-delta.js';
import { isEmptyBody } from './sections.js';
import type { Issue } from './types.js';

/**
 * An outcome or constraint nobody filled in (newcomer-fixes): its text is empty once
 * comments are removed, or its name is still a template placeholder, written wholly in
 * angle brackets such as `<name>`. In an open change it is an error, so that `status`
 * names fixing it before the owner is asked to approve; in a canonical file a warning,
 * so that complete files stay valid.
 */

interface Item {
  kind: 'Outcome' | 'Constraint';
  name: string;
  body: string;
  line: number;
}

const PLACEHOLDER = /^<[^<>]*>$/;

function issuesOf(items: Item[], level: Issue['level']): Issue[] {
  return items.flatMap((item): Issue[] => {
    const what = `${item.kind} "${item.name}"`;
    if (PLACEHOLDER.test(item.name.trim())) {
      return [{ level, code: 'empty-item', message: `${what} still has the template's placeholder name: rename it and write its text.`, line: item.line }];
    }
    if (isEmptyBody(item.body)) {
      return [{ level, code: 'empty-item', message: `${what} has no text: say what it means, or remove it.`, line: item.line }];
    }
    return [];
  });
}

/** The empty or placeholder items of a complete intent or a rule set's intent. */
export function emptyItemIssues(markdown: string, level: Issue['level']): Issue[] {
  const file = parseIntentFile(markdown);
  return issuesOf(
    [
      ...file.outcomes.map((item) => ({ kind: 'Outcome' as const, name: item.name, body: item.body, line: item.line })),
      ...file.constraints.map((item) => ({ kind: 'Constraint' as const, name: item.name, body: item.body, line: item.line })),
    ],
    level,
  );
}

/** The empty or placeholder items a delta adds or modifies; a removal's text is its reason, checked elsewhere. */
export function emptyDeltaItemIssues(markdown: string, level: Issue['level']): Issue[] {
  const delta = parseSectionDelta(markdown, INTENT_SCHEMA);
  const items: Item[] = [];
  for (const op of delta.operations) {
    if (op.kind !== 'items' || op.action === 'REMOVED') continue;
    const kind = op.section.toLowerCase() === 'outcomes' ? 'Outcome' : op.section.toLowerCase() === 'constraints' ? 'Constraint' : null;
    if (kind === null) continue;
    for (const item of op.items) items.push({ kind, name: item.name, body: item.body, line: item.line });
  }
  return issuesOf(items, level);
}
