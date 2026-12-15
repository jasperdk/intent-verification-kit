// opencode-adapter: a `patch` text read as opencode reads it (packages/util/src/patch.ts, v2.5.1).
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { fresh, oc, patchReader } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const P = (...lines: string[]) => ['*** Begin Patch', ...lines, '*** End Patch'].join('\n');

describe('reading a patch', () => {
  test('each file gets the text the patch leaves', async () => {
    const { patchedTexts } = await patchReader();
    const texts: Record<string, string> = {
      'a.txt': 'one\ntwo\nthree\nfour\nfive\n',
      'b.txt': 'alpha\nbeta\n',
      'c.txt': 'keep\nlast\n',
      'ws.txt': 'x = 1   \n  y = 2\n',
      'quote.txt': 'say “hi”\n',
      'gone.txt': 'bye\n',
      'old.txt': 'moved\n',
    };
    const read = (path: string) => texts[path] ?? null;
    const run = (patch: string) => {
      const r = patchedTexts(patch, read);
      if ('error' in r) throw new Error(r.error);
      return Object.fromEntries(r.files.map((f) => [f.path, f.after]));
    };

    expect(run(P('*** Add File: new.txt', '+hello', '+world'))).toEqual({
      'new.txt': 'hello\nworld\n',
    });
    expect(run(P('*** Update File: a.txt', '@@', '-two', '+TWO', '@@', ' four', '-five', '+FIVE'))).toEqual({
      'a.txt': 'one\nTWO\nthree\nfour\nFIVE\n',
    });
    expect(run(P('*** Update File: a.txt', '@@ three', '-four', '+4'))).toEqual({ 'a.txt': 'one\ntwo\nthree\n4\nfive\n' });
    expect(run(P('*** Update File: c.txt', '@@', '-last', '+final', '*** End of File'))).toEqual({ 'c.txt': 'keep\nfinal\n' });
    expect(run(P('*** Environment ID: local', '*** Update File: b.txt', '@@', '-beta', '+gamma'))).toEqual({ 'b.txt': 'alpha\ngamma\n' });
    expect(run(P('*** Update File: ws.txt', '@@', '-x = 1', '-y = 2', '+z = 3'))).toEqual({ 'ws.txt': 'z = 3\n' });
    expect(run(P('*** Update File: quote.txt', '@@', '-say "hi"', '+say bye'))).toEqual({ 'quote.txt': 'say bye\n' });
    expect(run(P('*** Update File: b.txt', '@@', '+appended'))).toEqual({
      'b.txt': 'alpha\nbeta\nappended\n',
    });
    expect(run(P('*** Update File: old.txt', '*** Move to: dir/new.txt', '@@', '-moved', '+there'))).toEqual({
      'old.txt': null,
      'dir/new.txt': 'there\n',
    });
    expect(run(P('*** Delete File: gone.txt'))).toEqual({ 'gone.txt': null });
    expect(run(`apply_patch <<'EOF'\n${P('*** Delete File: gone.txt')}\nEOF\n`)).toEqual({ 'gone.txt': null });
  });

  test('a text that is not a patch is refused as a hook failure', async () => {
    const { parsePatch } = await patchReader();
    const { check } = await oc();
    const root = fresh();
    const bad = [
      '*** Update File: a.txt\n@@\n-a\n+b\n',
      P('*** Rename File: a.txt'),
      P('*** Update File: a.txt', '@@', '?what'),
      P('*** Delete File: '),
    ];
    for (const text of bad) {
      expect('error' in parsePatch(text), text).toBe(true);
      const answer = check({ tool: 'patch', input: { patchText: text }, directory: root }, root);
      expect(answer, text).toMatch(/could not read its input/);
      expect(answer).toMatch(/hook failing, not a rule being broken/);
    }
    expect(
      check(
        {
          tool: 'patch',
          input: { patchText: P('*** Add File: ok.txt', '+x') },
          directory: join(root),
        },
        root,
      ),
    ).toBeNull();
  });
});
