// scratch-copies: the hooks page and the README say where scratch work may write.
import { describe, expect, test } from 'vitest';
import { repoFile, section } from '../helpers/docs.js';

describe('the documentation says where scratch work may write', () => {
  test('process-hooks: the hooks page and the README name the temporary-folder case for hook files', () => {
    const flat = (text: string) => text.replace(/\s+/g, ' ');
    const page = flat(section(repoFile('docs/hooks.md'), '## A scratch copy in the temporary folder'));
    const readme = flat(repoFile('README.md'));
    expect(page).not.toBe('');
    expect(readme).toMatch(/\(docs\/hooks\.md#a-scratch-copy-in-the-temporary-folder\)/);
    // The section stands where the page lists what the hook refuses for hook files.
    expect(flat(repoFile('docs/hooks.md'))).toMatch(/\(#a-scratch-copy-in-the-temporary-folder\)/);
    for (const [name, text] of [['docs/hooks.md', page], ['README.md', readme]] as const) {
      // The one shell case that passes, for hook files and hook folders.
      expect(text, name).toMatch(/shell[^.]*hook file[^.]*hook folder[^.]*absolute path inside the system temporary folder/i);
      // Which files are the project's.
      expect(text, name).toMatch(/the project's (own )?hook files[^.]*project folder[^.]*pre-push hook git runs for the project[^.]*settings[^.]*outside (it|the project)/i);
      // Scratch work reaches the project only through what the guard judges.
      expect(text, name).toMatch(/reaches the project only through a push or a pull request(, which)? the guard judges/i);
      // The four limits the hook does not see.
      expect(text, name).toMatch(/a program that writes a hook file/i);
      expect(text, name).toMatch(/link made or swapped by a program or between calls/i);
      expect(text, name).toMatch(/known writer that copies, syncs or checks out a whole folder or work tree into the project/i);
      expect(text, name).toMatch(/a file edit outside the project/i);
      expect(text, name).toMatch(/the guard reports each once it is committed/i);
    }
  });
});
