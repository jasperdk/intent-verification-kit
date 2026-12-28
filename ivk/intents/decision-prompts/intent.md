# decision-prompts

## Intent

Intent Verification Kit asks a person for very little: to approve an intent, sometimes to accept
a result, and later to say how well the intent was met. Those moments are the whole
of the human control, so each one has to be a decision the person can actually make.
Before this capability two things got in the way.

First, a person was asked when there was nothing to decide. Every high-risk change
was sent to a person after its checks passed, also when every check passed and
nothing was left unchecked. The person had no more to go on than the tool had, so
the answer was given to get past the prompt, and the record then claimed a judgement
nobody made.

Second, when there was something to decide, the prompt made it hard. `approve`
listed the files an approval covers and left the person to open them. The second
decision, now `accept`, said to read `fidelity.md`, then wanted a decision typed as
a word and a reason written from scratch. `verdict` wanted a written note. The
person found the context themselves and composed text.

This capability changes both. A person is asked only when there is a real choice,
and then gets a short summary and a few options to pick from. It succeeds when the
owner is never asked a question whose answer is already settled, can answer the
ones that remain in under a minute without opening a file or writing a sentence,
and every recorded decision is one a person made.

## Domain Context

- **Decision prompt:** what `approve`, `accept` or `verdict` prints and asks in the
  terminal before it records a person's decision on an intent-driven change.
- **Acceptance:** the decision on a verified result before it is archived, recorded
  with `openintend accept`. Its answers are `accept`, `accept-with-gaps`, `fix` and
  `revise-intent`.
- **Intent-driven change:** a change with `flow: 2` in `change.yaml`.
- **Real choice:** a point where the files do not settle what should happen and a
  person's answer changes it. Approving an intent is one. Giving a verdict is one.
  After the checks have run, a row left `unchecked` (a constraint declared
  `CHECK: none`) is one: nothing shows it holds, so someone has to accept that.
- **Nothing to decide:** after a passing verify run, every row passed and none is
  unchecked.
- **Summary:** the few lines a prompt shows about what is being decided: the purpose,
  outcomes and constraints of the intent; for an acceptance, what is unchecked and
  why, and the agent's assumptions; for a verdict, the outcomes of the archived
  change.
- **Choice:** one entry of a numbered list; the person answers with its number.
- **Offered reason:** a reason the tool states from the files, such as naming the
  unchecked rows, which the person can pick instead of writing one.
- **Record:** what is kept of a decision: the approval or acceptance entry in
  `change.yaml`, or the verdict line in the ledger.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review` and its
  scores. It is due to be removed.

## Outcomes

### Outcome: A person is asked only when there is a real choice
After a passing verify run with nothing to decide, an intent-driven change is archived
without an acceptance at every risk, high included. An acceptance is asked only at
high risk when a row is unchecked. `status` and the approval prompt say which it
will be.

### Outcome: The record shows whether a person decided
A change archived without an acceptance is recorded as not accepted by anyone, in
the same way a standard-risk change is. Nothing in the ledger or the archived change
suggests a person looked at a result they were never asked about.

### Outcome: The summary is in the prompt
A person asked to approve, accept or give a verdict reads a summary of what they are
deciding on in the terminal, complete enough to decide on, with the path to the full
text for whoever wants it. They do not have to open a file first.

### Outcome: A decision is picked from a few options
Every decision a prompt asks for is offered as a short numbered list, at most four
choices, each with a line saying what it leads to. The person answers with a number;
nothing has to be typed as a word from memory.

### Outcome: A reason is picked, not composed
Where a reason or a note is kept with a decision, the prompt offers reasons drawn
from the files, and the person picks one or more. Writing their own stays possible
and is never the only way.

### Outcome: The record still reads in words
The record of a decision holds the decision and the text of the reasons picked or
written, so `change.yaml`, the ledger and `openintend ledger` read as they do today,
without a reader needing to know which number meant what.

### Outcome: No ratings
No decision prompt asks a person for a number on a scale, for a change with or
without `flow: 2`. If a later change adds a rating, it is on a scale of at most 0 to
10.

### Outcome: Every pending approval in one sitting
`approve --all` goes through every open change whose intent is waiting for approval,
one after the other. For each it shows the change, its risk, the purpose and the names
of its outcomes and constraints, and the path to the full text, and offers two numbered
choices: approve or skip. The name is asked once. Approvals are recorded for the
changes chosen to approve, together, at the end.
*My call:* a change whose intent does not validate is listed as skipped, with why, and
is not asked about. So is a stopped loop, with the `approve <change>` command that asks
about it, and a change without `flow: 2`, with the message that says how to go on.

### Outcome: An owner step opens its own pull request
After `approve` (with `--all` too), `review`, `verdict` or `fidelity --review` has
recorded a decision, the tool publishes it: it commits what that step recorded on a
new branch cut from the remote's default branch, pushes the branch, opens a pull
request against the default branch with the label `owner-step`, and prints its link.
The owner no longer creates a branch, commits, pushes, opens a pull request or adds a
label by hand, and a decision no longer sits uncommitted in a checkout: once the
pull request is open, the checkout is put back as it was before the step. `approve
--all` publishes every approval it recorded in one commit and one pull request; a run
that records nothing publishes nothing. The tool never merges the pull request.
*My call:* the remote is `origin` and the default branch is the one its `HEAD` names;
the branch is `owner-step/<change>-<step>` (`owner-step/approve-all` for `--all`),
with a number added when that name exists; the commit subject is
`change: <step> <change>` as the commit conventions ask for workflow steps, and for
`--all` it is `change: approve <n> intents`, with the changes listed in the body. *My call:*
`--no-pr` records the decision and only prints the commands, for a project that does
not want pull requests, such as the walkthrough's folder inside this repository.

### Outcome: The tests use the words of the decision
The tests of `ivk accept` are in `tests/commands/accept.test.ts`, and their
titles say accept, `accept-with-gaps`, `fix` and `revise-intent`. So do the titles
of the other tests of the second decision of an intent-driven change.
`tests/commands/review.test.ts` keeps only the tests of the old name `review`.
*My call:* "the other tests" are those in `tests/change/gates.test.ts`,
`tests/commands/status.test.ts` and `tests/task-planning.test.ts`.

### Outcome: The approval summary reads as sections
The summary `approve` shows for each capability sets its parts out under their own
headings, such as Purpose, Outcomes and Constraints, with the text indented below. Each
outcome and constraint shown is numbered within its section, its name and its `[new]`,
`[changed]` or `[removed]` mark on the numbered line and its text starting on the next,
with a blank line between items. The path to the full text follows the sections. A
person can find an item by its number and read it without following one unbroken line
off the screen. `approve --all` shows the purpose under its heading, and the names of
the outcomes and constraints numbered under theirs. *My call:* it keeps listing every
name, as today; showing only what changes there can be a later change.

### Outcome: Long text is wrapped to the terminal
Every decision prompt (`approve`, `approve --all`, `accept`, `verdict`) wraps the
text it takes from the files at spaces, to the width of the terminal and never wider
than 80 columns, so no statement runs on as one long line. When standard output is
not a terminal the width is a fixed 80 columns, so the same files always give the
same output. A word longer than the width is not broken. *My call:* a terminal
narrower than 40 columns is wrapped at 40, and a code span in backticks is not split
across lines when it fits on one. `README.md` shows the prompts as they now look.

### Outcome: Approving a change that is new to the default branch publishes it
When the folder of an intent-driven change is not on the default branch at all,
`approve` (with `--all` too) publishes the change together with its approval: the
pull request it opens holds `change.yaml` with the approval and every file under the
change's `intents/`, as they were shown. The owner no longer has to get a draft onto
the default branch in one pull request and approve it in a second, or run git by
hand. The pull request says that it opens the change as well as approving it.
*My call:* only the files the approval covers are published; any other file in the
change's folder stays in the checkout and is named in the output. *My call:* the
branch, the commit subject and the label are those of any other approval.

### Outcome: Printed commands commit only the files they name
Whenever an owner step prints the commands instead of publishing, running them as
printed gives a commit that holds the named files and nothing else, whatever else is
staged in the checkout. For a change that is new to the default branch the commands
name its approved files as well as the approval, so that the pull request they open
is the one the step would have opened itself.

### Outcome: The README describes the new case
`README.md` says what `approve` publishes for a change that is new to the default
branch, and shows the printed commands as they now read.

### Outcome: An approval shows what it changes
When a change alters an existing capability, `approve <change>` shows only what the
approval changes there. A new outcome or constraint is shown in full. A changed one
shows each sentence that differs, as it was and as it will be. A changed section, such
as Out of Scope or Ethical Considerations, is shown the same way. *My call:* for
context, sentences are shown whole, each with the unchanged sentence before it. The
shorter form would show only the words that differ.

### Outcome: What is removed can be read
`approve <change>` shows a removed outcome or constraint with its text and the reason
the delta gives.
*My call:* the whole text, because a promise that goes away is a change too. The
shorter form would be the name and the reason.

### Outcome: What stays is counted
For each existing capability `approve <change>` says how many outcomes, constraints and
sections stay as they are, and names the files that hold their full text. Inside a
changed item it says how many sentences are left out.

### Outcome: A step that cannot publish asks nothing
The issue: "`ivk approve`, `accept` and `verdict` check before they ask anything that the step can be published on the project's route [...] and say what is missing." On the `github` route in a repository with a remote `origin`, an owner step checks before it asks that git has an identity to commit with and that `gh` is installed and logged in. When one is missing it names each missing thing with what fixes it, asks nothing, records nothing and exits `1`. *My call:* this holds for `approve` (with `--all` too), `accept`, `verdict` and `override`, not only the three the issue names. *My call:* a repository without `origin` keeps its local route, where the decision counts in the folder. *My call:* the message names `--no-pr` and `publish.via` as the ways to record without publishing.

### Outcome: A failed publish records nothing
When a git command fails after the owner answered and before the branch is pushed, the step puts back the files it wrote, says what failed, that nothing was recorded and to run it again. Once the branch is pushed the decision stays recorded, and the step says plainly that it is only in this checkout until the pull request is merged, and prints what remains. *My call:* the record is taken back rather than kept with a warning, as the owner asked, because a record nobody else sees reads as a decision that counts. *My call:* a decision on files that differ from the default branch is still recorded and printed as today: that is the text, not the route.

### Outcome: A sole code owner merges their own step
The documentation says that a repository requiring a code owner's review, where the owner is the only code owner, cannot have the owner approve their own `owner-step` pull request; that this is expected; and how to merge it as an administrator or allow the owner past the rule.

### Outcome: One approve run asks about several named changes
`ivk approve <change> <change>...` asks about each named change in turn, in the order named, each with the whole prompt `ivk approve <change>` shows for it alone. The name is asked once. Each change gets the two numbered choices of `ivk approve`, nothing preselected. The approvals are recorded together after the last answer, for the changes answered approve; when none is, nothing is recorded and it exits `1`, as `ivk approve <change>` does. `--all` beside a name is a usage error (exit `2`), as today. *My call:* the owner names the changes, so the owner decides which drafts go together; `approve --all`, `verdict --all`, `accept` and `override` stay as they are. *Open question, recommended:* `ivk approve <change> intent`, exactly two words, keeps today's meaning, the step.

### Outcome: The run publishes one pull request
Every approval of the run is published in one commit and one pull request labelled `owner-step`, listing the changes; the tool commits only each approved change's `change.yaml`. With `--no-pr` it prints the commands for that one commit. A run that records nothing publishes nothing, and no run adds to an `owner-step` pull request already open. *My call:* two or more approvals take the branch, subject and body of `approve --all`; one takes those of `ivk approve <change>`.

### Outcome: A named change that cannot be asked stops the run before it asks
Before asking anything, the run checks every named change as `ivk approve <change>` would alone. A name of no change is a usage error (exit `2`), naming it. When any would be refused, has nothing to approve, or its folder is not on the default branch, the run asks and records nothing, names each such change with its reason and command, and exits `1`. A change whose loop stopped is asked about, as `ivk approve <change>` asks. A name given twice is asked once. *Open question, recommended:* nothing to approve stops the run rather than being passed over, since a list that does not match the owner's is corrected, not guessed. *Open question, recommended:* a change not yet on the default branch is approved alone, as today, so a run publishes `change.yaml` files and nothing else.

### Outcome: The documentation shows the run
`docs/commands/approve.md` describes the form: the prompt per change, the one name, when the run stops before it asks, and the one pull request. The README's commands table and `docs/commands.md` give it, and say when to use it: several drafts ready at once, each read in full.

### Outcome: An owner prompt can be read as JSON
The owner's words, 23 December 2026: the owner's steps are "still too technical", and non-technicians should have "a better chance of taking part". A page or an app can only show a person what they decide on if it can read it. So a read-only call prints as JSON everything `ivk approve`, `ivk accept` or `ivk verdict` would show or offer for a change, from its first line to its last question: for an approval the outcomes and constraints with their text, what the approval changes and the digest; for an acceptance the verify run, whether the files are the verified ones, the counts, every row no check shows with its reason and the assumptions; for a verdict the ledger row, the current verdict and the outcomes; for each, the answers and the reasons on offer with what each leads to. It needs no terminal and asks nothing. Where the command would refuse because of the change, it prints that reason and exits `1`; what the command asks of the computer (a terminal, a way to publish) is not asked here. *My call:* the call is `ivk show <change> --prompt approve|accept|verdict --json`; without `--json` it prints the same as text.

### Outcome: The JSON and the terminal say the same
What the JSON holds and what the terminal prompt prints come from one source: a test fails when a prompt shows or offers something the JSON lacks, or the other way round.

### Outcome: The prompt shapes have schemas and a page
Each of the three shapes has a JSON Schema in the package, and the command's page and the library page name them.

## Constraints

### Constraint: Failed checks are never a person's choice
A change whose checks do not all pass is not archived, whatever a person answers.
Asking less does not mean accepting more.

### Constraint: The intent is always approved by a person
Every intent-driven change still needs a person's approval of its intent before any
work, at every risk. This capability removes no question from before the work.

### Constraint: A person's act still needs a terminal
`approve`, `accept` and `verdict` refuse to run without an interactive terminal and
write nothing when they refuse or when the person stops before the end, exactly as
now. The one other way a decision is recorded is an owner's approving review that
names a change, as the capability `owner-identities` describes; it records an intent
approval and nothing else.

### Constraint: Nothing is chosen for the person
No choice is preselected. An empty answer, or an answer that is not one of the
choices, records nothing; it never counts as accepting.

### Constraint: The decision is tied to what was shown
A decision is recorded only if the files it was made on are unchanged since the
prompt was shown, as now. What the prompt summarises is taken from those same files.

### Constraint: Offered reasons come from the files, not from an agent
The reasons a prompt offers are stated by the tool from the intent, the spec and the
verify run. No file lets an agent supply the wording of a person's reason.

### Constraint: The formats of the records are unchanged
The entries in `change.yaml` and the ledger lines keep their keys and meaning. A
score that was not asked is written as `null`, which means not asked. Records
written before this capability read as before, and an acceptance already recorded
on an open change still counts.
*My call:* this constraint and the Out of Scope below take the approved text of the
change `lighter-owner-steps` and change only its words. This change is archived
after `lighter-owner-steps`. If that change is not archived first, or is abandoned,
this change is blocked and its intent revised.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. Choices are answered by typing a
number and pressing Enter; no library for menus or cursor keys is added.

### Constraint: Agents still never record a decision
`approve --all` and the combined close need an interactive terminal like every other
decision prompt. The Claude Code hook and the CI guard refuse them as they refuse
`approve` and `fidelity --review`. No new option records a decision without a person
answering at a terminal, except the approval by review of the capability
`owner-identities`, which only its workflow records. Publishing happens only at the end
of a run that recorded a person's decision; no command or option commits, pushes or
opens a pull request on its own, so an agent cannot use the tool to publish anything.

### Constraint: Only what the step wrote is committed
The commit holds only what the step recorded and, for a change that is not yet on
the default branch, the files the approval covers; nothing else. It is made without
touching the owner's current branch, index or other files: unrelated changes, staged
or not, stay where they are and are never committed, stashed or reset. The commit is
built on the default branch's tip, fetched first, never on the owner's current
branch, so a stale branch does not matter. The record is laid onto the tip's version
of each file the step writes: the approval or review entry is added to the tip's
`change.yaml`, the verdict line to the tip's ledger, and files the step creates are
added. So a checkout that is behind still publishes only its own record. *My call:*
an entry is numbered after the tip's last one, and keeps its content otherwise. That
numbering is right only when the tip holds every earlier record, so while an open
pull request labelled `owner-step` changes a file the step would write (the change's
`change.yaml`, or the ledger for `verdict`), the step asks nothing and records
nothing: it names that pull request, says to merge it first and run the step again,
and exits `1`. `approve --all` lists such a change as skipped with that reason.
Otherwise two pull requests would give their entries the same number, and an
approval and a `reopen` sharing one would leave the approval in force. The
files the decision was made on are different: when one of them is on the tip and is
not the same there as it was shown, when only some of them are on the tip, or when a
file the step creates already exists there, nothing is committed or pushed. The
step names the file and prints the commands instead, because an approval of text that is not on the default branch would not be current
there. For `approve --all` that holds for the whole run: one pull request with every
approval, or none. One case is published all the same: an intent-driven change
whose folder is not on the tip at all. Its approved files, `change.yaml` and
everything under `intents/`, are committed as they were shown, together with the
approval, because the default branch then holds no other text for the approval to
disagree with.

### Constraint: The checkout is left as it was once the pull request is open
Once the pull request is open, the files the step wrote in the owner's checkout are
put back as they were before the step, and files it created are removed, so that
pulling the default branch after the merge does not trip over the same edit left
uncommitted. Only those files are touched, and each only while it still holds exactly
what the step wrote; a file changed since is left as it is and named, with the
command that restores it. The output says so and that the record arrives with the
merge. Until then the decision is in the pull request, not in the checkout. When the
pull request is not opened the written files stay as written, unless a failed publish
took the record back.

### Constraint: Git and gh stay optional
When the project is not in a git repository the step says which files it wrote and
nothing more. When git has no remote `origin`, or `--no-pr` is given, or
`publish.via` is `none`, the step records the decision, makes no branch or commit,
leaves the written files as they are and prints the exact commands that publish it,
with the branch, the files, the commit subject and the label filled in. With a remote
`origin` on the `github` route, a git identity and a logged-in `gh` are needed: what
is missing stops the step before it asks, and a git command that fails before
the push takes the record back. Git and `gh` are programs the tool runs when present, not
runtime dependencies. This replaces, for owner steps, the sentence "Nothing else is
read from git" of the canonical capability `governed-workflow`; that capability is
in the earlier format, cannot take a delta, and is revised when it is next
rewritten.

### Constraint: The owner-step label still means the owner did it
The label tells the CI guard that a pull request carries the owner's own decision.
Added by the tool it means that and a little more: it is added only in the run in
which the owner answered at a terminal, from the owner's own `gh` login, and only to
a pull request holding nothing but the files that answer wrote and, for a change
new to the default branch, the files that answer approved. It proves no more
than before that a person acted, since anyone with the owner's login can add it.
*My call:* the Claude Code hook refuses a shell command that adds the label
`owner-step`, so an agent cannot add it by hand either.

### Constraint: Each intent is still approved on its own
`approve --all` asks about each change separately and records an approval only for a
change the person chose to approve. There is no "approve all" choice. Its answers
follow the rules of every other decision prompt: nothing is preselected, an invalid
answer is asked again, and after three, or if any change shown is edited before the
approvals are recorded, nothing is recorded for any change and it exits `1`.

### Constraint: Every check still tests something
After the rename, every CHECK of the canonical specs of `decision-prompts`,
`task-planning` and `decision-words` that runs tests by title selects at least one
test, and each `-t` alternative matches a test. No check passes because it selects
nothing.

### Constraint: Only the layout changes
Every word of a summary is still taken from the intent, the spec or the ledger, and
nothing an agent writes for the prompt is shown. The one exception is a stored risk that
would move or is named in a risk statement: its classes and the stated reason are shown,
also by `approve --all` (`stored-risk`). The tool adds only headings, item
numbers, marks, counts, indentation and blank lines. No sentence it shows is cut short
or reworded, and the items appear in the order of the intent. For an existing
capability `approve <change>` leaves out only text that stays as it is, and counts it. A
new capability and `approve --all` are otherwise shown as before. The choices, their
numbers and what is recorded are unchanged.

### Constraint: A resize does not void a decision, an edit still does
A decision is recorded only if the files it was made on are unchanged since the
prompt was shown, as the constraint "The decision is tied to what was shown"
requires; the layout does not weaken that check. A summary changed by an edit to a
shown file is still refused. The width the prompt was wrapped to is not part of what
the check compares, so a terminal resized while the person answers does not by
itself make the tool refuse.

### Constraint: A change that is on the default branch is published as before
When the change's folder is on the default branch, in whole or in part, every owner
step publishes, refuses and prints what it does today. Only a change whose folder is
absent there is treated differently.

### Constraint: Nothing new is asked
The prompt, its choices, what is recorded and the exit codes are unchanged. No
question, option or confirmation is added for the new case.

### Constraint: Nothing that changes is left out
Every word the approval adds, alters or removes in an existing capability is in the
prompt of `approve <change>` itself, never only counted or behind a path. An item or
section that differs only in line breaks, a comment or its place in the file is named as
such. When the tool cannot tell what differs, it shows the whole text. `approve --all`
still lists names and the path, as today.

### Constraint: The approval covers the same files as before
The approval is still bound to the whole of `change.yaml` and every file under
`intents/`, and `approve <change>` still lists them. What is asked, what is recorded,
what closes the gate and what a person who is asked again sees last are unchanged.

### Constraint: Each approval is bound to its own change
Each approval of the run is the entry `ivk approve <change>` would record for that change alone at that moment: the same digest, `base`, bound items, numbering and keys. No entry depends on another change of the run. Every reader treats it as an approval recorded alone, and an edit to one change's approved files closes that change's gate only.

### Constraint: A run records every chosen approval or none
Answering do not approve for one change is a choice: the others answered approve are recorded. Otherwise nothing is recorded for any change, and the run names the change and why, when three invalid answers are given to any change, input ends, a change shown is edited or its loop moves before recording, the default branch's tip does not hold what was shown, or git fails before the push. No `change.yaml` keeps an approval that is not in the pushed commit.

### Constraint: The guard lets nothing new through
The CI guard is unchanged and judges the pull request change by change, as it judges one of `approve --all`: with the owner's `owner-step` label each added approval is a notice and every other finding fails; without it each added approval fails. So it passes exactly when the same approvals one by one would. The guard does not check which files an `owner-step` pull request holds, as today for `ivk approve <change>` and `--all`: only the tool keeps the commit to `change.yaml` files. The run needs an interactive terminal, the hooks refuse `ivk approve` to an agent whatever it names, and no option, file or label is added: an agent gains nothing.

### Constraint: It fits the open changes
The run records intent approvals only, at a terminal. Approval by review (open change `approve-by-review`) is unchanged; whether one review may name several changes is that change's to decide, and a change approved by review has nothing to approve. The pull request only adds approval entries to `change.yaml` files, so `ci-skips-unchanged-code` classes it as an owner record. The run never records an override: an override keeps its own pull request with the companion files `override-with-spec-edits` allows, and a change whose gate an override closed is approved again like any other.

### Constraint: Reading a prompt records nothing
The call writes no file, commits, pushes and opens nothing, and gives no way to answer: every route that records a decision stays as it is. `approve`, `accept` and `verdict` behave as before and still need a terminal. The tool-call hook lets an agent run the call, as it lets `ivk status` through. The pages say that a tool which shows a person less than this output, or other words, lets them decide on what they did not see. A tool that answers for a person can read this output too; it gives that tool nothing to answer with.

## Out of Scope

- Asking a person about the agent's assumptions on their own. They are shown in the
  summary when an acceptance is asked; an assumption alone does not cause one.
- An acceptance at low or standard risk, which is not asked either.
- The intent of the open change `intent-first`, whose criterion "A high-risk change
  is reviewed" says archive requires a review at high risk. This capability replaces
  that rule; the sentence is an approved file of that change and is revised there.
- A graphical or web interface, and choosing with arrow keys.
- Summaries, recommendations or reasons written by a model for the person to accept.
- Which decisions exist (`accept`, `accept-with-gaps`, `fix`, `revise-intent`; `met`,
  `partly`, `missed`) and what each one does to the gates.
- What CI asks of the owner and what the `owner-step` label lets through. This
  capability only adds the label to the pull request an owner step opens.
- Merging that pull request, and `archive`, which is the agent's step and is
  published by the agent's own pull request.
- Findings for intent-driven changes. Their `fidelity.md` is written by `verify` and
  has no findings section; an unchecked row there still needs `accept-with-gaps`.
- The names of the commands and answers, which the capability `decision-words` sets.
- Removing the earlier workflow altogether. Retiring `fidelity --review` and closing
  `intent-first` and `deltas-and-authoring` without an owner review is the
  alternative to the one-command close; it would leave their partial rows accepted by
  nobody, so it is not done here.
- Approving several changes with one answer, or approving from a list without seeing
  each intent.
- The word "review" where it means the earlier workflow (`fidelity --review`) or a
  review of a pull request, and the record keys `reviews:`, `reviews/<NN>/` and the
  ledger's `review`. Records and archived changes are not rewritten.

## Ethical Considerations

This capability removes a human checkpoint on purpose. Until now a high-risk change
was always looked at by a person before it became the source of truth. After this, a
high-risk change whose checks all pass is archived with nobody looking, and the
agent that did the work also wrote the checks. A passing check proves only what its
command tests. So the harm to weigh is plain: work that is wrong in a way its own
checks do not see goes through unseen, on exactly the changes classed as most
sensitive.

The case for doing it anyway is that the checkpoint was not working. A person asked
to review a result with nothing in front of them but "every row passed" cannot add a
judgement, and a review entered to get past the prompt is worse than none, because
the record then says a person vouched for it. What a person can judge is kept and
strengthened: the intent before the work, shown in full in the prompt; whatever the
checks could not show; and the verdict afterwards, which is where the quality of
the agent's checks is found out and written into the ledger.

Three things limit the risk. Failed checks are never open to acceptance. Nothing is
preselected, so no answer is given by default. And the record says honestly that a
change was not reviewed, so anyone relying on an archived change can see what stood
behind it. If experience shows that unreviewed high-risk changes are judged `missed`
more often than reviewed ones were, this should be reversed.

The same reasoning removes the scores of the earlier workflow. The owner typed
"df" and "ssdfg" into its "Why" questions: a score given to get past a prompt
records a judgement nobody made, which is worse than recording none. A reason is
still asked whenever the answer is not a plain accept.

Two new shortcuts carry their own risk. Approving several intents in one sitting
invites approving without reading, so each change is still shown and answered on
its own and no answer covers more than one. Accepting on recorded findings lets the
agent that wrote the findings shape what the person accepts, so the record names
each row accepted that way and never reads as a plain `accept`, and a row no finding
covers still needs a reason.

Publishing by itself acts outward in the owner's name: it pushes a branch and opens a
pull request from the owner's login, and the owner's name in the record becomes
visible to whoever can read the repository, as it would once the owner pushed it by
hand. So it publishes only the files the owner's own answer wrote, never merges, and
can be turned off with `--no-pr`. For a change that is new to the default branch it
also publishes the files the owner approved, which an agent may have drafted. They
then appear under the owner's login, so the prompt has to show the owner that text
before asking, as it does, and the pull request has to say that it opens the change
as well as approving it. The approval covers those files by hash, so what is
published is what was approved and nothing else from the change's folder. The `owner-step` label it adds keeps its meaning
because it is added only in a run where the owner answered at a terminal.

The people affected are the owner, whose name is kept with each decision, and anyone
who later relies on an approved intent or an archived change.
