# Acceptance binding

## Intent

At `high` risk a person accepts a verified result when a row is left unchecked: they judge what no check shows. That acceptance is tied to the merged intent and spec, and to the number of a verify run. It is not tied to the files the person looked at. Code can change after the acceptance, and as long as the checks still pass, `archive` publishes the change with the acceptance on record as if nothing had happened. The rows the person accepted by hand are exactly the ones a new passing run says nothing about. The project's own guard table lists this as a case that nothing catches (`evals/GUARDS.md`, row G10), and the README states it as a limit.

Success is that an acceptance says which state of the files it was made on, and that whoever reads the result afterwards can see whether the archived files are the accepted ones, and if not, what changed. An acceptance then claims what it covers and no more. Nothing here asks a person for anything new.

*My call:* files that changed after an acceptance are shown and counted, and do not close the `accept` gate. The state a run records covers every file of the project, so in a repository where other work is merged between the acceptance and the archive, a gate that closed on any difference would ask the owner again for changes that have nothing to do with the change they accepted. Intent Verification Kit has no record of which files belong to a change, so it cannot tell the two apart. Closing the gate is left to a later change, once the record made here shows how often it would have fired and for what.

## Domain Context

- **Acceptance:** the answer a person records with `openintend accept <change>` for a verified change at `high` effective risk, written under `reviews:` in `change.yaml` with what was shown in `reviews/<nn>/`.
- **Checked state:** one hash of every file a check command could read when a verify run was made, as `verify.yaml` already records it for a run.
- **Accepted state:** the checked state of the files as they were when the acceptance was recorded.
- **Published state:** the checked state of the files when `archive` publishes the change.
- **Changed after acceptance:** the published state differs from the accepted state of the latest acceptance that answered `accept` or `accept-with-gaps`.
- **Changed file:** a file added, changed or removed between the accepted state and the published state.

## Outcomes

### Outcome: An acceptance records the state it was made on
Every acceptance that `openintend accept` records holds its accepted state. A reader of the change's records can say which state of the files the person accepted without working anything out again.

### Outcome: Accept says whether the files are the verified ones
Before it asks, `openintend accept` says whether the files are those the verify run it shows was made on, and the acceptance records the answer. A person who accepts on files that changed since the run does so knowingly. *My call:* `accept` does not refuse here. The owner's checkout often holds other merged work that the run did not see, and a refusal would have them run `verify` themselves before every acceptance.

### Outcome: Archive says whether the accepted files are the published ones
When `archive` publishes a change that has an acceptance, its output says either that the files are those the acceptance was made on, or that files changed after the acceptance. `openintend archive --json` carries the same answer.

### Outcome: The changed files are named where that can be known
When files changed after the acceptance, the fidelity report of the change lists the changed files, each as added, changed or removed. Where the files cannot be named, the report says that files changed and that they cannot be named, never that nothing changed.

### Outcome: The ledger counts what changed after an acceptance
The archive line of a change with an acceptance says whether files changed after it and how many, and `openintend ledger` shows it. The owner sees it again in the summary `openintend verdict` prints, where they judge how the change turned out.

### Outcome: Status shows it before the archive
`openintend status <change>` and its `--json` say, for a change with an acceptance, whether the files now are the accepted ones, so that an agent or an owner can see it before `archive` runs.

### Outcome: The README states what an acceptance covers
`README.md` documents the accepted state, what `accept` says about the verified files, and where a change after the acceptance is shown. Its limit on acceptances says what holds now: a change after an acceptance is recorded and shown, and is not refused.

## Constraints

### Constraint: No new step for a person
Nothing is added that a person has to run, approve or tick, at any risk class. Files that changed after an acceptance do not close the `accept` gate and do not ask for another acceptance.

### Constraint: Accept and archive decide as before
What `accept`, `gate` and `archive` accept and refuse, and their exit codes, are unchanged. A change whose files changed after its acceptance is archived when its checks pass, as today.

### Constraint: An unchanged project behaves as before
When no file changed between the acceptance and the archive, every command prints and records what it does today, apart from the accepted state in the record and the line that says the files are the accepted ones.

### Constraint: Existing records stay valid
Acceptances recorded before this change, in open and archived changes, are read as before and open the same gates. Such an acceptance is shown as having no accepted state, never as changed, and a ledger line written before the count existed shows it as unknown, not as zero.

### Constraint: The record holds no file content
The change's records are committed. What is kept of the accepted state is hashes and, where files are named, their paths, and not what the files contain.

### Constraint: Changes that ask no acceptance are unaffected
A change below `high` effective risk, a `high` change in which every row is checked, and a change without `flow: 2` are read, verified and archived exactly as before.

### Constraint: Nobody is named
The new fields hold hashes, paths and counts. No person is named in the ledger for them.

### Constraint: No new runtime dependency
Hashing uses Node's own modules. The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Closing the `accept` gate, or refusing in `archive`, when files changed after an acceptance: this change records and shows it, and a later change can decide on the record. Telling the files of a change apart from the files of other work. Binding the approval of an intent to the code, since no code exists when an intent is approved. Judging whether a change after an acceptance mattered. Acceptances of changes without `flow: 2` (`fidelity --review`). Having the CI guard or the hook watch for files changed after an acceptance. Chaining and hashing the ledger, which the change `ledger-binding` covers.

## Ethical Considerations

The people affected are owners who accept a result by hand, and anyone who later reads that acceptance as evidence that a person looked at what was published. The harm this reduces is an acceptance that claims more than it covers: a person's name on record next to files they never saw. The harm to avoid is the opposite kind of false assurance. A line that says files changed after the acceptance does not say the result is wrong, and a line that says none changed does not say the result is right: it says only that the person saw the files that were published. The README has to put it that way. A count that is usually above zero for unrelated reasons would teach readers to ignore it, which is why the changed files are named where they can be, so that a reader can tell their own change from other work. The acceptance record already names the person who accepted, because accountability is its purpose; the new fields add nothing about them, and the count in the ledger must not be read as a mark against whoever accepted.
