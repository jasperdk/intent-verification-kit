# Design: risk-policy-origin

## Approach

A new optional key per risk class, `risk.<class>.request: required`, and a new optional
field in a flow-2 `change.yaml`, `request: <issue number>`. Where the key is set at the
class the `intent` gate is read at (the governing class), the policy opens that gate only
for a change that names a request no other change names. `ivk gate` cannot ask GitHub, so
it checks only that form; the guard, which runs in CI with the base branch's code, asks
GitHub about the request and binds. A person's approval (`ivk approve`) opens the gate as
before, with or without a request.

Today the only opener of the `intent` gate other than a person is the policy
(`risk.<class>.intent: policy`). The key is read beside it, not as a value of it, so a
later opener (an approver, #688) is limited the same way by reading the same key.

## Modules and files

| File | What changes |
|---|---|
| `src/risk-policy.ts` | `ClassPolicy.request?: 'required'`; `read` takes the field and reports any other value; `weakerPolicy` reports `<class>: request required -> none`; `requiresRequest(policy, risk)` and `setsRequest(policy)`; `policyIssues` reports the key where `owners` names nobody |
| `src/change/request.ts` (new) | `request:` of a change.yaml read without throwing (`requestOf`), the problem of a value that is no issue number, and `requestHolders(root)`: every change, open or archived, by the request it names |
| `src/change/load.ts` | `Change.request` (a number or null) and `Change.requestValue` (as written) |
| `src/change/policy.ts` | `stricter` keeps `request` when any source requires it; `policyIntent` waits for a person when the governing class requires a request and the change names none, names one that is no number, or names one another change names; the record gets `request: <n>`; `policyNote` names it and says the guard checks who marked it; `policyRecordsProblem` takes an optional `request` on an `intent` record |
| `src/ledger.ts` | the archive line's policy record keeps `request` |
| `src/commands/status.ts`, `src/commands/ledger.ts`, `src/ledger.ts` (rows) | name the request (`request #12`) |
| `src/commands/validate.ts` | `request-invalid` for a `request:` that is no issue number; `request-twice` for two changes naming one request |
| `src/commands/instructions.ts` | where a class requires a request, the intent instructions add the line on quoting the request |
| `src/guard/request.ts` (new) | the pure judgement of a request from GitHub's facts (`judgeRequest`), and the findings for the changes a pull request touches |
| `src/guard/github.ts` | `askRequest`: one GraphQL query by `gh api graphql` for the request's facts |
| `src/guard/guard.ts` | `GuardOptions.askRequest`; the one block that judges the requests of the changes the pull request touches; `recordKey` compares `request` too |
| `src/commands/guard.ts` | hands `askRequest` (GitHub by default) to the guard |
| `src/hooks/policy.ts` | spells the new weaker-policy line as `risk.<class>.request: required -> none` |
| `src/hooks/installed.ts` | the guard workflow adds `issues: read` where a class requires a request |
| `schemas/*.json` | `request` in change.yaml, in a policy record, and in config's class map |

## What GitHub is asked, and how the guard judges it

One query per request (`gh api graphql`, with the guard step's read-only token): the
repository's label now named `ivk-request` (`createdAt`, `updatedAt`), and the item with
the number: its kind (`Issue` or `PullRequest`), its repository, title, creation time,
state and state reason, its current labels, its `LabeledEvent`, `UnlabeledEvent` and
`RenamedTitleEvent` timeline items (actor, time, label name) and its `userContentEdits`
(editor, time), and its own `lastEditedAt` and `editor`, counted as an edit where no revision
matches it (a revision deleted from the history). Checked by hand against GitHub on 21 Dec 2026: the fields exist, a pull
request number answers `PullRequest`, and a label has its creation and update times.

The request counts when every one holds; otherwise the finding names the first that does
not, and says `ivk approve <id>` is the way without one:

1. GitHub answered, and no list was cut short (`hasNextPage`): else *the guard could not
   find out what request #n is*.
2. The item is an `Issue` whose repository is the base repository (`GITHUB_REPOSITORY`),
   compared without case: else *#n is no issue of the base repository*. An item GitHub
   answers from another repository after a transfer is caught here.
3. The title starts with `<id>:`, compared character by character, no case folding or
   Unicode normalisation: else *its title does not name the change*.
4. The latest `labeled` or `unlabeled` item whose label is `ivk-request` is `labeled`, its
   actor is a named owner, the label is on the issue now, and the repository's label
   `ivk-request` was created and last updated before that event: else *the owner's
   labelling does not stand*. GitHub's timeline gives a label's current name, not its name
   at the event, and records no rename. A rename to or from the name moves the label's
   `updatedAt`, so a label changed after the labelling fails closed: the owner labels again.
   A colour or description edit fails the same way, which costs one new labelling.
5. No title rename and no text edit by a login outside the owners at or after the
   labelling's second (the edit entry of the issue's creation is left out): else *someone
   outside the owners changed it since*. An owner's edit after the labelling is a notice.
6. Not `CLOSED` with state reason `NOT_PLANNED`: else *it is closed as not planned*.

The owners are those `namesInEffect` gives (the base branch's, and its tip's). Where they
name nobody, or do not read, every request is a finding.

### Which pull requests are asked

For each open change of the head with a file under `ivk/changes/<id>/` added, changed or
removed against the base, the guard reads the change's `intent` gate as it already does
(the base branch's policy); a gate the policy opened with a request is judged. For each
change the pull request archives, the request of its archived `change.yaml` record is
judged. A pull request that touches no such folder asks nothing. The request named twice
is a finding too: another change, open or archived, on the base, the base branch's tip or
the head, that names the same number. The change itself is left out by where it is held (its open
folder, and the archive folder of the pull request's own archive), never by its id: an archived
change under the same id is another change.

Nothing an agent sets makes a request count: the facts come only from `askRequest`, which
reads the event repository from the workflow's environment and GitHub's answer; the label
`owner-step` does not cover a request finding; a missing `gh`, token or repository is a
finding.

## Formats

- `change.yaml`: `request: 12`, a positive integer. A string such as `"12"` or `twelve` is
  `request-invalid`.
- A policy record: `{ step: intent, key: risk.standard.intent, value: policy, commit: <hash|null>, request: 12 }`;
  `request` only on an `intent` record and only where the key required one.
- `gate`: `c1 intent: open (by policy risk.standard.intent: policy, request #12, which the guard checks)`.
- `status` overview: `intent (risk.standard.intent: policy, request #12)`; `ledger`: `by policy, request #12`; `ledger --json` rows: `request: 12`.

## Out of scope

- Comparing the intent with the request's text.
- Setting the key in this repository: off until agents have their own identity (#31).
- Re-judging a request after the merge; the next pull request on the change sees an edit.
