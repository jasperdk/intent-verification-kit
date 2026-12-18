# owner-step-publishing

## Intent

An owner step (`approve`, `accept`, `verdict`, `fidelity --review`, `override`) publishes the decision it recorded through one fixed route: git, a remote named `origin`, the `gh` program, a pull request and the label `owner-step`. The only other choice is `--no-pr`, which prints the commands. A project on another host, or one that commits owner steps straight to its main branch, gets no help and must repeat `--no-pr` on every step.

This capability makes the route a setting in `openintend/config.yaml`: GitHub as today, none, or a command of the project's own that is handed the step as JSON. Success is that a project on any host can have its owner steps published the way it works, that a project which sets nothing sees no difference, and that an agent cannot, without the owner's label, change how the owner's decisions are published.

## Domain Context

- **Owner step:** a command only the owner runs at an interactive terminal, which records a decision and then publishes what it wrote. The canonical capability `decision-prompts` describes it under "An owner step opens its own pull request".
- **Publish route:** how an owner step publishes: `github`, `none` or `command`.
- **Publish command:** a shell command, named in `config.yaml`, that an owner step runs to publish what it wrote.
- **Step payload:** the JSON a publish command reads on stdin.
- **The `owner-step` label:** the label the CI guard reads as the owner's own pull request; only the owner adds it, or the `github` route in a run where the owner answered.

## Outcomes

### Outcome: The publish route is a setting
`publish.via` in `config.yaml` is `github`, `none` or `command`. `github` is today's behaviour: a branch cut from the default branch and a pull request labelled `owner-step`; the printed commands without a remote `origin`; and, with one, a step that stops before it asks when git or `gh` cannot publish, as the capability `decision-prompts` says. `none` records the decision and prints the commands, as `--no-pr` does today. `command` runs the command named in `publish.command`. Without `publish.via` the route is `github`. `--no-pr` still means `none` for one run, whatever the setting. *My call:* the key is `publish.via`, and the command is `publish.command`, so `strict-config` checks both like the other keys.

### Outcome: A publish command gets the step as JSON on stdin
The payload carries a `version`, the step, the changes it recorded on, the files it wrote (relative to the project root), the commit subject and the commit body the `github` route would use, and the branch name it would use. The command runs from the project root, once per run, after every record is written. *My call:* the written files stay in the checkout as written; the command decides what to do with them, and the step neither restores nor removes them.

### Outcome: The outcome of a publish command is reported
The step prints the command's exit code and the end of its output. A command that exits other than `0`, cannot be started or runs out of time is reported as not published, with what it printed. The decision stays recorded whatever the command does, and the step's exit code is the decision's, as today. *My call:* a publish command has the time limit of a check (`verify.timeout_seconds`).

### Outcome: The setting is checked
`validate` reports a `publish.via` that is not one of the three, `via: command` without
a `publish.command`, a `publish.command` that is not a non-empty string, and a key under
`publish:` that is neither `via` nor `command`, as errors with their line. For a key that
looks misspelled it names the one that was probably meant. An owner step also stops on
such a key before it asks anything; `--no-pr` still works.
*My call:* a misspelled key was a warning, and the step then published by the default
route: `vai: none` opened a pull request the project had turned off. An older version
now refuses a key that a newer one adds here, which is better than publishing the wrong
way.

### Outcome: An agent cannot change the route
The CI guard reports a finding when a pull request changes `publish.via` or `publish.command`, or adds, changes or removes a repository file that the base's or the head's `publish.command` names, unless the pull request carries the owner's `owner-step` label. A file is named when a word of the command is the path of a file in the repository, or the command is `npm run <script>` or `npm <script>` (then `package.json` is named). This is the rule of the change `event-commands`, and it holds whichever of the two changes is built first. Removing the `publish` map is a finding too, since it changes the route back to `github`.

### Outcome: The README has a recipe for one other host
`README.md` and the documentation page for `config.yaml` describe `publish:`, the three routes, the payload with an example, the guard finding, and that the command runs with the owner's permissions. They give one recipe for another host: a GitLab merge request opened with `glab` from the payload. *My call:* GitLab, as the most common other host; the recipe is documentation and is not run by a check against GitLab.

## Constraints

### Constraint: Publishing only after a person answered
A publish command runs, and the `github` route publishes, only at the end of a run in which a person answered at an interactive terminal and a decision was recorded. No command or option runs the publish command on its own, so an agent cannot use the tool to run it.

### Constraint: A project without the setting behaves as before
With no `publish` key, every owner step, `--no-pr`, `validate` and the guard give the same output and exit codes as today.

### Constraint: The owner's label stays unforgeable
The CI guard still tells an owner's pull request from an agent's by the label `owner-step`, which only the owner adds. *My call:* the label and the branch prefix `owner-step/` stay fixed, not settings, as the issue proposed: the guard workflow matches the label by name, so a label set in `config.yaml` would need a guard that reads it from the base branch, for little gain. A project that wants other names publishes with a `command`.

### Constraint: Records are written before publishing
A publish command runs only after the step has written everything it records, so a command that fails, hangs or is stopped cannot leave a step half recorded.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`. Git, `gh` and a publish command are programs the tool runs, not dependencies.

## Out of Scope

A CI guard workflow for hosts other than GitHub Actions. A configurable label or branch prefix for the `github` route. A plugin interface in JavaScript. A hook rule for `config.yaml`: as for the zones and the event commands, the guard is the check that binds. Laying the record onto the default branch's tip for the `command` route, and waiting for an open owner-step pull request there: both stay with `github`. Retrying a failed publish command.

## Ethical Considerations

The people affected are owners, whose decisions are published in their name, and anyone who relies on those decisions reaching the main branch unchanged. A publish command runs with the owner's permissions at the moment the owner acts, so an agent that could plant or change it could act as the owner; that is why changing the route, the command or a file it names is a finding only the owner's label waives. Code a named file reaches indirectly is beyond what the guard sees, which the README states so that an owner keeps a publish command self-contained. A command can push straight to a main branch with no pull request; that is the project's choice, and the decision is still recorded with the owner's name and checked by its gates and the ledger as before. A publish command that silently fails would leave a decision recorded but unseen, which is why its outcome is always printed.
