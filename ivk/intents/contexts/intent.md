# contexts

## Intent

Every capability is a folder directly under `ivk/intents/`. This repository has 51 of them in one list, and each intent explains the same terms again under Domain Context. A large project has several teams and several areas with their own language, and nothing in the layout says which capabilities belong together, where their code lives or who has to read what.

This capability lets a project group its capabilities into contexts, in the sense of a bounded context: an area with its own language and its own code. Success is that a team finds everything about its area in one folder, an agent working in one area reads that area only, and a project that wants no contexts sees no difference.

## Domain Context

- **Context:** a named area of a project with its own language, its own capabilities and the paths its code lives at, in the folder `ivk/contexts/<context>/`. Technical topics such as the build and CI can be a context of their own, for example `platform`.
- **Context file:** `context.md` in that folder: what the context is for, its language and its paths.
- **Language:** the terms of a context, each with its meaning there.
- **Paths:** the patterns that say which files of the repository belong to a context.
- **Flat layout:** capabilities under `ivk/intents/`, as today.
- **Move:** taking a capability from the flat layout into a context, from one context to another, or back, with its text unchanged.

## Outcomes

### Outcome: A capability can live in a context
A capability under `ivk/contexts/<context>/intents/` is a canonical capability like one in the flat layout: every command reads it, checks it and publishes to it in the same way.

### Outcome: A context says what it is
The context file states the context's purpose, its language and its paths. `ivk validate` reports a context file it cannot read, a path that two contexts claim, and a capability name that exists twice.

### Outcome: A capability keeps its name wherever it lives
A change names a capability by its name alone, and the tool finds where it lives. *My call:* capability names are unique in the whole project, not per context, so that a move changes no name, no file of an open change and no decision already made.

### Outcome: Contexts change only through an approved change
A context is created, its context file altered and a capability moved only by `ivk archive` of a change whose approved files say so. `ivk approve` shows each of them, and the ledger line of the change records them.

### Outcome: The context's language reaches its capabilities
`ivk show` and the summary `ivk approve` prints give the language of a capability's context with it, and an intent in a context has to explain only the terms it adds. *My call:* for a capability in a context, the context's language meets the requirement for Domain Context.

### Outcome: A change says which contexts it touches
`ivk status <change>` and `ivk show <change>` name the context of each capability the change touches.

### Outcome: The documentation describes contexts
The README and the documentation pages describe the layout, the context file, how a capability is moved and what `validate` checks.

### Outcome: A capability has one canonical place
The guard reports any canonical copy of a capability outside its recorded place, in the flat layout or in a context, also in a pull request that archives a change to that capability.

### Outcome: The layout folders are named exactly
The guard reports a file under `ivk/` whose path differs from `ivk/contexts/` or `ivk/intents/` only in case, also in a project that has neither folder on the base branch.

### Outcome: Undo keeps the default branch's records in a context
`ivk archive --undo` refuses to take back a canonical file that is as it is on the default branch for a capability in a context, as it does for one in the flat layout.

### Outcome: Archive refuses an invalid context file
`ivk archive` refuses a change whose context file `ivk validate` reports as an error, such as one under a name that is not a context name, and publishes nothing.

## Constraints

### Constraint: Without contexts nothing changes
In a project without `ivk/contexts/`, every command prints and writes what it does today. Both layouts can be used in one project.

### Constraint: A move alters no text and ends no decision
A move leaves the capability's intent, spec and stored risk exactly as they were, and no approval or acceptance of another open change ends because of it.

### Constraint: Nothing gets weaker
Everything that protects the canonical files of the flat layout today, in the hooks, the guard and the ledger check, protects the files under `ivk/contexts/` in the same way.

### Constraint: Existing records stay valid
Every ledger line, archive folder and open change written before this change is read as before.

### Constraint: No new step for a person
No command, option or question is added for a person.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Rules that a context's capabilities inherit and decisions recorded per context: the changes `inherited-rules` and `decision-records` add them. Which context may depend on which: that is a decision with a check, not part of the layout. Moving this repository's own 51 capabilities into contexts, which is a change of its own once this is built. Contexts inside contexts. The same capability name in two contexts. Changes and the ledger stay at the root of `ivk/`, because a change can touch several contexts and the ledger is one chain. Naming who owns a context: a project does that with its hosting service.

## Ethical Considerations

The people affected are the teams whose work a context groups, and the owner who approves it. A boundary can be drawn to keep people out of an area or to hide what belongs together; the context file is plain text that everyone can read, and it names no person. A move could be used to take a capability out from under what protects or binds it, which is why a move needs an approved change, is shown to the owner and is recorded in the ledger.
