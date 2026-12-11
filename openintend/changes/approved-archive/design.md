# Design: approved-archive

## Approach

The guard does not compare records to find out whether an archive was allowed. It makes the archive's decision again, with its own code and from the base branch's state.

For the changes a pull request archived, in the order of their ledger lines:

1. Make a temporary project (the *bench*) with the base's `openintend/config.yaml` and `openintend/intents/`.
2. Put the archived folder in it as an open change, under its ID.
3. Ask the gates with `flowGates`, the function `archive` itself uses: `intent`, and `accept`, which answers for itself whether an acceptance is asked. For a change of the earlier workflow, `gateStatus` of its `archive` step, whose digest chains every earlier step.
4. Write into the bench what `archive` writes: the merged `intent.md` and `spec.md` and the `capability.yaml` of each capability. Remove the change, and go on with the next one.

At the end the canonical files of every capability these changes touch are compared, bench against head. Every other file under `openintend/intents/` is compared base against head: rule C goes by the names in an archive folder, and lets through a file that only looks like one an archive writes. What rule C reports is not reported twice.

The order of the edits in the pull request does not matter, because only the end state is judged and it is judged as a whole.

## Which branch each input is read from

| Input | Read from |
|---|---|
| The archived change: facts, intents, specs, approvals, acceptances | the head's archive folder |
| Canonical intents and specs the change was merged onto | the base, and the archives before it in this pull request |
| Risk policy (`risk:`), default risk | the base's `config.yaml` |
| A capability's stored risk (`capability.yaml`) | the base, and the archives before it in this pull request |
| The text an approval without a recorded binding was made on | the git history of the head, found by the hash in the approval |

A pull request can therefore not lower the stored risk or the policy to avoid the acceptance question. The stored risk is also compared afterwards, so it cannot be lowered for the next pull request either.

## How it fits rule B

Rule B (#404) still compares the records with the base: one that was added needs the label, one that was altered or removed fails. The new rule K asks whether the records that are there are enough. An approval added in the pull request opens the gate here and is reported by B. A forged one that was taken out again is missing here.

Findings of K are never an owner step's, so the label does not cover them. The owner's way through is to approve or accept; that record is what the label covers.

## Canonical files

`intent.md` is what the outcome promises. `spec.md` and `capability.yaml` are compared as well, since the acceptance question is decided from them: otherwise an unchecked row could be given a check in the archived spec only, or the stored risk lowered. A canonical file that is a link, or lies behind one, counts as different: its content could be changed later from outside the folder.

## Doubt

Anything that throws while an archived change is judged becomes a finding that quotes the reason. So does a link inside the archive folder, which `archive` never writes.

## Links

`fingerprint` moves to its own file and, for a link, adds the content it leads to: the file's bytes, or every file under a folder. A link that leads out of the project, to nothing, or into `node_modules` or `.git` is compared by where it points, as today: what is there is not part of the pull request. `matchingFiles` goes through a linked folder that leads into a zone's files.

## Files

- `src/guard/approved.ts`: the bench and rule K.
- `src/guard/fingerprint.ts`: content, through links.
- `src/guard/guard.ts`: calls both.
- `src/guard/zones.ts`: linked folders.
- `src/change/load.ts`, `src/change/binding.ts`: a change can name another project to look up git history in, because the bench has none.

## Where two parts of the guard each assumed the other

The review of #409 found that rule C and the bench decide differently what an archive writes. A search for more of that class gave two faults fixed here, both in what rule C already promises:

- Rule C listed plain files only, so a canonical intent, a capability folder or an archived change that is a link was never compared, with or without an archive in the pull request. A link now counts, with the content it leads to.
- A folder where the guard reads a file stopped it with an error instead of a finding. It now reads as a missing file.

## Alternatives

- **Compare the archived files with the base's.** Simple, but it misses a change that was never approved, and it would fail an intent the owner approved again in the same pull request.
- **Run `archive` again in the bench.** It runs the checks, which are the pull request's own code. The guard must never run that.
- **Trust the ledger line's hashes.** The agent writes the line.
