import { ELEMENTS, type ElementName, type Heading, type IntentDoc, type Issue } from './types.js';
import { fenceTracker } from './fence.js';
import { parseIntent } from './parse.js';

const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const ITEM_OPERATION = /^(added|modified|removed)\s+(criteria|constraints)$/i;
const REPLACE_OPERATION = /^replaced\s+(.+)$/i;
const ITEM_PREFIX = /^(criterion|scenario|constraint):/i;

/** Elements whose items are changed one by one, never replaced whole. */
const ITEM_ELEMENTS: Record<ItemTarget, ElementName> = {
  Criteria: 'Success Criteria',
  Constraints: 'Constraints',
};

export type ItemAction = 'ADDED' | 'MODIFIED' | 'REMOVED';
export type ItemTarget = 'Criteria' | 'Constraints';

export interface DeltaScenario {
  name: string;
  body: string;
  line: number;
  /** Last non-blank line that belongs to the scenario. */
  endLine: number;
}

export interface DeltaItem {
  name: string;
  /** For a removal, the reason. For a criterion, the text before its first scenario. */
  body: string;
  /** Always empty for constraints. */
  scenarios: DeltaScenario[];
  line: number;
  /** Last non-blank line that belongs to the item, scenarios included. */
  endLine: number;
  /** The item's lines from its heading to `endLine`, joined with `\n`. */
  text: string;
}

export interface ItemOperation {
  kind: 'items';
  action: ItemAction;
  target: ItemTarget;
  items: DeltaItem[];
  line: number;
  endLine: number;
}

export interface ReplaceOperation {
  kind: 'replace';
  action: 'REPLACED';
  /** May be Success Criteria or Constraints; `checkDelta` reports that. */
  target: ElementName;
  body: string;
  line: number;
  endLine: number;
}

export type DeltaOperation = ItemOperation | ReplaceOperation;

export interface Delta {
  /** The text of the first `#` heading. */
  title: string | null;
  /** `<capability>` from a `# Delta: <capability>` title. */
  capability: string | null;
  operations: DeltaOperation[];
  /** Headings that could not be placed: unknown operations, misplaced items, extra titles. */
  otherHeadings: Heading[];
  /**
   * Text under an item operation that no item holds, before its first item or
   * under a misplaced heading: the line of its first non-blank line outside
   * comments, and the operation.
   */
  unplacedText: Array<{ line: number; operation: string }>;
  /**
   * The line of the first non-blank line outside comments between the title and the
   * next heading, or `null`. That text is not part of any operation, so it would be lost.
   */
  textBeforeOperations: number | null;
}

function elementFor(text: string): ElementName | undefined {
  const wanted = text.replace(/\s+/g, ' ').trim().toLowerCase();
  return ELEMENTS.find((e) => e.toLowerCase() === wanted);
}

function itemName(text: string, kind: 'Criterion' | 'Scenario' | 'Constraint'): string | null {
  const m = new RegExp(`^${kind}:\\s*(.+)$`, 'i').exec(text);
  return m ? m[1].trim() : null;
}

function capitalise(word: string): string {
  return word[0].toUpperCase() + word.slice(1).toLowerCase();
}

function isEmpty(body: string): boolean {
  return body.replace(/<!--[\s\S]*?-->/g, '').trim() === '';
}

/** 0-based index of the first line that is not blank once comments are removed, or -1. */
function firstTextLine(lines: string[]): number {
  const text = lines.join('\n').replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ''));
  return text.split('\n').findIndex((l) => l.trim() !== '');
}

interface Sink {
  lines: string[];
}

/**
 * Parse a delta Markdown file into its operations. Never throws: headings that
 * cannot be placed are kept in `otherHeadings`, and text under an item
 * operation that no item holds in `unplacedText`, for `checkDelta` to judge.
 */
export function parseDelta(markdown: string): Delta {
  const delta: Delta = {
    title: null,
    capability: null,
    operations: [],
    otherHeadings: [],
    unplacedText: [],
    textBeforeOperations: null,
  };
  const lines = markdown.split(/\r?\n/);
  const closers: Array<() => void> = [];

  let operation: DeltaOperation | null = null;
  /** Under a `##` heading that is not an operation, already reported; its content is ignored. */
  let unknownOperation = false;
  let item: DeltaItem | null = null;
  let scenario: DeltaScenario | null = null;
  let sink: Sink | null = null;
  /** Lines under an item operation's heading, until the next heading. */
  let loose: { operation: string; start: number; lines: string[] } | null = null;
  /** Lines under the title, until the next heading. */
  let intro: { start: number; lines: string[] } | null = null;
  const fenced = fenceTracker();

  const closeLoose = () => {
    const first = loose ? firstTextLine(loose.lines) : -1;
    if (loose && first !== -1) {
      delta.unplacedText.push({ line: loose.start + first, operation: loose.operation });
    }
    loose = null;
  };

  const closeIntro = () => {
    const first = intro ? firstTextLine(intro.lines) : -1;
    if (intro && first !== -1) delta.textBeforeOperations = intro.start + first;
    intro = null;
  };

  const open = (assign: (body: string) => void): Sink => {
    const opened: Sink = { lines: [] };
    closers.push(() => assign(opened.lines.join('\n').trim()));
    return opened;
  };

  const closeItem = () => {
    item = null;
    scenario = null;
    sink = null;
  };

  const extend = (line: number) => {
    if (operation) operation.endLine = line;
    if (item) item.endLine = line;
    if (scenario) scenario.endLine = line;
  };

  lines.forEach((raw, index) => {
    const line = index + 1;

    const heading = fenced(raw) ? null : HEADING.exec(raw);
    if (!heading) {
      // After a misplaced heading under an item operation no item is open either:
      // collect the text from here, as after the operation's own heading.
      if (!loose && operation?.kind === 'items' && !item) {
        loose = { operation: `${operation.action} ${operation.target}`, start: line, lines: [] };
      }
      sink?.lines.push(raw);
      loose?.lines.push(raw);
      intro?.lines.push(raw);
      if (raw.trim() !== '') extend(line);
      return;
    }

    const level = heading[1].length;
    const headingText = heading[2].trim();
    closeLoose();
    closeIntro();

    if (level <= 2) {
      operation = null;
      unknownOperation = false;
      closeItem();

      if (level === 1) {
        if (delta.title === null) {
          delta.title = headingText;
          const m = /^delta:\s*(.+)$/i.exec(headingText);
          delta.capability = m ? m[1].trim() : null;
          intro = { start: line + 1, lines: [] };
        } else {
          delta.otherHeadings.push({ level, text: headingText, line });
        }
        return;
      }

      const normalised = headingText.replace(/\s+/g, ' ');
      const itemOp = ITEM_OPERATION.exec(normalised);
      if (itemOp) {
        operation = {
          kind: 'items',
          action: itemOp[1].toUpperCase() as ItemAction,
          target: capitalise(itemOp[2]) as ItemTarget,
          items: [],
          line,
          endLine: line,
        };
        delta.operations.push(operation);
        loose = { operation: `${operation.action} ${operation.target}`, start: line + 1, lines: [] };
        return;
      }
      const replaceOp = REPLACE_OPERATION.exec(normalised);
      const element = replaceOp ? elementFor(replaceOp[1]) : undefined;
      if (element) {
        const replaced: ReplaceOperation = {
          kind: 'replace',
          action: 'REPLACED',
          target: element,
          body: '',
          line,
          endLine: line,
        };
        operation = replaced;
        delta.operations.push(replaced);
        sink = open((body) => (replaced.body = body));
        return;
      }
      delta.otherHeadings.push({ level, text: headingText, line });
      unknownOperation = true;
      return;
    }

    // Level 3 and deeper.
    const unplaced = () => delta.otherHeadings.push({ level, text: headingText, line });
    if (!operation) {
      // Before any operation, or after an extra title: the text under it would be
      // lost, so keep the heading for `checkDelta`. Under an unknown operation the
      // operation itself is reported and its content ignored.
      if (!unknownOperation) unplaced();
      return;
    }
    if (level === 3 && operation.kind === 'items') closeItem();
    extend(line);

    if (operation.kind === 'replace') {
      sink?.lines.push(raw);
      return;
    }

    const kind = operation.target === 'Criteria' ? 'Criterion' : 'Constraint';
    if (level === 3) {
      const name = itemName(headingText, kind);
      if (name !== null) {
        const opened: DeltaItem = { name, body: '', scenarios: [], line, endLine: line, text: '' };
        operation.items.push(opened);
        item = opened;
        sink = open((body) => (opened.body = body));
        return;
      }
      // Not an item of this operation's kind, whatever its prefix: its text would be lost.
      unplaced();
      return;
    } else if (!item) {
      // No item is open, so there is nothing to hold the text under it.
      unplaced();
      return;
    } else if (level === 4 && kind === 'Criterion') {
      const name = itemName(headingText, 'Scenario');
      if (name !== null) {
        const opened: DeltaScenario = { name, body: '', line, endLine: line };
        (item as DeltaItem).scenarios.push(opened);
        scenario = opened;
        sink = open((body) => (opened.body = body));
        return;
      }
      sink?.lines.push(raw);
    } else {
      sink?.lines.push(raw);
    }

    if (ITEM_PREFIX.test(headingText)) unplaced();
  });

  closeLoose();
  closeIntro();
  for (const close of closers) close();
  for (const op of delta.operations) {
    if (op.kind !== 'items') continue;
    for (const it of op.items) it.text = lines.slice(it.line - 1, it.endLine).join('\n');
  }
  return delta;
}

export const TEXT_BEFORE_OPERATIONS =
  'Text between the delta title and the first operation is not part of any operation, so it would be lost: move it into an operation, or turn it into an HTML comment.';

/**
 * Report what is malformed in a delta and what does not fit the canonical intent
 * it would be applied to. `canonical` is `null` when the capability has none.
 */
export function checkDelta(delta: Delta, canonical: IntentDoc | null): Issue[] {
  const issues: Issue[] = [];
  const error = (code: string, message: string, line?: number) =>
    issues.push({ level: 'error', code, message, ...(line === undefined ? {} : { line }) });

  if (canonical === null) {
    error(
      'delta-for-new-capability',
      `There is no canonical intent${delta.capability ? ` for "${delta.capability}"` : ''} to apply this delta to: a new capability needs a complete intent.md.`,
    );
  }

  if (delta.operations.length === 0) {
    error('delta-empty', 'The delta has no operations, such as "## ADDED Criteria".');
  }

  if (delta.textBeforeOperations !== null) {
    error('mislevelled-heading', TEXT_BEFORE_OPERATIONS, delta.textBeforeOperations);
  }

  for (const heading of delta.otherHeadings) {
    if (heading.level === 2) {
      error(
        'delta-unknown-operation',
        `"## ${heading.text}" is not an operation: use ADDED, MODIFIED or REMOVED with Criteria or Constraints, or REPLACED with Intent, Domain Context, Validation or Ethical Considerations.`,
        heading.line,
      );
    } else if (heading.level >= 3 && ITEM_PREFIX.test(heading.text)) {
      error(
        'mislevelled-heading',
        `"${'#'.repeat(heading.level)} ${heading.text}" is misplaced: use "### Criterion: <name>" under a Criteria operation, "#### Scenario: <name>" under a criterion, and "### Constraint: <name>" under a Constraints operation.`,
        heading.line,
      );
    } else {
      // An extra title, or a heading that is not part of any operation or item.
      error(
        'mislevelled-heading',
        `"${'#'.repeat(heading.level)} ${heading.text}" is not part of any operation or item, so its text would be lost: use "### Criterion: <name>" or "### Constraint: <name>" under an operation.`,
        heading.line,
      );
    }
  }

  for (const text of delta.unplacedText) {
    error(
      'mislevelled-heading',
      `Text under "## ${text.operation}" is not part of any item, so it would be lost: put it inside an item, or remove it.`,
      text.line,
    );
  }

  const named = new Set<string>();
  for (const op of delta.operations) {
    if (op.kind !== 'items') continue;
    const kind = op.target === 'Criteria' ? 'Criterion' : 'Constraint';
    for (const it of op.items) {
      const key = `${op.target}:${it.name.toLowerCase()}`;
      if (named.has(key)) {
        error(
          'duplicate-item',
          `${kind} "${it.name}" appears more than once among the ${op.target} operations: name each ${kind.toLowerCase()} once.`,
          it.line,
        );
      }
      named.add(key);
    }
  }

  const seen = new Set<string>();
  for (const op of delta.operations) {
    const heading = `## ${op.action} ${op.target}`;
    const key = heading.toLowerCase();
    if (seen.has(key)) {
      error('delta-duplicate-operation', `"${heading}" appears more than once.`, op.line);
    }
    seen.add(key);

    if (op.kind === 'replace') {
      if (op.target === 'Success Criteria' || op.target === 'Constraints') {
        error(
          'delta-replace-not-allowed',
          `"${heading}" is not allowed: change its items with ADDED, MODIFIED and REMOVED.`,
          op.line,
        );
      } else if (isEmpty(op.body)) {
        error('delta-empty', `"${heading}" is empty.`, op.line);
      }
      continue;
    }

    if (op.items.length === 0) {
      error('delta-empty', `"${heading}" has no items.`, op.line);
      continue;
    }

    const kind = op.target === 'Criteria' ? 'Criterion' : 'Constraint';
    const existing = new Set(
      (op.target === 'Criteria' ? canonical?.criteria : canonical?.constraints)?.map((i) =>
        i.name.toLowerCase(),
      ) ?? [],
    );
    for (const it of op.items) {
      if (op.action === 'REMOVED' && isEmpty(it.body)) {
        error(
          'delta-removal-without-reason',
          `Removing ${kind} "${it.name}" needs a reason in its body.`,
          it.line,
        );
      }
      if (canonical === null) continue;
      const exists = existing.has(it.name.toLowerCase());
      if (op.action === 'ADDED' && exists) {
        error(
          'delta-item-exists',
          `${kind} "${it.name}" already exists in "## ${ITEM_ELEMENTS[op.target]}": use MODIFIED to change it.`,
          it.line,
        );
      } else if (op.action !== 'ADDED' && !exists) {
        error(
          'delta-item-missing',
          `${kind} "${it.name}" cannot be ${op.action.toLowerCase()}: it is not in "## ${ITEM_ELEMENTS[op.target]}" of the canonical intent.`,
          it.line,
        );
      }
    }
  }

  return issues.sort(
    (a, b) => (a.line ?? 0) - (b.line ?? 0) || a.code.localeCompare(b.code),
  );
}

/** Replace `deleteCount` lines from 0-based `start` with `insert` (lines without endings). */
interface Edit {
  start: number;
  deleteCount: number;
  insert: string[];
}

const splitText = (text: string) => text.split('\n');

/**
 * Apply a delta to the text of a canonical intent and return the merged text.
 *
 * Line-range surgery on the canonical file, every range taken from one parse of the
 * original: removals and modifications, then additions after the last remaining
 * item of their element, then replaced elements. The ranges are disjoint and in
 * original line numbers, so one pass builds the result without renumbering; text
 * appended at the end of the file comes last. Lines outside the touched ranges are
 * kept byte for byte, inserted lines use the canonical file's line ending, and a
 * file without a final newline gains one only when something is appended after its
 * last line.
 *
 * Never throws. An operation that does not fit (an item missing or already present,
 * a name used twice, a REPLACED that is not allowed or is empty) is skipped:
 * `checkDelta` is what reports it.
 */
export function applyDelta(canonicalText: string, delta: Delta): string {
  const doc = parseIntent(canonicalText);
  const eol = canonicalText.includes('\r\n') ? '\r\n' : '\n';
  // 0-based index i holds line i + 1, with its line ending kept.
  const lines = canonicalText === '' ? [] : canonicalText.split(/(?<=\n)/);
  const isBlank = (line: number) => lines[line - 1].trim() === '';

  const edits: Edit[] = [];
  const removals: Array<{ start: number; end: number }> = [];
  const atEnd: string[][] = [];
  const touched = new Set<string>();
  const removed = new Set<string>();
  const additions: Record<ItemTarget, DeltaItem[]> = { Criteria: [], Constraints: [] };

  for (const op of delta.operations) {
    if (op.kind !== 'items') continue;
    const existing = op.target === 'Criteria' ? doc.criteria : doc.constraints;
    for (const it of op.items) {
      const key = `${op.target}:${it.name.toLowerCase()}`;
      if (touched.has(key)) continue;
      touched.add(key);
      const found = existing.find((i) => i.name.toLowerCase() === it.name.toLowerCase());

      if (op.action === 'ADDED') {
        if (!found) additions[op.target].push(it);
      } else if (found && op.action === 'MODIFIED') {
        edits.push({
          start: found.line - 1,
          deleteCount: found.endLine - found.line + 1,
          insert: splitText(it.text),
        });
      } else if (found) {
        // The item and the blank lines after it.
        let end = found.endLine;
        while (end < lines.length && isBlank(end + 1)) end++;
        removals.push({ start: found.line, end });
        removed.add(key);
      }
    }
  }

  for (const r of removals) {
    edits.push({ start: r.start - 1, deleteCount: r.end - r.start + 1, insert: [] });
  }

  for (const target of ['Criteria', 'Constraints'] as const) {
    const added = additions[target];
    if (added.length === 0) continue;
    const texts = added.flatMap((it, i) => [...(i === 0 ? [] : ['']), ...splitText(it.text)]);
    const name = ITEM_ELEMENTS[target];
    const element = doc.elements[name];
    if (!element) {
      atEnd.push([`## ${name}`, '', ...texts]);
      continue;
    }
    const items = target === 'Criteria' ? doc.criteria : doc.constraints;
    const remaining = items.filter((i) => !removed.has(`${target}:${i.name.toLowerCase()}`));
    let anchor: number;
    let deleteCount = 0;
    if (remaining.length > 0) anchor = remaining[remaining.length - 1].endLine;
    else if (items.length === 0) anchor = element.endLine;
    else {
      // Every item is removed: insert after the element's text before its first item.
      anchor = items[0].line - 1;
      while (anchor > element.line && isBlank(anchor)) anchor--;
      // When the removals reach the end of the file, the blank lines under that text
      // would end up after the insertion, at the end of the file: replace them.
      let end = items[items.length - 1].endLine;
      while (end < lines.length && isBlank(end + 1)) end++;
      if (end === lines.length) deleteCount = items[0].line - 1 - anchor;
    }
    edits.push({ start: anchor, deleteCount, insert: ['', ...texts] });
  }

  const replaced = new Set<ElementName>();
  for (const op of delta.operations) {
    if (op.kind !== 'replace') continue;
    if (op.target === 'Success Criteria' || op.target === 'Constraints') continue;
    if (replaced.has(op.target) || isEmpty(op.body)) continue;
    replaced.add(op.target);
    const element = doc.elements[op.target];
    if (!element) {
      atEnd.push([`## ${op.target}`, '', ...splitText(op.body)]);
      continue;
    }
    // Keep the heading and the blank lines under it; replace the rest.
    let first = element.line + 1;
    while (first <= element.endLine && isBlank(first)) first++;
    const body = splitText(op.body);
    edits.push(
      first > element.endLine
        ? { start: element.line, deleteCount: 0, insert: ['', ...body] }
        : { start: first - 1, deleteCount: element.endLine - first + 1, insert: body },
    );
  }

  // The ranges are disjoint, so one pass from the top builds the result. Lines are
  // added one at a time: spreading a long body into a call could exceed the
  // argument limit. At one position an insertion comes before a deletion.
  edits.sort((a, b) => a.start - b.start || a.deleteCount - b.deleteCount);
  const terminated = canonicalText === '' || canonicalText.endsWith('\n');
  const out: string[] = [];
  let at = 0;
  for (const edit of edits) {
    for (; at < edit.start; at++) out.push(lines[at]);
    // Replacing the canonical file's unterminated last line leaves the result unterminated.
    const replacesLast = edit.deleteCount > 0 && edit.start + edit.deleteCount === lines.length;
    edit.insert.forEach((l, i) => {
      const last = i === edit.insert.length - 1;
      out.push(last && replacesLast && !terminated ? l : l + eol);
    });
    at = edit.start + edit.deleteCount;
  }
  for (; at < lines.length; at++) out.push(lines[at]);

  for (const block of atEnd) {
    const last = out[out.length - 1];
    if (last !== undefined && last.trim() !== '') out.push(eol);
    for (const l of block) out.push(l + eol);
  }

  // A line that was last in the canonical file may now have lines after it.
  for (let i = 0; i < out.length - 1; i++) {
    if (!out[i].endsWith('\n')) out[i] += eol;
  }
  return out.join('');
}

/** Report a capability folder in a change that holds both `intent.md` and `delta.md`. */
export function capabilityFileIssues(fileNames: readonly string[]): Issue[] {
  if (fileNames.includes('intent.md') && fileNames.includes('delta.md')) {
    return [
      {
        level: 'error',
        code: 'intent-and-delta',
        message:
          'The capability folder holds both intent.md and delta.md: keep a complete intent.md or a delta.md, not both.',
      },
    ];
  }
  return [];
}
