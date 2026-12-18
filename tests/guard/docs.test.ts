import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { documentation } from '../helpers/docs.js';

const words = (file: string) => readFileSync(join(REPO, file), 'utf8').replace(/\s+/g, ' ');
// What README.md said is on the hooks page and the page of `ivk hook`, both linked from it.
const READS: Record<string, string[]> = { 'README.md': ['docs/hooks.md', 'docs/commands/hook.md'], 'CLAUDE.md': ['CLAUDE.md'] };

test.each(['README.md', 'CLAUDE.md'])('%s says what binds', (file) => {
  const text = READS[file].map(words).join(' ');
  // The guard is judged from the base branch.
  expect(text).toMatch(/pull_request_target/);
  expect(text).toMatch(/from the base branch/);
  // The label covers only what an owner step causes.
  expect(text).toMatch(/only the findings an owner step causes/);
  // The hook fails closed, covers PowerShell and hand-written approvals.
  expect(text).toMatch(/fails closed/);
  expect(text).toMatch(/PowerShell/);
  expect(text).toMatch(/approvals:` or `reviews:` .*whether or not the change has an approval/);
  // The hook warns early; the guard binds, and only as a required check.
  expect(text).toMatch(/early warning/);
  expect(text).toMatch(/the check that binds/);
  expect(text).toMatch(/required check/);
});

test('README.md no longer describes the old soft spots', () => {
  const text = documentation().replace(/\s+/g, ' ');
  expect(text).not.toContain('Input it cannot read lets the call through');
  expect(text).not.toContain('The guard runs the code of the branch it checks');
  expect(text).not.toContain('the findings are notices and it exits `0`');
  expect(text).toContain('--head <dir>');
});

test.each(['README.md', 'CLAUDE.md'])('hook-recovery: %s describes the recovery commands', (file) => {
  const text = READS[file].map(words).join(' ');
  expect(text).toMatch(/cannot load its own code/);
  expect(text).toMatch(/fails while (it )?decid/);
  for (const command of ['git status', 'git diff', 'git merge --abort', 'git checkout -- <path>', 'npm ci', 'npm run build', 'npm ci && npm run build']) {
    expect(text, command).toContain(`\`${command}\``);
  }
});

// guard-gaps: the pages say what is new, which findings the label covers, and what still gets through.
test('guard-gaps: the pages of the guard, the hook, the hooks and CI say what is new', () => {
  const guard = words('docs/commands/guard.md');
  // The new findings, and which of them the label covers.
  expect(guard).toMatch(/\*\*L\.\*\*[^*]*dropped[^*]*the label covers it/);
  expect(guard).toMatch(/\*\*M\.\*\*[^*]*double[^*]*the label does not cover it/);
  expect(guard).toMatch(/\*\*N\.\*\*[^*]*worked out[^*]*the label does not cover it/);
  expect(guard).toMatch(/loop record in the archive/);
  // What the hook reads of a runner's command, and what it does not.
  const hook = words('docs/commands/hook.md');
  expect(hook).toMatch(/package address/);
  expect(hook).toMatch(/`-c` or `--call`/);
  expect(hook).toMatch(/options before and after/);
  expect(hook).toMatch(/`deno`/);
  // Why a fork's files are fetched, the runner it needs, and the order of an update.
  const hooks = words('docs/hooks.md');
  expect(hooks).toMatch(/fork/);
  expect(hooks).toMatch(/2\.327\.1/);
  expect(hooks).toMatch(/update the tool and merge, then run `ivk hooks install` and merge/i);
  expect(hooks).toMatch(/outside the judge's folder/);
  const ci = words('docs/ci.md');
  expect(ci).toMatch(/fork/);
  expect(ci).toMatch(/never run/);
});

// guard-line-facts: rule K names archive's refusals beyond the gates and those left out; rule N
// compares the facts both ways and says when they cannot be worked out.
test('guard-line-facts: the guard page says what rules K and N judge', () => {
  const guard = words('docs/commands/guard.md');
  expect(guard).toMatch(/\*\*K\.\*\*[^*]*`ivk archive` would refuse/);
  expect(guard).toMatch(/left out[^.]*running the checks[^.]*working tree[^.]*date/i);
  expect(guard).toMatch(/\*\*N\.\*\*[^*]*in both directions/);
  expect(guard).toMatch(/\*\*N\.\*\*[^*]*cannot be worked out/);
  expect(guard).toMatch(/earlier in the same pull request/);
  expect(guard).toMatch(/The copy holds the base branch's ledger/);
  expect(guard).toMatch(/an acceptance the archive job waits for/);
});
