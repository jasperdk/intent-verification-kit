# project-readme

## Intent

A person or an agent who opens `ivk/` finds intents, contexts, rule sets, decision records, changes and a ledger, and nothing that says what the project is for or how those parts fit together. To learn that, they read folder after folder. An agent starting a change usually reads none of it, and builds without knowing the rules or decisions that apply. Other tools keep a constitution file that a person writes and nobody keeps current.

This capability gives `ivk/` a README that the tool writes and keeps current. It says what the project is for, then lists the project's rules, its contexts and capabilities, and its current decisions, one line each. Success means that one short file tells a newcomer or an agent what is being built and under which rules. The file never disagrees with the canonical files, and the owner writes and approves nothing new for it.

## Domain Context

- **Project README:** `ivk/README.md`, the overview this capability adds.
- **Purpose:** what the project is for, in the owner's words. It is the `## Intent` section of the project rule set (`ivk/rules/intent.md`).
- **Canonical files:** the intents, specs, context files, rule sets and decision records. Only `ivk archive` writes them.
- **Stale:** a project README that differs from what the tool writes from the canonical files.

## Outcomes

### Outcome: The README gives the overview
`ivk/README.md` holds, in this order:
- the purpose;
- the rules of each rule set: each rule's name and the first sentence of its text;
- each context with its purpose, and each capability with one line, under its context or in the flat layout;
- each current decision record, by name and where it applies.

Each entry links to the file it comes from. *Owner's choice:* a capability's line is the first sentence of the `## Intent` section of its intent.

### Outcome: The purpose is the owner's, approved once
The purpose is the `## Intent` section of the project rule set, which the owner approves like any intent. *Owner's choice:* this adds no new file and no new approval. When a project has no project rule set, its README says where the purpose is written.

### Outcome: The tool writes it and keeps it current
`ivk init` writes the README, and running `init` again rewrites a stale one. `ivk archive` and `ivk archive --undo` rewrite it from the canonical files they leave behind. The README names the format it is written in. When the tool writes a newer format, archive leaves the README as it is and says so, so that a change to the format can archive in its own pull request, and only `init` rewrites it after that. Once that version is on the default branch, `ivk status` tells the agent of the next change to run `init` in its own pull request. Its text depends only on the canonical files: it holds no date, no open change and nothing specific to a machine.

### Outcome: A stale README is reported
`ivk validate` warns when the README is stale or missing, and names the command that rewrites it. *Owner's choice:* this is a warning, not an error, so that a new version of the tool that writes the README differently breaks no project.

### Outcome: Nobody edits it by hand
The hooks refuse an edit of `ivk/README.md`. The guard fails a pull request that changes it to anything other than what the tool writes from that pull request's canonical files. The `owner-step` label never waives that finding, and no finding the label does waive, such as one for a path in a `force_high` zone, turns it off.

### Outcome: Agents are told to read it
The instructions block that `init` writes into `AGENTS.md` tells an agent to read `ivk/README.md` before working on a change.

### Outcome: The documentation describes it
The README and the documentation pages describe the project README: what it holds, where each part comes from and what writes it.

## Constraints

### Constraint: An empty project gets a valid README
A project with no capability, rule set, context or decision gets a valid README that says each of them is empty, and every command still works.

### Constraint: No new step for a person
No command, option, question or approval is added for a person.

### Constraint: Decisions already made keep their state
Writing or rewriting the README closes no gate, ends no approval or acceptance and changes no ledger line.

### Constraint: Nothing gets weaker
The hooks, the guard and the ledger check still protect every file they protect today, in the same way.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

*Owner's choice:* open changes, or what is being built right now, are left out: they change with every `ivk new`, and `ivk status` already shows them. A purpose written in the README itself. A summary line added to the intent format. Ids and states of items, which the change `item-states` adds; the README may show them later. A README per context. Rewriting this repository's root `README.md`.

## Ethical Considerations

The people affected are newcomers, agents and the owner. A summary can mislead: a first sentence that summarises badly, or a rule shown without its full text, can be taken as the whole. To limit that, each line links to the file it comes from. The README is never the source of a decision: approvals, rules and checks are read from the canonical files, never from the README. Because only the tool writes it, nobody can use it to state rules or a purpose the owner did not approve.
