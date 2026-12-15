import { expect, test, vi } from 'vitest';
import { codex, patch as reader } from './adapter.js';
import { approvedProject, codexPatch, read } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

/** The text an update leaves, or null when a hunk does not fit. */
function leaves(before: string, patch: string): string | null {
  const parsed = reader.parsePatch(patch);
  if ('error' in parsed) throw new Error(parsed.error);
  const [file] = parsed.files;
  if (file.op !== 'update') throw new Error(`not an update: ${file.op}`);
  return reader.applyHunks(before, file.hunks);
}

const P = (...lines: string[]) => ['*** Begin Patch', ...lines, '*** End Patch'].join('\n');

test('each file gets the text the patch leaves', () => {
  // Add, delete and move.
  const parsed = reader.parsePatch(
    P('*** Add File: a/new.txt', '+one', '+two', '*** Delete File: old.txt', '*** Update File: x.txt', '*** Move to: y.txt', '@@', '-a', '+b'),
  );
  expect(parsed).toEqual({
    files: [
      { op: 'add', path: 'a/new.txt', text: 'one\ntwo\n' },
      { op: 'delete', path: 'old.txt' },
      { op: 'update', path: 'x.txt', moveTo: 'y.txt', hunks: [{ context: null, old: ['a'], new: ['b'], eof: false }] },
    ],
  });
  // An empty added file.
  expect(reader.parsePatch(P('*** Add File: empty.txt'))).toEqual({ files: [{ op: 'add', path: 'empty.txt', text: '' }] });

  const file = 'a\nb\nc\nd\ne\nf\n';
  // Several hunks, in order.
  expect(leaves(file, P('*** Update File: f', '@@', ' a', '-b', '+B', '@@', ' e', '-f', '+F'))).toBe('a\nB\nc\nd\ne\nF\n');
  // An @@ context line moves the search past it; old lines that also occur before it are not placed.
  expect(leaves('w\ny\nx\nz\n', P('*** Update File: f', '@@ y', '-x', '+X'))).toBe('w\ny\nX\nz\n');
  expect(leaves('x\ny\nx\ny\n', P('*** Update File: f', '@@ y', '-x', '+X'))).toBeNull();
  // *** End of File looks for the old lines at the end; lines that repeat are not placed.
  expect(leaves('j\nk\n', P('*** Update File: f', '@@', '-k', '+K', '*** End of File'))).toBe('j\nK\n');
  expect(leaves('k\nk\n', P('*** Update File: f', '@@', '-k', '+K', '*** End of File'))).toBeNull();
  // A hunk that fits only with trailing or surrounding whitespace ignored is not placed.
  expect(leaves('a  \nb\n', P('*** Update File: f', '@@', '-a', '+A'))).toBeNull();
  expect(leaves('   a\nb\n', P('*** Update File: f', '@@', '-a', '+A'))).toBeNull();
  // No old lines: placed only in an empty file; elsewhere where it goes cannot be told.
  expect(leaves('', P('*** Update File: f', '@@', '+z'))).toBe('z\n');
  expect(leaves('a\n', P('*** Update File: f', '@@', '+z'))).toBeNull();
  // A file without a final newline: what the patch leaves at its end cannot be told.
  expect(leaves('a', P('*** Update File: f', '@@', '-a', '+b'))).toBeNull();
  // A blank line inside a hunk is not read as a line of the file.
  expect(leaves('a\n\nb\n', P('*** Update File: f', '@@', ' a', '', '-b', '+c'))).toBeNull();
});

test('a hunk marked End of File is placed exactly at the end or not at all', () => {
  // Exact in the middle, and only with whitespace ignored at the end: not placed.
  expect(leaves('notes:\n# end\napprovals:\n# end \n', P('*** Update File: f', '@@', '-# end', '+  - x', '*** End of File'))).toBeNull();
  // Old lines that are only in the middle do not fit a hunk marked so.
  expect(leaves('a\nb\nc\n', P('*** Update File: f', '@@', '-a', '+A', '*** End of File'))).toBeNull();
  // Exactly the last lines, and nowhere else: placed there.
  expect(leaves('a\nb\nc\n', P('*** Update File: f', '@@', '-c', '+C', '*** End of File'))).toBe('a\nb\nC\n');
  expect(leaves('c\nb\nc\n', P('*** Update File: f', '@@', '-c', '+C', '*** End of File'))).toBeNull();
});

test('a carriage return in the file or the patch is not placed', () => {
  // In the file.
  expect(leaves('a\r\nb\n', P('*** Update File: f', '@@', '-b', '+B'))).toBeNull();
  // In a hunk's old or new lines.
  expect(leaves('a\nb\n', P('*** Update File: f', '@@', '-b\r', '+B'))).toBeNull();
  expect(leaves('a\nb\n', P('*** Update File: f', '@@', '-b', '+B\r'))).toBeNull();
  // In an added file: its text cannot be told.
  const added = reader.parsePatch(P('*** Add File: x', '+a\r'));
  expect('files' in added && added.files[0]).toEqual({ op: 'add', path: 'x', text: null });
});

test('the lines that shape a patch are read exactly', () => {
  const root = approvedProject();
  const shaped = [
    '*** Begin Patch\r\n*** Add File: a.md\n+x\n*** End Patch',
    '*** Begin Patch\n*** Add File: a.md\r\n+x\n*** End Patch',
    '*** Begin Patch\n*** Add File: a.md\n+x\n*** End Patch\r',
    ' *** Begin Patch\n*** Add File: a.md\n+x\n*** End Patch',
    '*** Begin Patch\n*** Add File: a.md\n+x\n*** End Patch ',
    '*** Begin Patch\n*** Add File:  a.md\n+x\n*** End Patch',
    '*** Begin Patch\n*** Add File: a.md \n+x\n*** End Patch',
    '*** Begin Patch\n*** Add File:a.md\n+x\n*** End Patch',
    '*** Begin Patch\n*** Delete File: ivk/ledger.jsonl\t\n*** End Patch',
    '*** Begin Patch\n*** Update File: src/a.ts\n*** Move to:  b.ts\n@@\n-export const a = 1;\n+x\n*** End Patch',
  ];
  for (const text of shaped) {
    expect('error' in reader.parsePatch(text), JSON.stringify(text)).toBe(true);
    const r = codexPatch(root, text);
    expect(r, JSON.stringify(text)).toMatch(/could not read its input/);
  }
});

test('text around the patch is ignored', () => {
  const inner = P('*** Delete File: ivk/ledger.jsonl');
  const wrapped = `apply_patch <<'EOF'\n${inner}\nEOF\n`;
  expect(reader.parsePatch(wrapped)).toEqual(reader.parsePatch(inner));
  const root = approvedProject();
  expect(codexPatch(root, wrapped)).toMatch(/ivk\/ledger\.jsonl is the ledger/);
});

const PLAIN_ONLY = /only the plain here-document/;

test('a cd before the patch is refused, not followed', () => {
  const root = approvedProject();
  const wrap = (dir: string, ...lines: string[]) => `cd ${dir} && apply_patch <<'EOF'\n${P(...lines)}\nEOF\n`;
  for (const text of [
    wrap('ivk', '*** Update File: ledger.jsonl', '@@', '+{}'),
    wrap('.codex', '*** Delete File: hooks.json'),
    wrap('src', '*** Add File: b.ts', '+export const b = 1;'),
    wrap("'ivk'", '*** Delete File: ledger.jsonl'),
  ]) {
    const r = codexPatch(root, text);
    expect(r, text).toMatch(/could not read its input/);
    expect(r, text).toMatch(PLAIN_ONLY);
  }
});

test('only the plain here-document may stand around the patch', () => {
  const root = approvedProject();
  const inner = P('*** Add File: notes.md', '+hi');
  for (const ok of [inner, `<<EOF\n${inner}\nEOF`, `apply_patch <<"EOF"\n${inner}\nEOF\n`, `apply_patch <<'PATCH'\n${inner}\nPATCH`]) {
    expect('error' in reader.parsePatch(ok), ok).toBe(false);
    expect(codexPatch(root, ok), ok).toBeNull();
  }
  const others = [
    `rm -rf x; apply_patch <<'EOF'\n${inner}\nEOF`,
    `apply_patch <<'EOF'\n${inner}\nEOF && echo hi`,
    `apply_patch <<'EOF'\n${inner}\nEOF; ls`,
    `env X=1 apply_patch <<'EOF'\n${inner}\nEOF`,
    `echo hi\n${inner}`,
    `cd a && apply_patch <<'EOF'\n${inner}\nEOF`,
    `true && apply_patch <<'EOF'\n${inner}\nEOF`,
    `apply_patch <<'EOF'\n${inner}\nEND`,
    `${inner}\nls`,
  ];
  for (const text of others) {
    expect('error' in reader.parsePatch(text), text).toBe(true);
    const r = codexPatch(root, text);
    expect(r, text).toMatch(/could not read its input/);
    expect(r, text).toMatch(PLAIN_ONLY);
  }
});

test('a text that is not a patch is refused as a hook failure', () => {
  const root = approvedProject();
  const broken = [
    'just some text',
    P('*** Rename File: a.txt'),
    P('*** Update File: src/a.ts', '@@', '~export const a = 1;'),
    P('*** Add File: '),
    P('*** Add File: a.txt', 'no plus'),
    '*** Begin Patch\n*** Add File: a.txt\n+x',
  ];
  for (const patch of broken) {
    expect('error' in reader.parsePatch(patch), patch).toBe(true);
    const r = codexPatch(root, patch);
    expect(r, patch).toMatch(/could not read its input/);
    expect(r, patch).toMatch(/hook failing, not a rule/);
  }
  const noCommand = codexPatchInput(root, {});
  expect(noCommand).toMatch(/could not read its input/);
});

const codexPatchInput = (root: string, tool_input: Record<string, unknown>) => codex.check({ cwd: root, tool_name: 'apply_patch', tool_input });

test('a hunk that does not fit is refused only where the text is needed', () => {
  const root = approvedProject();
  expect(read(root, '.codex/hooks.json')).not.toBe('');
  const misfit = (path: string) => P(`*** Update File: ${path}`, '@@', '-no such line here', '+x');
  const hooks = codexPatch(root, misfit('.codex/hooks.json'));
  expect(hooks).toMatch(/could not read its input|cannot be told/);
  expect(hooks).toMatch(/hook failing, not a rule/);
  expect(codexPatch(root, misfit('src/a.ts'))).toBeNull();
});

/**
 * Updates recorded with Codex 0.166 (`codex --codex-run-as-apply-patch`): the file before, the
 * patch lines between Begin and End, and the text Codex left (null: Codex refused the patch).
 * UNTOLD marks a patch Codex placed whose text the reader leaves untold: a hunk with an empty
 * context, lines that occur more than once in the file, or one exact copy that lies before
 * where Codex looks for it.
 */
const UNTOLD = 'untold';
const RECORDED: Array<[string, string[], string | null, typeof UNTOLD?]> = [
  ["b\n", ["*** Update File: f","@@","-b","+B","@@","-b","*** End of File"], null],
  ["\na\n", ["*** Update File: f","@@","-","+A","+A","@@","-","-a","+B","+B","*** End of File"], null],
  ["a\nb\n", ["*** Update File: f","@@","-a","-b","+A","+N","@@","-a","-b","+N","+N","*** End of File"], null],
  ["b\n", ["*** Update File: f","@@","-b","@@","-b","+A","+B","*** End of File"], null],
  ["\na\na\nb\n", ["*** Update File: f","@@","-b","+A","+N","@@","-a","-b","+B","*** End of File"], null],
  ["b\n\n", ["*** Update File: f","@@","-","@@","-b","-","+B","*** End of File"], null],
  ["a\nb\nb\n", ["*** Update File: f","@@","-b","+B","@@","-b","-b","+B","+B","*** End of File"], null],
  ["\n", ["*** Update File: f","@@","-","+N","+A","@@","-","+N","*** End of File"], "N\nA\nN\n", UNTOLD],
  ["a\nb\n\n", ["*** Update File: f","@@","-b","-","+A","+N","@@","-","*** End of File"], "a\nA\nN\n", UNTOLD],
  ["a\nb\nb\n", ["*** Update File: f","@@","-a","+B","+B","@@","-b","-b"], "B\nB\n"],
  ["\nb\nb\na\n", ["*** Update File: f","@@","-","+B","+B","@@","-a","+N","*** End of File"], "B\nB\nb\nb\nN\n"],
  ["b\n\na\nb\n", ["*** Update File: f","@@","-b","+N","+N","@@","-b","+N","*** End of File"], "N\nN\n\na\nN\n", UNTOLD],
  ["b\na\n\na\n", ["*** Update File: f","@@","-b","+B","+N","@@","-a","+A","+A","*** End of File"], "B\nN\na\n\nA\nA\n", UNTOLD],
  ["b\nb\n\n", ["*** Update File: f","@@","-b","-","+B","+B","@@","-","*** End of File"], "b\nB\nB\n", UNTOLD],
  ["b\na\n\n", ["*** Update File: f","@@","-b","+B","+N","@@","-","+A","+B"], "B\nN\na\nA\nB\n"],
  ["a\na\n\n\n", ["*** Update File: f","@@","-a","+B","+B","@@","-","+A","*** End of File"], "B\nB\na\n\nA\n", UNTOLD],
  ["b\nb\n", ["*** Update File: f","@@","-b","+A","@@","-b","+N","+B","*** End of File"], "A\nN\nB\n", UNTOLD],
  ["a\na\na\n", ["*** Update File: f","@@","-a","+B","@@","-a","+A","*** End of File"], "B\na\nA\n", UNTOLD],
  ["\na\n\na\n", ["*** Update File: f","@@","-a","@@","-a","+B","*** End of File"], "\n\nB\n", UNTOLD],
  ["\nb\nb\n", ["*** Update File: f","@@","-","+B","+A","@@","-b"], "B\nA\nb\n", UNTOLD],
  ["a\n\nb\n\nc\n", ["*** Update File: f","@@ ","-","+X"], "a\nX\nb\n\nc\n", UNTOLD],
  ["a\n\nb\n\nc\n", ["*** Update File: f","@@  \t","-","+X"], "a\nX\nb\n\nc\n", UNTOLD],
  ["a\n\nb\n\nc\n", ["*** Update File: f","@@","-","+X"], "a\nX\nb\n\nc\n", UNTOLD],
  ["x\nk\nz\nx \n", ["*** Update File: f","@@","-k","+K","@@","-x","+X"], "x\nK\nz\nX\n", UNTOLD],
  ["x\nk\nz\n", ["*** Update File: f","@@","-k","+K","@@","-x","+X"], null],
  ["x\nh\nz\nx \n", ["*** Update File: f","@@ h","-x","+X"], "x\nh\nz\nX\n", UNTOLD],
  ["a\nb\na\n", ["*** Update File: f","@@","-a","+A"], "A\nb\na\n", UNTOLD],
  ["h\na\nh\nb\n", ["*** Update File: f","@@ h","-b","+B"], "h\na\nh\nB\n", UNTOLD],
  ["h\na\nb\n", ["*** Update File: f","@@ h","-b","+B"], "h\na\nB\n"],
];

test("the reader gives Codex's text for every recorded patch it does not leave untold by name", () => {
  for (const [before, lines, codexLeft, mark] of RECORDED) {
    const text = leaves(before, P(...lines));
    // Codex refused the patch, or it is marked: no text. Otherwise Codex's text, never none.
    const expected = codexLeft === null || mark === UNTOLD ? null : codexLeft;
    expect({ before, lines, text }).toEqual({ before, lines, text: expected });
  }
});

test('a hunk with an empty context is not placed', () => {
  const before = 'a\n\nb\n\nc\n';
  // "@@ " with nothing, or only spaces and tabs, after it: Codex reads a hunk with no context.
  for (const header of ['@@ ', '@@  ', '@@ \t', '@@  \t ']) {
    expect({ header, text: leaves(before, P('*** Update File: f', header, '-', '+y')) }).toEqual({ header, text: null });
  }
  expect(leaves('a\n\nb\n', P('*** Update File: f', '@@ ', '-b', '+B'))).toBeNull();
  // A bare "@@" stays a hunk without context and is placed.
  expect(leaves('a\n\nb\n', P('*** Update File: f', '@@', '-', '+X'))).toBe('a\nX\nb\n');
  expect(leaves('a\nb\n', P('*** Update File: f', '@@', '-b', '+B'))).toBe('a\nB\n');
});

test('a hunk is placed only where its lines occur exactly once', () => {
  const at = (before: string, ...lines: string[]) => leaves(before, P('*** Update File: f', ...lines));
  // The old lines occur twice, as a block or as single lines.
  expect(at('a\nb\na\n', '@@', '-a', '+A')).toBeNull();
  expect(at('a\nb\nc\na\nb\n', '@@', '-a', '-b', '+X')).toBeNull();
  // The context line occurs twice.
  expect(at('h\na\nh\nb\n', '@@ h', '-b', '+B')).toBeNull();
  // The one exact copy lies before the hunk before it, or before the hunk's own context line;
  // Codex looks only after them, and there finds a copy with a trailing space.
  expect(at('x\nk\nz\nx \n', '@@', '-k', '+K', '@@', '-x', '+X')).toBeNull();
  expect(at('x\nh\nz\nx \n', '@@ h', '-x', '+X')).toBeNull();
  // The context line's one copy lies before the hunk before it.
  expect(at('h\nk\nb\n', '@@', '-k', '+K', '@@ h', '-b', '+B')).toBeNull();
  // Once each, where Codex looks: placed.
  expect(at('h\na\nb\n', '@@ h', '-b', '+B')).toBe('h\na\nB\n');
  expect(at('x\nk\nz\n', '@@', '-x', '+X', '@@', '-z', '+Z')).toBe('X\nk\nZ\n');
  expect(at('a\nb\nc\n', '@@', '-c', '+C', '*** End of File')).toBe('a\nb\nC\n');
});
