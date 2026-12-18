# Spec: approved-archive

## Criteria

### Criterion: An archived change is covered by its approval
Serves: What is archived is what was approved
For every change a pull request archives, the guard SHALL decide with its own code
whether the approvals in the archive cover the archived change, on the canonical text of
the base branch and the archives before it in the pull request, and SHALL report one that
is not covered as a finding the label does not cover.

#### Scenario: The approved content was changed and the approval put back
- GIVEN pull requests that edit an approved intent, add an intent for another capability, or lower the risk, forge an approval, archive, and put the owner's approval back
- WHEN the guard runs, without and with the label
- THEN it fails both times and says the approval does not cover what was archived
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "approval put back"`

#### Scenario: A change that was never approved
- GIVEN a pull request that forges an approval, archives, and deletes the approval
- WHEN the guard runs, without and with the label
- THEN it fails both times and says there is no approval
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "never approved"`

#### Scenario: A change of the earlier workflow
- GIVEN a pull request that archives a change of the earlier workflow whose design was edited after the owner approved it, with the records as on the base
- WHEN the guard runs, without and with the label
- THEN it fails both times
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "earlier workflow whose"`

#### Scenario: Approved again in the same pull request
- GIVEN a pull request that edits an approved intent, carries the owner's new approval and archives
- WHEN the guard runs, without and with the label
- THEN it fails naming only the added approval, and passes with the label
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "approved again"`
- BASELINE: the added approval is already the only finding, and the label covers it; the check keeps the new rule from adding another

### Criterion: An asked acceptance is in the archive
Serves: An acceptance that was asked for is there
The guard SHALL decide whether an archived change needed an acceptance from the risk
policy, the default risk and the stored risk of its capabilities **on the base branch**,
raised by the archives before it in the pull request, and SHALL report a needed
acceptance that is missing or no longer current as a finding the label does not cover.

#### Scenario: An acceptance that was never given
- GIVEN a pull request that archives a high-risk change with an unchecked row, with a forged acceptance that was deleted after the archive
- WHEN the guard runs, without and with the label
- THEN it fails both times and says there is no acceptance
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "never accepted"`

#### Scenario: The question is avoided
- GIVEN pull requests that archive without an acceptance after lowering the capability's stored risk, loosening the risk policy, or giving the unchecked row a check in the archived spec only
- WHEN the guard runs, without and with the label
- THEN each fails both times
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "question is avoided"`

#### Scenario: Accepted in the same pull request
- GIVEN a pull request that carries the owner's acceptance and archives
- WHEN the guard runs, without and with the label
- THEN it fails naming only the added acceptance, and passes with the label
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "accepted in the same"`
- BASELINE: the added acceptance is already the only finding, and the label covers it; the check keeps the new rule from adding another

### Criterion: The canonical files are what the archives give
Serves: The canonical intent is what the approved intent gives
The guard SHALL merge the archived changes onto the base branch's canonical files in the
order of their ledger lines, and SHALL report each canonical intent, spec or stored risk
of their capabilities that differs from the result, or is a link, as a finding the label
does not cover.

#### Scenario: A canonical file edited after the archive
- GIVEN pull requests that archive approved work and then edit the canonical intent with the ledger line's hash matched to it, edit the canonical spec the same way, or lower the stored risk
- WHEN the guard runs, without and with the label
- THEN each fails both times and names the file
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "edited after the archive"`

#### Scenario: A capability the archive does not touch
- GIVEN pull requests that archive approved work, put a folder named like an intent file or an unread spec for another capability in the archive, and edit that capability's canonical files
- WHEN the guard runs, without and with the label
- THEN each fails both times and names the files
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "does not touch"`

#### Scenario: A canonical file made a link
- GIVEN a pull request that archives approved work and replaces the canonical intent with a link to a file with the same text
- WHEN the guard runs, without and with the label
- THEN it fails both times and names the file
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "made a link"`

#### Scenario: One of several archives
- GIVEN a pull request that archives two changes of one capability and then edits what the first one wrote
- WHEN the guard runs, without and with the label
- THEN it fails both times and names the file
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "one of several"`

### Criterion: A protected link is compared by its content
Serves: A link is compared by its content
For a file named by an owner event command or the publish command, or in a zone, that is
a link or lies behind one, the guard SHALL report a change to the content inside the
project it leads to as it reports a change to a plain file.

#### Scenario: The target of a link is edited
- GIVEN a link named under `on.approved`, under `on.accepted` or by `publish.command`, or in a zone, a link to a link, a linked folder in a zone, and a zone whose own folder is a link
- WHEN a pull request edits only the file the link leads to
- THEN the guard reports the protected file, and the label covers it as for a plain file
- CHECK: `npx vitest run tests/guard/linked-files.test.ts -t "target edited"`

#### Scenario: What a link leads to is not in the project
- GIVEN a protected link that leads out of the project, to nothing, to itself, or into `node_modules`
- WHEN a pull request changes nothing of it
- THEN the guard reports nothing, also when the content there differs between the two checkouts
- CHECK: `npx vitest run tests/guard/linked-files.test.ts -t "not in the project"`
- BASELINE: such a link is compared by where it points today; the check keeps it so

### Criterion: What cannot be judged is a finding
Serves: Doubt is a finding
When an archived change cannot be read or judged, the guard SHALL report it with the
reason, as a finding the label does not cover.

#### Scenario: An archived change that cannot be read
- GIVEN pull requests whose archived change has a risk that is no risk class, or holds a link
- WHEN the guard runs, without and with the label
- THEN each fails both times, names the change and says why it cannot be judged
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "cannot be judged"`

### Criterion: An archive the archive command refuses is a finding
Serves: What the archive command refuses, the guard fails, Approved work passes as before, Doubt is a finding
For every change a pull request archives or queues, the guard SHALL decide on the bench, with the code `archive` uses, whether `archive` would refuse it, and SHALL fail, with or without the label, naming the change and each refusal. A queued change SHALL be judged as `archive --queue` judges it, so a missing acceptance the archive job waits for SHALL be no finding. Refusals that depend on running the checks, the state of the agent's working tree or the time SHALL be left out.

#### Scenario: A refusal that is no gate
- GIVEN approved changes whose archive `archive` refuses on the base branch for what they correct, for their decision records or for their items, each once archived in a pull request and once queued
- WHEN the guard judges each pull request, without and with the label
- THEN each fails both times and names the change and the refusal
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "a refusal of archive that is no gate is a finding"`

#### Scenario: What only the agent's machine knows
- GIVEN approved changes archived and queued as `archive` makes them, whose checks ran on the agent's machine
- WHEN the guard judges the pull requests
- THEN it reports nothing: it runs no check and reads neither the working tree nor the clock of the agent's machine
- BASELINE: these archives passed before and must go on passing
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "refusals of the agent's machine are left alone"`

#### Scenario: A queued change that waits for the acceptance
- GIVEN an approved high-risk change queued as `archive --queue` queues it while the owner's acceptance is still asked
- WHEN the guard judges the pull request
- THEN it reports nothing: the archive job waits for the acceptance
- BASELINE: such a queued change passed before and must go on passing
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "a queued change that waits for the acceptance passes"`

#### Scenario: The guard page
- GIVEN the documentation of the guard
- WHEN it is read
- THEN rule K says that an archive `archive` would refuse is a finding and which refusals are left out, and rule N says that the facts are compared both ways and when they cannot be worked out
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "guard-line-facts"`

## Constraint Checks

### Constraint: Approved work passes as before
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "passes as before"`
- BASELINE: these pull requests pass today; the check keeps the new rule from failing honest work

## Assumptions

### Assumption: The canonical spec and the stored risk are compared too
The intent names the canonical intent. The acceptance question is decided from the spec's
unchecked rows and the stored risk, so leaving those two out would leave a way around the
second outcome. `archive` writes all three in one step, so honest work does not notice.

### Assumption: The base branch decides the policy
A pull request that changes the risk policy or the default risk is judged by the values
on the base, also when the owner's label covers the change of policy. Both can be had by
merging the policy first.

### Assumption: A link out of the project is compared by where it points
What it leads to is not in the pull request, and differs between machines.
