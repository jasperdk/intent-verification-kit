import { ELEMENTS, type ElementName, type Heading, type IntentDoc, type Issue } from './types.js';

const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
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

interface Sink {
  lines: string[];
}

/**
 * Parse a delta Markdown file into its operations. Never throws: headings that
 * cannot be placed are kept in `otherHeadings` for `checkDelta` to judge.
 */
export function parseDelta(markdown: string): Delta {
  const delta: Delta = { title: null, capability: null, operations: [], otherHeadings: [] };
  const lines = markdown.split(/\r?\n/);
  const closers: Array<() => void> = [];

  let operation: DeltaOperation | null = null;
  let item: DeltaItem | null = null;
  let scenario: DeltaScenario | null = null;
  let sink: Sink | null = null;
  let fence: { char: string; length: number } | null = null;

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

    const fenceMatch = FENCE.exec(raw);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) fence = { char: marker[0], length: marker.length };
      else if (marker[0] === fence.char && marker.length >= fence.length) fence = null;
    }

    const heading = !fence && !fenceMatch ? HEADING.exec(raw) : null;
    if (!heading) {
      sink?.lines.push(raw);
      if (raw.trim() !== '') extend(line);
      return;
    }

    const level = heading[1].length;
    const headingText = heading[2].trim();

    if (level <= 2) {
      operation = null;
      closeItem();

      if (level === 1) {
        if (delta.title === null) {
          delta.title = headingText;
          const m = /^delta:\s*(.+)$/i.exec(headingText);
          delta.capability = m ? m[1].trim() : null;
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
      return;
    }

    // Level 3 and deeper.
    if (!operation) return; // Under an unknown operation or before any: already reported.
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
    } else if (level === 4 && kind === 'Criterion' && item) {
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

    if (ITEM_PREFIX.test(headingText)) {
      delta.otherHeadings.push({ level, text: headingText, line });
    }
  });

  for (const close of closers) close();
  for (const op of delta.operations) {
    if (op.kind !== 'items') continue;
    for (const it of op.items) it.text = lines.slice(it.line - 1, it.endLine).join('\n');
  }
  return delta;
}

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

  for (const heading of delta.otherHeadings) {
    if (heading.level === 2) {
      error(
        'delta-unknown-operation',
        `"## ${heading.text}" is not an operation: use ADDED, MODIFIED or REMOVED with Criteria or Constraints, or REPLACED with Intent, Domain Context, Validation or Ethical Considerations.`,
        heading.line,
      );
    } else if (ITEM_PREFIX.test(heading.text)) {
      error(
        'mislevelled-heading',
        `"${'#'.repeat(heading.level)} ${heading.text}" is misplaced: use "### Criterion: <name>" under a Criteria operation, "#### Scenario: <name>" under a criterion, and "### Constraint: <name>" under a Constraints operation.`,
        heading.line,
      );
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
