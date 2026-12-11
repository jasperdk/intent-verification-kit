# Delta: openintend

## MODIFIED Constraints

### Constraint: Plain files only
All state lives in plain files under `openintend/` in the user's repository. No
database, no telemetry, and no network calls of the tool's own. Publishing an owner's
decision runs the user's own `git` and `gh`, or the command the project names in
`publish.command`; a project can also turn it off. The event commands a project names
under `on:` are its own too.
*My call:* the old text named `git` and `gh` alone. Since `publish-providers` they are
only the default route.
