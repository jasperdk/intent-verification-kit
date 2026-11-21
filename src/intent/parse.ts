import { ELEMENTS, type ElementName, type IntentDoc, type Range } from './types.js';

const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

function elementFor(text: string): ElementName | undefined {
  const wanted = text.replace(/\s+/g, ' ').trim().toLowerCase();
  return ELEMENTS.find((e) => e.toLowerCase() === wanted);
}

function itemName(text: string, kind: 'Criterion' | 'Scenario' | 'Constraint'): string | null {
  const m = new RegExp(`^${kind}:\\s*(.+)$`, 'i').exec(text);
  return m ? m[1].trim() : null;
}

/** Something that collects body lines until it is closed. */
interface Sink {
  lines: string[];
}

const text = (sink: Sink) => sink.lines.join('\n').trim();

/**
 * Parse an intent Markdown file. Never throws: anything that cannot be placed
 * is kept in `otherHeadings` for the validator to judge.
 */
export function parseIntent(markdown: string): IntentDoc {
  const doc: IntentDoc = {
    title: null,
    elements: {},
    criteria: [],
    constraints: [],
    duplicateElements: [],
    otherHeadings: [],
  };

  const elementSinks = new Map<ElementName, Sink>();
  const closers: Array<() => void> = [];

  let element: ElementName | null = null;
  let elementSink: Sink | null = null;
  let criterion: (typeof doc.criteria)[number] | null = null;
  let itemSink: Sink | null = null;
  // The ranges still open: each non-blank line extends them to that line.
  let elementRange: Range | null = null;
  let itemRange: Range | null = null;
  let fence: { char: string; length: number } | null = null;

  const openItem = (assign: (body: string) => void): Sink => {
    const sink: Sink = { lines: [] };
    closers.push(() => assign(text(sink)));
    return sink;
  };

  const lines = markdown.split(/\r?\n/);
  lines.forEach((raw, index) => {
    const line = index + 1;
    place(raw, line);
    if (raw.trim() !== '') {
      if (elementRange) elementRange.endLine = line;
      if (criterion) criterion.endLine = line;
      if (itemRange) itemRange.endLine = line;
    }
  });

  function place(raw: string, line: number): void {
    const fenceMatch = FENCE.exec(raw);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) {
        fence = { char: marker[0], length: marker.length };
      } else if (marker[0] === fence.char && marker.length >= fence.length) {
        fence = null;
      }
    }

    const heading = !fence && !fenceMatch ? HEADING.exec(raw) : null;
    if (!heading) {
      elementSink?.lines.push(raw);
      itemSink?.lines.push(raw);
      return;
    }

    const level = heading[1].length;
    const headingText = heading[2].trim();

    if (level <= 2) {
      element = null;
      elementSink = null;
      elementRange = null;
      criterion = null;
      itemSink = null;
      itemRange = null;

      if (level === 1) {
        if (doc.title === null) doc.title = headingText;
        else doc.otherHeadings.push({ level, text: headingText, line });
        return;
      }

      const name = elementFor(headingText);
      if (!name) {
        doc.otherHeadings.push({ level, text: headingText, line });
        return;
      }
      element = name;
      const existing = elementSinks.get(name);
      if (existing) {
        if (!doc.duplicateElements.includes(name)) doc.duplicateElements.push(name);
        elementSink = existing;
        elementSink.lines.push('');
      } else {
        elementSink = { lines: [] };
        elementSinks.set(name, elementSink);
        const record = { body: '', line, endLine: line };
        doc.elements[name] = record;
        elementRange = record;
      }
      return;
    }

    // Level 3 and deeper: part of the current element's text either way.
    elementSink?.lines.push(raw);

    if (level === 3) {
      criterion = null;
      itemSink = null;
      itemRange = null;
      const criterionName = itemName(headingText, 'Criterion');
      if (criterionName !== null && element === 'Success Criteria') {
        const item = { name: criterionName, body: '', scenarios: [], line, endLine: line };
        doc.criteria.push(item);
        criterion = item;
        itemSink = openItem((body) => (item.body = body));
        return;
      }
      const constraintName = itemName(headingText, 'Constraint');
      if (constraintName !== null && element === 'Constraints') {
        const item = { name: constraintName, body: '', line, endLine: line };
        doc.constraints.push(item);
        itemSink = openItem((body) => (item.body = body));
        itemRange = item;
        return;
      }
    } else if (level === 4) {
      const scenarioName = itemName(headingText, 'Scenario');
      if (scenarioName !== null && criterion) {
        const item = { name: scenarioName, body: '', line, endLine: line };
        criterion.scenarios.push(item);
        itemSink = openItem((body) => (item.body = body));
        itemRange = item;
        return;
      }
      itemSink?.lines.push(raw);
    } else {
      itemSink?.lines.push(raw);
    }

    doc.otherHeadings.push({ level, text: headingText, line });
  }

  for (const close of closers) close();
  for (const [name, sink] of elementSinks) {
    doc.elements[name]!.body = text(sink);
  }
  return doc;
}
