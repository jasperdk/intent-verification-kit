import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { OWNER_COMMANDS } from '../../src/process-rules.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// The rules take plain values: a shell command, or a path and the file it would leave.
// Nothing in them knows a harness's input format.

test('a shell command that records an approval is refused, and verify is allowed', () => {
  expect(checkCommand('ivk approve demo')).toMatch(/Rule 1/);
  expect(checkCommand('ivk verify demo')).toBeNull();
});

const RUNNERS = [
  'npx', 'npx --yes', 'npm exec --', 'npm x --', 'pnpm dlx', 'pnpm exec', 'yarn dlx', 'bunx', 'bun x',
];
const PACKAGES = ['ivk', 'openintend', 'intent-verification-kit'];
const VERSIONS = ['', '@latest', '@1.2', '@^1.2.3'];

test.each(RUNNERS)('an owner-only command is refused through a package with a version: %s', (runner) => {
  for (const name of PACKAGES) {
    for (const version of VERSIONS) {
      const program = `${runner} ${name}${version}`;
      for (const command of [...OWNER_COMMANDS, 'review', 'override']) expect(checkCommand(`${program} ${command} demo`), `${program} ${command}`).toMatch(/Rule 1/);
      expect(checkCommand(`cd x && sh -c "${program} approve demo"`), program).toMatch(/Rule 1/);
      // The package by its version, the command by its name.
      expect(checkCommand(`npx --package=${name}${version} ${name} approve demo`), program).toMatch(/Rule 1/);
      expect(checkCommand(`npx -p ${name}${version} ${name} approve demo`), program).toMatch(/Rule 1/);
      for (const command of ['verify demo', 'archive demo', 'fidelity demo', 'hooks install']) {
        expect(checkCommand(`${program} ${command}`), `${program} ${command}`).toBeNull();
      }
    }
  }
});

test.each([
  'npm install --save-dev ivk@latest',
  'bun add ivk@latest',
  'npx prettier@3 --write approve.md',
  'npx vitest@5 run approve',
  'pnpm dlx create-ivk@latest accept',
  'yarn dlx my-openintend@2 verdict demo met',
  'bunx ivkit@1 approve demo',
  'bun run approve',
  'npx approve@1 demo',
  'npx @scope/tool@2 override demo',
  'git commit -m "docs: how to run ivk@latest approve demo"',
])('an ordinary command or another package with a version is allowed: %s', (command) => {
  expect(checkCommand(command)).toBeNull();
});

test('a write to the ledger or an approved file is refused; other files are allowed', () => {
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  expect(checkWrite(root, join(root, 'ivk/ledger.jsonl'), '')).toMatch(/Rule 4/);
  expect(checkWrite(root, 'ivk/changes/demo/intents/cap/intent.md', 'x')).toMatch(/Rule 2/);
  expect(checkWrite(root, 'src/x.ts', 'x')).toBeNull();
});

test('a write whose result is unknown is still checked by its path', () => {
  const root = project();
  expect(checkWrite(root, 'ivk/ledger.jsonl', undefined)).toMatch(/Rule 4/);
  expect(checkWrite(root, 'notes.md', undefined)).toBeNull();
});

test('an approving review and the recording script are refused and a comment review passes', () => {
  for (const command of [
    'gh pr review 12 --approve',
    'gh pr review 12 -a -b "Approve intent: demo"',
    'gh -R owner/repo pr review --approve 12',
    'gh api repos/o/r/pulls/12/reviews -f event=APPROVE -f body=ok',
    'gh api -X POST /repos/o/r/pulls/12/reviews --input review.json',
    'cd x && bash -c "gh pr review 3 --approve"',
    // Every spelling gh's option parser takes, as the label check takes every spelling of the label.
    'gh pr review 12 --approve=true',
    'gh pr review 12 -a=1',
    'gh pr review 12 -ab "Approve intent: demo"',
    'gh pr review 12 "-abApprove intent: demo"',
    'gh pr review 12 -cab ok',
    'gh pr -R owner/repo review 12 --approve',
    'gh pr review --body "x" 12 --approve',
    'gh api repos/o/r/pulls/12/reviews?per_page=1 -f event=APPROVE',
    'gh api repos/o/r/pulls/12/reviews/34/events -fevent=APPROVE',
    'gh api repos/o/r/pulls/12/reviews --raw-field=event=approve',
    'gh api -X POST repos/o/r/pulls/12/reviews?event=APPROVE',
    'gh api repos/o/r/pulls/12/reviews -F event=@event.txt',
    'gh api repos/o/r/pulls/12/reviews --input -',
    // A review posted as JSON on standard input passes only when the here-document is all gh reads and its event is a comment or a change request.
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"event":"APPROVE","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"event":"approve","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"body":"no event"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\nevent: COMMENT\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"event":"APPROVE","event":"COMMENT"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"event":"COMMENT","\\u0065vent":"APPROVE"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON'\n{"event":"COMMENT","comments":[{"event":"APPROVE"}]}\nJSON`,
    // The shell expands an unquoted here-document: what gh reads cannot be told.
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<JSON\n{"event":"COMMENT","body":"ok"}\nJSON`,
    // Another source of standard input or of the body beside the here-document.
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'JSON' < other.json\n{"event":"COMMENT","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<'A' <<'B'\n{"event":"COMMENT"}\nA\n{"event":"APPROVE"}\nB`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input review.json <<'JSON'\n{"event":"COMMENT","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - --input review.json <<'JSON'\n{"event":"COMMENT","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - -F body=@body.txt <<'JSON'\n{"event":"COMMENT","body":"ok"}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews?event=APPROVE --input - <<'JSON'\n{"event":"COMMENT","body":"ok"}\nJSON`,
    'gh api graphql -f query="mutation { addPullRequestReview(input: {pullRequestId: \\"x\\", event: APPROVE}) { clientMutationId } }"',
    'gh api graphql -f query="mutation { submitPullRequestReview(input: {pullRequestReviewId: \\"x\\", event: APPROVE}) { clientMutationId } }"',
    'gh api -X POST graphql --input query.json',
    // The event as a GraphQL variable, or not given in the query at all: refused unless the query names a comment or change request.
    'gh api graphql -f query="mutation($e: PullRequestReviewEvent!) { addPullRequestReview(input: {pullRequestId: \\"x\\", event: $e}) { clientMutationId } }" -f e=APPROVE',
    'gh api graphql -f query="mutation($input: AddPullRequestReviewInput!) { addPullRequestReview(input: $input) { clientMutationId } }" -f input[pullRequestId]=x -f input[event]=APPROVE',
    'gh api graphql -f query="mutation($id: ID!) { submitPullRequestReview(input: {pullRequestReviewId: $id, event: $ev}) { clientMutationId } }" -F id=x -F ev=APPROVE',
    'gh api graphql -F query=@review.graphql',
  ]) {
    expect(checkCommand(command), command).toMatch(/Rule 1/);
    expect(checkCommand(command), command).toMatch(/approving review/);
  }
  // A gh alias can give an approving review or add the label under a name the hook does not read:
  // defining or importing one is refused; listing, deleting and using gh are not.
  for (const command of [
    "gh alias set ok 'pr review --approve'",
    'gh alias set --shell ok "gh pr review --approve"',
    'gh -R owner/repo alias set lb "pr edit --add-label owner-step"',
    'gh alias import aliases.yml',
    'cat aliases.yml | gh alias import -',
    'gh alias import --clobber aliases.yml',
  ]) {
    expect(checkCommand(command), command).toMatch(/Rule 1/);
    expect(checkCommand(command), command).toMatch(/alias/);
  }
  for (const command of ['gh alias list', 'gh alias delete ok', 'gh pr view 12', 'gh pr list --label owner-step', 'gh issue list']) {
    expect(checkCommand(command), command).toBeNull();
  }
  for (const command of ['node scripts/review-approval.mjs judge --sha x', 'node ./scripts/review-approval.mjs record --plan p', 'sh -c "node scripts/review-approval.mjs judge"']) {
    expect(checkCommand(command), command).toMatch(/Rule 1/);
    expect(checkCommand(command), command).toMatch(/review-approval\.mjs/);
  }
  for (const command of [
    'gh pr review 12 --comment -b "**Verdict: approved.** Reviewed commit abc"',
    'gh pr review 12 --request-changes -b "fix it"',
    'gh api repos/o/r/pulls/12/reviews -f event=COMMENT -f body=ok',
    'gh pr view 12 --json reviews',
    'gh api repos/o/r/pulls/12/reviews',
    'gh pr comment 12 -b "use gh pr review --approve when ready"',
    'gh pr review 12 --approve=false',
    'gh pr review 12 -b "-a is not given here"',
    'gh pr review 12 -c -b approve',
    'gh pr review 12 -- --approve',
    'gh api repos/o/r/pulls/12/reviews -f event=REQUEST_CHANGES -f body=approve',
    'gh api graphql -f query="mutation { addPullRequestReview(input: {pullRequestId: \\"x\\", event: COMMENT}) { clientMutationId } }"',
    'gh api graphql -f query="{ viewer { login } }"',
    'gh api graphql -f query="mutation { submitPullRequestReview(input: {pullRequestReviewId: \\"x\\", event: REQUEST_CHANGES}) { clientMutationId } }"',
    // A review verdict with inline comments can only be posted as JSON: a comment review or a change request on standard input passes.
    `gh api --method POST repos/o/r/pulls/12/reviews --input - --jq '.id' <<'JSON'\n{"commit_id":"abc","event":"COMMENT","body":"**Verdict: approved.** Reviewed commit abc","comments":[{"path":"a.ts","line":3,"body":"here"}]}\nJSON`,
    `gh api -X POST repos/o/r/pulls/12/reviews --input=- <<"JSON"\n{\n  "event": "REQUEST_CHANGES",\n  "body": "fix it"\n}\nJSON`,
    `gh api --method POST repos/o/r/pulls/12/reviews --input - <<-'JSON'\n\t{"event":"COMMENT","body":"ok"}\n\tJSON`,
  ]) {
    expect(checkCommand(command), command).toBeNull();
  }
});

// ai-approver (#675): an approver is an agent to the hook. It gets no command, no approving
// review and no hand edit of its record or of the names; its yes protects the approved files.
test('ai-approver: the hook treats the approver as any agent', () => {
  const config =
    'version: 1\ndefault_risk: standard\nowners:\n  - the-owner\napprovers:\n  - "the-approver[bot]"\nrisk:\n  standard:\n    intent: approver\n';
  const record = (digest: string) =>
    'approver:\n' +
    '  - step: intent\n    answer: approved\n    login: the-approver[bot]\n    account_id: 9001\n' +
    `    digest: ${digest}\n` +
    '    review: { id: 501, url: "https://github.com/example/project/pull/7#pullrequestreview-501", commit: ' +
    `${'a'.repeat(40)} }\n    at: 2026-12-20T11:00:00Z\n    reason: null\n`;
  const files = flow2Files('demo');
  const yaml = files['ivk/changes/demo/change.yaml'];
  const root = project(files, config);
  const opts = { root };

  // The owner's commands and an approving review, to every agent, also where the step is the approver's.
  for (const command of ['approve', 'accept', 'verdict', 'override']) expect(checkCommand(`ivk ${command} demo`, opts), command).toMatch(/Rule 1/);
  expect(checkCommand('gh pr review 7 --approve --body "Approve intent: demo"', opts)).toMatch(/approving review/);
  // Where the step is the approver's, the refusal says so, and names no command to run in its place.
  for (const command of ['approve', 'accept']) {
    const refused = checkCommand(`ivk ${command} demo`, opts)!;
    expect(refused, command).toMatch(/the approver/);
    expect(refused, command).toMatch(/wait.*or.*ivk block demo|ivk block demo/);
    expect(refused, command).not.toMatch(/gh pr review/);
  }

  // A hand edit that adds, changes or removes an approver record.
  const path = 'ivk/changes/demo/change.yaml';
  expect(checkWrite(root, path, yaml + record('b'.repeat(64)), opts)).toMatch(/Rule 1.*approver/s);
  const held = project({ ...files, [path]: yaml + record('b'.repeat(64)) }, config);
  expect(checkWrite(held, path, yaml + record('c'.repeat(64)), { root: held })).toMatch(/Rule 1.*approver/s);
  expect(checkWrite(held, path, yaml, { root: held })).toMatch(/Rule 1.*approver/s);
  // An edit that leaves the record as it is, and changes nothing a person approved, passes in a change without a yes on record.
  const refusedRecord = record('b'.repeat(64)).replace('answer: approved', 'answer: refused').replace('reason: null', 'reason: "No."');
  const refusedOne = project({ ...files, [path]: yaml + refusedRecord }, config);
  expect(checkWrite(refusedOne, 'ivk/changes/demo/specs/cap/spec.md', 'x', { root: refusedOne })).toBeNull();
  expect(checkWrite(refusedOne, 'ivk/changes/demo/intents/cap/intent.md', 'x', { root: refusedOne })).toBeNull();

  // An approver's yes protects the approved files, as a person's approval does.
  expect(checkWrite(held, 'ivk/changes/demo/intents/cap/intent.md', 'x', { root: held })).toMatch(/Rule 2/);
  expect(checkWrite(held, 'ivk/changes/demo/specs/cap/spec.md', 'x', { root: held })).toBeNull();

  // The names of the approvers change only by the owner.
  const config2 = config.replace('the-approver[bot]', 'another-approver[bot]');
  expect(checkWrite(root, 'ivk/config.yaml', config2, opts)).toMatch(/approvers/);
  expect(checkWrite(root, 'ivk/config.yaml', config.replace(/approvers:\n {2}- "the-approver\[bot\]"\n/, ''), opts)).toMatch(/approvers/);
  expect(checkWrite(root, 'ivk/config.yaml', `${config}project: demo\n`, opts)).toBeNull();
});
