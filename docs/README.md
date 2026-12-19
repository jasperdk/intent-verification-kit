# Documentation

The [README](../README.md) is the overview: what Intent Verification Kit is, how to install it, the
workflow in brief, the commands and the limits. These pages hold the detail.

| Page | What it holds |
|---|---|
| [workflow.md](workflow.md) | Who writes which files, when a design or a task list is worth writing, risk classes, zones, and the gates of a change |
| [intents-and-specs.md](intents-and-specs.md) | Intent files, specs (finding the scenarios, scenario classes, change coverage) and deltas |
| [decisions.md](decisions.md) | Decisions about how the software is built: writing one in `design.md`, the records `archive` publishes under `ivk/decisions/`, their checks, superseding one and finding them |
| [rules.md](rules.md) | Rules stated once in rule sets (`ivk/rules/`, `ivk/contexts/<context>/rules/`): what is in scope, what `approve`, `status`, `show` and `verify` show, an unchecked rule, how a rule is changed |
| [contexts.md](contexts.md) | Grouping capabilities into contexts (`ivk/contexts/`): the layout, the context file, moving a capability with `place:`, what `validate` checks and what protects them |
| [file-formats.md](file-formats.md) | The project layout, `config.yaml`, `capability.yaml`, `change.yaml`, the fidelity report, `verify.yaml`, the checked state, `loop.yaml` and the ledger |
| [commands.md](commands.md) | Exit codes and unreadable files for every command, the command table, and how an owner step opens its own pull request |
| [commands/](commands/) | One page per command: [init](commands/init.md), [new](commands/new.md), [validate](commands/validate.md), [gate](commands/gate.md), [status](commands/status.md), [loop](commands/loop.md), [block](commands/block.md), [instructions](commands/instructions.md), [show](commands/show.md), [approve](commands/approve.md), [verify](commands/verify.md), [accept](commands/accept.md), [archive](commands/archive.md), [verdict](commands/verdict.md), [ledger](commands/ledger.md), [decisions](commands/decisions.md), [hooks](commands/hooks.md), [skills](commands/skills.md), [hook](commands/hook.md), [guard](commands/guard.md), [override](commands/override.md) |
| [library.md](library.md) | What is public, the library's functions and types, and the JSON Schemas of the file formats and of every `--json` output |
| [loops.md](loops.md) | Running a change as a loop, the recipes, and the limits of the loop |
| [hooks.md](hooks.md) | What the hooks are and refuse, the harnesses covered, and the limits of the hooks |
| [temp-folders.md](temp-folders.md) | What a run leaves in the system's temporary folder, the one folder left on purpose, what can still be left, and the sweep of ivk's old leftovers |
| [ci.md](ci.md) | What CI runs, the time it saved, the guard workflow and the `owner-step` label |
| [old-project.md](old-project.md) | A project of a version from before the rename: moving it to `ivk/`, what the hook and the guard do meanwhile, and how older intents are read |
| [earlier-workflow.md](earlier-workflow.md) | Changes opened before the intent-driven workflow: their workflow is removed, and this is how to read what it recorded |
| [not-built-yet.md](not-built-yet.md) | What is designed but not in the CLI |
| [release-notes.md](release-notes.md) | What each published version brings, what it does not do, and how to install it |
| [development.md](development.md) | Building and testing Intent Verification Kit, the invariant tests, this repository's hook setup, task issues, releasing, the landing page and the evals |

[superpowers/](superpowers/) is history, not current documentation: dated design specs
and implementation plans, kept as they were written.
