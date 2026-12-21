// The change archive-keeps-main-green (#618), constraint "Only the owner changes the job": the
// guard fails any pull request that changes or removes the archive job's two files (rule E).
import { cpSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';
import { REPO } from '../archive-after-merge/fixture.js';

const JOB_FILES = ['.github/workflows/archive.yml', 'scripts/archive-job.mjs'];
const copyOf = (dir: string, filter?: (from: string) => boolean) => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
  cpSync(dir, copy, { recursive: true, filter });
  return copy;
};

test('a pull request that changes the job fails the guard', () => {
  for (const path of JOB_FILES) {
    const text = readFileSync(join(REPO, path), 'utf8');
    const base = project({ [path]: text });

    const changed = copyOf(base);
    write(changed, { [path]: `${text}\n// changed\n` });
    expect(guard({ base, head: changed }).violations.join('\n'), path).toContain(path);
    expect(guard({ base, head: changed, allowOwnerStep: true }).violations.join('\n'), `${path} with owner-step`).toContain(path);

    const removed = copyOf(base, (from) => !from.endsWith(path.split('/').pop()!));
    expect(guard({ base, head: removed }).violations.join('\n'), path).toContain(path);
  }
});
