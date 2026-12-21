# openintend

## Intent

Coding agents build whatever they are given, quickly and confidently. Spec-driven
tools give them a durable specification to work from, but the person then approves
the agent's behaviour in detail and still has to trust that what was built matches
what was meant. Intent-driven development moves the person's decision to the intent:
what must be true once the work is done, and the limits it must respect.

This tool follows intent-driven development inside a repository: a small CLI plus a
folder of Markdown and YAML. A person approves an intent; the agent derives a spec
whose checks the tool runs; the tool archives only work whose checks pass, and by
default asks a person to accept the result only when there is something left to judge;
a ledger records what was decided and, from a person's later verdict, how often the
work met the intent. It succeeds when a team can run a change from intent to archive
with every human decision recorded and every result checked, and when this
repository's own development is run that way.

## Domain Context

- **Capability:** a named area of behaviour, with its canonical intent and spec under
  `openintend/intents/<capability>/`.
- **Intent:** what a person asks for: Intent, Domain Context, Outcomes, Constraints,
  Out of Scope and Ethical Considerations. It holds no scenarios.
- **Spec:** the agent's criteria, scenarios and checks that show the intent is met.
- **Check:** a shell command in the spec; exit code `0` means it passed.
- **Change:** a folder holding one piece of work: its intents or deltas, its specs,
  its verify runs, its loop record and the owner's decisions.
- **Delta:** the part of a change's intent or spec that differs from the canonical
  one.
- **Risk class:** `low`, `standard` or `high`; decides what an intent must contain and
  whether a person accepts the result.
- **Gate:** the check before a step that says whether it may proceed.
- **Owner:** the person who approves intents, accepts results and gives verdicts.
- **Implementer:** whoever builds the change, recorded as `human` or `agent:<name>`.
- **Approval:** the owner's recorded decision that an intent is right, bound to the
  version approved.
- **Acceptance:** the owner's recorded decision on a verified result, by default asked
  only at `high` risk and only when something is left for a person to judge.
- **Verdict:** the owner's later judgement of an archived result in use: `met`,
  `partly` or `missed`.
- **Ledger:** the append-only record of archived changes and verdicts.
- **Archive:** closing a change by merging its intents and specs into the canonical
  ones and writing its ledger line.

## Outcomes

### Outcome: Intent lives in the repository
Each capability's intent is a Markdown file under `openintend/intents/`, with its spec
beside it, in a format people and agents can both read.
*My call:* the old criterion required the six elements of the published framework. The
intent-driven format keeps four of them and replaces Success Criteria and Validation
with Outcomes, Out of Scope and the spec; this outcome no longer claims the
framework's set.

### Outcome: Every change follows one workflow
Every new change goes from intent through approval, spec and build, verify and, where
asked, acceptance, to archive, and archiving merges the change's intents and specs
into the canonical ones.
*My call:* the old criterion named the earlier workflow's steps (intent, design,
tasks, fidelity, archive). Those changes still close as `governed-workflow` says.

### Outcome: A person's decisions are enforced by gates
No change is built on or archived without the owner's current approval of its intent.
By default, a high-risk change with something no check shows is not archived without
the owner's acceptance; `risk-policy` lets a project ask for an acceptance more or less
often. Editing what was approved makes the approval stale.
*My call:* replaces "Red gates are enforced". Dials are not built, so the gates are
described by what they require, not by a colour.

### Outcome: Every archived change is checked and recorded
A change is archived only when its checks pass, and the ledger gets one line per
archived change with what the agent did and, later, the owner's verdict. The same
rules apply to human and agent implementers.
*My call:* replaces "Every archived change is measured", which recorded four fidelity
scores. Intent-driven changes are measured by their checks and the owner's verdict; the
scores survive only on lines of the earlier workflow.

### Outcome: What is asked scales with risk
The risk class decides what an intent must contain and whether a person accepts the
result, so that by default a `low` change needs only Intent and one outcome or
constraint.

### Outcome: The tool is built with itself
Every capability after the seed is delivered as a change in this repository, using
each command from the change after the one that introduced it. A step done by hand
after its command exists is listed as a deviation in the change's pull request.

### Outcome: Wrong usage exits 2 for every command
A command called the wrong way exits `2`, also when the mistake is found before the command runs: no command or an unknown one, an unknown option, a missing or extra argument, or an option without its value. The message says what is wrong, and `--json` gives the same error object as for the commands' own usage errors. `--help` and `--version` still exit `0`. So `loop`, where `1` means keep working, and `gate`, where `1` means closed, never read a typo as an answer. The README and the command documentation say so.

## Constraints

### Constraint: No OpenSpec dependency
The tool does not depend on OpenSpec at runtime, at build time, or as a host for its
schemas or file formats. OpenSpec is prior art only.

### Constraint: Platform
TypeScript on Node 26 or later, ESM, published to npm as one package with a
command-line binary.
*My call:* the package and binary names are left out here; `product-name` decides
them.

### Constraint: Minimal dependencies
Runtime dependencies are `commander` and `yaml`. Tests use `vitest`.

### Constraint: Plain files only
All state lives in plain files under `openintend/` in the user's repository. No
database, no telemetry, and no network calls of the tool's own. Publishing an owner's
decision runs the user's own `git` and `gh`, or the command the project names in
`publish.command`; a project can also turn it off. The event commands a project names
under `on:` are its own too.
*My call:* the old text named `git` and `gh` alone. Since `publish-providers` they are
only the default route.

### Constraint: Agent-drivable
Every read command has deterministic output, and every one except `guard` and
`skills status` has a `--json` form.

### Constraint: Failures are clear and leave nothing half-written
A command run outside a project, or on a missing item, prints one clear line saying
what is wrong and one saying what to do next, and exits with a usage error. An archive
that is refused publishes nothing: when it ran the checks it records that run in the
change's `verify.yaml` and `fidelity.md`, and otherwise it writes nothing.
*My call:* this was a line of the old Validation element; it states behaviour, so it
becomes a constraint.

### Constraint: No temporary folder is left behind
Every `ivk` command, and the repository's scripts (`scripts/archive-job.mjs`,
`scripts/prepublish.mjs`) and its eval runner, removes every folder and file it
created under the system temp folder before its process ends: on success, on a refusal
(exit `1`), on wrong usage (exit `2`), on a thrown error and when it is interrupted by
SIGINT or SIGTERM. What a killed process left, ivk removes later: at the start of each
of these that creates a temporary folder, it sweeps its own leftovers older than a day.
The sweep never fails a run, slows it noticeably or changes its exit code or output.
*My call:* "created" covers what the process makes and what a program it starts for its
own work makes, such as `git`. What a project's own checks, run by `verify`, or the
agent under test in an eval leave there is theirs.
*My call:* ivk's names are its own prefixes, kept in one list: `ivk-` and a word. The
sweep takes only entries directly under the temp folder with one of them, owned by the
current user and last modified (the entry's own modification time) more than 24 hours
ago; it never follows a link. A run that holds a folder longer touches it at least hourly. Hooks do not sweep. A failure to remove
is ignored, and the test suite's folders and a project's own are never swept.
*My call:* the one folder handed to the caller is the copy of the owner's files that an
owner step keeps when it cannot put them back itself. It is named `ivk-before-`, which is
not in the list, so it is never swept; the step prints its path and the commands that
restore from it.
*My call:* SIGKILL and a machine that stops leave folders until the next sweep; for a
verify tree the detached watcher still removes it at once. An eval workspace the system
will not let go of (`EBUSY`, `EPERM`) after retries stays until the sweep, and the
runner names it.
*My call:* the test suite's own folders are not in this constraint: removing them is a
convention for the repository's tests in `CLAUDE.md`, not a promise of the tool.

## Out of Scope

Dials (Red, Amber, Green) and earned autonomy: no step's control level moves on the
record of past changes. Reporting the verdict rate is `verdict-evidence`'s business
and changes no gate. Intent hierarchy, inheritance and promotion: not built before
duplication shows a need. Fidelity as a percentage for intent-driven changes. A second
agent that verifies the work inside the product. Deployment and anything after
archive. Claiming to be the reference implementation of
[Intent-Driven Development](https://intentdrivendevelopment.org): the tool follows it
and says where it differs. The product's name and spelling, which `product-name`
decides.
*My call:* the old constraint "Spelling" ("The name is `OpenIntend` / `openintend`
everywhere") is retired, because the owner has renamed the product and
`product-name` owns the name. The old criterion "Autonomy expands only on evidence"
is retired, because dials and earned autonomy have been a non-goal since the
workflow's design of 2026-11-23.

## Ethical Considerations

The tool measures the work of people as well as agents. A ledger could be turned into
a per-person performance record, which would discourage honest judgement and harm the
people measured. The ledger therefore records only `human` or `agent:<name>`, and a
verdict records no name. Approvals and acceptances do record who decided, because
accountability is their purpose.

The tool can create false assurance. Owner-only commands need an interactive
terminal, and the hooks and the guard refuse an agent's attempt to record a decision,
but none of this proves that a person acted: an agent with shell access can still
write a record, and the guard binds only when the hosting service requires it. A
passing check proves only what its command tests, and the agent writes both the
scenario and the check. The documentation states these limits plainly rather than
presenting gates as tamper-proof.

Whether the work serves its real purpose is judged by a person, in the intent before
the work and in the verdict after it, never by an agent. Deciding what should exist,
and whether it should, stays with people.
