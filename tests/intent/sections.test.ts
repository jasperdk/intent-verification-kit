import { describe, expect, test } from 'vitest';
import { isEmptyBody, parseSections, section, type Schema } from '../../src/intent/sections.js';

const SCHEMA: Schema = {
  sections: [{ name: 'A', item: { kind: 'Thing', child: 'Part' } }, { name: 'B' }],
};

const SAMPLE = [
  '# Title', //                1
  '', //                       2
  '## A', //                   3
  'Intro of A.', //            4
  '', //                       5
  '### Thing: First', //       6
  'First body.', //            7
  '', //                       8
  '#### Part: One', //         9
  'One body.', //             10
  '', //                      11
  '#### Part: Two', //        12
  'Two body.', //             13
  '', //                      14
  '### Thing: Middle', //     15
  'Middle body.', //          16
  '', //                      17
  '### Thing: Last', //       18
  'Last body.', //            19
  '', //                      20
  '## B', //                  21
  'Prose of B.', //           22
  '', //                      23
].join('\n');

const shape = (markdown: string) => {
  const doc = parseSections(markdown, SCHEMA);
  return {
    title: doc.title,
    sections: doc.sections.map((s) => ({
      name: s.name,
      line: s.line,
      endLine: s.endLine,
      items: s.items.map((i) => ({
        kind: i.kind,
        name: i.name,
        body: i.body,
        line: i.line,
        endLine: i.endLine,
        children: i.children.map((c) => [c.kind, c.name, c.body, c.line, c.endLine]),
      })),
    })),
  };
};

describe('parseSections', () => {
  const doc = parseSections(SAMPLE, SCHEMA);
  const a = section(doc, 'A')!;

  test('title and sections in file order', () => {
    expect(doc.title).toBe('Title');
    expect(doc.sections.map((s) => s.name)).toEqual(['A', 'B']);
    expect(doc.duplicates).toEqual([]);
    expect(doc.otherHeadings).toEqual([]);
  });

  test('section ranges and bodies', () => {
    expect([a.line, a.endLine]).toEqual([3, 19]);
    expect(a.body.startsWith('Intro of A.')).toBe(true);
    expect(a.body).toContain('### Thing: Middle');
    const b = section(doc, 'B')!;
    expect([b.line, b.endLine, b.body]).toEqual([21, 22, 'Prose of B.']);
    expect(b.items).toEqual([]);
  });

  test('first item: body before its first child, range includes children', () => {
    const first = a.items[0];
    expect(first).toMatchObject({ kind: 'Thing', name: 'First', body: 'First body.' });
    expect([first.line, first.endLine]).toEqual([6, 13]);
    expect(first.children.map((c) => [c.kind, c.name, c.body, c.line, c.endLine])).toEqual([
      ['Part', 'One', 'One body.', 9, 10],
      ['Part', 'Two', 'Two body.', 12, 13],
    ]);
    expect(first.children[0].children).toEqual([]);
  });

  test('middle and last item', () => {
    expect(a.items.map((i) => [i.name, i.body, i.line, i.endLine, i.children.length])).toEqual([
      ['First', 'First body.', 6, 13, 2],
      ['Middle', 'Middle body.', 15, 16, 0],
      ['Last', 'Last body.', 18, 19, 0],
    ]);
  });

  test('headings inside ``` and ~~~ fences are body text', () => {
    const markdown = [
      '# T',
      '## A',
      '### Thing: X',
      '```md',
      '### Thing: Fake',
      '## B',
      '```',
      '~~~',
      '#### Part: Fake',
      '~~~',
      'after',
    ].join('\n');
    const d = parseSections(markdown, SCHEMA);
    expect(d.sections.map((s) => s.name)).toEqual(['A']);
    const x = d.sections[0].items;
    expect(x.map((i) => i.name)).toEqual(['X']);
    expect(x[0].children).toEqual([]);
    expect(x[0].body).toContain('### Thing: Fake');
    expect(x[0].body).toContain('#### Part: Fake');
    expect(x[0].endLine).toBe(11);
    expect(d.otherHeadings).toEqual([]);
  });

  test('a fence closes only on a line with nothing but spaces or tabs after it', () => {
    const d = parseSections('# T\n## A\n```\n``` not a close\n## B\n```  \n## B\nb\n', SCHEMA);
    expect(d.sections.map((s) => [s.name, s.line])).toEqual([
      ['A', 2],
      ['B', 7],
    ]);
  });

  test('CRLF input gives the same names and ranges', () => {
    expect(shape(SAMPLE.replace(/\n/g, '\r\n'))).toEqual(shape(SAMPLE));
    const d = parseSections(SAMPLE.replace(/\n/g, '\r\n'), SCHEMA);
    expect(d.sections[0].items[0].body).toBe('First body.');
  });

  test('a file with no final newline', () => {
    const d = parseSections('# T\n## A\n### Thing: X\nend', SCHEMA);
    expect(d.sections[0].items[0]).toMatchObject({ name: 'X', body: 'end', line: 3, endLine: 4 });
    expect(d.sections[0].endLine).toBe(4);
  });

  test('section names and item kinds in any case', () => {
    const d = parseSections('# T\n##  a  \n### THING: X\n#### part: Y\ny\n## b\n', SCHEMA);
    expect(d.sections.map((s) => s.name)).toEqual(['A', 'B']);
    expect(d.sections[0].items[0]).toMatchObject({ kind: 'Thing', name: 'X' });
    expect(d.sections[0].items[0].children[0]).toMatchObject({ kind: 'Part', name: 'Y' });
    expect(section(d, 'b')?.name).toBe('B');
    expect(section(d, 'C')).toBeUndefined();
  });

  test('a duplicated section is recorded and its text appended', () => {
    const d = parseSections('# T\n## B\none\n## A\n## b\ntwo\n', SCHEMA);
    expect(d.duplicates).toEqual(['B']);
    expect(d.sections.map((s) => s.name)).toEqual(['B', 'A']);
    const b = section(d, 'B')!;
    expect(b.body).toBe('one\n\ntwo');
    expect([b.line, b.endLine]).toEqual([2, 3]);
  });

  test('items of a duplicated section are kept', () => {
    const d = parseSections('# T\n## A\n### Thing: X\n## A\n### Thing: Y\n', SCHEMA);
    expect(section(d, 'A')!.items.map((i) => i.name)).toEqual(['X', 'Y']);
  });

  test('headings that do not fit go to otherHeadings', () => {
    const d = parseSections(
      '# T\n## B\n### Thing: x\n## A\n#### Part: orphan\n### Thing: Y\n##### deep\n## Other\n# Second\n',
      SCHEMA,
    );
    expect(d.otherHeadings).toEqual([
      { level: 3, text: 'Thing: x', line: 3 },
      { level: 4, text: 'Part: orphan', line: 5 },
      { level: 5, text: 'deep', line: 7 },
      { level: 2, text: 'Other', line: 8 },
      { level: 1, text: 'Second', line: 9 },
    ]);
    expect(section(d, 'B')!.items).toEqual([]);
    expect(section(d, 'A')!.items[0].body).toBe('##### deep');
  });

  test('an item heading without a name is not an item', () => {
    const d = parseSections('# T\n## A\n### Thing:\n', SCHEMA);
    expect(d.sections[0].items).toEqual([]);
    expect(d.otherHeadings).toEqual([{ level: 3, text: 'Thing:', line: 3 }]);
  });

  test('titlePrefix does not change parsing', () => {
    const d = parseSections('# Other\n## A\n', { ...SCHEMA, titlePrefix: 'Spec:' });
    expect(d.title).toBe('Other');
    expect(d.otherHeadings).toEqual([]);
  });

  test('no title', () => {
    expect(parseSections('## A\n', SCHEMA).title).toBeNull();
  });
});

test('isEmptyBody ignores HTML comments and whitespace', () => {
  expect(isEmptyBody('')).toBe(true);
  expect(isEmptyBody('  \n<!-- fill in -->\n')).toBe(true);
  expect(isEmptyBody('<!-- a -->x')).toBe(false);
});
