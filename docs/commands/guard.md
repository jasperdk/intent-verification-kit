# `ivk guard <base> [--head <dir>]`

Compares the project as it is (the working tree; with `--head <dir>`, the project in
that folder) with the merge base of `<base>` and its `HEAD`, checked out in a
temporary git worktree that is removed again, and reports every finding. Every gate is
asked with the running CLI's own code, so a project named by `--head` is only read:
the guard workflow runs the base branch's CLI with `--head` naming the pull request's
checkout, and the pull request's own copy of the guard never judges it. Git is the only
program the guard starts on that checkout, and it runs without the machine's system and
user git configuration (`GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL=/dev/null`), so no
filter defined there runs on the pull request's files. A `--head` folder that is not a
project exits `2`. The findings:

- **A.** a gate that was open is closed (only `intent` counts), unless
  the pull request's own archive closed it: see [below](#a-gate-the-archive-closed). A gate
  that only the pull request's `config.yaml` closed, by weakening the base's risk policy,
  zones or `default_risk`, is the owner's finding, as H is: only the owner's label waives it;
- **B.** the approvals or acceptances of an open change changed, or those of a
  change the pull request archives: see [below](#the-records-of-an-archived-change);
- **C.** the ledger, a canonical intent or spec, or the archive changed other than by
  `ivk archive`, or a verdict line was added;
- **D.** an event in the `loop.yaml` of an open change was removed or altered, or the loop
  record in the archive of a change the pull request archives does not start with every
  event the base has for it, unaltered (also when the record is gone);
- **U.** a change's [`refused.yaml`](../file-formats.md#queuedyaml-and-refusedyaml) was
  added, altered or removed. Only the [archive job](../ci.md#the-archive-job) writes that
  refusal record, on the default branch, so the guard fails the pull request with or without
  the label `owner-step`. The name counts in any letter case or Unicode form, also where the
  base holds no record. `ivk archive` moves the record with its change folder: that passes
  when the archive holds it exactly as the base does, and fails when the record was altered,
  dropped or added on the way. A re-queue leaves the record as it is; a change folder dropped
  as a whole is judged by the other rules;
- **E.** an installed hook (the two Claude Code entries or the guard workflow) was
  removed, changed or turned off, including a change of only its command prefix (a
  hook whose command became `true hook claude-code pre-tool-use` checks nothing).
  Adding them, or updating an out-of-date one to what `install` writes with the same
  prefix, passes. A deliberate change of prefix with `hooks install --command` is
  reported too, and fails with or without the label `owner-step`: the owner merges
  that pull request past the check. The [archive job](../ci.md#the-archive-job)'s
  `.github/workflows/archive.yml` and `scripts/archive-job.mjs`, once on the base, may not be
  changed or removed, and the label `owner-step` never covers them: the job runs them with a credential that may push.
  The one route is for the script: With `owner_file_review: true` and `owners` in `ivk/config.yaml` on the base branch, a pull request that changes `scripts/archive-job.mjs` passes the guard when an owner gives an approving review of the pull request at its head commit: the same review a merge needs, with no special text, and no ruleset bypass. It passes only when a worker login (one not in `owners`) opened the pull request and made every push to it, the script is the only file it changes, the base branch did not change the script since the branch started, and the default branch has an active rule that requires a branch to be up to date before it merges. A push after the review, an owner's request for changes, a dismissed later review or an approval edited by another login keeps the finding, and so does anything GitHub does not tell. The guard names the review, its commit and the file in a notice. The proof is the owner's review on GitHub, never a commit's author, a label or a file, and the pull request still needs its review verdict. `.github/workflows/archive.yml` is never on the route, and a pull request an owner opened or pushed to never takes it: for those the owner still commits the change by hand and merges past the failing guard with a ruleset bypass. The route rests on the workers having a GitHub identity of their own and never holding an owner's token: it proves nothing where an agent acts through an owner's account. It is off by default, and turning it on or off is an owner step. With it on, `ivk hooks install` adds the job `rejudge` to the guard workflow: when a review is given, edited or dismissed (through the review relay `Review event`), it re-runs the pull request's guard run for the reviewed commit, with no right but to re-run workflows.
  The same holds for the
  [review-approval job](../ci.md#the-review-approval-job)'s `.github/workflows/review-approval.yml` and
  `scripts/review-approval.mjs` (`… the review-approval job was changed. …`).
  For a harness the base branch lists under `machine_hooks`
  ([Hooks from the machine](../hooks.md#hooks-from-the-machine)), its hook files in the project
  are not reported as removed or changed; a project settings file that turns hooks off is;
- **E3.** a harness was added to `machine_hooks` in `config.yaml`: only the owner's label
  `owner-step` turns this into a notice. Taking one off passes;
- **F.** a file in a [zone](../workflow.md#zones-the-autonomy-boundary) was added, changed or
  removed without a covering change at `high` risk;
- **G.** a zone under `force_high` was removed or narrowed;
- **G2.** a zone was emptied: it matched at least one file on the base and matches none on the head,
  because the pull request removed or moved every file it matched
  (`ivk/config.yaml: the zone "docs/x.md" matched files on the base and matches none on the head: …`).
  A covering change at `high` risk does not waive it; only the owner's label `owner-step` does. The
  owner resolves it by correcting the zone in `force_high` so that it protects the files where they
  are now, or by adding the label when the zone is meant to stay as it is. It is decided by paths
  only, so it has limits: a zone only partly emptied (one file of it left, or one new file added after
  every file it had was removed or moved) is no finding, nor is a
  zone whose files stay while their content moves elsewhere (also when something else is left
  in their place at the zone's path), and a zone that matched no file on the base is none either ([a zone may name a path that does not exist yet](../workflow.md#zones-the-autonomy-boundary));
- **P.** with the [coverage rule](../workflow.md#coverage-no-work-without-an-intent) on
  (`require_intent: true` on the base, its tip or the head), a file outside `ivk/` and the
  exempt paths was added, changed or removed without a covering change: one with an open
  intent gate, at any risk, that the pull request works on or archives
  (`src/hello.js: outside ivk/ and not exempt, and no change with an open intent gate covers this pull request …`);
- **Q.** the coverage rule was made weaker: `require_intent` no longer `true`, or an
  exempt pattern under `intent_exempt` added or widened, also while the rule is off
  (`ivk/config.yaml: the coverage rule is weaker: …`);
- **R.** the owners' names (`owners` in `config.yaml`) were added, changed or removed, or
  a changed value does not read; the same logins in another order or case are no change
  (`ivk/config.yaml: the names of the owners changed (owners: none -> owner). …`). See
  [Owners](#owners-who-may-make-an-owner-step);
- **R2.** `approve_by_review` in `config.yaml`, which lets an owner's review record an intent
  approval ([the review-approval job](../ci.md#the-review-approval-job)), was changed; a missing
  key counts as `false` (`ivk/config.yaml: approve_by_review changed (false -> true). …`);
- **H.** the [risk policy](../workflow.md#the-risk-policy) was made weaker: a class no
  longer requires a section it required, asks for an acceptance less often, or has
  `intent: policy` where it had `person`, or no longer has `request: required`
  (`standard: request required -> none`), including by removing `risk:`. The policies in effect are compared, not the text; the finding
  names each class and field
  (`ivk/config.yaml: the risk policy is weaker: high: no longer requires "Security"; standard: acceptance always -> never. …`);
- **I.** a command under an owner event (`on.approved`, `on.accepted` in `config.yaml`)
  was added or changed, or a file such a command names on the base or the head was
  added, changed or removed (see [Event commands](../file-formats.md#event-commands));
  a changed `config.yaml` whose `on:` map cannot be read is reported too. Removing or
  reordering commands passes. The guard does not follow what a named file imports or
  calls;
- **J.** `publish.via` or `publish.command` in `config.yaml`, the route owner steps
  publish by, was added, changed or removed, or a file the command of the base or the
  head names was added, changed or removed (see
  [Publishing owner steps](../file-formats.md#publishing-owner-steps)). The finding
  names each setting with both values
  (`ivk/config.yaml: how owner steps are published changed: publish.via "command" -> "none". …`);
  a changed `config.yaml` that cannot be read is reported when the base sets a route;
- **S.** an open change's `policy:` records, in its `change.yaml`, a gate the base branch's
  risk policy does not open: the guard asks the change's gates with the base's policy (and the
  tip's, the stricter winning) and compares step, key and value; a `policy:` that is not a
  list of records with exactly `step`, `key`, `value` and `commit` (a full commit hash or
  `null`) is a finding too, and so is a commit that is not on the base branch. The records of
  a change the pull request archives are judged the same way, against the `policy` fact of
  the ledger line it adds. Only `ivk verify` writes
  `policy:`; the label does not waive this. Rules A, F and K, and the coverage rule, read a
  covering change's gate with the base's policy too, so a pull request's own `config.yaml`
  opens none of its gates (see [Person steps](../workflow.md#person-steps-and-a-lights-off-project));
- **K.** a change was archived that the owner's decisions do not cover, that `ivk archive` would
  refuse on the base branch, or a canonical file is not what the archive gives: see
  [below](#what-is-archived-is-what-was-approved);
- **L.** an open change that holds the owner's approval or acceptance on the base, current
  or gone stale, is dropped: the pull request neither keeps it open nor archives it (deleting
  its folder or its `change.yaml`, or moving it to another name). Dropping such a change is the
  owner's decision, so the label covers it: the owner adds it;
- **M.** a path the pull request adds is a double of a protected one: it differs from a path
  under `ivk/`, a zone path or a hook file, or from a folder on the way to one, only in upper
  and lower case or in Unicode form, or lies in a zone only once folded. Only a folder or file
  name that is new on the pull request makes a double, so a project that already holds one
  is not stuck. A path that lies under `ivk/intents/` or `ivk/contexts/` only once folded is
  a double of that folder even when the base has neither. The finding names both paths, and
  the label does not cover it;
- **N.** a fact of a new archive line in the ledger differs from what is worked out again
  from the archive and the base, its ledger included, with the code `ivk archive` uses. Every
  fact is compared in both directions: one the line holds that the archive does not give, and
  one the archive gives that the line lacks. That is every key of an archive line this version
  knows, decisions, moves, contexts, carried edits and policy records included, and the content
  hashes by capability and file. The
  finding names each fact with the value in the line and the value worked out, and the label
  does not cover it. When the facts cannot be worked out, because `ivk archive` would refuse
  the change, the finding says the line cannot be worked out and why, and no fact of it is
  compared. Left alone are whether files changed after an acceptance and which (they are
  read on the agent's machine), the link to the line before (`ledger --check` follows the
  chain) and keys this version does not know.
- **O.** `ivk/README.md`, the [project README](../file-formats.md#the-project-readme), was
  changed to anything other than what this `ivk`, the base branch's, writes from the pull
  request's canonical files. A README left as it is on the base passes, stale or not. No owner
  step writes it, so the label does not cover it, and no finding the label covers, such as one
  for a path in a `force_high` zone, turns it off. A change to the README's format leaves the
  README alone (`archive` does), and the next pull request rewrites it with `ivk init`.
- **T.** where the base branch's policy requires a request at a class
  (`risk.<class>.request: required`), the request of a change the pull request adds, changes,
  queues or archives does not count, or another change names it too
  (`ivk/changes/c1/change.yaml: request #12 does not count for "c1": its title does not name the change: …`).
  See [Requests](#requests-what-an-owner-asked-for). The label does not cover it;
  the last five rules, **V1** to **V5**, are [an approver's](#an-approvers-answers);

A file of **C**, **F**, **I** or **J** that is a link is compared by the content it leads to inside
the project: the file, or every file under a folder. A link that leads out of the project,
to nothing, or into `node_modules` or `.git` is compared by where it points, when the base
already had it.

Besides these, the label covers none of the following, and each is reported before
anything else is judged:

- a link that leads out of the project, new on the pull request, at the project folder,
  anything in it, a hook file, a zone path or a file an owner's step runs, or at any folder
  above one of them. A link is judged by its text, as a path inside the project, chained
  links too: nothing is followed on the disk, where in CI a target that leaves the project
  could land in the folder the pull request is checked out into;
- the guard workflow, or a folder above it, as a link of any kind;
- a link of any kind, new on the pull request, at the project folder or anything in it, also one
  that stays inside the project and leads to the same contents
  (`ivk/changes/c1: is a link (to ../../elsewhere/c1), and nothing in the project folder is a link: …`):
  put the folder or file itself there. This one does not end the judging: the guard reads through
  the link, so what the other rules find behind it is reported beside it. A link the base already
  holds is not reported; [`ivk validate`](validate.md) reports a change folder that is a link
  (`change-folder-link`). Outside the project folder, a link that stays within the project stays
  allowed;
- a submodule in the project folder, or the project folder as a submodule;
- a project folder or guard workflow under more than one name (`ivk/` and the folder under
  the product's earlier name of [an old project](../old-project.md), in any capitals), and two
  paths of the head that would be judged as one.

In a zone, a submodule and a committed file in a package folder (`node_modules`) count as
changed files, so finding **F** names them; an installed package that is not committed does
not.

**Today's rules.** The guard also checks out the tip of the base branch when it is not the
commit the branch started from. The tip's zones, owner-event commands, publish route and
hooks count beside those of the start. A change approved on the tip since the branch started
keeps its approved files: a pull request that changes them, and does not make them the tip's,
fails with or without the label. The risk policy and the defaults below are compared
with the stricter of the two, but only where the pull request changed them: a branch that is
only behind gets no finding. Whether an archive needed an acceptance (finding **K**) follows
the stricter of the two policies.

**Weaker defaults.** Lowering `default_risk` (absent counts as `standard`), or ending the
replay requirement (`verify.replay_required` true with `verify.test_paths`), is a finding the
label covers: `ivk/config.yaml: a default is weaker: default_risk high -> standard. …`. So is
raising `default_risk` to a class whose [risk policy](../workflow.md#the-risk-policy) is looser
for the intent approval or the acceptance than the old class's (`default_risk standard -> high
hands the intent approval to the risk policy, …`): the policy need not rise with the class.

## The records of an archived change

When the pull request archives a change, its `approvals:`, its `reviews:` and the files
under `reviews/` in the archive folder are compared with those of the open change on the
base. `ivk archive` changes none of them, so archiving a change whose decisions are
all on the base reports nothing and needs no label, also after `archive --undo` and a new
archive. A decision that came in on the way is a finding:

```text
error: ivk/changes/archive/2026-12-10-shift-handover/change.yaml: approvals changed. Only the repository owner records an approval, an acceptance or a review. …
```

The label `owner-step` covers a decision that was added. One that was altered or removed
fails with or without it. A change the base does not have open, because it was opened or
renamed in the same pull request, cannot be archived there: that is finding **C**, which
the label does not cover.

A change folder is a plain folder: an entry under `ivk/changes/` that is a link is no open change,
for the guard as for every command, so it covers no work in a zone (**F**) and none under the
coverage rule (**P**, **Q**). A pull request that makes one is a finding (above). The files behind
such a link are still judged by their paths under `ivk/changes/<id>/`: an edit of an approved file,
of `loop.yaml` or of `refused.yaml` behind it is the finding it is in a plain folder, and so is a
[request](#requests-what-an-owner-asked-for) its `change.yaml` names that does not count (**T**).

## What is archived is what was approved

Records that equal those on the base do not show that an archive was allowed: an approval
can be forged for it and taken out again. So for every change the pull request archives,
the guard makes the decision of `ivk archive` again, with the running CLI's code and
without running any check:

1. It starts from the base branch's canonical files, `config.yaml` and ledger (what a change
   corrects is looked up there), and takes the archived changes in the order of their ledger
   lines. After each, the pull request's line for it is added to that ledger, so a change that
   corrects one archived earlier in the same pull request is judged as `ivk archive` judged it.
   A ledger the base branch does not have counts as empty; one that cannot be read makes the
   change a finding that cannot be judged, naming the line.
2. The `intent` gate has to be open for the files and facts in the archive folder, and so
   does the `accept` gate. Whether an acceptance is asked follows from the risk policy, the
   default risk and the stored risk of the capabilities **on the base branch**, so a pull
   request cannot lower them to avoid the question. A change of the
   [earlier workflow](../earlier-workflow.md) has no gate any more: an archive of one is always
   a finding.
3. Every other refusal `ivk archive` would make on the base branch is a finding too, naming
   it: what the change corrects, its decision records, its items and the other rules `archive`
   applies before it publishes. Left out are the refusals only the agent's machine can judge:
   running the checks, the state of its working tree and archive folder, and the date.
4. The canonical `intent.md`, `spec.md` and `capability.yaml` of its capabilities have to be
   exactly what the archives give, as plain files. For `capability.yaml` that is the risk an
   approved [risk statement](../workflow.md#lowering-a-stored-risk) states, where there is one. Every other file under
   `ivk/intents/` has to be as it is on the base.

```text
error: ivk/changes/archive/2026-12-11-shift-handover: archived, but the owner's approval does not cover it (stale). Only what the owner decided on is archived. …
error: ivk/changes/archive/2026-12-11-shift-handover: archived, but ivk archive refuses it on the base branch: corrects: "intake" is not an archived change. …
error: ivk/intents/handover/intent.md: differs from what the archive of shift-handover gives on the base branch's text. …
```

An archived change that cannot be read or judged is a finding too, with the reason. The
label `owner-step` covers none of these. The way through is the owner's decision itself: an
approval or acceptance added in the pull request opens the gate, and that added record is
what the label covers (finding **B**). Archiving work the owner approved, unchanged, reports
nothing.

### A queued archive

A pull request that adds or changes a change's `queued.yaml`
([`archive --queue`](archive.md#queueing-the-archive---queue)) is judged as if it archived
the change, on a copy of the base branch of its own: the `intent` gate has to be open, and the
`accept` gate too, unless only the owner's acceptance is missing and the owner could record it
now (the archive job waits for it). The copy holds the base branch's ledger, and every other
refusal of `archive --queue` is a finding as in step 3 above, a check that is no test selection
included; an acceptance the archive job waits for is no finding. What `archive` would write is
written on that copy; a change that cannot be judged is a finding with the reason. The pull request itself holds no
canonical file, ledger line or archive for the change: those stay findings as before.

```text
error: ivk/changes/shift-handover: queued for the archive, but the owner's approval does not cover it (stale). …
```

## Contexts

The guard judges `ivk/contexts/` as it judges `ivk/intents/`: a context file or a
capability file there that no archive of the pull request writes is a finding (rule C),
the bench copies the contexts and applies what each archive writes, moves included, and
compares every path it wrote or removed (rule K), and the ledger line's `contexts`,
`moves` and `content.<capability>.context` are worked out again (rule N). A capability has
one canonical place: a copy of an archived capability anywhere but where the bench puts it,
in the flat layout or in another context, is a finding too. A change's
`contexts/` is an approved file like its `intents/`. See [contexts](../contexts.md).

[Decision records](../decisions.md) are judged the same way: a record under `ivk/decisions/`
or a context's `decisions/` that changed is a finding (rule C) unless an archive of the pull
request writes it (a decision of its `design.md`) or marks it (named under `decisions:` in its
`change.yaml`); the bench writes the records as `archive` does and compares them (rule K),
and the ledger line's `decisions` is worked out again (rule N).

## A move of the project folder

A project of a version before the change `full-rename` keeps its files in a folder under the
product's earlier name ([An old project](../old-project.md)). It moves once, to `ivk/`. A
pull request whose base has the earlier folder and whose head has `ivk/` is judged by every
rule above as if nothing had moved. The guard does not read the head's checkout for that:
it makes a copy of the head commit from git's objects, and reads the base and the copy
under the names this version reads, the folder as `ivk/` and the guard workflow as
`.github/workflows/ivk-guard.yml`, with the capability that changes its name with the move
under the name the base has. A finding names the path as the pull request has it. A project
that has not moved yet is judged the same way, from a copy of its commit.

The guard workflow is then `.github/workflows/ivk-guard.yml`, with the pull request in
`.ivk-pr`, and a hook's command may name the CLI as `ivk` where it used the earlier name.
Any other difference in a hook file is finding **E**.

It makes the copy of a move only for a plain move of plain files. Each of these fails, with
or without the label, and says what to do:

- the tip of the base branch no longer has the earlier folder: merge the default branch;
- `ivk/` is a link, or holds a link or a submodule;
- something is left under the earlier name, or a name differs from either only in capitals;
- the checkout of `ivk/` differs from what is committed;
- the guard workflow is no plain file, or is left under its earlier name as well;
- the folder moves back, or to another name.

A branch that started before the move and is judged after it fails with one line: merge the
default branch.

In any pull request, moved or not, a project folder under both names (also in other
capitals) and the guard workflow under both names fail, with or without the label. Each
guard workflow name is a hook of its own for finding **E**, compared with what the base had
under that name.

## A gate the archive closed

When the pull request archives a change and that moves an item another open change names, or a
stored risk one of its [risk statements](../workflow.md#lowering-a-stored-risk) names, the
other change's intent gate closes, which is right, and the pull request is not failed for it.
The guard prints a notice and passes:

```text
notice: late-handover: archiving shift-handover in this pull request closed its "intent" gate (canonical changed: handover: Outcome "The next shift knows what is left" altered by another archive). …
```

It is a notice only when no file of the other change differs from the base branch, byte for
byte, and the canonical text moved only through the archive: the guard makes the merge again
from the base branch's text and the intents archived, which have to be the ones on the base
branch. In any other case the closed gate is finding **A**. The notice is printed with and
without the label `owner-step` and is not among what the label covers. The other change stays
closed until a person approves it again (see
[How long a decision lasts](../workflow.md#how-long-a-decision-lasts)).

## What a queued archive would break

For each change a pull request queues (`ivk archive <change> --queue`), the guard also archives
it on a copy of the pull request's `ivk/` folder and runs `validate` there. Each error, or
`delta-item-moved` warning, in another open change that `validate` does not report without the
archive is a notice, with and without the label `owner-step`, and never a finding:

```text
notice: queued q: its archive makes ivk/changes/d/specs/cap/delta.md:12 report baseline-on-regression … ; the archive job waits for it until its owner corrects it
```

A notice of `delta-item-moved` says the archive goes ahead past it: a named item of the other
change moved, which is corrected after the archive. Any other error says the
[archive job](../ci.md#the-archive-job) waits for it. The guard runs no test: a canonical
check that fails only after the archive shows first in the job.

## Carried edits

An edit of an approved change's intent keeps its gate open when it only
[carries other archives' edits](../workflow.md#carried-edits). The guard asks the gate on the
pull request with the base branch's archives, never the pull request's own or its
`origin/HEAD`, so finding **A** stays where the edit is carried from an archive the base
branch does not hold. A gate that is closed on the base branch and that the pull request's own
archives keep open is a finding too:

```text
error: late-handover: its "intent" gate is open only by edits carried from shift-notes, and an edit counts only from an archive that is on the base branch. …
```

Carry the edit in a pull request of its own once the archive is merged. Rule **K** judges an
archived change's gate the same way, with the base branch's archives.

## Exit codes and the owner's label

Exit `0` with `Workflow guard: ok`, `1` with one `error:` line per finding, `2` when the
base cannot be checked out. In GitHub Actions the lines are `::error::` annotations. Each
finding is one line: text from the pull request in it, such as a file name or a command,
has its line breaks and control characters shown as marks (`‹U+000A›`), and `%` escaped in
CI, so that nothing in it can look like a line of the guard or start a workflow command.

With `GUARD_ALLOW_OWNER_STEP=1`, which the guard workflow sets from the label
`owner-step`, only the findings an owner step causes are notices:

- an approval, acceptance or review added to a `change.yaml` (its list only grew) and
  a file added under a change's `reviews/`, also when the pull request archives the change.
  The finding names who each added entry says made it and when, and each approved file of
  the change that differs from the base beside it. The label also covers what is pushed
  after it was added: read those names before merging;
- a verdict line added to the ledger; the finding names the verdict and its date;
- a gate closed in a change where every changed file is one an owner step writes: a
  review (`fidelity.md`, files added under `reviews/`, and a `change.yaml` whose
  approvals and reviews only grew), or one approved file with approvals and reviews
  unchanged, as `ivk override` writes it. Beside an override the pull request may also change
  the change's companion files: files under `specs/`, its `design.md` and its `tasks.md`, and
  no other. The label then covers the closed gate only when the override alone closes it: the pull
  request archives no change, the base branch's `change.yaml` of the change says `flow: 2`, the companion files leave the
  capabilities the change touches and its effective risk as they are, and with the companion
  files as on the base branch the gate is closed for the same reason. Otherwise the closed gate
  fails, as it does beside a second approved file, changed approvals or reviews, or any other
  file of the change. This is how an override that leaves intent and spec disagreeing lands
  with the spec edit that makes them agree again: the agent writes the spec edit and hands it
  to the owner (a branch, say), and the owner pushes it to the override's branch. An agent's
  push there ends the owner's step as for any owner step
  ([Owners](#owners-who-may-make-an-owner-step));
- the zone findings **F**, **G** and **G2**, the policy finding **H**, a weaker default, the
  owner-event finding **I**, the publish finding **J**, the coverage findings **P** and
  **Q**, the owners finding **R** and the review-route finding **R2**, which only the owner's label waives.

Every other finding stays an `error:` and the guard exits `1`. The output ends with a
line saying how many findings the label covered; without the label, each finding it
would cover is marked `(an owner step's finding: the label "owner-step" covers it)`.
Nothing an agent can set waives any other finding.

### Owners: who may make an owner step

Anyone who may label a pull request can add `owner-step`, an agent with a GitHub identity
of its own too. A project that names its owners' GitHub logins under `owners` in
`ivk/config.yaml` has the guard check who did it. Where the base branch names owners (where
the branch started and the base branch's tip both name some, only the logins both name),
the label counts only when GitHub says that:

- a named owner opened the pull request;
- a named owner added the label last; and
- no one but a named owner pushed to the pull request's branch from the second the label
  was added. A push by someone else ends it until a named owner adds the label again.

Logins are compared without regard to case. The names a pull request adds or changes do
not count for it, and changing them is finding **R**, which only the label covers. The
first names, on a base branch that names none, pass with the label as it counts today.

When the label does not count, it covers no finding, and one more finding says why: who
GitHub named for which act, and where the names are set
(`the label "owner-step" does not count: GitHub says agent-bot added the label, and only a named owner's step counts. The owners are named under owners in ivk/config.yaml on the base branch: owner. …`).
After someone else's push, the owner reads what was pushed and adds the label again. An
owner who is missing from the list, or whose login changed, cannot correct it alone: the base
branch's names decide, so their own label does not count for the pull request that adds them.
Another named owner corrects the names in an owner step, or the repository admin merges that
pull request past the required check. Update `owners` when you rename your GitHub account: a
login given up can be registered again by someone else.

**Not knowing fails.** The guard asks GitHub with the `gh` program, with the token the
guard workflow hands it: the issue events of the pull request (who added the label) and the
repository's activity for its branch (who pushed). Who opened it and the commit judged come
from the event of the workflow run. When any of that cannot be had (no run event, GitHub
refusing or not answering, no record of the label, a pull request from another repository,
no recorded push of the commit judged), or the names on the base branch do not read (also a
`config.yaml` that is there but cannot be read, such as a link that points nowhere), the
label does not count either
(`the label "owner-step" does not count: the guard could not find out who opened the pull request, added the label and pushed to it (…). …`).
`ivk hooks install` writes the workflow with the read access this needs where the project
names owners (see [CI](../ci.md)). Where the base branch's kit does not know that workflow
text yet, as when the same pull request updates the kit, its guard reports the new workflow
as changed (finding **E**, which the label does not cover): run `ivk hooks install` in a later
pull request, after the kit update is merged.

### An approver's answers

Where a project names [an approver that is not a person](../ci.md#an-approvers-reviews), five rules keep its
answers what the review-approval job recorded:

- **V1.** `approvers` in `config.yaml` was added, changed or removed
  (`ivk/config.yaml: the names of the approvers changed (approvers: none -> ["your-approver[bot]"]). …`). An owner
  step's finding: a named owner's label turns it into a notice.
- **V2.** a pull request adds, changes or removes an `approver:` record of a change, open or archived by it
  (`ivk/changes/c1/change.yaml: an approver record was added. …`). The label does not cover it: only the
  review-approval job writes one, on the default branch.
- **V3.** an open change that holds an approver record, a yes or a refusal, is dropped
  (`ivk/changes/c1: an open change that holds an approver record is dropped: …`). An owner step's finding, as **L**.
- **V4.** a change the pull request queues or archives has a gate that rests on an approver record, and the base
  branch does not hold the same record, no longer names its login under `approvers`, or GitHub does not show the
  review it names: the same id, from the same account id, still approving, at the commit the record names, with the
  same digest worked out again at that commit
  (`ivk/changes/c1: its intent gate rests on an approver record, and GitHub shows no review 501 (…). …`). The guard
  asks with `gh` and the job's token, as for a request; when it cannot find out, that is the finding. The label does
  not cover it. `ivk archive` refuses the same, so the archive job archives nothing on such a record.
- **V5.** while the base branch hands any step to the approver, the pull request changes a protected path: a hook
  file or `ivk/config.yaml`, a path in a `force_high` zone, a file that records or judges approvals (the
  review-approval workflow and script, `package.json` and `package-lock.json`; a review check of the project's own
  is protected where `force_high` names it, as here) or an agent instruction file (`AGENTS.md`, each harness's own instructions file and the
  installed skill). It needs a change the pull request works on whose intent gate a person's approval opened
  (`AGENTS.md: while a step is handed to the approver, AGENTS.md needs a change whose intent a person approved: …`).
  A pull request that carries a change the approver opened gets no cover from another change. A covered path is a
  notice that names the covering change. An owner step's finding, as the zone rule **F** is: a named owner's label
  turns it into a notice, and the approver adds no label.

Handing a step to the approver is also a weaker risk policy (rule **H**): `intent` from `person` to `approver`, a
class moved between `approver` and a required request in either direction, `accept_by` from `person` to `approver`,
and the approver widened to another class (`standard: intent person -> approver`).

### Requests: what an owner asked for

Where the base branch's policy requires a request at a class (`risk.<class>.request: required`,
[only work an owner asked for](../workflow.md#only-work-an-owner-asked-for)), `ivk gate` opens a
policy-opened `intent` gate for a change that names a request no other change names, and says the
guard checks the rest. The guard does: for every pull request that adds, changes or removes a
file in the folder of such a change, and for the one that queues or archives it, it asks GitHub
about the request the pull request's head names, and fails (finding **T**) unless GitHub says that
it is an issue of the base repository, its title starts with the change id and a colon, a named
owner made its latest labelling with `ivk-request` and the label is still on, nobody outside the
owners changed its title or text since, and it is not closed as not planned. Pull requests that
touch no such folder ask nothing. The finding names what is missing and that `ivk approve` opens
the gate without a request:

- `it is no issue of the base repository (it is a pull request)`, also for an item GitHub has no
  record of or answers from another repository;
- `its title does not name the change: it must start with "c1:"`, compared character by
  character;
- `the owner's labelling does not stand: …`: someone else labelled it last, the label was taken
  off, or the label `ivk-request` was created, renamed or changed after the labelling (GitHub
  records no label rename, so the guard cannot tell; an owner labels the issue again);
- `agent-bot changed its text after the owner's labelling, and nobody outside the owners may`;
- `it is closed as not planned`;
- `<change> names request #12 already, and a request serves one change`, for another change,
  open or archived, on the base branch, its tip or the pull request; an archived change under
  the same id is another change (`c1 (archived as 2026-12-01-c1) names request #12 already, …`); and
- `the guard could not find out what it is (…)`, when GitHub refuses, does not answer, gives
  more labels, events or edits than it reads, or `gh` or `GITHUB_REPOSITORY` is missing. Not
  knowing a request fails, and no file, option or variable an agent sets makes one count.

An owner's edit after the labelling keeps the request and is a notice
(`request #12 counts; owner, a named owner, changed its text after the label was added.`). The
guard asks with one GraphQL query (`gh api graphql`), with the token the guard workflow hands it;
`ivk hooks install` gives that workflow `issues: read` where a class requires a request. The
times are GitHub's. Run locally, without `GITHUB_REPOSITORY`, the guard cannot ask and reports
every such request as not known: in CI it binds.

Without `owners` on the base branch, or with an empty list or a key with no value, nothing
changes: GitHub is not asked and the label counts as before. `validate` warns about a key with no
value (`owners-no-value`), which more likely means a list was forgotten. This helps only where agents work under a GitHub
identity of their own: under the owner's account, GitHub cannot tell them apart.
