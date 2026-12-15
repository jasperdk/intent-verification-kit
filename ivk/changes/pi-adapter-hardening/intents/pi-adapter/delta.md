# Delta: pi-adapter

## ADDED Outcomes

### Outcome: The tool-call check reads a path the way Pi does
The file an `edit` or `write` call names is resolved as Pi 1.10's tools resolve it (`resolvePath` and `normalizePath` in Pi's `utils/paths.js`), in every form Pi accepts, so a protected file is refused whichever form names it. A form the check cannot resolve as Pi does is refused. The tests hold, for each form Pi accepts, the file Pi's own resolution gives. *My call (recommended):* the forms Pi converts only on Windows are converted the same way when the check runs on Windows, and tested with the platform given to the resolver, since CI does not run on Windows.

### Outcome: The settings reader reads an entry the way Pi does
Whether `.pi/settings.json` turns the extension off is decided after the normalisation Pi applies to each `extensions` entry before matching it, with Pi's matching rules. An entry whose form or separators the reader cannot match exactly as Pi does counts as turning the extension off: the hook refuses writing it, `ivk hooks status` reports the checks as turned off, and the guard reports it.

## MODIFIED Outcomes

### Outcome: The documentation names the limits
The hooks page lists Pi as covered, the version the adapter was written against, and what stays
open: an untrusted project and `--no-extensions` load no check, Pi has no sandbox, so a program
the agent runs can write any file, and Pi loads every extension under `.pi/extensions/`, so one
the agent adds there runs from Pi's next start.
