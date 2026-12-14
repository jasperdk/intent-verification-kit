// guard-gaps: the guard workflow fetches the pull request also when it comes from a fork,
// after the judge's packages are installed, and gives it nothing to run with. The guard
// judges a commit that is on no branch of the project as it judges any other.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { hookStates, installHooks, WORKFLOW, workflowPrefix, workflowText } from '../../src/hooks/installed.js';
import { BIN, REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 60_000 });

const PREFIX = 'npx --no-install ivk';

/** The steps of the guard job, each as its lines. */
function steps(text: string): string[] {
  const job = text.slice(text.indexOf('    steps:\n') + '    steps:\n'.length);
  return job.split(/\n(?=      - )/).map((step) => step.trim());
}

test("only the checkout of the pull request asks for a fork's files", () => {
  const text = workflowText(PREFIX);
  const checkouts = steps(text).filter((step) => /uses: actions\/checkout@/.test(step));
  expect(checkouts).toHaveLength(2);
  const [judge, pr] = [checkouts.find((s) => !s.includes('pull_request.head.sha'))!, checkouts.find((s) => s.includes('pull_request.head.sha'))!];
  expect(pr).toMatch(/^\s*allow-unsafe-pr-checkout: true$/m);
  expect(judge).not.toMatch(/allow-unsafe-pr-checkout/);
  // Both use a version of the action that knows the setting.
  for (const step of checkouts) expect(step).toMatch(/uses: actions\/checkout@v7\b/);
  expect(text.match(/allow-unsafe-pr-checkout/g)).toHaveLength(1);
});

test('the job installs before it fetches, and gives the pull request nothing to run with', () => {
  const text = workflowText(PREFIX);
  const all = steps(text);
  const fetches = all.findIndex((s) => s.includes('pull_request.head.sha'));
  const installs = all.findIndex((s) => /run: npm ci\b/.test(s));
  expect(installs).toBeGreaterThan(-1);
  expect(installs).toBeLessThan(fetches);
  // No step runs in the pull request's folder: the guard only reads it, given as --head.
  for (const step of all) expect(step).not.toMatch(/working-directory/);
  for (const step of all.slice(fetches + 1)) {
    const run = /run: (.*)/.exec(step)?.[1] ?? '';
    if (run === '') continue;
    expect(run, step).toMatch(/^(?:mv \.ivk-pr "\$RUNNER_TEMP\/ivk-pr"|.+ guard "origin\/\$BASE_REF" --head "\$RUNNER_TEMP\/ivk-pr")$/);
  }
  // One right, to read the contents; no secret; no credentials kept.
  expect(text).toContain('permissions:\n  contents: read\n\n');
  expect(text).not.toMatch(/secrets\.|GITHUB_TOKEN|token:/);
  const checkouts = all.filter((s) => /uses: actions\/checkout@/.test(s));
  for (const step of checkouts) expect(step).toMatch(/persist-credentials: false/);
});

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

/** A project on `main` with an approved change, and a copy of a fork whose commit is on no branch of the project. */
function forked(edit: (root: string) => void): { judge: string; pr: string } {
  const judge = project(flow2Files('demo'));
  approveIntentAs(judge, 'demo');
  git(judge, 'init', '-q', '-b', 'main');
  git(judge, 'add', '-A');
  git(judge, 'commit', '-q', '-m', 'start');
  // The fork: a clone elsewhere, its commit made on no branch, then fetched by its id only.
  const fork = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-fork-'))), 'fork');
  git(judge, 'clone', '-q', judge, fork);
  git(fork, 'switch', '-q', '--detach');
  edit(fork);
  git(fork, 'add', '-A');
  git(fork, 'commit', '-q', '-m', 'from a fork');
  const sha = git(fork, 'rev-parse', 'HEAD');
  const pr = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-pr-'))), 'ivk-pr');
  git(judge, 'clone', '-q', judge, pr);
  git(pr, 'fetch', '-q', fork, sha);
  git(pr, 'switch', '-q', '--detach', sha);
  expect(git(pr, 'for-each-ref', '--contains', sha)).toBe('');
  return { judge, pr };
}

const judged = ({ judge, pr }: { judge: string; pr: string }) => {
  const r = spawnSync('node', [BIN, 'guard', 'origin/main', '--head', pr], { cwd: judge, env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '0' }, encoding: 'utf8' });
  return { exitCode: r.status, out: r.stdout + r.stderr };
};

test('a commit that is on no branch of the project is judged', () => {
  const breaks = judged(forked((root) => appendFileSync(join(root, 'ivk/changes/demo/intents/cap/intent.md'), '\nAnd more.\n')));
  expect(breaks.exitCode, breaks.out).toBe(1);
  expect(breaks.out).toMatch(/demo: the "intent" gate was open and is now closed/);

  const keeps = judged(forked((root) => write(root, { 'docs/notes.md': 'A note.\n' })));
  expect(keeps.exitCode, keeps.out).toBe(0);
  expect(keeps.out).toContain('Workflow guard: ok');
});

test('a workflow from before is out of date and updated in place', () => {
  const root = project();
  installHooks(root, { command: PREFIX });
  const before = readFileSync(join(REPO, 'tests/fixtures/guard-workflow-before-guard-gaps.yml'), 'utf8').replace('{{prefix}}', PREFIX);
  write(root, { [WORKFLOW]: before });
  const state = () => hookStates(root).find((h) => h.file === WORKFLOW)?.state;
  expect(state()).toBe('out of date');
  expect(installHooks(root, {}).refused).toEqual([]);
  expect(state()).toBe('current');
  const now = readFileSync(join(root, WORKFLOW), 'utf8');
  expect(workflowPrefix(now)).toBe(PREFIX);
  expect(now).toBe(workflowText(PREFIX));
});
