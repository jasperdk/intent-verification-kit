# Replay

## Intent

Since `red-before-green`, a new item counts as seen red when a red run in `verify.yaml` records its checks failing. That record is bound to the item's text and its `CHECK` lines, not to the files a check runs, and the agent that did the work writes it. So two failures stay open, and the guard table names them (`evals/GUARDS.md`, rows G15 and G17): the test file behind a check can be weakened after its red run while the command stays the same, and a red run can be recorded from a stash after the code was written, or written into `verify.yaml` by hand. Acceptance-test-driven development answers this by not trusting the implementer's evidence: the final tests are replayed against the code as it was before the work, in a checkout the session did not prepare, by a pipeline the session does not run.

Success is that a red run says which commit it was made at, that anyone can replay the final checks against that commit and see each new item fail there and each baseline pass, that a new check which passes on the old code is named as no longer testing the change, and that CI does this for every pull request that carries a red run, so the answer an owner reads does not come from the session that did the work. Nothing here asks a person for anything new.

## Domain Context

- **Item, class, red run, seen red:** as the `red-before-green` capability defines them.
- **Red commit:** the commit a red run was made at, recorded in the run with whether the working tree was clean at that moment.
- **Test side:** the files the project names as tests, by a list of globs in `config.yaml`. Every other file is product code.
- **Replay:** running a change's present checks in a temporary checkout of a red commit, with the present test side laid over it, so that product code is as it was at red and tests are as they are now. A new item's checks are expected to fail there by the same rule a red run uses, and a baseline's to pass.
- **Not replayed:** an item the spec marks, with a reason, as one a replay cannot judge because a file its checks run is both product code and test side, such as a test beside its module or a doctest. It is named with its reason, and does not count as a failure.

## Outcomes

### Outcome: A red run names the commit it was made at
In a git repository, a red run records the commit checked out when it ran and whether the working tree was clean. Outside a git repository it records neither, and behaves as before.

### Outcome: The final checks are replayed against the code as it was at red
`openintend verify <change> --replay` replays every item that is seen red against the red commit it was seen red at. It exits `0` when every new item failed there and every baseline passed, and `1` otherwise. A new item whose check passes on the code at red is named, with the check, as no longer testing the change; a baseline that fails there is named as not a baseline. *My call:* replay is an option of `verify`, not a new command.

### Outcome: A red that cannot be replayed is named, not guessed
A red run made on a dirty working tree, or whose commit is not in the repository, cannot be replayed: the replay names the item and the reason, and exits `1`. An item the spec marks as not replayable, with a reason, is reported as `not replayed` with that reason and does not fail the replay; the owner reads the reason in the fidelity report.

### Outcome: The project says which files are the test side
`verify.test_paths` in `config.yaml` is a list of globs; every file it does not match is product code and comes from the red commit. Without the key, `verify --replay` refuses with exit `2` and says what to add. *My call:* an optional `verify.replay_setup` command runs in the temporary checkout before the checks, so a project can link its installed dependencies or build there; without it nothing is run first.

### Outcome: CI replays a pull request's red runs
On a pull request, CI replays every change, open or archived in that pull request, that has a red run the base branch does not have, and fails when a replay exits `1`. This repository sets `verify.test_paths` and `verify.replay_setup` for itself. *My call:* the replay runs in `ci.yml`, not in the guard workflow, because it runs the pull request's code, which the guard workflow must never do.

### Outcome: The record shows it
A replay of an open change is appended to its `verify.yaml`, marked as a replay. `fidelity.md` says, per item with a red, whether its red was replayed and passed, failed, was not replayed, or was never replayed.

### Outcome: The guard table shows what replay catches
The rows of `evals/GUARDS.md` for a test file weakened after its red run (G15) and a red run written by hand or from a stash (G17) show CI catching them, each performed by the guard tests.

## Constraints

### Constraint: Replay leaves the checkout alone
Replay never changes the working tree, the index, a branch or the stash of the checkout it is started in, apart from appending its run to `verify.yaml`. It removes its temporary checkout when it ends, also when a check times out, a check fails, or the replay is interrupted.

### Constraint: A replay is never a passing run
A replay is never the run that `accept`, `gate <change> archive` or `archive` look for, and the comparisons between runs leave replays out, as they leave out red runs.

### Constraint: Without git or a test side, nothing changes
A project that is not a git repository, or has no `verify.test_paths`, verifies, gates and archives with the same exit codes as before; only `verify --replay` refuses.

### Constraint: Archive requires a replay only when the project says so
Whether `archive` requires a passing replay is a setting in `config.yaml`, off unless the project turns it on. *My call:* this repository leaves it off; its CI replays instead.

### Constraint: Changes without flow 2 are unaffected
Changes without `flow: 2` validate, verify, gate and archive as before.

### Constraint: Existing records stay valid
`verify.yaml` files, fidelity reports and ledger lines written before this change are read as before. A red run without a recorded commit cannot be replayed and is named as such; it does not make the file invalid.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`. Git is called as a program, as the guard already does.

## Out of Scope

Signing a record, or proving who ran a replay. Running candidate code as another user, in a container or without network access. OpenATDD's sensitivity probe. Replaying green: CI already runs the canonical checks at the head. Replaying a change whose dependencies changed between red and now: a dependency bump is replayed with the present dependencies, and the README states that as a limit. Judging items whose test and product code share a file. Requiring a person to approve, accept or tick anything about a replay.

## Ethical Considerations

The people affected are owners who read "seen red" as evidence that a check tests the new behaviour, and anyone who later relies on the software because those records said so. The harm this reduces is a red that the implementer fabricated or quietly undid: a record that no longer describes the tests that are archived. The harm to avoid is claiming more than a replay shows. A replay runs the repository's own commands with the permissions of whoever runs it, so a spec is still a script, and the README must say so; it shows that today's tests fail on yesterday's code, not that they test the intent well; and items it cannot judge are named as not replayed, never counted as replayed. Marking an item not replayable is an escape an agent could overuse, which is why each mark carries a reason the owner reads. Nobody is named or measured by this change.
