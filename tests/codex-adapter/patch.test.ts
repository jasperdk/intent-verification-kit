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
  // An @@ context line moves the search past it.
  expect(leaves('x\ny\nx\ny\n', P('*** Update File: f', '@@ y', '-x', '+X'))).toBe('x\ny\nX\ny\n');
  // *** End of File looks for the old lines at the end.
  expect(leaves('k\nk\n', P('*** Update File: f', '@@', '-k', '+K', '*** End of File'))).toBe('k\nK\n');
  // A hunk that fits only with trailing or surrounding whitespace ignored is not placed.
  expect(leaves('a  \nb\n', P('*** Update File: f', '@@', '-a', '+A'))).toBeNull();
  expect(leaves('   a\nb\n', P('*** Update File: f', '@@', '-a', '+A'))).toBeNull();
  // No old lines: the new lines go at the end.
  expect(leaves('a\n', P('*** Update File: f', '@@', '+z'))).toBe('a\nz\n');
  // A file without a final newline gets one.
  expect(leaves('a', P('*** Update File: f', '@@', '-a', '+b'))).toBe('b\n');
  // A blank line inside a hunk is a context line.
  expect(leaves('a\n\nb\n', P('*** Update File: f', '@@', ' a', '', '-b', '+c'))).toBe('a\n\nc\n');
});

test('a hunk marked End of File is placed exactly at the end or not at all', () => {
  // Exact in the middle, and only with whitespace ignored at the end: not placed.
  expect(leaves('notes:\n# end\napprovals:\n# end \n', P('*** Update File: f', '@@', '-# end', '+  - x', '*** End of File'))).toBeNull();
  // Old lines that are only in the middle do not fit a hunk marked so.
  expect(leaves('a\nb\nc\n', P('*** Update File: f', '@@', '-a', '+A', '*** End of File'))).toBeNull();
  // Exactly the last lines: placed there.
  expect(leaves('c\nb\nc\n', P('*** Update File: f', '@@', '-c', '+C', '*** End of File'))).toBe('c\nb\nC\n');
});

test('carriage returns are kept and compared', () => {
  // Untouched lines keep their carriage return.
  expect(leaves('a\r\nb\nc\r\n', P('*** Update File: f', '@@', '-b', '+B'))).toBe('a\r\nB\nc\r\n');
  // A hunk lands on the line that is exactly the same, not on a CR-ended one above it.
  expect(leaves('x\r\ny\nx\n', P('*** Update File: f', '@@', '-x', '+X'))).toBe('x\r\ny\nX\n');
  // A line that matches only without its carriage return does not fit.
  expect(leaves('x\r\ny\n', P('*** Update File: f', '@@', '-x', '+X'))).toBeNull();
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
