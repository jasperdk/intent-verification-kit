# Delta: record-hardening

## REPLACED Intent

Intent Verification Kit decides from plain files, and three small weaknesses in how it reads, writes and describes them let wrong states through. `verify.yaml` is read loosely: a run counts when five of its fields have the right type, so a run whose `ok` disagrees with its own counts, or one with fields missing, is accepted and can open the archive gate. Records are written in place, so a write that is interrupted can leave half a file, and the next command reads a broken or shortened record. And there is no way to see which checks a change would run without running them, so an agent or an owner who wants to know what `verify` covers has to read the spec by hand. Alongside these, some help text still describes the workflow as it was: `gate` lists steps that `flow: 2` does not have.

Success is that a record Intent Verification Kit accepts is whole and agrees with itself, that an interrupted write never leaves a broken record, that the checks of a change can be listed without being run, and that the help text matches what the commands do.

## MODIFIED Constraints

### Constraint: Valid records stay valid
Every `verify.yaml`, `loop.yaml` and `change.yaml` that Intent Verification Kit wrote itself, in open and archived changes, is read as before. Strict reading accepts the fields added by the change `check-evidence` and the runs written before it.

## REPLACED Ethical Considerations

The people affected are owners and agents' users who rely on a record to mean what it says. The harm this reduces is a decision made on a record that is broken or contradicts itself, such as an archive gate opened by a run that did not pass. The harm to avoid is refusing a record that an earlier version wrote correctly, which would stop work for no reason; that is why every record Intent Verification Kit has written must still be read.
