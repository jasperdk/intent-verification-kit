// inherited-rules (#466): without rule sets nothing changes; no step for a person and no dependency is added.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { buildProgram } from '../../src/cli.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runShow } from '../../src/commands/show.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { intentSummary } from '../../src/summary.js';
import { REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { change, flat, inherited, lastLine, read, ruleSet } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('a project without rule sets prints and writes the same', () => {
  const root = project({ ...flat('other'), ...flow2Files('c1') });
  const c1 = loadChange(root, 'c1');
  expect(intentSummary(c1, 200).join('\n')).not.toMatch(/Inherited rules/);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).not.toMatch(/^Rules:/m);
  expect(runShow({ cwd: root, name: 'c1' }).stdout).not.toMatch(/Inherited rules/);
  makeVerified(root, 'c1');
  expect(read(root, 'ivk/changes/c1/fidelity.md')).not.toMatch(/Inherited rules/);
  expect(read(root, 'ivk/changes/c1/verify.yaml')).not.toMatch(/^\s*rules:/m);
  const project_ = runVerify({ cwd: root, runner: passingRunner });
  expect(project_.stdout).not.toMatch(/^\s*rules/m);
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  expect(Object.keys(lastLine(root).content as object).sort()).toEqual(['cap']);
});

test('project rules work without contexts', () => {
  const root = project({ ...flat('old'), ...ruleSet('rules', [{ name: 'Logs have a time', body: 'Every log line has a time.' }]), ...change('c1', 'capabilities: [old]\n') });
  const r = runShow({ cwd: root, name: 'c1' });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(inherited(r.stdout)).toContain('Every log line has a time.');
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toMatch(/^Rules: rules$/m);
});

test('no command, option or question is added', () => {
  const walk = (command: ReturnType<typeof buildProgram>, prefix: string): string[] =>
    command.commands.flatMap((sub) => [
      `${prefix}${sub.name()}: ${sub.options.map((o) => o.long ?? o.short).sort().join(' ')}`,
      ...walk(sub, `${prefix}${sub.name()} `),
    ]);
  expect(walk(buildProgram(), '')).toEqual([
    'init: --dry-run --json --risk',
    'validate: --json --risk',
    'new: --capability --corrects --implementer --max-rounds --no-guide --risk',
    'gate: --json',
    'status: --json',
    'instructions: --json',
    // owner-prompts-json adds --prompt to show (its approved intent asks for it).
    'show: --json --prompt',
    'approve: --all --no-pr',
    'verify: --affected --json --list --red --replay --results --since',
    'accept: --no-pr',
    'verdict: --all --no-pr',
    'loop: --json',
    'block: --item --lift --reason',
    'ledger: --check --json',
    // decision-records adds decisions (a command its approved intent asks for).
    'decisions: --all --change --context --json',
    // archive-after-merge adds --queue, --results and --no-run to archive (its approved intent and design ask for them).
    'archive: --fresh --json --no-run --queue --results --undo',
    'guard: --head',
    'hook: ',
    'hooks: ',
    'hooks install: --base --ci-command --command --dry-run --pre-push',
    'hooks status: --json',
    'skills: ',
    'skills install: --dry-run',
    'skills status: ',
    'override: --from --no-pr',
  ]);
});

test('the runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  expect(Object.keys(pkg.dependencies ?? {}).sort()).toEqual(['commander', 'yaml']);
});
