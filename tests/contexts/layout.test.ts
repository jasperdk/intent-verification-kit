// contexts (#465): a capability in a context is canonical like one in the flat layout.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { buildProgram } from '../../src/cli.js';
import { runArchive } from '../../src/commands/archive.js';
import { runShow } from '../../src/commands/show.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, SPEC_OK, snapshot } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { change, context, flat, inContext, lastLine, read } from './fixture.js';

test('a capability in a context is shown and its checks run', () => {
  const root = project({ ...context('billing'), ...inContext('billing', 'invoices'), ...change('c1', 'capabilities: [invoices]\n') });
  const show = runShow({ cwd: root, name: 'invoices' });
  expect(show.exitCode, show.stderr).toBe(0);
  expect(show.stdout).toContain('Outcome: O');

  approveIntentAs(root, 'c1');
  const ran: string[] = [];
  const runner: Runner = (command) => {
    ran.push(command);
    return passingRunner(command);
  };
  const verified = runVerify({ cwd: root, change: 'c1', runner });
  expect(verified.exitCode, verified.stderr + verified.stdout).toBe(0);
  expect(ran).toEqual(expect.arrayContaining(['check-s', 'check-a']));
});

test('archive publishes to a capability where it lives', () => {
  const spec = SPEC_OK.replace('check-s', 'check-new').replace('# Spec: cap', '# Spec: invoices');
  const root = project({ ...context('billing'), ...inContext('billing', 'invoices'), ...change('c1', '', { 'specs/invoices/spec.md': spec }) });
  makeVerified(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  expect(read(root, 'ivk/contexts/billing/intents/invoices/spec.md')).toBe(spec);
  expect(existsSync(join(root, 'ivk/intents/invoices'))).toBe(false);
});

test('both layouts in one project', () => {
  const root = project({ ...flat('cap'), ...context('billing'), ...inContext('billing', 'invoices') });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode, validated.stdout).toBe(0);
  for (const name of ['cap', 'invoices']) expect(runShow({ cwd: root, name }).exitCode, name).toBe(0);
});

test('a project without contexts writes and prints what it did before', () => {
  const root = project({ ...flat('other'), ...flow2Files('c1') });
  const status = runStatus({ cwd: root, change: 'c1' });
  expect(status.stdout).not.toMatch(/Contexts?:/);
  expect(runShow({ cwd: root, name: 'other' }).stdout).not.toMatch(/^Context:/m);
  makeVerified(root, 'c1');
  const before = snapshot(join(root, 'ivk/intents'));
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  const after = snapshot(join(root, 'ivk/intents'));
  expect(Object.keys(after).sort()).toEqual([...Object.keys(before), 'cap/capability.yaml', 'cap/intent.md', 'cap/spec.md'].sort());
  expect(existsSync(join(root, 'ivk/contexts'))).toBe(false);
  const line = lastLine(root);
  expect(Object.keys(line)).not.toEqual(expect.arrayContaining(['contexts']));
  expect(Object.keys(line)).not.toEqual(expect.arrayContaining(['moves']));
  expect(Object.keys((line.content as Record<string, object>).cap)).toEqual(['intent', 'spec']);
});

test('no command, option or question is added', () => {
  const walk = (command: ReturnType<typeof buildProgram>, prefix: string): string[] =>
    command.commands.flatMap((sub) => [
      `${prefix}${sub.name()}: ${sub.options.map((o) => o.long ?? o.short).sort().join(' ')}`,
      ...walk(sub, `${prefix}${sub.name()} `),
    ]);
  // `verdict --all` came from main (verdict-sitting) after this change's red run: either form is
  // the commands of today, so the replay at the red commit and the build both judge the same list.
  const today = walk(buildProgram(), '').map((line) => (line === 'verdict: --all --no-pr' ? 'verdict: --no-pr' : line));
  expect(today).toEqual([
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
    'verdict: --no-pr',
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

test('the runtime dependencies are commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  expect(Object.keys(pkg.dependencies ?? {}).sort()).toEqual(['commander', 'yaml']);
});
