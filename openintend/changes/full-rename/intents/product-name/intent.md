# product-name

## Intent

The product is Intent Verification Kit and its command is `ivk`, but every project still keeps its files in `openintend/`, and other old names live on. A newcomer meets two names for one thing.

After this change there is one name wherever the tool is used. Nobody outside this repository uses the tool yet.

## Domain Context

- **Old name:** "OpenIntend", `openintend`, and names built on it.
- **Project folder:** holds a project's configuration, ledger, intents and changes.
- **Current use:** what the tool reads, writes, prints or is started by, and its documentation.
- **History:** ledger lines, archived changes, dated documents and eval results.

## Outcomes

### Outcome: One name for the product and the command
The product is Intent Verification Kit. The command and the package are `ivk`, and the variables start with `IVK_`. *Owner decision (2026-12-08):* if npm has given `ivk` away, the package is `intent-verification-kit`.

### Outcome: The project folder is ivk
Every project keeps its files in `ivk/`, and the tool reads no other folder. *Owner decision (2026-12-11):* a full rename, folder included, instead of keeping `openintend/` as decided on 2026-12-08. *My call (recommended):* `ivk`, the word people already type.

### Outcome: No current use of the old name is left
The old command, variables, markers, guard workflow, skill, eval arm and the capability `openintend` get the new name. It stays only where the tool must recognise it: to refuse it, read history or guide an old project.

### Outcome: An old project is told how to move
In a project with the old folder every command stops with one message: what to rename and what to run then. Two go on, so that the move can be made: the hook protects the old folder, allows the rest and lets the agent stop, and the guard judges the move. *My call (recommended):* no alias and no migration command. What is lost: an old project's scripts stop working until somebody moves it.

### Outcome: The move is judged like any pull request
The guard accepts one move, from the old names to the new: the whole folder, and in it the capability `openintend` as `ivk`, its files unchanged. It judges every file as if nothing had moved, so any other change counts as before.

### Outcome: The README says what the product was called
`README.md` says once, near the top, that the product was called OpenIntend.

### Outcome: A check keeps the old name out
A check fails, naming file and line, when a current use of the old name comes back.

## Constraints

### Constraint: Every decision survives the move
Approvals, acceptances, the ledger's chain and open gates are the same after the move. Nobody approves anything again.

### Constraint: History keeps every byte
No ledger line, archived change, dated document or approved file of another open change is edited.

### Constraint: No moment without protection
The guard and the hook protect the folder under both names until the move is done.

### Constraint: Every process rule holds under every name
No name, path or runner of the CLI, old or new, lets an agent record an owner's decision or override an approved file.

### Constraint: Older intents mean the new names
Where another binding intent or spec says `openintend`, it means what has that place now. Where it promises that the old name keeps working, this intent replaces it.

### Constraint: Nothing else changes
No option, exit code, file format, gate or rule changes.

## Out of Scope

Publishing the package. Rewording other intents and specs. Links in dated documents into the old folder.

## Ethical Considerations

Rewriting history to match a new name would mislead whoever checks an earlier decision.
