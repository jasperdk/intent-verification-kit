# Design: close-in-one-pr

The change has three parts: what an intent approval of a delta binds to, a way to take
back an archive that is not yet merged, and the instructions that make the closing
pull request end with its archive.

## 1. An approval binds the named items of its deltas

**Today.** `recordIntentApproval` stores `base`: a hash of the canonical `intent.md` of
every capability under the change's `intents/`. `intentGate` closes with
`canonical changed` whenever `base` differs from the hash of the canonical files now.

**After.** The gate is open when either holds:

1. `approval.base` equals the base now (exactly today's rule, so every approval current
   today stays current: constraint "Recorded approvals keep their state"); or
2. the *binding* the approval was made on equals the binding now.

The binding (`src/change/binding.ts`, `bindingOf(change, readCanonical)`) is a map from a
key to a hash of what the change depends on in the canonical intent:

| Capability under `intents/` holds | Key | Value |
|---|---|---|
| `intent.md` (a complete intent, new capability or replacement) | `<capability>` | sha256 of the whole canonical `intent.md`, or `null` when there is none |
| `delta.md` | `<capability>: <Kind> "<name>"` per named item | sha256 of the item's text in the canonical intent (its heading line to its last line), or `null` when the canonical intent has no item of that name |

A named item is every item a `MODIFIED`, `REMOVED` or `ADDED` operation of the delta lists
(`Outcomes` and `Constraints`). Names match case-insensitively, as everywhere else; the key
keeps the name as the delta writes it. A `REPLACED <section>` operation names no item
(Domain Context: named items are outcomes and constraints), so it binds nothing: an
archive that only touches that prose section is unrelated.

A complete intent keeps binding the whole canonical file, so constraint "A new
capability is bound as today" holds: any canonical change closes it.

**Where the approval-time binding comes from.**

- New approvals record it: `recordIntentApproval` stores `bound: { <key>: <hash|null> }`
  next to `base`. `base` stays, so rule 1 still applies.
- Approvals recorded before this change have no `bound`. For them the canonical
  base is found in git history: `git log --format=%H HEAD -- <canonical intent paths>`,
  and for each commit the base hash is computed from `git show <commit>:<path>` exactly
  as `changeHashes` computes it. The commit whose hash equals `approval.base` holds the
  canonical intents the owner read; the binding is computed from them. The base hash is a
  sha256 of the contents, so a match is the same text. When git is missing, the history
  is shallow, or no commit matches, the gate stays closed with `canonical changed`, as
  today. This makes the two approvals in this repository that unrelated archives closed
  (`readable-approve`, `publish-new-change`) current again where their named items are
  untouched, without the owner approving again.

**The reason names the item.** When the bindings differ the gate closes with
`canonical changed: <key> <altered|removed|added> by another archive` for each differing
key (`added` when it was `null` and is not, `removed` when the reverse, `altered`
otherwise; a whole-intent key reads `canonical changed: <capability>: the canonical intent
changed`).

**Where it is used.** Only `intentGate` in `src/change/gates.ts`. `gate`, `status`,
`loop`, `archive` and the guard all read that gate, so the guard reports nothing for an
unrelated archive (its rule A compares gates) and reports the closed gate when a named
item moved. `changeHashes` gains no field; the binding is computed on demand because it
needs the delta parse and, for old approvals, git.

## 2. `openintend archive <change> --undo`

**Record kept by archive.** Before `archive` writes a canonical file it reads what is
there and, after moving the change folder, writes
`openintend/changes/archive/<date>-<id>/before.yaml`:

```yaml
capabilities:
  - capability: decision-prompts
    intent.md: "…text, or null when there was no file…"
    spec.md: …
    capability.yaml: …
verify_published: null   # the `published` value verify.yaml had before archive set it
```

Undo needs it because a delta cannot be applied backwards. It is part of the archive
folder, so the guard's rule C sees it as part of a new archive folder.

**Undo**, in `src/archive/undo.ts`, refuses with exit `1` and writes nothing when:

- the change has no archive line in the ledger (`<id> is not archived`);
- its archive line is not the last line of the ledger (`a later line follows`): taking
  back only the last line keeps the ledger exactly as it was before the archive, and keeps
  a hash chain such as the one `ledger-binding` adds intact;
- the default branch cannot be read: `git rev-parse --abbrev-ref origin/HEAD` fails, or
  `git show <branch>:<ledger>` fails while the branch exists (`the default branch cannot
  be read`);
- the default branch's ledger holds an archive line for the change (`archived on
  <branch>: a merged archive is never taken back`);
- the archive folder is on the default branch, or a canonical file undo would rewrite is,
  as it is now, the default branch's version (constraint "Records on the default branch
  only grow");
- the archive folder or its `before.yaml` is missing (an archive made before undo existed);
- `openintend/changes/<id>/` exists.

Otherwise it restores each canonical file from `before.yaml` (deleting those that were
`null`, and capability folders left empty), moves the archive folder back to
`openintend/changes/<id>/` without `before.yaml`, puts back verify.yaml's `published`, and
removes the last ledger line. Anyone may run it: no terminal is needed and nothing is
recorded about a person.

The default branch is read from the local `origin/HEAD` ref; nothing is fetched. The
README says to fetch first. A stale ref can only make undo refuse less; the guard then
still reports the removed ledger line against the pull request's base.

**Following main.** After `archive --undo`, `git merge origin/main` merges without a
conflict on the ledger or the canonical files (the branch's side equals the merge base),
`openintend verify <id>` makes a run on the new merged files, and `openintend archive
<id>` archives again. The intent gate survives the merge when the archives that main
brought are unrelated (part 1).

Interface: `runArchive({ undo: true })`, CLI option `--undo`; `--undo` with `--fresh`
is a usage error (exit `2`). JSON output: `{ change, undone: true, capabilities }`.

## 3. Instructions

- `instructions loop`: a rule that the closing pull request ends with
  `openintend archive <change>`, and that one which does not says in the pull request
  which exception applies: an acceptance is asked (`high` with an unchecked row, or a
  `fix` answer), or the intent gate is closed. And a rule on `--undo` before a review fix or
  a merge of the default branch.
- `instructions intent` and `instructions elicit`: an outcome must be checkable in the
  closing pull request; what only shows once merged or in use goes to the verdict or a
  later change.
- `README.md` and `CLAUDE.md`: the same, `--undo`, `before.yaml`, and the binding.

## Not changed

The ledger format, the guard's rules, `accept`, the step digests of changes without
`flow: 2`, and `changeHashes`.

## Coordination

`ledger-binding` (#295) adds a chain hash to each line. Undo removes only the last line, so
the chain of the lines before it is untouched. #295 also adds content hashes of the
canonical files to an archive line; undo removes that line together with the files it
describes, so `ledger --check` agrees afterwards. No conflict found.

Once #295 lands, every new archive line carries `prev`, the hash of the line before
it, so an archive is valid only on a branch that already holds the latest line of
`main`. That makes "the closing pull request holds the archive" and undo work together
this way:

- Two archive pull requests opened from the same `main` cannot both merge as they are:
  the second one's line chains to a line that is no longer last. Its implementer runs
  `openintend archive <id> --undo` (its own line is the last on the branch and not on
  `main`, so undo removes it and the chain before it is untouched), merges `main`,
  verifies, and archives again: the new line chains to `main`'s last line.
- A review fix or a merge of `main` after the archive is the same sequence. A merge
  without the undo would conflict on the ledger anyway, since both sides appended a
  line.
- Undo never writes a `prev` and never rewrites a line; it only cuts the last one, so it
  needs nothing from #295 and #295 needs nothing from it.

This very pull request followed `main` that way once: after #294 merged, the archive
was taken back with `--undo`, `main` merged cleanly, and the change was verified and
archived again.
