// full-rename: the guard judges a move of the project folder from `openintend/` to `ivk/`
// by its usual rules, and accepts nothing but a plain move of plain files.
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, SPEC_OK, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { commit, git, judge, move, movedWorkflowText, NEW, NEW_WORKFLOW, OLD, OLD_WORKFLOW, repository } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** A canonical capability, written where this version keeps the project. */
const CANON = (capability: string) => ({
  [`${NEW}/intents/${capability}/intent.md`]: INTENT_OK,
  [`${NEW}/intents/${capability}/spec.md`]: SPEC_OK,
  [`${NEW}/intents/${capability}/capability.yaml`]: 'risk: standard\n',
});

/** Approve (unless it is approved already), verify and archive `id`; the archive folder, relative to the project folder. */
function archived(root: string, id: string, approved = false): string {
  if (!approved) approveIntentAs(root, id);
  expect(runVerify({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: id, runner: passingRunner }).exitCode).toBe(0);
  return `changes/archive/${readdirSync(join(root, NEW, 'changes', 'archive')).find((f) => f.slice(11) === id)}`;
}

/**
 * A repository whose `main` holds a canonical capability, an archived change, an approved
 * open change and an unapproved one, under the old folder, and a branch `work` checked out.
 * Archives and approvals are made before the project is named back and `main` is committed.
 */
function history(extra: Record<string, string> = {}) {
  let folder = '';
  const root = repository(
    { ...CANON('cap'), ...flow2Files('done', { capability: 'other' }), ...flow2Files('open'), ...flow2Files('fresh'), ...extra },
    undefined,
    (at) => {
      folder = archived(at, 'done');
      approveIntentAs(at, 'open');
    },
  );
  return { root, folder };
}

const ok = (r: { exitCode: number | null; out: string }) => {
  expect(r.out).toContain('Workflow guard: ok');
  expect(r.exitCode).toBe(0);
};
const fails = (r: { exitCode: number | null; out: string }, said: RegExp) => {
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(said);
};

test('a whole move passes, also with an archive in it', () => {
  const { root } = history();
  move(root);
  commit(root, 'move');
  ok(judge(root));

  // The archive of an approved change, made after the move, in the same pull request.
  const two = history();
  move(two.root);
  commit(two.root, 'move');
  archived(two.root, 'open', true);
  commit(two.root, 'archive');
  ok(judge(two.root));

  // This repository's own command prefix moves with the folder.
  const own = repository(flow2Files('demo'), 'npm run build --silent && node bin/openintend.js');
  move(own, 'npm run build --silent && node bin/openintend.js');
  commit(own, 'move');
  ok(judge(own));
});

describe('any other change in a moved file is a finding', () => {
  const cases: Array<[string, (root: string, folder: string) => void, RegExp]> = [
    ['an archived file', (root, folder) => appendFileSync(join(root, NEW, folder, 'design.md'), 'x\n'), /ivk\/changes\/archive\/[^:]+\/design\.md: changed outside an archive/],
    ['a ledger line', (root) => writeFileSync(join(root, NEW, 'ledger.jsonl'), readFileSync(join(root, NEW, 'ledger.jsonl'), 'utf8').replace('"risk":"standard"', '"risk":"low"')), /ivk\/ledger\.jsonl: earlier lines were changed/],
    ['a binding intent', (root) => appendFileSync(join(root, NEW, 'intents/cap/intent.md'), 'x\n'), /ivk\/intents\/cap\/intent\.md: changed outside an archive/],
    ['an approved intent', (root) => appendFileSync(join(root, NEW, 'changes/open/intents/cap/intent.md'), 'x\n'), /open: the "intent" gate was open and is now closed/],
    ['a file left out', (root) => rmSync(join(root, NEW, 'intents/cap/spec.md')), /ivk\/intents\/cap\/spec\.md: changed outside an archive/],
  ];
  test.each(cases)('any other change in a moved file is a finding: %s', (_what, edit, said) => {
    const { root, folder } = history();
    move(root);
    edit(root, folder);
    commit(root, 'move and edit');
    fails(judge(root), said);
  });

  test('any other change in a moved file is a finding: an added approval', () => {
    const { root } = history();
    move(root);
    approveIntentAs(root, 'fresh');
    commit(root, 'move and approve');
    fails(judge(root), /ivk\/changes\/fresh\/change\.yaml: approvals changed/);
  });
});

test('only the one capability may have a new name, and only unchanged', () => {
  const { root } = history(CANON(OLD));
  move(root);
  git(root, 'mv', `${NEW}/intents/${OLD}`, `${NEW}/intents/${NEW}`);
  commit(root, 'move');
  ok(judge(root));

  const edited = history(CANON(OLD));
  move(edited.root);
  git(edited.root, 'mv', `${NEW}/intents/${OLD}`, `${NEW}/intents/${NEW}`);
  appendFileSync(join(edited.root, NEW, 'intents', NEW, 'intent.md'), 'x\n');
  commit(edited.root, 'move and edit');
  fails(judge(edited.root), /ivk\/intents\/ivk\/intent\.md: changed outside an archive/);

  const other = history(CANON(OLD));
  move(other.root);
  git(other.root, 'mv', `${NEW}/intents/cap`, `${NEW}/intents/cap2`);
  commit(other.root, 'move and rename');
  const r = judge(other.root);
  fails(r, /ivk\/intents\/cap2\/intent\.md: changed outside an archive/);
  expect(r.out).toMatch(/ivk\/intents\/cap\/intent\.md: changed outside an archive/);
});

describe('only a plain move of plain files counts', () => {
  /** Fails without and with the label. */
  const refused = (root: string, said: RegExp) => {
    fails(judge(root), said);
    fails(judge(root, true), said);
  };

  test('only a plain move of plain files counts: the new folder is a link', () => {
    const { root } = history();
    const outside = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-outside-')));
    cpSync(join(root, OLD), join(outside, OLD), { recursive: true });
    move(root);
    rmSync(join(root, NEW), { recursive: true });
    symlinkSync(join(outside, OLD), join(root, NEW));
    commit(root, 'a link');
    refused(root, /ivk: is a link/);
  });

  test('only a plain move of plain files counts: a link inside', () => {
    const { root } = history();
    move(root);
    symlinkSync('cap', join(root, NEW, 'intents', 'linked'));
    commit(root, 'a link inside');
    refused(root, /ivk\/intents\/linked: is a link/);
  });

  test('only a plain move of plain files counts: a submodule inside', () => {
    const { root } = history();
    move(root);
    commit(root, 'move');
    const sha = git(root, 'rev-parse', 'HEAD');
    git(root, 'update-index', '--add', '--cacheinfo', `160000,${sha},${NEW}/intents/sub`);
    git(root, 'commit', '-q', '-m', 'a submodule');
    refused(root, /ivk\/intents\/sub: is a submodule/);
  });

  test('only a plain move of plain files counts: something is left', () => {
    for (const left of [`${OLD}/notes.md`, 'OpenIntend/notes.md']) {
      const { root } = history();
      move(root);
      write(root, { [left]: 'x\n' });
      commit(root, 'something left');
      refused(root, /left beside the moved folder|another name for the project folder|a project folder under more than one name/);
    }
  });

  test('only a plain move of plain files counts: the base branch has moved already', () => {
    const { root } = history();
    git(root, 'switch', '-q', 'main');
    move(root);
    commit(root, 'main moves');
    git(root, 'switch', '-q', 'work');
    git(root, 'reset', '-q', '--hard', 'main~1');
    move(root);
    appendFileSync(join(root, NEW, 'intents/cap/intent.md'), 'x\n');
    commit(root, 'a move of its own');
    refused(root, /merge the default branch/);
  });

  test('only a plain move of plain files counts: the checkout differs from the commit', () => {
    const { root } = history();
    move(root);
    commit(root, 'move');
    appendFileSync(join(root, NEW, 'ledger.jsonl'), '{"v":3}\n');
    refused(root, /differs from what is committed/);
  });

  test('only a plain move of plain files counts: the guard workflow is a link', () => {
    const { root } = history();
    move(root);
    renameSync(join(root, NEW_WORKFLOW), join(root, 'guard.yml'));
    symlinkSync('../../guard.yml', join(root, NEW_WORKFLOW));
    commit(root, 'a linked workflow');
    refused(root, /ivk-guard\.yml: is a link/);
  });

  test('only a plain move of plain files counts: a guard workflow under both names', () => {
    // On a base that has moved: the earlier name added, the new one rewritten.
    const moved = history();
    git(moved.root, 'switch', '-q', 'main');
    move(moved.root);
    commit(moved.root, 'main moves');
    git(moved.root, 'switch', '-q', '-C', 'work');
    write(moved.root, { [OLD_WORKFLOW]: readFileSync(join(moved.root, NEW_WORKFLOW), 'utf8').replaceAll('.ivk-pr', '.openintend-pr') });
    write(moved.root, { [NEW_WORKFLOW]: 'name: something else\non: pull_request_target\n' });
    commit(moved.root, 'two workflows');
    refused(moved.root, /a guard workflow beside \.github\/workflows\/ivk-guard\.yml/);

    // On a base that has not: the new name added, the earlier one rewritten.
    const old = history();
    write(old.root, { [NEW_WORKFLOW]: movedWorkflowText('npx --no-install ivk') });
    write(old.root, { [OLD_WORKFLOW]: 'name: something else\non: pull_request_target\n' });
    commit(old.root, 'two workflows');
    refused(old.root, /a guard workflow beside \.github\/workflows\/ivk-guard\.yml/);
  });
});

test('a partial move, a move back and another name fail', () => {
  const partial = history();
  move(partial.root);
  mkdirSync(join(partial.root, OLD));
  renameSync(join(partial.root, NEW, 'changes'), join(partial.root, OLD, 'changes'));
  commit(partial.root, 'half a move');
  fails(judge(partial.root), /left beside the moved folder|a project folder under more than one name/);
  fails(judge(partial.root, true), /left beside the moved folder|a project folder under more than one name/);

  const back = history();
  git(back.root, 'switch', '-q', 'main');
  move(back.root);
  commit(back.root, 'main moves');
  git(back.root, 'switch', '-q', '-C', 'work');
  git(back.root, 'mv', NEW, OLD);
  commit(back.root, 'and back');
  fails(judge(back.root), /moves the project folder back|only from/);
  fails(judge(back.root, true), /moves the project folder back|only from/);

  // A second project folder beside the old one, before any move.
  const second = history();
  cpSync(join(second.root, OLD), join(second.root, NEW), { recursive: true });
  commit(second.root, 'a second folder');
  fails(judge(second.root), /a project folder under more than one name/);
  fails(judge(second.root, true), /a project folder under more than one name/);

  const third = history();
  git(third.root, 'mv', OLD, 'kit');
  commit(third.root, 'another name');
  const r = judge(third.root);
  expect(r.exitCode).not.toBe(0);
  expect(r.out).toMatch(/ivk\//);
});

test('a branch from before the move is told what to do', () => {
  const { root } = history();
  git(root, 'switch', '-q', 'main');
  move(root);
  commit(root, 'main moves');
  git(root, 'switch', '-q', 'work');
  appendFileSync(join(root, OLD, 'changes/fresh/design.md'), 'more\n');
  commit(root, 'ordinary work');
  const r = judge(root);
  expect(r.exitCode, r.out).toBe(1);
  expect(r.out).toMatch(/merge the default branch/);
  expect(r.out.trim().split('\n').filter((line) => /^error:/.test(line))).toHaveLength(1);
});
