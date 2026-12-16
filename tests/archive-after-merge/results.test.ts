// Review of #560: `ivk archive <change> --results <dir>` without --no-run answers the test
// selections from the reports and runs only the other commands, as `verify --results` does.
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { CHANGES, changeFiles, reportingRunner, reportJson, specOf, testsOf } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('archive --results answers test selections from the reports and runs only the other commands', () => {
  const files = changeFiles('a');
  files[`${CHANGES}/a/specs/cap-a/spec.md`] = specOf('cap-a', { extraCheck: 'node check.mjs' });
  const root = project({ ...files, 'check.mjs': '' });
  approveIntentAs(root, 'a');
  expect(runVerify({ cwd: root, change: 'a', runner: reportingRunner() }).exitCode).toBe(0);
  // A checked file changes: the run is not reused, and archive answers or runs the checks.
  write(root, { 'code.txt': 'changed\n' });
  const results = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-results-')));
  writeFileSync(join(results, 'report.json'), reportJson(root, testsOf('cap-a').map((name): [string, 'passed'] => [name, 'passed'])));

  const ran: string[] = [];
  const runner: Runner = (command) => {
    ran.push(command);
    return { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' };
  };
  const r = runArchive({ cwd: root, change: 'a', runner, results });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(ran).toEqual(['node check.mjs']);
});
