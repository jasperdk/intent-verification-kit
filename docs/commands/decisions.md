# `ivk decisions [--context <context> | --change <change>] [--all] [--json]`

Lists the [decisions](../decisions.md) `ivk archive` published, and reads only.

| Form | Prints |
|---|---|
| `ivk decisions` | the current decisions of the project, then of each context |
| `ivk decisions --context <context>` | the current decisions that apply in a context: its own and the project's |
| `ivk decisions --change <change>` | what an open change adds, supersedes and removes, then the current decisions where it applies |
| `--all` | also superseded and removed records, each with its successor or the change that removed it |
| `--json` | the same as JSON |

One line per decision: its [id](../intents-and-specs.md#ids-and-states) in its scope (`D<n>`,
in the order the ledger published the records, then their paths; never written in the
record or in another file), its name, where it applies, the change and date it was published
with, the number of its checks, the rule it gives the reason for, and with `--all` its
successor:

```text
D2 Parse YAML with the yaml package (project): change yaml-parser, 2026-12-20, 1 check(s)
D1 Billing reads no checkout code (context billing): change billing-split, 2026-12-21, 1 check(s)
D1 Parse YAML by hand (project): change start, 2026-11-01, 1 check(s); superseded by Parse YAML with the yaml package (change yaml-parser, 2026-12-20)
```

With `--change`, the lines start with `adds`, `supersedes … by …`, `removes` and `current`.

With `--json`: `{ "current": [...] }` (with `--all` also `"all"`), with `--context` also
`"context"`; with `--change`: `{ "change", "adds", "supersedes", "removes", "current" }`.
A record is `{ id, name, scope, change, date, checks, path, state }` (`id` absent for a record without one), `state` one of `current`,
`superseded` and `removed`, with `superseded_by`, `removed_by` and `rule` where they apply.

Exit `0`; `2` for a context the project does not have, a change that is not open, or both
options at once.
