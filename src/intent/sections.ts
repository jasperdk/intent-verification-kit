import { fenceTracker } from './fence.js';
import type { Heading, Range } from './types.js';

/** The same heading rule as `parseIntent` in `parse.ts`. */
export const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;

export interface Schema {
  /** Required start of the `#` title, e.g. 'Spec:'. Omit for any title. */
  titlePrefix?: string;
  sections: Array<{ name: string; item?: { kind: string; child?: string } }>;
}

export interface SItem extends Range {
  kind: string;
  name: string;
  /** The item's text before its first child. */
  body: string;
  children: SItem[];
}

/** For a duplicated section, the range is that of its first occurrence. */
export interface Section extends Range {
  name: string;
  body: string;
  items: SItem[];
}

export interface SectionDoc {
  title: string | null;
  /** First occurrence of each, in file order. */
  sections: Section[];
  /** Section names that appear more than once. */
  duplicates: string[];
  /** Every heading that is not the title, a section, or a correctly placed item. */
  otherHeadings: Heading[];
}

export const normalise = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The name in an item heading such as `Outcome: <name>`, or `null` when it is not one of that kind. */
export function itemName(text: string, kind: string): string | null {
  const m = new RegExp(`^${escape(kind)}:\\s*(.+)$`, 'i').exec(text);
  return m ? m[1].trim() : null;
}

/** Something that collects body lines until it is closed. */
interface Sink {
  lines: string[];
}

const text = (sink: Sink) => sink.lines.join('\n').trim();

/**
 * Parse a sectioned Markdown file: a `#` title, `##` sections, `###` items and
 * `####` child items, as the schema names them. Never throws: anything that cannot
 * be placed is kept in `otherHeadings` for a validator to judge. `titlePrefix` is
 * not applied here; validation judges the title.
 */
export function parseSections(markdown: string, schema: Schema): SectionDoc {
  const doc: SectionDoc = { title: null, sections: [], duplicates: [], otherHeadings: [] };

  const sinks = new Map<Section, Sink>();
  const closers: Array<() => void> = [];

  let spec: Schema['sections'][number] | null = null;
  let current: Section | null = null;
  let sectionSink: Sink | null = null;
  let item: SItem | null = null;
  let itemSink: Sink | null = null;
  // The ranges still open: each non-blank line extends them to that line.
  let sectionRange: Range | null = null;
  let childRange: Range | null = null;
  const fenced = fenceTracker();

  const openSink = (assign: (body: string) => void): Sink => {
    const sink: Sink = { lines: [] };
    closers.push(() => assign(text(sink)));
    return sink;
  };

  markdown.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    place(raw, line);
    if (raw.trim() !== '') {
      if (sectionRange) sectionRange.endLine = line;
      if (item) item.endLine = line;
      if (childRange) childRange.endLine = line;
    }
  });

  function place(raw: string, line: number): void {
    const heading = fenced(raw) ? null : HEADING.exec(raw);
    if (!heading) {
      sectionSink?.lines.push(raw);
      itemSink?.lines.push(raw);
      return;
    }

    const level = heading[1].length;
    const headingText = heading[2].trim();
    const other = () => doc.otherHeadings.push({ level, text: headingText, line });

    if (level <= 2) {
      spec = null;
      current = null;
      sectionSink = null;
      sectionRange = null;
      item = null;
      itemSink = null;
      childRange = null;

      if (level === 1) {
        if (doc.title === null) doc.title = headingText;
        else other();
        return;
      }

      const wanted = normalise(headingText);
      const found = schema.sections.find((s) => normalise(s.name) === wanted);
      if (!found) {
        other();
        return;
      }
      spec = found;
      const existing = doc.sections.find((s) => s.name === found.name);
      if (existing) {
        if (!doc.duplicates.includes(found.name)) doc.duplicates.push(found.name);
        current = existing;
        sectionSink = sinks.get(existing)!;
        sectionSink.lines.push('');
      } else {
        const record: Section = { name: found.name, body: '', items: [], line, endLine: line };
        doc.sections.push(record);
        current = record;
        sectionSink = { lines: [] };
        sinks.set(record, sectionSink);
        sectionRange = record;
      }
      return;
    }

    // Level 3 and deeper: part of the current section's text either way.
    sectionSink?.lines.push(raw);

    if (level === 3) {
      item = null;
      itemSink = null;
      childRange = null;
      const kind = spec?.item?.kind;
      const name = kind === undefined ? null : itemName(headingText, kind);
      if (name !== null && kind !== undefined && current) {
        const record: SItem = { kind, name, body: '', children: [], line, endLine: line };
        current.items.push(record);
        item = record;
        itemSink = openSink((body) => (record.body = body));
        return;
      }
    } else if (level === 4) {
      const kind = spec?.item?.child;
      const name = kind === undefined ? null : itemName(headingText, kind);
      if (name !== null && kind !== undefined && item) {
        const record: SItem = { kind, name, body: '', children: [], line, endLine: line };
        item.children.push(record);
        itemSink = openSink((body) => (record.body = body));
        childRange = record;
        return;
      }
      itemSink?.lines.push(raw);
    } else {
      itemSink?.lines.push(raw);
    }

    other();
  }

  for (const close of closers) close();
  for (const [record, sink] of sinks) record.body = text(sink);
  return doc;
}

/** The section of that name, matched case-insensitively. */
export function section(doc: SectionDoc, name: string): Section | undefined {
  const wanted = normalise(name);
  return doc.sections.find((s) => normalise(s.name) === wanted);
}

/** True when a body holds no text; HTML comments do not count. */
export function isEmptyBody(body: string): boolean {
  return body.replace(/<!--[\s\S]*?-->/g, '').trim() === '';
}
