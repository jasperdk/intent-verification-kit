# Record hardening

## Intent

Intent Verification Kit decides from plain files, and three small weaknesses in how it reads, writes and describes them let wrong states through. `verify.yaml` is read loosely: a run counts when five of its fields have the right type, so a run whose `ok` disagrees with its own counts, or one with fields missing, is accepted and can open the archive gate. Records are written in place, so a write that is interrupted can leave half a file, and the next command reads a broken or shortened record. And there is no way to see which checks a change would run without running them, so an agent or an owner who wants to know what `verify` covers has to read the spec by hand. Alongside these, some help text still describes the workflow as it was: `gate` lists steps that `flow: 2` does not have.

Success is that a record Intent Verification Kit accepts is whole and agrees with itself, that an interrupted write never leaves a broken record, that the checks of a change can be listed without being run, and that the help text matches what the commands do.

## Domain Context

- **Record:** a file of a change or of the project that only the CLI writes or that carries approvals: `change.yaml`, `verify.yaml`, `loop.yaml` and `openintend/ledger.jsonl`.
- **Run:** an entry under `runs:` in a change's `verify.yaml`.
- **Strict reading:** every field of every entry is checked for presence, type and agreement with the others, as `loop.yaml` is read today.
- **Atomic write:** a write after which the file holds either all of the old content or all of the new, whatever interrupts it.
- **Check list:** the distinct check commands of a change's merged spec, each with the items it serves.

## Outcomes

### Outcome: A verify record that is not whole is refused
`verify.yaml` is read strictly. A run with a missing or mistyped field, or one whose `ok` disagrees with its counts, makes every command that reads the file exit `2` with a message that names the run and what is wrong with it.

### Outcome: An interrupted write leaves the old record
Every record is written atomically. A command that is killed or fails while writing leaves the record as it was before.

### Outcome: The checks of a change can be listed without running them
`openintend verify <change> --list` prints the check list and runs nothing. It has `--json`, writes no file and records no run.

### Outcome: Help text describes the commands as they are
The help text of `gate`, `approve` and `archive` and the package description match the workflow the commands implement, and a test fails when the steps named in help differ from the steps the code knows.

## Constraints

### Constraint: Valid records stay valid
Every `verify.yaml`, `loop.yaml` and `change.yaml` that Intent Verification Kit wrote itself, in open and archived changes, is read as before. Strict reading accepts the fields added by the change `check-evidence` and the runs written before it.

### Constraint: Decisions and exit codes are unchanged
Apart from refusing a record that is not whole, what each command accepts and refuses, and its exit codes, are the same as before.

### Constraint: Listing has no effect
`--list` leaves the project's files, the change's records and the loop untouched.

### Constraint: No new runtime dependency
Atomic writes use Node's own modules. The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Reporting unknown and invalid keys in `config.yaml`, which issue #251 proposes as its own change. Making `archive`, which writes several files, resumable after a crash. Having the CI guard or the hook watch `verify.yaml`. A full export of the merged spec. New record formats.

## Ethical Considerations

The people affected are owners and agents' users who rely on a record to mean what it says. The harm this reduces is a decision made on a record that is broken or contradicts itself, such as an archive gate opened by a run that did not pass. The harm to avoid is refusing a record that an earlier version wrote correctly, which would stop work for no reason; that is why every record Intent Verification Kit has written must still be read.
