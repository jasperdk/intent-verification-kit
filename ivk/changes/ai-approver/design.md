# Design: ai-approver

A project may hand the intent approval, and the answer to an asked acceptance, to an approver:
a GitHub App account that answers by pull request review. The repository's review-approval
workflow records the answer on the default branch after the merge, under `approver:` in the
change's `change.yaml`. Everything is off unless the default branch's `ivk/config.yaml` names
`owners`, names `approvers`, and sets `intent: approver` or `accept_by: approver` at a class.

## What a worker cannot write, and how it arrives

Two files of this change are the owner's alone. The guard fails a pull request that changes
them, the tool-call hook refuses the edit, and a worker never edits a workflow.

- `scripts/review-approval.mjs` (the recording script). The change to it is a patch outside
  the tree, which the owner applies as a commit on the build branch. The tests that need it
  fail without the patch and pass with it. *Orchestrator's call*, recorded on #675.
- `.github/workflows/archive.yml`. The `prepare` jobs gain `pull-requests: read` and the step
  `id: prepare` gains `GH_TOKEN`. The owner makes the edit (the owner's answer on #675,
  30 December 2026). **The archive job's check of approver records against GitHub waits for
  that commit**: until then the job has no token, finds nothing out, and refuses to archive a
  change that rests on an approver record. The check itself is in the tool and is tested with
  a fake GitHub.

`.github/workflows/review-approval.yml` is not changed: its `judge` job already has
`contents: read` and `pull-requests: read`, which covers every new question.

## The settings

- `approvers`: a top-level list in `ivk/config.yaml`, read as `owners` is (`src/approvers.ts`
  beside `src/owners.ts`). An entry is a GitHub login, with or without the `[bot]` ending
  GitHub gives an app's account; logins compare without it and without regard to case. A login
  under both `owners` and `approvers` is the `validate` error `approver-is-owner`, and the
  recording step treats it as no approver.
- `risk.<class>.intent` gains the value `approver` (`person` > `approver` > `policy`).
- `risk.<class>.accept_by`: `person` (default) or `approver`. It says who answers an
  acceptance the class asks; it asks none itself.
- `validate` reports `approver-without-names`, an error on the setting's line, when a class
  hands a step to the approver and the config does not name both `owners` and `approvers`. The
  gate then waits for a person.
- `weakerPolicy` reports `intent person -> approver`, `intent approver -> policy`,
  `accept_by person -> approver`, and a move between `approver` and a class that requires a
  request (`intent: policy` with `request: required`), in either direction. Guard rule H
  already turns each into a finding only the owner's label waives.
- `stricter` (the guard's two sources) takes the stricter intent rule by rank and
  `accept_by: person` where either side has it.

There is no catch-all: every key is per class, so `high` is handed over only by `risk.high`.

## The record

`approver:` in `change.yaml` is a list with at most one entry per step. An entry holds exactly
these keys (`schemas/change.schema.json`, `approverRecordsProblem` in `src/change/approver.ts`):

| Key | Value |
|---|---|
| `step` | `intent` or `accept` |
| `answer` | `approved` or `refused` |
| `login` | the approver's login as GitHub gives it |
| `account_id` | GitHub's numeric id of that account |
| `digest` | what the answer is bound to: the approval digest for `intent`, the acceptance digest for `accept` |
| `review` | a map: `id`, `url`, `commit` (the reviewed commit) |
| `at` | when the review was submitted |
| `reason` | `null` for a yes; the review's text for a refusal |

`validate` reports `approver-record-invalid` for any other shape, for two entries of one step,
and for a step that has both a `policy:` and an `approver:` entry. No hash reads the key, as
none reads `approvals:` or `policy:`.

The acceptance digest (`acceptanceDigest` in `src/change/approver.ts`) is the SHA-256 of what a
person's acceptance is bound to (`acceptanceBinding`) together with the latest passing verify
run's `intent` and `spec` hashes. So an approver's acceptance ends when the result or its
verify run changes.

The archive's ledger line carries the records under `approver`, beside `policy`.

## The gates

`src/change/approver.ts` holds `approverIntent(change, risk)` and
`approverAcceptance(change, risk)`; `src/change/gates.ts` calls them where it calls the
policy's.

- A person's current approval opens the intent gate first, as today. A person's
  `revise-intent` keeps it closed, as today.
- Else, where the rule at the governing class is `approver`: the gate is open only when
  1. the policy source names owners and approvers (else: a person's step);
  2. nothing keeps the step a person's (`personNeeded`: a risk statement, a risk below
     `default_risk`, a checkout whose config weakens the default branch's);
  3. the change holds an `intent` record with `answer: approved` whose `digest` is the
     change's approval digest now;
  4. the same record is in the change's `change.yaml` on the policy source (the default
     branch read from git, or the guard's base folder). A record only the checkout holds
     opens nothing: the reason says the approver's answer is not on the default branch;
  5. the record's login is under `approvers` on the policy source.
- A record with `answer: refused` closes the gate with
  `refused by approver <login>: <reason>`, and the hint is the owner's `ivk approve <id>`. A
  person's approval opens it as before: the person gate is looked at first.
- The accept gate, where an acceptance is asked and `accept_by` at the effective risk is
  `approver`: a person's accepting decision opens it first; else the `accept` record, by the
  same five conditions with the acceptance digest.
- `ivk loop` exits `0` after a recorded refusal, with the reason and the owner's command, as it
  does for a block. `status` shows the refusal and counts `Approver:` lines.

`Gate2` gains `approver?: ApproverRecord`, as it has `policy?`.

## Who the approver is

The recording step asks GitHub and takes nothing from a commit's text:

- the reviewer's account id and kind, from the review itself;
- the account GitHub gives for each login under `approvers` (`GET /users/<login>`): the ids
  must be the same, and the kind must be `Bot` (an app's account);
- what that account did in the repository: pull requests it opened, pushes (the repository's
  activity) and commits it authored. Any one of them means nothing is recorded, and the run
  names it. A list GitHub cuts short, or a failed request, is not knowing;
- the account the workflow acts as (`github-actions[bot]`, and the pusher of the run): never
  an approver.

A commit that names the approver as author falsely is counted like a true one: it can only
stop a record.

## The review

- A yes is an `APPROVED` review whose first non-empty line is `Approve intent: <change-id>`
  (read by `namedChange`, as an owner's) or `Accept change: <change-id>`.
- A refusal is a `CHANGES_REQUESTED` review by a named approver. Its first line may be
  `Refuse intent: <change-id>` or `Refuse acceptance: <change-id>`; the text is the reason.
  Without such a line it refuses the intent of every change whose `intents/` the pull request
  adds or changes, at a class handed to the approver. *My call:* a refusal that names nothing
  is read widely, since a step that goes to a person is the safe side.
- Of each approver the latest review at or before the merge that approves or asks for changes
  counts; dismissed, comment and edited reviews do not, by the rules `countReviews` has for an
  owner. An owner's counted review that asks for changes stops an approver's yes too.
- An intent yes is recorded only when the pull request adds or changes the change's
  `intents/`, `ivk approve` would approve the change at the merge, and its state at the
  reviewed commit equals its state at the merge. An intent already on the default branch stays
  a person's.
- An acceptance yes is recorded only on the pull request that holds the change's passing
  verify run (`verify.yaml` changed by the merge), when the acceptance digest at the reviewed
  commit equals the one at the merge and the accept gate needs an answer.
- No yes is recorded for a change with a risk statement, a risk below `default_risk`, a
  person's `revise-intent` answer, or a merge that changes a `force_high` zone path while the
  change's own risk is not `high` (the raise is the zone's, so the step is a person's).
- No yes is recorded for a step while GitHub shows a refusal of it: a `CHANGES_REQUESTED`
  review, also a dismissed one, by a named approver or an owner, on any pull request that adds
  or changes the change's folder, open, closed or merged.

## The recording step

`src/review-approval/approver.ts` holds the questions and the judging; `job.ts` exports it.
The script hands the tool its `api` function, which carries the judge job's read-only token,
and the tool asks GitHub itself. So the patch to the script stays small, and everything it
would otherwise hold is tested in the tool with a fake GitHub.

- `planApprover({ api, repo, branch, merge, before, changed, checkout })` returns
  `{ records, reasons, unrecorded }`. It asks for the pull requests of the repository with
  their authors, files, commit authors and reviews (GraphQL, paged), the account of each named
  approver (`GET /users/<login>`), its pushes (`GET /repos/<repo>/activity?actor=`) and the
  commits GitHub gives it as author of (`GET /repos/<repo>/commits?author=`). A request that
  fails, a page GitHub cannot continue, and a list of files, commits or reviews that has more
  than one page are not knowing: nothing is recorded, and the reason says what could not be
  found out.
- `applyPlan` also writes `plan.approver.records` (absent in a plan of the script before the
  patch): each change is loaded again, the digest is worked out again, and the entry replaces
  the step's entry under `approver:`.
- A refusal on a pull request closed without a merge is recorded at the next run on the
  default branch, not at the close, and only for a change the default branch holds.
  *Orchestrator's call*; the workflow gets no new trigger. A later yes is blocked from the
  refusal on, since that is read from GitHub. A dismissed review of an approver or an owner
  blocks too: GitHub no longer says what a dismissed review answered.
- The script's patch: the pre-check also passes when the config holds `approver`; after
  `judgeMerge` it calls `planApprover` and keeps the result as `plan.approver`; `records`
  counts those records too; the commit subject names them. One workflow and one script
  record every review.

`judgeMerge` is unchanged, so the script on the default branch keeps working before the patch.

## The guard

`src/guard/approver.ts`, called from `guard.ts`:

- **V1.** `approvers` differs between base and head: an owner-step finding, as rule R.
- **V2.** A pull request adds, changes or removes an `approver:` entry: a finding the label
  does not cover. Only the recording workflow writes it, on the default branch.
- **V3.** A pull request drops an open change that holds an `approver:` entry: an owner-step
  finding, as rule L.
- **V4.** A pull request queues or archives a change whose intent or accept gate rests on an
  approver record: the record must be on the base, its login under the base's `approvers`,
  and GitHub must show the review (`askReview`, with `gh` as `askRequest`): the same id, the
  same account id, a state that fits the answer, and the commit the record names, at which
  the digest is worked out again. Anything else, and not knowing, is a finding. The archive
  preflight runs the same function, so the archive job refuses the same.
- **V5.** While the base hands any step to the approver, a pull request that changes
  owner-only material (the hook files, `ivk/config.yaml`), a `force_high` zone path, a file
  that records or judges approvals (`REVIEW_APPROVAL_FILES`, `REVIEW_CHECK_FILES`,
  `package.json` and the lockfile) or an agent instruction file (`AGENTS.md`, `CLAUDE.md`,
  the installed skill and rules files of the harnesses) needs a change the pull request works
  on whose intent gate a person's approval opened. A pull request that works on an
  approver-opened change gets no cover from another change. A covered path is a notice that
  names the covering change.

## The hook and the rules text

- `src/hooks/rules.ts`: a hand edit that adds, changes or removes `approver:` in a
  `change.yaml` is refused as an edit of `approvals:` is; an edit of `approvers` in
  `ivk/config.yaml` is refused as one that takes a harness out of `harnesses`. A change with an
  `approved` approver record has its approved files protected, as one with an approval. The
  refusal of `ivk approve` and `ivk accept` says, where the step is the approver's, that the
  agent waits or blocks; it names no command to run in the approver's place.
- The agent rules `ivk init` writes name the approver's review, recorded by the repository's
  workflow, as the one exception, and say that a builder never gives that review.

## Counting

`ivk ledger` counts archives with an approver record under their own heading, as it does the
policy's, and marks the row `by approver <login>`. `ledger` and `status` list the open
changes with a refusal, each with its reason.

## Out of scope

- How the approver agent is run, prompted or hosted. This change records its review.
- An approver for `verdict` or `override`: they stay a person's.
- Naming an approver in this repository (#31).

## Deviations from the spec as first written

- A refusal on a pull request closed without a merge is recorded at the next run, not at the
  close (*orchestrator's call*). The criterion is reworded.
- The scenario "A pull request that turns it on" named a base `intent: request`, which is no
  value: it is `intent: policy` with `request: required`.
- The scenario "Three archives and a refusal" named `ledger --evidence`, an option the tool
  does not have: it is `ledger --json`.
- The scenario "A refused intent" had the pull request add the change. A pull request closed
  without a merge leaves no change on the default branch to record on, so the scenario has the
  change on the default branch and the pull request reword its intent.
- The scenario "An edit after the review" had `status` say that the review was given on other
  text. Nothing is recorded there, so the run says it.

## Decisions made while building

- **The label waives rule V5** (*my call*). The criterion says a protected path fails "unless a
  change the pull request builds, whose intent gate a person's approval opened, covers it", and
  the scenario "A pull request that turns it on" has an owner's pull request widen the setting
  and pass with the label while a step is already handed over. Both hold only when V5 is an
  owner-step finding, as the zone rule F is: a named owner's label turns it into a notice. The
  approver adds no label, so its yes still covers no protected path.
- **The commits of the reviewed pull request are asked by REST** (`GET
  /repos/<repo>/pulls/<n>/commits`), not read from the GraphQL answer: GraphQL names a user as a
  commit's author, and an app's account is none.
- **`validate` keeps the words of the unknown-rule message** ("is not person or policy") and
  adds "or approver (a named approver's review)": a canonical check of configurable-gates reads
  the first words.
- **`ivk loop` gives the refusal in its text only**; its JSON is unchanged.
- **The hook's refusal of `ivk approve` and `ivk accept` names every step of the change the
  policy hands to the approver**, also where the command's own step is a person's.
- **The guard workflow needs no edit.** A setting that hands a step to the approver needs
  `owners`, and with `owners` the installed workflow already reads pull requests and hands the
  guard its token.
- **The guard works the digest out again in the pull request's checkout** (`--head`), then in
  its own: the reviewed commit is the pull request's.
- **A project's review check is protected as a zone it names.** The tool does not know a
  project's own review check, and a canonical check of review-check keeps `src/` from naming
  this repository's. Rule V5 covers every `force_high` zone, and this repository names
  `.github/workflows/**` and `scripts/review-check.mjs` there; the scenario "A protected path"
  has the fixture name the review check as a zone. The guard section above lists
  `REVIEW_CHECK_FILES`, which is not built.
- **The archive's preflight leaves a project file the gates cannot read to the archive itself**,
  and the accept gate works the acceptance digest out only where `accept_by` is `approver`: a
  broken `verify.yaml` or `capability.yaml` is reported as before.
