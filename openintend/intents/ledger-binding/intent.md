# Ledger binding

## Intent

The ledger is Intent Verification Kit's record of what was archived and what a person later said about it. A line says that a change was archived, with its risk and its counts. It does not say what content was published, and nothing ties one line to the line before it. That an archived line or a canonical file was edited afterwards can be seen only by the CI guard, by comparing a pull request with its base branch; the tool itself cannot tell. The ledger also holds what is needed to see whether the risk classes are set right, namely which changes were later corrected and which verdicts were recorded, but no command shows it per class.

Success is that each archive line is bound to the content it published and to the line before it, that one command checks the ledger and the canonical files against each other, and that the owner can read from the ledger how often changes of each risk class needed correcting. The owner can then lower or raise the default risk on evidence instead of by feel.

## Domain Context

- **Ledger:** `openintend/ledger.jsonl`, one JSON line per event, appended only by the CLI.
- **Archive line:** the line `openintend archive` writes for a change.
- **Verdict line:** the line `openintend verdict` writes when the owner records how an archived change turned out.
- **Canonical files:** the `intent.md` and `spec.md` of a capability under `openintend/intents/`, written only by `archive`.
- **Content hash:** a SHA-256 over the content of a canonical file as `archive` wrote it.
- **Chain:** each line carrying the hash of the line before it, so that an edit to an earlier line is found from any later one.
- **Correction:** an archived change that names an earlier one in `corrects`.
- **Correction rate:** for a risk class, the share of archived changes that a later change corrected.

## Outcomes

### Outcome: An archive line names the content it published
The archive line of a `flow: 2` change carries, for each capability the change published, the content hashes of the canonical intent and spec that `archive` wrote.

### Outcome: Each new line is chained to the one before
Every line the CLI appends to the ledger carries the hash of the line before it, verdict lines included.

### Outcome: One command checks the ledger
`openintend ledger --check` reads the ledger and the canonical files and reports, with the line number, every chained line whose predecessor hash does not match and every capability whose canonical files differ from what the latest archive line for it published. It exits `0` when there is nothing to report and `1` otherwise, writes nothing, and has `--json`.

### Outcome: CI runs the check
In this repository the check runs in CI on every pull request and on `main`, and the README says how a project adds it to its own.

### Outcome: The owner sees corrections by risk class
`openintend ledger` shows, for each risk class, how many changes were archived, how many of them a later change corrected, and the verdicts recorded for them. A class with too few changes to say anything shows the counts and no rate.

### Outcome: The README states what the check proves
`README.md` documents the new fields, the check and its limit: a chain inside a repository shows that the ledger and the canonical files agree with each other, and it is evidence against a later edit only when something the editor cannot reach, such as CI on the base branch, runs the check.

## Constraints

### Constraint: Earlier lines stay readable
Lines written before this change are read as before. They are reported as not chained and without content hashes, never as failures, and the chain starts at the first line that carries one.

### Constraint: Only the CLI writes the ledger
The ledger is still written only by `archive` and `verdict`, and the check only reads. No command rewrites or repairs a line that is on the default branch. `archive` may move a branch's own lines, which are not there yet, behind the default branch's lines, and then changes only the hash each holds of the line before it.

### Constraint: Nobody is named
The new fields hold hashes and counts. No person is named in the ledger, and the correction figures are per risk class, never per implementer or per person.

### Constraint: No signing and no new dependency
Hashing uses Node's own modules. There are no keys, signatures or external logs, and the runtime dependencies stay `commander` and `yaml`.

### Constraint: Archive and verdict decide as before
The hashes, the chain and the check change nothing in what `archive` and `verdict`
accept and refuse, or in their exit codes. A failing check does not block them. What
`archive` refuses on a branch that archived before the default branch moved is said by
`lasting-decisions`.

## Out of Scope

Signatures, transparency logs, attestation formats and agent trace formats: none is settled, and each would need a dependency or a service. Proving who wrote a line. Protecting against someone who rewrites the ledger and the canonical files together where no CI runs. Hashes for changes without `flow: 2`. Acting on the correction rate automatically, for example by changing the default risk.

## Ethical Considerations

The people affected are owners and anyone who later reads the ledger as the record of what was approved, checked and published. The harm this reduces is a record that can be changed after the fact without the tool noticing. The harm to avoid is overclaiming: a hash chain in a repository the agent can write to is not tamper-proof, and calling it that would give false assurance, which is why the README has to state the limit in plain words. The correction rate could be turned into a score for whoever did the work. The ledger names no person and the figures are per risk class, and that has to stay so: the rate is there to tune how much oversight a class of change gets, not to rate anyone.
