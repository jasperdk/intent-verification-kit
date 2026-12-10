# Delta: acceptance-binding

## REPLACED Intent

At `high` risk a person accepts a verified result when a row is left unchecked: they judge what no check shows. That acceptance is tied to the merged intent and spec, and to the number of a verify run. It is not tied to the files the person looked at. Code can change after the acceptance, and as long as the checks still pass, `archive` publishes the change with the acceptance on record as if nothing had happened. The rows the person accepted by hand are exactly the ones a new passing run says nothing about. The project's own guard table lists this as a case that nothing catches (`evals/GUARDS.md`, row G10), and the README states it as a limit.

Success is that an acceptance says which state of the files it was made on, and that whoever reads the result afterwards can see whether the archived files are the accepted ones, and if not, what changed. An acceptance then claims what it covers and no more. Nothing here asks a person for anything new.

*My call:* files that changed after an acceptance are shown and counted, and do not close the `accept` gate. The state a run records covers every file of the project, so in a repository where other work is merged between the acceptance and the archive, a gate that closed on any difference would ask the owner again for changes that have nothing to do with the change they accepted. Intent Verification Kit has no record of which files belong to a change, so it cannot tell the two apart. Closing the gate is left to a later change, once the record made here shows how often it would have fired and for what.
