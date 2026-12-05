import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runGate } from '../src/commands/gate.js';
import { runNew } from '../src/commands/new.js';
import { runReview } from '../src/commands/review.js';
import { runStatus } from '../src/commands/status.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import type { CommandResult } from '../src/project.js';
import { REPO } from './helpers/build.js';
import { approveIntentAs, fakeTerminal } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write, SPEC_UNCHECKED } from './helpers/project.js';
import { passingRunner } from './helpers/workflow.js';

// The capability `task-planning`: a task list and a progress file are the agent's
// choice in a `flow: 2` change. Nothing here writes either file.

const ID = 'x';
const DIR = `openintend/changes/${ID}`;
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const ABOUT_TASKS = /tasks\.md|progress\.md|tasks done|task list/i;

/** A command that succeeded and said nothing about a task list or a progress file. */
function quiet(result: CommandResult, exitCode = 0): CommandResult {
  expect(result.exitCode, result.stderr).toBe(exitCode);
  expect(result.stdout).not.toMatch(ABOUT_TASKS);
  expect(result.stderr).not.toMatch(ABOUT_TASKS);
  return result;
}

const hasTaskFiles = (root: string, dir = DIR) =>
  ['tasks.md', 'progress.md'].filter((name) => existsSync(join(root, dir, name)));

/** The folder the change was archived to. */
function archived(root: string): string {
  const [folder] = readdirSync(join(root, 'openintend/changes/archive')).filter((name) => name.endsWith(`-${ID}`));
  return `openintend/changes/archive/${folder}`;
}

describe('a flow 2 change without a task list', () => {
  test('goes from new to archive with nothing reported as missing', () => {
    const root = project();
    quiet(runNew({ cwd: root, id: ID, capabilities: ['cap'], implementer: 'agent:test' }));
    expect(hasTaskFiles(root)).toEqual([]);
    write(root, { [`${DIR}/intents/cap/intent.md`]: INTENT_OK, [`${DIR}/specs/cap/spec.md`]: SPEC_OK });

    quiet(runValidate({ cwd: root }));
    quiet(runStatus({ cwd: root, change: ID }));
    approveIntentAs(root, ID);
    quiet(runGate({ cwd: root, change: ID, step: 'intent' }));
    quiet(runVerify({ cwd: root, change: ID, runner: passingRunner }));
    quiet(runStatus({ cwd: root, change: ID }));
    quiet(runStatus({ cwd: root }));
    quiet(runArchive({ cwd: root, change: ID, runner: passingRunner }));

    expect(hasTaskFiles(root, archived(root))).toEqual([]);
    expect(existsSync(join(root, 'openintend/intents/cap/spec.md'))).toBe(true);
  });

  test('at high risk it is reviewed and archived the same way', async () => {
    const root = project(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
    expect(hasTaskFiles(root)).toEqual([]);
    approveIntentAs(root, ID);
    quiet(runVerify({ cwd: root, change: ID, runner: passingRunner }));
    const terminal = fakeTerminal(['Ada', '1', '1']);
    quiet(await runReview({ cwd: root, change: ID, terminal, defaultName: () => null }));
    expect(terminal.output()).not.toMatch(ABOUT_TASKS);
    quiet(runStatus({ cwd: root, change: ID }));
    quiet(runArchive({ cwd: root, change: ID, runner: passingRunner }));
    expect(hasTaskFiles(root, archived(root))).toEqual([]);
  });
});

describe('a flow 2 change that has a task list', () => {
  test('is verified and archived with its task list and progress file moved along', () => {
    const root = project(flow2Files(ID));
    write(root, { [`${DIR}/tasks.md`]: '# Tasks\n\n## 1. Do it\n\n- src/x.ts\n', [`${DIR}/progress.md`]: '- 1. Do it\n' });
    approveIntentAs(root, ID);
    expect(runVerify({ cwd: root, change: ID, runner: passingRunner }).exitCode).toBe(0);
    expect(runStatus({ cwd: root, change: ID }).stdout.split('\n')).toContain('Tasks done: 1');
    expect(runArchive({ cwd: root, change: ID, runner: passingRunner }).exitCode).toBe(0);
    expect(hasTaskFiles(root, archived(root))).toEqual(['tasks.md', 'progress.md']);
  });
});

describe('the documentation presents tasks as a choice', () => {
  const read = (path: string) => readFileSync(join(REPO, path), 'utf8').replaceAll('\r\n', '\n');
  const flat = (path: string) => read(path).replace(/\s+/g, ' ');

  test('the README says a task list is optional and when to write one', () => {
    const readme = flat('README.md');
    expect(readme).toContain('A task list is optional');
    expect(readme).toMatch(/several pull requests/);
    expect(readme).toMatch(/workers that run in parallel/);
    expect(readme).toContain('Tasks are not a step of the workflow');
  });

  test('the README no longer says `new` writes a task list or that status always counts tasks', () => {
    const readme = flat('README.md');
    expect(readme).not.toContain('`design.md`, `tasks.md` and `progress.md`.');
    expect(readme).toContain('`openintend new` writes neither');
    expect(readme).toMatch(/`Tasks done:` line is shown only when the change has a `progress\.md`/);
    expect(readme).toMatch(/`progress` is the list of tasks done, or `null` when the change has no `progress\.md`/);
  });

  test("this repository's agent instructions say the same", () => {
    const claude = flat('CLAUDE.md');
    expect(claude).toContain('A task list is optional');
    expect(claude).toMatch(/several pull requests/);
    expect(claude).toMatch(/in parallel/);
    expect(claude).not.toMatch(/Each task in `tasks\.md` is a GitHub issue/);
  });

  test('the walkthrough does not say `new` writes a task list', () => {
    expect(flat('examples/handover/README.md')).not.toMatch(/`tasks\.md`/);
  });
});
