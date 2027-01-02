# `ivk status [change] [--json]`

Run `ivk status` for an overview of open changes. Add a change ID for
details. Read the `Next` line first. It tells you who acts next and which command
to run. You can check status as often as you like without recording a workflow step.

```
$ ivk status shift-handover
shift-handover (risk high, flow 2)
  intent: open (approved by A. Reviewer at 2026-12-01T09:00:00.000Z)
  accept: closed (no acceptance)
  archive: closed (no acceptance)
Run 2: passed at 2026-12-01T11:00:00.000Z (2 check(s): 2 passed, 0 failed, 1 unchecked)
Accept: asked: 1 row(s) not shown by any check
Classes: 1 new, 0 baseline, 0 regression
In flight: no other open change shares a capability or a zone
Loop: round 2 of 3
Tasks done: 2
Next (owner): ivk accept shift-handover
```

A gate the [risk policy](../workflow.md#person-steps-and-a-lights-off-project) opened says
`open (by policy risk.standard.intent: policy at <commit>)`. The overview without a change ID
then ends with the open changes a policy opened a gate of, so that they can be read later:

```
Opened by policy, not by a person:
  shift-notes  intent (risk.standard.intent: policy)
```

Where the policy required a request ([only work an owner asked for](../workflow.md#only-work-an-owner-asked-for)),
both name it: `open (by policy risk.standard.intent: policy, request #12, which the guard checks)`
and `shift-notes  intent (risk.standard.intent: policy, request #12)`.

A gate [an approver's recorded review](../ci.md#an-approvers-reviews) opened says
`open (approved by approver <login> by review <link> at <time>)`, and one it refused
`closed (refused by approver <login>: <reason>)` with the owner's command as the next step. The overview lists both:

```
Opened by an approver, not by a person:
  shift-notes  intent (your-approver[bot], https://github.com/…/pull/7#pullrequestreview-501)

Refused by an approver:
  shift-tags  intent: refused by approver your-approver[bot]: The outcome cannot be checked.
```

A change blocked with `ivk block` whose gate the policy opened says
`Loop: round 2 of 3; blocked, waiting for a person`: a block stands under any policy.

An `intent` gate opened by an owner's approving review ([approve by review](../ci.md#the-review-approval-job)) says
`open (approved by <login> by review <link> at <time>)`.

An `intent` gate kept open by [carried edits](../workflow.md#carried-edits) says
`open (approved by <name> at <time>; kept: carried edits from <ids>)`, and one line per
edit follows it:

```
  intent: open (approved by A. Reviewer at 2026-12-01T09:00:00.000Z; kept: carried edits from shift-notes)
    carried from shift-notes: handover: Outcome "The next shift knows what is left": "every" → "each"
```

The `Classes:` line counts the [classes](../intents-and-specs.md#scenario-classes) of the items of the
merged specs; a change without a spec yet has none, and no line. For a change with
`red: required`, or one with a red run on record, a `Red:` line follows:
`Red: <n> of <m> new item(s) seen red`, with `; stale: <capability> > <item>, …` when a
red is stale (see [Red before green](../intents-and-specs.md#red-before-green)).

When the effective risk's acceptance rule in the [risk policy](../workflow.md#the-risk-policy) is not `never` (by default: at
`high` only), the `Accept:` line says whether a person will be asked to accept:
`asked only if the spec leaves a row unchecked` before there is a spec,
`asked: <n> row(s) not shown by any check`, `asked: the last acceptance answered
fix`, `asked: the risk policy asks at risk "<class>"` (the rule `always`, when no row
is unchecked and the last acceptance did not answer `fix`, or before there is a spec),
or `not asked: every row is checked`. At `never` there is no such line.

When an acceptance may be asked at the effective risk, and the latest acceptance answered `accept` or
`accept-with-gaps`, the next line says whether the files now are those it was made on,
before `archive` runs: one of the lines in
[Files changed after an acceptance](archive.md#files-changed-after-an-acceptance), followed by
`: <path>, ...` naming up to five changed files and `, and <k> more (status --json
names them)` for the rest.

The output is the three gates, the last verify run, the accept line, the [changes in flight](#changes-in-flight), the loop, the number of `- ` lines in
`progress.md`, then `Next (<who>): <command>`, sometimes with `Then (<who>): …` and a
`Note:` line. For a change that changes nothing (no intent, spec, named capability or risk
statement) the next step is the implementer's: write its intent, then `ivk validate`; it
is never an approval. A change queued with [`archive --queue`](archive.md#queueing-the-archive---queue)
shows `Queued: ivk/changes/<change>/queued.yaml; …`, and its next step is the archive job's
(`nothing: the archive job archives <change> after the merge that queued it`, on which
[`loop`](loop.md) answers `stop (queued)`) unless a gate asks someone first. When the [archive job](../ci.md#the-archive-job) recorded a
refusal for the commit that queued it now, status shows `Refused after the merge (queued by
<commit>); the change stays queued:` with the reason, and the implementer's next step is a new
pull request that corrects the change and runs `--queue` again, unless a standing block, a gate
that waits for the owner, or a spent budget or no progress makes it the owner's, as for any
change. A `refused.yaml` that does not read as a refusal exits `2` naming the file. When the refusal says the archive
waits for another open change (`waits_for`), status shows `Waits for <other> (queued by
<commit>); the change stays queued:` with the reason, and the next step is nothing of the
implementer's: the other change's owner corrects it, and the next run archives the change. The
status of that other change shows `Holds back the archive of <change>: <error>; its owner
corrects it here`, and its next step is that correction (`status --json`: `holds_back`). A change
whose delta names an item an archive moved since it was created (the `validate` warning
`delta-item-moved`) has `correct ivk/changes/<change>/intents/ to fit the canonical text an
archive changed` as its next step, then the owner's `ivk approve`, with the moved item in the
note; [`verify`](verify.md) refuses it until then. The `Tasks done:` line is shown only when the change has a
`progress.md`: a change that was never split into tasks says nothing about tasks. The `Loop:` line
says how many rounds [`loop`](loop.md) has recorded since the
owner's latest approval or acceptance, `of` the budget when the change has one
(`Loop: round 2` without), followed by `; blocked` while a block stands,
`; budget spent` when the rounds are used up and `; no progress at rounds 2-4: <check>, …`
while the loop is stopped for no progress. It is `Loop: round 0 of 3` before the
first round. `who` is `owner` or `implementer`; approvals, acceptances and verdicts are
always the owner's. The first line adds `effective <risk>` when a capability the
change touches is stored at a higher risk than the change's. The run line ends with
`; made against other files` when the merged intent or spec has changed since the run,
and reads `Run: none` before the first run. Before the run line, a line such as
`Contexts: invoices in billing, old-report -> billing` names the [context](../contexts.md)
of each capability the change touches that is, or will be, in one; it is left out when
none is. After it, `Rules: rules, rules/billing` names the [rule sets](../rules.md)
with a rule in scope for the change; it is left out when none is. When `ivk/README.md` is in an
older format than this version writes, a line says `README: format <n>, this version writes <m>.
Run ivk init and commit ivk/README.md in this pull request, unless this pull request changes the
README format itself.` (see [the project README](../file-formats.md#the-project-readme)). The next step is the first of these that
applies:

| State | Next step | Whose |
|---|---|---|
| A file of the change has validation errors | `ivk validate` | implementer |
| The latest acceptance answered `revise-intent` and the `intent` gate is closed | `revise the intent`, then `ivk approve <id>`; the note is the acceptance's reason | implementer, then owner |
| The `intent` gate is closed | `ivk approve <id>` | owner |
| A block is recorded and not ended | `read the block, then ivk approve <id> or ivk block <id> --lift`; the note is the block's reason | owner |
| A capability with an intent has no spec, or the change's own spec does not cover an outcome or constraint the change adds or modifies | `write the spec for what the change alters, then ivk verify <id>`; the note lists the uncovered items as `<capability>: <kind> "<name>"`; when the change owes a reproduction it starts with that scenario | implementer |
| The change has `red: required` and corrects an archived one, has no new item with a command to run and does not only remove | `write the scenario that reproduces the fault in the spec, then ivk verify <id> --red`; the note starts `before writing product code` ([why](../intents-and-specs.md#a-correction-reproduces-the-fault-first)) | implementer |
| The latest acceptance answered `fix` and no verify run is newer | `fix the implementation, then ivk verify <id>`; the note is the acceptance's reason | implementer |
| The change has `red: required` and a new item is not seen red (no red, an error, or a stale one) | `ivk verify <id> --red`; the note starts `before writing product code` and names the items | implementer |
| No verify run, or the last one failed or was made against other files | `ivk verify <id>` | implementer |
| The `accept` gate is closed (an acceptance is asked under the effective risk's acceptance rule: by default at `high` when a row is unchecked or the latest acceptance answered `fix`) | `ivk accept <id>` | owner |
| Everything current | `ivk archive <id>` | implementer |

One rule is applied after the table. When the change's round budget is spent and the
step found is the implementer's, with no owner's step after it, and is not the
archive, the next step is `ivk approve <id>`, the owner's: approving again
grants the rounds anew. A change whose latest run passed on the files as they are is
never stopped this way; it goes on to the acceptance or the archive whatever the count.
Under the same rule a loop that made no progress (see
[`loop`](loop.md)) makes the next step `ivk approve <id>`,
the owner's, with a note naming the rounds, the checks that kept failing and
`ivk block <id> --reason "<text>"`; a spent budget comes first.

A block ends with a lift or with any later record of the owner, an approval or an
acceptance. Rounds are counted since the owner's latest record. These two rules
read the change's [`loop.yaml`](../file-formats.md#loopyaml), so `status` and
[`loop`](loop.md) always name the same next step. `status` only
reads the file. A block is recorded with [`ivk block`](block.md).

Without `change` it lists every open change, sorted by ID, as
`<id>  <risk>  <who>: <command>`, or prints `No open changes.` Then, after an empty
line, it names the archived changes waiting for the owner's verdict: no verdict, and
archived at least 7 days ago, oldest first, at most 5, with a count of the rest:

```
Waiting for the owner's verdict, oldest first (the owner's to give, not a step for an agent; nothing waits for it):
  shift-handover, archived 2026-12-01: ivk verdict shift-handover
  and 2 more
  All in one sitting: ivk verdict --all
```

The list is the owner's: it is not a next step, `status <change>` and `--json` do not
show it, and nothing depends on it; `status` exits as without it. When no change waits
there is no list. [`ivk verdict --all`](verdict.md#several-in-one-sitting---all) asks
about each. A change whose
`change.yaml` cannot be read is listed as
`<id>  unreadable  owner: repair ivk/changes/<id>/change.yaml, then ivk approve <id> (<error>)`
instead of stopping the list: `change.yaml` is an approved file, so the repair is the
owner's, never the implementer's; any other broken project file still exits `2`. A change of the
[earlier workflow](../earlier-workflow.md) is listed the same way, as `<id>  earlier workflow  owner: …`,
with how to go on. A change
that is not open but is in the ledger prints `<id>: archived on <date>` and exits `0`.
An unknown change exits `2`. So does a change whose folder `ivk/changes/<id>` is a link, wherever it
leads (`the change folder ivk/changes/<id> is a link`): a change folder is a plain folder, and the
list of open changes leaves a link out ([`validate`](validate.md) reports it).

`--json` prints `{ "change", "risk", "flow", "gates", "run", "removed", "dropped",
"fewer_tests", "decision", "accepted_files", "loop", "classes", "red", "reproduction", "progress", "queue", "in_flight", "next" }`: `gates` is `{ "intent", "accept", "archive" }`, each
`{ "open": true, "by"?, "at"?, "note"? }` or `{ "open": false, "reason" }`; `run` is
the last verify run as recorded in `verify.yaml` plus `"current"`, or `null`, with
`results` `null` for a run recorded before check results existed; `removed`,
`dropped` and `fewer_tests` are as in `verify --json`, computed from the change's
merged spec and its runs;
`decision` is the latest acceptance, `{ "n", "decision", "reason"?, "by", "at", "run"? }`
with `decision` the answer in the current words (an earlier `correct` shows as `fix`), or `null`;
`accepted_files` is `{ "n", "state", "changed", "files" }` as in
[Files changed after an acceptance](archive.md#files-changed-after-an-acceptance) when that line
is shown, or `null`;
`loop` is `{ "round", "max_rounds", "blocked", "budget_spent", "no_progress" }`, with `max_rounds`
`null` for a change without a budget, `blocked` and `budget_spent` `true` or `false`, and
`no_progress` `{ "rounds", "from", "to", "checks" }` while the loop is stopped for no
progress, otherwise `null`;
`classes` lists every item of the merged specs as `{ "capability", "kind", "criterion",
"name", "class", "reason" }`, with `kind` `scenario` or `constraint`, `criterion`
`null` for a constraint check entry and `reason` `null` except for a baseline, and
`red` as the fidelity report's `Red` column says it;
`red` is `{ "bound", "seen", "missing", "red_to_baseline" }`;
`reproduction` is where a correcting change stands with its reproduction, as in
[`verify --json`](verify.md);
`progress` is the list of tasks done, or `null` when the change has no `progress.md`;
`queue` is `null` when the change is not queued, otherwise `{ "queued": true, "refusal" }`,
where `refusal` is `{ "queued_at", "reason" }` from `refused.yaml` while it names the current
queuing commit, otherwise `null`;
`in_flight` is the list of [changes in flight](#changes-in-flight), each `{ "change",
"capabilities", "zones" }`, empty when there are none;
`next` is `{ "command", "who", "then"?, "note"?, "stop"? }`, where `stop` is `blocked`,
`budget` or `no-progress` when one of the loop rules made the step the owner's.
Without `change`: `{ "changes": [{ "change", "risk", "next" }] }`, where `risk` is
`null` for an unreadable `change.yaml` or a change of the earlier workflow, and `next.note` holds the error; for an
archived change: `{ "change", "archived": true, "date" }`.

`Decisions: <n> current where it applies; adds <names>; supersedes <names>; removes <names>
(ivk decisions --change <change>)` names the [decisions](../decisions.md) whose checks
`verify <change>` runs; printed only when a decision is in scope.

`Items: proposes <n>; revises <ids>; supersedes <ids>; removes <ids>` names what the change
does with the outcomes, constraints and criteria it touches, by
[id](../intents-and-specs.md#ids-and-states) (`<capability>#O3`); a part with nothing in it
is left out, and the line is printed only when the change touches an item.

## Changes in flight

Before the `Loop:` line, `status <change>` lists the other open changes of the checkout
that touch a capability the change touches, or that name a path in a
[zone](../workflow.md#zones-the-autonomy-boundary) the change also names a path in, each
with what they share:

```
In flight (other open changes that share a capability or a zone; a list to read, it does not say whether they conflict):
  shift-notes: capability handover
  guard-speedup: zone src/guard/**
  handover-export: capability handover; zone src/guard/**
```

When there are none it says `In flight: no other open change shares a capability or a zone`.
[`ivk new`](new.md) prints the same list after the files it wrote, when it is not empty.

- **A capability is touched** by a change that has a file for it under `intents/` or
  `specs/`, names it under `capabilities:`, or has a risk statement for it.
- **A zone is named** by a change whose intent, spec, design or task list holds, in
  backticks, a path that a `force_high` pattern matches. The file need not exist.
- **A change that cannot be read** (its `change.yaml` does not read, or it is of the
  earlier workflow) is still listed, by the capabilities its `intents/` and `specs/`
  folders name and the paths its files hold.
- **Only the checkout is read.** Open pull requests, other branches and forks are not
  seen: a change that is not merged yet is in flight too, and the list does not show it.

The list is for the drafter to read, not a verdict, and it changes no next step, no exit
code and no gate. Name each change in flight in the pull request that asks for review of the
draft, with how the draft fits beside it. Like the [draft findings](validate.md#draft-findings)
of `validate` it is found by fixed rules, and what such rules find is not a review.
A draft with no finding is not a reviewed draft: no fixed rule tells whether a promise can be kept (as the packing step in #702 could not), whether two changes really conflict, or whether an outcome can be evaded. A check that finds nothing may also mean only that the text was worded around its rules.
