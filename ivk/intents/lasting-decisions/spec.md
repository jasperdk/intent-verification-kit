# Spec: lasting-decisions

## Criteria

### Criterion: An acceptance is bound to what it was made on
Serves: An acceptance survives an unrelated archive, Only passing checks publish a change
An acceptance SHALL record what it was made on and SHALL stay current while that stands, whatever else another archive changed in a capability the change touches; the archive SHALL still need a verify run that passed on the new merged text.

#### Scenario: Another change adds an unrelated item
- GIVEN an accepted change and another change that adds a constraint to the same capability
- WHEN the other change is archived
- THEN the `accept` gate is still open with the same acceptance, the `archive` gate is closed until the checks pass again, a failing check refuses the archive, and a passing one archives the change without a new acceptance
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"`

#### Scenario: A capability the change only touches
- GIVEN an accepted change that lists another capability under `capabilities:`
- WHEN a criterion of that capability changes, and after that the reason of an unchecked row there
- THEN the acceptance is current after the first and ended by the second
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"`

#### Scenario: A row that got a check
- GIVEN an accepted change with two unchecked rows
- WHEN another archive gives one of them a check
- THEN the acceptance is still current
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"`

#### Scenario: The five acceptances of docs-split
- GIVEN a change that is accepted, after which two other changes are archived on its capability, and which then corrects a check of its own
- WHEN each step is followed by a passing verify run
- THEN the acceptance is current after the two archives and ended by the change's own correction
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"`

### Criterion: An acceptance ends when what it was made on changed
Serves: An acceptance ends when what it was made on changed, Nothing is decided unseen
When the change's own files or a named item changed after the acceptance, or a row is unchecked that was not unchecked in the same words then, the `accept` gate SHALL be closed with a reason that names each thing that changed.

#### Scenario: The change's own spec is edited
- GIVEN an accepted change
- WHEN its spec is edited
- THEN the gate is closed and its reason says the change's own files changed
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"`

#### Scenario: The change's own intent is edited and approved again
- GIVEN an accepted change
- WHEN its intent is edited, and then approved again
- THEN the `accept` gate is closed both times
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"`

#### Scenario: A named criterion moved
- GIVEN an accepted change that modifies one criterion and adds another
- WHEN another archive alters or removes the first, or adds one under the name of the second in other case
- THEN the gate is closed and its reason names the criterion and how it moved
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"`

#### Scenario: A named outcome moved
- GIVEN an accepted change that modifies an outcome
- WHEN another archive alters that outcome and the intent is approved again
- THEN the `accept` gate stays closed and names the outcome, although the change still replaces the outcome with the same text
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"`

#### Scenario: A constraint and its check have one name
- GIVEN an accepted change that modifies a constraint in the intent and the check of the same name in the spec
- WHEN only one of the two moves
- THEN the gate is closed and names that one
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"`

#### Scenario: An unchecked row the person was not shown
- GIVEN an accepted change
- WHEN a new row is unchecked, a check is taken away, or an unchecked row has another reason or another statement
- THEN the gate is closed and names the row
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"`

#### Scenario: A change with complete files
- GIVEN an accepted change that supplies a complete intent and spec for a capability
- WHEN anything in that canonical spec changes
- THEN the gate is closed and names the capability
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"`

#### Scenario: Several things changed
- GIVEN an accepted change
- WHEN its own spec, a named criterion and an unchecked row all change
- THEN the reason names all three
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"`

#### Scenario: Text that moves while the person is asked
- GIVEN a person who was shown what they are asked to accept
- WHEN the canonical text of a named item moves before they have answered, and the merged text stays the same
- THEN what they were shown no longer counts as what is there
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"`

#### Scenario: A record that cannot be read
- GIVEN an acceptance whose record of what it was made on is damaged
- WHEN the gate is asked
- THEN it exits 2 and names the entry instead of counting the acceptance
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"`

### Criterion: The guard lets an archive close the gate of another change
Serves: An archive may close the gate of another change, A person or the owner's policy opens every intent gate
When a pull request archives a change and that closes the intent gate of another open change, the guard SHALL pass with a notice that names the other change, what was archived and the moved items, when no file of the other change differs from the base and the canonical text is what the archive gives. In any other case the closed gate SHALL be a finding.

#### Scenario: An archive closes a gate
- GIVEN two approved changes that name the same outcome
- WHEN a pull request archives one of them
- THEN the guard exits 0 with a notice naming both and the outcome, and the other change stays closed until a person approves it
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"`

#### Scenario: With the owner's label
- GIVEN the same pull request with the label `owner-step`
- WHEN the guard runs
- THEN the notice is printed and is not among what the label covered
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"`

#### Scenario: In GitHub Actions
- GIVEN the same pull request
- WHEN the guard runs in GitHub Actions
- THEN the notice is an annotation
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"`

#### Scenario: A file of the other change differs
- GIVEN the same pull request
- WHEN it also edits, adds or links a file in the other change's folder, also one that is not text, with or without the label
- THEN the closed gate is a finding
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes|differs only in bytes that are not text|the label does not turn an edited change"`

#### Scenario: Canonical text the archive did not write
- GIVEN the same pull request
- WHEN it also edits the canonical intent by hand, or alters the archived change's intent so that the two agree
- THEN the closed gate is a finding
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write|an intent that was altered before it was archived"`

#### Scenario: Two archives in one pull request
- GIVEN a pull request that archives two changes to the same outcome, one after the other
- WHEN the guard runs
- THEN the notice names both
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"`

#### Scenario: A change bound to a whole intent
- GIVEN another change that supplies a complete intent for the capability
- WHEN the archive changes that capability
- THEN the notice names the capability that moved
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"`

### Criterion: The agent may correct a moved intent
Serves: A moved intent is corrected before the owner is asked, A person or the owner's policy opens every intent gate
While an item the latest approval was bound to has another canonical text than it was approved on, the hook SHALL let an agent edit the files under that change's `intents/`, and SHALL keep refusing edits of its `change.yaml`. What was approved SHALL decide it, never the files as the agent left them, and the gate SHALL stay closed until a person approves.

#### Scenario: A moved item
- GIVEN an approved change whose gate another archive closed
- WHEN the agent edits its intents twice
- THEN both edits pass
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"`

#### Scenario: The decision is still a person's
- GIVEN the same change
- WHEN the agent edits `change.yaml`, and later a person approves the corrected intent
- THEN the edit is refused, the gate was closed until the approval, and after it the intents are protected again
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"`

#### Scenario: An edit made to open the door
- GIVEN an approved change none of whose named items moved
- WHEN its files are changed to name an item that did move, or a capability that the approval did not cover
- THEN edits of its intents are still refused, also for an approval recorded without its named items
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"`

#### Scenario: A gate that is open or closed for another reason
- GIVEN changes whose gate is open, closed by an edit, or closed by an answer `revise-intent`
- WHEN the agent edits their intents
- THEN each edit is refused
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"`

#### Scenario: An older approval
- GIVEN an approval recorded without its named items, with and without the git history it was made on
- WHEN an item moved
- THEN the intents may be edited with that history and are protected without it
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"`

#### Scenario: A complete intent
- GIVEN an approved change that supplies a complete intent for an existing capability
- WHEN that canonical intent moved
- THEN the agent may correct it
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"`

#### Scenario: Files that cannot be read
- GIVEN a change whose `change.yaml` or record of named items is damaged
- WHEN the agent edits its intents
- THEN the edit is refused
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"`

### Criterion: A repeated question ends with what moved
Serves: A repeated question shows what moved, Nothing is decided unseen
When a person is asked to approve or accept again, the prompt SHALL end with what differs from what they decided on before, and SHALL leave out nothing it shows today.

#### Scenario: The first approval
- GIVEN an intent nobody approved before
- WHEN a person is asked to approve it
- THEN the prompt says nothing about an earlier approval
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"`

#### Scenario: Only the replaced text moved
- GIVEN an approved change whose outcome another archive altered
- WHEN a person is asked to approve it again
- THEN the prompt ends with the text the change replaces as it was and as it is now, and the whole summary stands above it
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"`

#### Scenario: The intent was corrected
- GIVEN the same change after the agent reworded one outcome and renamed another, and after an unrelated archive
- WHEN a person is asked to approve it again
- THEN each item that differs is shown with its old and its new text, and the unrelated item is not
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"`

#### Scenario: A section, the risk or a capability changed
- GIVEN an approved change whose purpose, risk, round budget and capabilities were edited
- WHEN a person is asked to approve it again
- THEN each is shown as it was and as it is now
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"`

#### Scenario: An edit that changes no item
- GIVEN an approved change where only layout or a comment was edited
- WHEN a person is asked to approve it again
- THEN the prompt says that the files were edited, and names the item whose comment or layout differs
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"`

#### Scenario: Nothing differs
- GIVEN an intent a person sent back with `revise-intent` and nobody edited
- WHEN a person is asked to approve it again
- THEN the prompt says that nothing differs
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"`

#### Scenario: The earlier text is gone
- GIVEN an approval whose text is in no git history
- WHEN a person is asked to approve again
- THEN the prompt says that the text cannot be found and names the moved items, or the capabilities when the items are not on record
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"`

#### Scenario: Every waiting approval in one sitting
- GIVEN two changes that wait for an approval, one of them approved before
- WHEN `openintend approve --all` asks about each
- THEN the one approved before ends with what differs and the other does not
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"`

#### Scenario: Text that moves again while the person is asked
- GIVEN a prompt that shows moved text
- WHEN that text moves again before the answer is recorded
- THEN the prompt that is compared is another one
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"`

#### Scenario: An acceptance asked again
- GIVEN an acceptance that ended
- WHEN the person is asked to accept again
- THEN the prompt ends with the names of what changed, with every unchecked row and its reason above it
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"`

#### Scenario: An acceptance after a fix, or one that recorded less
- GIVEN a last answer `fix` with nothing changed in the text, or an acceptance that did not record what it was made on
- WHEN the person is asked to accept again
- THEN the prompt says that nothing it was made on changed, or that what changed cannot be named
- CHECK: `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"`

### Criterion: A branch that archived follows the default branch
Serves: A branch that archived follows main without starting over, Records on the default branch only grow, Only passing checks publish a change
After a merge of the default branch, `openintend archive <change>` for a change the branch archived SHALL put the branch's ledger lines after the default branch's with the right chain, changing only the hash of the line before in the branch's own lines, and SHALL run no check and take nothing back.

#### Scenario: During the merge
- GIVEN a branch that archived a change, and a default branch that archived another on another capability
- WHEN the merge stops on the ledger and the agent archives the change again
- THEN the ledger is the default branch's followed by the branch's line, nothing else is written, the ledger check and the guard pass, and asking again writes nothing
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"`

#### Scenario: After the merge is committed
- GIVEN the same merge committed with both lines kept, in either order
- WHEN the agent archives the change again
- THEN the ledger is in order
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"`

#### Scenario: Another conflict style
- GIVEN a git that also writes the text both sides started from into a conflict
- WHEN the agent archives the change again
- THEN the ledger is in order
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"`

#### Scenario: Several archives and several merges
- GIVEN a branch with two archives, and a default branch that moves twice
- WHEN each merge is followed by one call
- THEN every line is kept and the ledger is in order each time
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"`

#### Scenario: A verdict on the default branch
- GIVEN a default branch that gained a verdict
- WHEN the agent archives the change again after the merge
- THEN the branch's line follows the verdict
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"`

#### Scenario: For a program
- GIVEN a merge that can be followed, and one that cannot
- WHEN the command runs with `--json`
- THEN the first answer says the line was moved and the second lists the reasons
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"`

#### Scenario: Nothing to put in order
- GIVEN an archived change whose ledger is in order, with a default branch that moved and is not merged
- WHEN the change is archived again
- THEN it exits 0 and writes nothing
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"`
- BASELINE: archiving an archived change did nothing before either; the check holds that where there is nothing to follow

### Criterion: A branch that cannot follow is told how to start over
Serves: A branch that archived follows main without starting over, Records on the default branch only grow
When the default branch published a capability the branch's archive published too, or it cannot be told, the command SHALL refuse with exit 1, write nothing and print the order: leave the merge, take the archive back and commit, then merge, verify and archive.

#### Scenario: One capability on both sides, during the merge
- GIVEN a default branch that archived another change to the same capability
- WHEN the merge stops and the agent archives the change again
- THEN it is refused naming the capability, and the printed order ends with both changes published
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"`

#### Scenario: One capability on both sides, after a merge that kept the branch's files
- GIVEN the same merge committed with the branch's own ledger and canonical files, so that the branch looks in order
- WHEN the agent archives the change again
- THEN it is refused, and the printed order, from a new branch, ends with both changes published
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"`

#### Scenario: One capability on both sides, with both lines kept
- GIVEN the same merge committed with both ledger lines and the branch's canonical files
- WHEN the agent archives the change again
- THEN it is refused, so the text the default branch published is not lost
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"`

#### Scenario: A line of the default branch is gone or altered
- GIVEN a merge in which a line of the default branch was dropped or changed
- WHEN the agent archives the change again
- THEN it is refused and says how many lines are missing
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"`

#### Scenario: The default branch moved again
- GIVEN a merged branch whose ledger is out of order, and a default branch with a newer commit
- WHEN the agent archives the change again
- THEN it is refused and says to merge the default branch first
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"`

#### Scenario: What cannot be told apart
- GIVEN a branch line whose place in the default branch's ledger is unknown or that does not say what it published, a canonical file that is not what was published, or a line of the default branch that does not say what it published
- WHEN the agent archives the change again
- THEN each is refused with its reason
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused|a line of the default branch without content is refused"`

### Criterion: The documentation says how long a decision lasts
Serves: The documentation says how long a decision lasts
The pages for `approve`, `accept`, `archive` and `guard`, `docs/workflow.md` and `CLAUDE.md` SHALL say what ends a decision and what does not, and what to do on a branch that archived when the default branch moved, with the order for the case that is refused.

#### Scenario: The workflow page
- GIVEN `docs/workflow.md`
- WHEN a person reads how long a decision lasts
- THEN it names what ends an approval and an acceptance, what does not, and what the agent may do after that
- CHECK: `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"`

#### Scenario: The pages of the decisions
- GIVEN the pages of `approve`, `accept` and `gate`, and the file formats
- WHEN a person reads them
- THEN they say what the decision is bound to, the reasons of a closed gate and what the prompt shows
- CHECK: `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"`

#### Scenario: The pages of archive and guard
- GIVEN the pages of `archive` and `guard`
- WHEN an agent reads them after the default branch moved
- THEN they say how to follow it, the order when that is refused, and when a closed gate is a notice
- CHECK: `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"`

#### Scenario: The agent's instructions
- GIVEN `CLAUDE.md`
- WHEN an agent reads it
- THEN it says when it may correct a moved intent, and what to do on a branch that archived
- CHECK: `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"`

### Criterion: An unchecked scenario is bound to its own words
Serves: An unchecked scenario is bound to its own words, Narrowing ends no acceptance
What an acceptance was made on SHALL hold, for an unchecked scenario, the scenario's own
text and the statement of each criterion it is under, and not the other scenarios of
those criteria, where those criteria are not named by the change. The change's own files
and its named items SHALL end the acceptance as today. An acceptance recorded on the whole text of the criterion SHALL be
compared on that text, as today.
Validation lets no scenario go without a command, so no verified change has an unchecked
scenario today; the checks take the scenario's row as unchecked and compare what an
acceptance was made on with what it would be made on now, as the `accept` gate does.

#### Scenario: A sibling scenario is edited
- GIVEN an accepted change at `high` risk with one unchecked scenario under a canonical criterion the change does not name, which has another, checked scenario
- WHEN another archive edits the other scenario's text
- THEN nothing the acceptance was made on has changed, so it stands
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"`

#### Scenario: A sibling scenario the change names is edited
- GIVEN the same kind of accepted change, once with the other scenario in the change's own spec delta and once under a criterion the change modifies
- WHEN the other scenario's text is edited
- THEN the acceptance ends in both, and the reason names the own files or the named criterion
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"`

#### Scenario: The unchecked scenario or its criterion is edited
- GIVEN the same accepted change
- WHEN the unchecked scenario's text is edited, and in a second project the criterion's statement is edited
- THEN the acceptance ends in both, and the reason names the unchecked row
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"`
- BASELINE: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding

#### Scenario: A sibling becomes unchecked
- GIVEN the same accepted change
- WHEN the other scenario loses its check
- THEN the acceptance ends, and the reason names the new unchecked row
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"`
- BASELINE: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding

#### Scenario: An acceptance recorded before the narrowing
- GIVEN an acceptance whose record binds the unchecked scenario to the whole criterion, as recorded before this change
- WHEN nothing changed, and in a second project another archive edits a sibling scenario
- THEN the acceptance stands in the first, and ends in the second as it does today
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"`
- BASELINE: every acceptance recorded before this change binds the whole criterion and is compared on it; the check keeps that comparison

## Constraint Checks

### Constraint: Recorded decisions keep their state
- CHECK: `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on|a fix answer still closes the gate"`
- CHECK: `npx vitest run tests/close-in-one-pr/self.test.ts`
- BASELINE: decisions recorded before this change are read as they were; the checks hold that they still are

### Constraint: Nothing new for a person to do
- CHECK: `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person|no label is named that was not there"`
- BASELINE: the commands, options and the label are those there were; the check holds that none is added

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`
- BASELINE: the runtime dependencies were commander and yaml already

## Assumptions

### Assumption: A named item that moved ends an acceptance even when the merged text is the same
The design keeps an acceptance whose merged hashes are equal. The intent ends it when a named item changed, which a change that replaces the item hides from the merged text. The stricter reading is used for acceptances that record what they were made on; one without that record is judged by the merged hashes alone, as before.

### Assumption: A replaced section is no named item
As for approvals, a section a delta replaces binds nothing: the domain context defines named items as items. The prompt still shows a section of the change's own text that differs.

### Assumption: The archived change is the one the base branch holds
For the guard's notice, "the canonical text moved only through the archive" is shown by making the merge again from the base branch's canonical text and the archived change, whose `intents/` must be those of the base branch. An intent revised in the same pull request keeps the finding.

### Assumption: A change sent back with revise-intent stays protected
The outcome allows an edit when a moved item closed the gate. A `revise-intent` closed it first, so the owner's way through, the override, stays the only one.

### Assumption: A merge that dropped a line of the default branch is refused
The ledger of such a branch can look in order by itself. It is refused with the same order as a shared capability, because the canonical files may have been resolved the same way.

### Assumption: The prompts are checked as the text their functions build
No check starts an owner's command. What `approve`, `approve --all` and `accept` print before the first question is the text of one function each, and that text is what is checked.
