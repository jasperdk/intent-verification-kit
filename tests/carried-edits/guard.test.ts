import { expect, test, vi } from 'vitest';
import { runGuard } from '../../src/commands/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import {
  afterMainArchive,
  archived,
  canonical,
  commitAll,
  git,
  H,
  H_LINE1,
  M,
  M2,
  M2_LINE2,
  M_LINE2,
  onMain,
  verify,
  archive,
  withOrigin,
  write,
  writeH,
} from './setup.js';

// Each test makes projects with git and a remote.
vi.setConfig({ testTimeout: 120_000 });

const guard = (root: string) => runGuard({ cwd: root, base: 'origin/main', env: {} });

test("the guard lets a carried edit through and finds one only the pull request's own archive made", () => {
  // The archive is on the base branch: the pull request carries its edit into h.
  const passing = afterMainArchive();
  writeH(passing, H_LINE1, M_LINE2);
  commitAll(passing, 'carry m into h');
  const ok = guard(passing);
  expect(ok.stdout).not.toContain('error:');
  expect(ok.exitCode).toBe(0);

  // The pull request archives m itself and carries its edit into h in the same go.
  const same = project({ ...canonical, ...H, ...M });
  approveIntentAs(same, 'h');
  withOrigin(same);
  archived(same, 'm');
  writeH(same, H_LINE1, M_LINE2);
  commitAll(same, 'archive m and carry it');
  const found = guard(same);
  expect(found.exitCode).toBe(1);
  expect(found.stdout).toContain('error: h:');

  // h's gate is already closed on the base branch (m archived there); the pull request
  // archives m2 and carries the edits of both: m2's is its own, so h's approval is only claimed.
  const claimed = afterMainArchive();
  onMain(claimed, () => {
    write(claimed, M2);
    approveIntentAs(claimed, 'm2');
  });
  git(claimed, 'merge', '-q', '--no-edit', 'origin/main');
  verify(claimed, 'm2');
  expect(archive(claimed, 'm2')).toMatchObject({ exitCode: 0 });
  writeH(claimed, H_LINE1, M2_LINE2);
  commitAll(claimed, 'archive m2 and carry it');
  const claim = guard(claimed);
  expect(claim.exitCode).toBe(1);
  expect(claim.stdout).toContain('error: h:');
  expect(claim.stdout).toContain('m2');
});
