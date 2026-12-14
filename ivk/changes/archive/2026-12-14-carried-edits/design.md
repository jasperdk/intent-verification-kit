# Design: carried-edits

## What is compared

The intent gate of a `flow: 2` change closes as `stale` when the digest of its approved
files differs from its latest intent approval. With this change it first asks one more
question: is the difference only other archives' edits, carried word for word? If yes,
the gate stays open and says so; if the answer is no, or cannot be worked out, it closes
as today.

Four texts take part, per capability under the change's `intents/`:

| Name | What | Where it comes from |
|---|---|---|
| `B` | the change's file as the owner approved it | `approvedChange` (the files on disk, else the newest commit whose files hash to the approval's digest) |
| `T0` | the canonical intent the owner read | `canonicalInHistory(approval.base)` |
| `T1..Tn` | the canonical intent after each archive since | the chain below |
| now | the change's file on disk | |

The facts of `change.yaml` must be unchanged: `approvalHash(change, approved files)` must
equal the approval's digest, so only the intent files differ. The capabilities and which
of `intent.md` and `delta.md` each has must be the same as approved.

## The chain of archives

Each archive folder holds `before.yaml`, the canonical files it replaced, and the ledger
line of the archive holds `content.<capability>.intent`, the sha256 of the canonical intent
it wrote. For one capability, starting from `T0`:

1. the trusted archive whose `before.yaml` holds exactly the present text for the
   capability is the next step (more than one: not carried);
2. its result is the one candidate text whose sha256 is its ledger hash; the candidates are
   the `before.yaml` texts of the other trusted archives and the canonical text now;
3. repeat until the text is the canonical text now; a broken chain is not carried.

No git walk of the default branch is needed: the archive records already hold every step.

## Trusted archives (Constraint: Only the owner's own edits)

An archive counts when its folder holds a `flow: 2` `change.yaml` with an intent approval,
its `before.yaml` and its ledger line, all read from a trusted source, not the working tree:

- **locally** (`gate`, `status`, `approve`, `archive`): the default branch, `origin/HEAD`
  as `defaultBranch` gives it, read with `git show <ref>:./<path>`. Nothing is fetched. No
  default branch: no archive counts. An archive made in the branch itself is not on the
  default branch, so it never counts (the *My call* of the intent).
- **in the guard**: the base checkout (the merge base with the base branch), as a folder.
  `Change.archives` names that folder; `runGate` takes it as an option, and rule K's bench
  sets it beside `history`.

## The merge (Constraint: The tool decides, not the agent)

`src/change/merge3.ts` is pure. Text is split into tokens: runs of whitespace and runs of
anything else. A Myers diff gives the hunks of `T(k-1) → T(k)` (the archive's edit) and of
`T(k-1) → B'` (the change's own words), both against `T(k-1)`.

An archive's hunk is carried when no hunk of the change touches it or the nearest word on
either side of it (the context: one unchanged non-whitespace token, or the start or end of
the text). Otherwise the merge has a conflict and the result is `not carried`. Hunks that
pass are applied; the result is `B'` for the next archive. Whitespace is a token like any
other, so a reflow is carried only as the archive made it.

What is merged:

- a complete `intent.md`: the whole file against the whole canonical text;
- a `delta.md`: each item it adds or modifies that the earlier canonical text holds, the
  item's lines heading to last line, against the canonical item. An item, or a section the
  delta replaces or an item it removes, that the archive changed in any other way (added,
  removed, renamed, or a replaced section's body) is not carried. Text of the delta outside
  those items stays as approved.

Finally every file now must equal the result byte for byte. At least one edit must have
been carried (else the difference is the change's own).

When carried, the check that the canonical items the approval was bound to did not move
(`movedSinceApproval`) is skipped: the merge covered exactly those items. The stored-risk
check stays.

## What people see (Outcome: The owner sees what was carried)

- `Gate2` open gains `carried: Carried[]`, each `{ from, capability, item, removed, added }`.
  `gate` prints `open (approved by … at …; kept: N carried edit(s) from <ids>)`; `--json`
  holds the list.
- `status` prints the same line and one line per edit:
  `carried from <id>: <capability>: <item>: "<removed>" → "<added>"`.
- `approve`: when the gate is open by a carried edit, "nothing to approve" names each edit;
  when it asks again for a stopped loop, the prompt lists them.
- `archive`: the ledger line gets `carried: [{ from, capability, item }]`, only when an
  edit was carried, so older lines read as before. Rule N works it out again on the bench.

## The guard (Constraint: The guard judges the same way)

Rule A asks the head's intent gate with `archives` set to the base checkout. A pull request
that edits an approved change's intent is fine only when the base branch's archives give
exactly that edit; a pull request whose own archive made the edit (or one whose head only
looks carried with its own `origin/HEAD`) gets the finding as before. Rule K's bench gets
`archives: base` too.

## Not done

- Edits that keep the meaning in other words: never carried.
- No new setting; nothing an agent writes can mark an edit as carried.
- `fidelity.md` does not list carried edits; the ledger line and `status` do.
