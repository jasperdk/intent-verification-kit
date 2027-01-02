<!-- ivk:readme format 1: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->
# Project overview

What this project is for, the rules it holds to, what it can do and how it is built.
Intent Verification Kit writes this file from the canonical files under `ivk/`, and each line
links to the file it comes from. It is a summary: the linked files are what counts.

## Purpose

No purpose is written yet. It is the `## Intent` section of the project rule set, `ivk/rules/intent.md`, which a change adds: start one with `ivk new <id> --capability rules`.

## Rules

None yet.

## Capabilities

- [acceptance-binding](intents/acceptance-binding/intent.md): At `high` risk a person accepts a verified result when a row is left unchecked: they judge what no check shows.
- [agent-skills](intents/agent-skills/intent.md): An agent in a project that uses Intent Verification Kit is told how to work by the block `ivk init` writes into `AGENTS.md`.
- [approved-archive](intents/approved-archive/intent.md): An archive makes an intent binding for the whole project.
- [build-identity](intents/build-identity/intent.md): Until the kit is published, a project packs it from source and commits the packed file.
- [carried-edits](intents/carried-edits/intent.md): The owner approves a change, then another change is archived, and the first one is asked again, often without a word of its own having changed.
- [change-authoring](intents/change-authoring/intent.md): Starting a change by copying files by hand and remembering their shapes, and finding out where a change stands by asking each gate in turn, make the workflow easy to get wrong and hard for an agent…
- [change-coverage](intents/change-coverage/intent.md): A change can alter what a capability must do while the capability's spec stays as it was.
- [check-evidence](intents/check-evidence/intent.md): `openintend verify <change>` runs every check of a change's spec and records the run in `verify.yaml` as totals: how many checks ran, passed and failed.
- [check-reuse](intents/check-reuse/intent.md): `openintend archive <change>` runs every check of a `flow: 2` change once more before it publishes, even when `openintend verify <change>` passed a minute earlier and nothing has changed since.
- [ci](intents/ci/intent.md): On every pull request and every push to `main`, this repository's CI runs the whole test suite and then `openintend verify`, which runs the checks of every canonical spec.
- [ci-cost](intents/ci-cost/intent.md): The owner asked (issue #776): "You have to optimize the CI build so it runs faster and is spending fewer CI minutes in GitHub." On 23 December 2026: "Minutes matter more.
- [close-in-one-pr](intents/close-in-one-pr/intent.md): A change is finished when it is archived: only then are its intent and spec the canonical ones and its line in the ledger.
- [codex-adapter](intents/codex-adapter/intent.md): A project whose agents run in Codex gets the process rules as text in `AGENTS.md` and the CI guard after the fact.
- [contexts](intents/contexts/intent.md): Every capability is a folder directly under `ivk/intents/`.
- [decision-prompts](intents/decision-prompts/intent.md): Intent Verification Kit asks a person for very little: to approve an intent, sometimes to accept a result, and later to say how well the intent was met.
- [decision-records](intents/decision-records/intent.md): How a change is built is decided in its `design.md`: which structure, which library, which of two ways, and why.
- [decision-words](intents/decision-words/intent.md): Intent Verification Kit asks a person for three decisions on a change: that the intent is right before anything is built, that a verified result may become the source of truth, and later how well…
- [documentation](intents/documentation/intent.md): Intent Verification Kit's `README.md` has grown to 2,502 lines.
- [draft-checks](intents/draft-checks/intent.md): A drafted intent reaches its reviewer unchecked.
- [evals](intents/evals/intent.md): A harness engineer deciding whether to wire OpenIntend into an agent harness has no evidence to decide on: the tests show the CLI works as specified, not that using it gives results closer to what a…
- [event-commands](intents/event-commands/intent.md): Nothing happens outside the repository when a change is approved, verified, blocked, accepted or archived.
- [first-run](intents/first-run/intent.md): A newcomer installs the tool in minutes, then gets stuck.
- [fix-hints](intents/fix-hints/intent.md): An agent that is refused acts on the text of the refusal.
- [governed-workflow](intents/governed-workflow/intent.md): The earlier workflow, the one for changes whose `change.yaml` has no `flow: 2`, asked a person for five approvals and a fidelity review.
- [guard-coverage](intents/guard-coverage/intent.md): The guard in CI and the hook on the agent's machine protect the owner's decisions.
- [guard-hardening](intents/guard-hardening/intent.md): Intent Verification Kit's rules hold where something checks them: a hook that sees an agent's tool calls, and a guard in CI that compares a pull request with its base branch.
- [guided-intent](intents/guided-intent/intent.md): What the person did not think through becomes the agent's guess.
- [harness-choice](intents/harness-choice/intent.md): The package ships one adapter, and `hooks install`, `hooks status`, `skills install` and `init` act for every adapter it ships.
- [inherited-rules](intents/inherited-rules/intent.md): A rule that holds for the whole project has no place to be written once.
- [intent-budget](intents/intent-budget/intent.md): The owner controls a change by reading its intent before approving it, so every extra word costs them time, and nothing tells the agent writing it when there are too many.
- [intent-first-workflow](intents/intent-first-workflow/intent.md): This tool is an experiment in intent-driven development.
- [intent-format](intents/intent-format/intent.md): An intent file is only useful as a governing artefact if people and tools agree on what a complete one looks like.
- [invariant-tests](intents/invariant-tests/intent.md): OpenIntend's promise rests on a few rules that must hold whatever order things happen in: an approval covers exactly what was read, a gate that should be closed is closed, the archive publishes only…
- [item-states](intents/item-states/intent.md): The owner asked: "intents, requirements and decisions should have ids and states, and they should be superseded if they change drastically".
- [ivk](intents/ivk/intent.md): Coding agents build whatever they are given, quickly and confidently.
- [landing-page](intents/landing-page/intent.md): Someone who hears of Intent Verification Kit has no page that says what it is, only a repository.
- [lasting-decisions](intents/lasting-decisions/intent.md): A person makes few decisions about a change, and each should be asked once.
- [ledger-binding](intents/ledger-binding/intent.md): The ledger is Intent Verification Kit's record of what was archived and what a person later said about it.
- [loop-progress](intents/loop-progress/intent.md): `ivk loop` tells a harness whether an agent may stop working on a change.
- [loops](intents/loops/intent.md): Coding-agent harnesses now keep an agent working until a condition holds: a shell loop that feeds the same prompt again, a hook that refuses to let the agent stop, a goal the harness keeps pursuing,…
- [naming](intents/naming/intent.md): Intent Verification Kit is a tool for intent-driven development, but the repository calls the method and its workflow by several names: "Intent-Driven Development", "intent-driven development",…
- [opencode-adapter](intents/opencode-adapter/intent.md): A project whose agents run in opencode gets the process rules as text in `AGENTS.md` and the CI guard after the fact.
- [owner-identities](intents/owner-identities/intent.md): The guard takes the label `owner-step` as proof that the owner made a pull request.
- [owner-only-files](intents/owner-only-files/intent.md): The archive job's workflow and script hold a credential that may push to the default branch, so the guard fails every pull request that changes them, label or not.
- [owner-step-publishing](intents/owner-step-publishing/intent.md): An owner step (`approve`, `accept`, `verdict`, `fidelity --review`, `override`) publishes the decision it recorded through one fixed route: git, a remote named `origin`, the `gh` program, a pull…
- [pi-adapter](intents/pi-adapter/intent.md): A project whose agents run in Pi gets the process rules as text in `AGENTS.md` and the CI guard after the fact.
- [process-hooks](intents/process-hooks/intent.md): Intent Verification Kit's process holds only where something checks it.
- [product-name](intents/product-name/intent.md): The product is Intent Verification Kit and its command is `ivk`, but every project still keeps its files in `openintend/`, and other old names live on.
- [project-config](intents/project-config/intent.md): `openintend/config.yaml` holds a project's settings, but nothing checks it as a whole.
- [project-guidance](intents/project-guidance/intent.md): What an agent is told about each file is compiled into the tool: the templates `new` writes and the text `openintend instructions` prints.
- [project-init](intents/project-init/intent.md): A project adopts Intent Verification Kit today by reading the README and creating files by hand: the `openintend/` folder, `config.yaml`, an empty ledger, and whatever it tells its agents.
- [project-readme](intents/project-readme/intent.md): A person or an agent who opens `ivk/` finds intents, contexts, rule sets, decision records, changes and a ledger, and nothing that says what the project is for or how those parts fit together.
- [public-interfaces](intents/public-interfaces/intent.md): Other tools can drive the CLI through `--json`, but they cannot use OpenIntend's parsers, and nothing states the shape of its files or of that JSON.
- [record-hardening](intents/record-hardening/intent.md): Intent Verification Kit decides from plain files, and three small weaknesses in how it reads, writes and describes them let wrong states through.
- [red-before-green](intents/red-before-green/intent.md): A check counts today when it exits `0`, and nothing shows that it could ever have failed.
- [red-reasons](intents/red-reasons/intent.md): The `red-before-green` capability makes a new item's checks be seen failing before the code exists, and counts any check that ended `failed` as red.
- [replay](intents/replay/intent.md): Since `red-before-green`, a new item counts as seen red when a red run in `verify.yaml` records its checks failing.
- [review-check](intents/review-check/intent.md): The rule that a pull request merges only once the latest review verdict on it says approved at its head commit is written down, but nothing checks it.
- [risk-policy](intents/risk-policy/intent.md): A change's risk class decides which intent sections `validate` requires and whether a person accepts the result; both are settings.
- [risk-zones](intents/risk-zones/intent.md): The risk class of a change is chosen when the change is started, and nothing checks it against what the change then touches.
- [scenario-classes](intents/scenario-classes/intent.md): A spec holds scenarios and constraint checks, and `openintend verify` treats them all alike: each has a command, and the command has to exit `0`.
- [spec-serves](intents/spec-serves/intent.md): A criterion of a spec names the outcomes and constraints it serves on its `Serves:` line, separated by commas.
- [stored-risk](intents/stored-risk/intent.md): A capability's stored risk should say how costly a mistake there is.
- [task-planning](intents/task-planning/intent.md): An intent-driven change asks a person to approve the intent and nothing else.
- [test-runners](intents/test-runners/intent.md): `ivk verify --results <path>` answers a project's canonical test checks from the reports its CI test run already wrote, so no test runs twice.
- [untrusted-pull-requests](intents/untrusted-pull-requests/intent.md): Once the repository is public, anyone can open a pull request.
- [verdict-evidence](intents/verdict-evidence/intent.md): The owner wants fewer human steps, and the ledger already holds the evidence that could justify dropping one: the effective risk of every archived change, which later change corrected it, and the…
- [verdict-sitting](intents/verdict-sitting/intent.md): The verdict is how the owner says whether a change did what was asked, once it is in use.

## Decisions

- [A Codex config the reader cannot read counts as off](decisions/a-codex-config-the-reader-cannot-read-counts-as-off.md) (project): the reader tokenizes the TOML forms Codex accepts for keys, headers, strings and inline tables, and reads anything else as off, also a valid text that leaves hooks on.
- [Coverage candidates are the paths git tracks](decisions/coverage-candidates-are-the-paths-git-tracks.md) (project): when the guard command passes git's tracked paths, the coverage rule judges only those; a direct call walks the folders.
- [Follows are fixed stages of one run](decisions/follows-are-fixed-stages-of-one-run.md) (project): The archive workflow holds its first attempt and each follow as a fixed set of jobs (four attempts of five jobs, then a report job), with the per-attempt values in a one-entry job matrix and the…
- [Gates read the policy from the default branch](decisions/gates-read-the-policy-from-the-default-branch.md) (project): the `intent` and `acceptance` rules a gate follows are read from `origin/HEAD`'s `ivk/config.yaml`, or from the project folders the guard names; the checkout's config only when neither exists.
- [Owner prompts are built once](decisions/owner-prompts-are-built-once.md) (project): what `approve`, `accept` and `verdict` print and offer is one value per step, built beside the step's command with the shared parts in `src/owner-prompts.ts`; the commands write its lines and ask…
- [Signals are the watcher's](decisions/signals-are-the-watcher-s.md) (project): The CLI adds no SIGINT or SIGTERM listener for its temporary folders.
- [The Codex entry finds the project itself and fails closed](decisions/the-codex-entry-finds-the-project-itself-and-fails-closed.md) (project): each Codex entry walks up from the folder Codex runs it in to the nearest folder that holds `ivk/` and `.codex/hooks.json`, hands it to the hook in `IVK_PROJECT_DIR`, and runs the launcher (or the…
- [The guard asks GitHub with gh](decisions/the-guard-asks-github-with-gh.md) (project): the guard command asks the GitHub API through the `gh` program, synchronously, and only when the label is on and the base branch names owners; `guard()` stays pure.
- [The project README is derived, never a source](decisions/the-project-readme-is-derived-never-a-source.md) (project): `ivk/README.md` is rendered only from canonical files, and no command takes anything from it but its format line.
