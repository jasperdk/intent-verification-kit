# Design: lasting-decisions

Issue #370 holds the evidence. Three independent parts and one addition to the prompts; no new command, option or exit code.

## 1. The acceptance is bound to what it was made on

`src/change/binding.ts` already does this for approvals. `recordDecision` (`src/change/gates.ts`) adds an optional key to a `reviews:` entry:

```yaml
    bound:
      own: <sha256>                     # the files under intents/ and specs/
      'guard-hardening: Criterion "The documentation says what binds"': <sha256 or null>
      'unchecked: invariant-tests: Constraint "Tests only"': <sha256>
```

- Named items come from the intent delta (as today) and, new, the spec delta: `bindingOf` takes the schema as a parameter. A complete `intent.md` or `spec.md` binds that canonical file whole.
- An unchecked row's hash covers the item's merged text and its spec check entry, so the reason counts.
- `acceptingDecision`: with `bound`, the acceptance is current when `own` and every named item are equal and every row unchecked **now** is in `bound` with the same hash. A row that is no longer unchecked ends nothing. Without `bound` it is current when the `intent` and `spec` hashes are equal and stale otherwise, as now. *Changed while building:* the draft kept an acceptance with `bound` too when those two hashes are equal. A change that replaces an item hides from them that another archive altered it, and the intent ends an acceptance when a named item changed.
- The kinds of the spec's items are told apart from the intent's: an intent constraint is `Constraint "A"`, its entry in the spec `Constraint check "A"`.
- The gate's reason becomes `stale: <what changed>`.
- The archive gate is not touched: it still wants a run that passed on the current merged hashes.

Applied to docs-split: acceptances 2 and 3 would not have been asked, 5 would.

## 2. The guard and the hook

`src/guard/guard.ts`, finding A, becomes a notice when all hold: the pull request archived a change; the other change's folder is byte-identical on base and head; the reason is `canonical changed`; and finding C reports none of the canonical files that change touches. The notice is printed with and without the label, and is not counted among what the label covered. The guard workflow runs the base branch's guard, so this works from the pull request after the one that builds it.

`src/hooks/rules.ts`, `protectedFiles`: for a `flow: 2` change whose latest approval has a moved item, `intents/**` is not protected. "Moved" compares only the canonical text of the keys the approval recorded, never the delta as it is now, so an agent's edit of the delta cannot open this door, and the door stays open while the agent edits. When the history needed for an older approval is missing, the files stay protected. The guard needs no change here: on the base branch that gate is already closed, so finding A does not apply.

The order is then: the archive merges; the agent opens a pull request with the corrected deltas; the owner runs `openintend approve --all` once.

## 3. Following the default branch

`openintend archive <change>` for a change that is already archived does nothing today. It now first looks at the ledger:

1. The archive's line is on the default branch, or the ledger is in order: nothing to do, as today.
2. Otherwise the branch must contain the default branch's tip (in `HEAD`, or in `MERGE_HEAD` during a merge). If not: refuse, merge first.
3. Read the working file, skipping git's conflict markers. Its lines must be the default branch's lines plus the branch's own. Anything else: refuse.
4. Find the lines the default branch added since the archive was made: every default-branch line after the one whose hash is the `prev` of the branch's first own line (all of them when that `prev` is `null`). Refuse when no such line exists. The merge base is not used: once the merge is committed it is the default branch's tip, and nothing would count as added.
5. Refuse when an added archive line names in its `content` a capability an own line published, or has no `content` to tell by, or when a canonical file differs from the `content` hash on the own line. The hash comparison alone is not enough: it passes when the conflict was resolved to the branch's own version, and the default branch's published text is then gone without `ledger --check` or the guard seeing it. The refusal prints this order:
   1. leave the merge: `git merge --abort`, or when it is committed, go back to the commit before it (on a new branch from that commit when the merge was pushed, so no history is rewritten);
   2. `openintend archive <change> --undo`, and commit;
   3. merge the default branch, then `verify` and `archive`.

   `--undo` cannot come first. During a conflicted merge it refuses, because the own line is not the last one. After a committed merge it runs and puts back the canonical text from before the archive, without what the default branch published, and merging again changes nothing.
6. Write the default branch's ledger followed by `rechain(base, own lines)` (`src/ledger.ts`, used by owner steps already), atomically.

Output: `<change>: already archived; its ledger line now follows the default branch's`. Conflicts in other files are the agent's to resolve, as in any merge. New module `src/archive/follow.ts`; the git helpers move out of `undo.ts`.

The change's checks are not run again by this. That is the same as merging the default branch today when nobody archived, and CI runs every canonical check on the result. A review fix still needs `--undo`: it changes what was verified.

## 4. What moved, above the question

`src/summary.ts` gets a block that `approve`, `approve --all` and `accept` print last:

- Approval: the earlier text is the change's files at the newest commit whose approval hash equals the latest approval's `digest`, on the canonical text `canonicalInHistory` finds for its `base`. Each item whose resulting text differs is shown as it was and as it is now. If the result is the same and only the text it replaces moved, that text is shown as it was and as it is now.
- Acceptance: the names from part 1.
- Git or the commit missing: `The text you approved on <date> cannot be found; moved: <items>`.

It is part of the prompt text, so the check that nothing changed while the person answered covers it.

## Considered and left out

- *Waive the closed gate with `owner-step`.* The owner would still have to act for an archive to merge.
- *Show only the difference.* Whoever approves may not be the one who approved before; the full summary costs nothing when the difference is last.
- *A `merge=union` rule for the ledger.* It keeps both lines but leaves the chain broken, and `ledger --check` fails.
- *One ledger file per change.* No conflicts, but a new format for every reader, for a problem one command solves.

## Tests

`tests/lasting-decisions/`: a replay of docs-split's acceptances 1 to 5 on a small project; the guard on an archive that closes a gate, and on the same pull request with one edited file in the other change; the hook on both sides of the door; two branches that archive different capabilities, and the same one, each during the merge and after it is committed, the latter with the conflict resolved to the branch's own files (refused, nothing written), and from both states the printed order followed to its end, after which the canonical files hold what both changes published; an own line whose `prev` is no line of the default branch (refused). The invariant model in `tests/invariants/` learns the acceptance rule. `close-in-one-pr`'s scenario "The guard reports it" changes from a finding to a notice in this change's spec delta.

## Order with other changes

`remove-earlier-workflow` (open, not approved) rewrites `intent-first-workflow` and repeats there that an acceptance "is tied to the merged intent and spec". Its draft should say "to what it was made on (see `lasting-decisions`)" before it is approved, when this change is approved first. `acceptance-binding` adds keys to the same `reviews:` entry; the two do not conflict. No open change names the two constraints this change modifies.

`convert-own-intents`, approved the same day as this change, holds the same sentence, and `remove-earlier-workflow` is approved by now too. Both need the sentence through `openintend override` and a new approval; the two proposals are outside the changes.

## Settled while building

- The guard makes the merge again (`src/guard/moved.ts`) from the base branch's canonical text and the archived deltas, because finding C accepts any text in a canonical file of a capability the pull request archives. The archived `intents/` must be those of the base branch.
- An approval recorded without `bound` is judged in the hook by the files as they were approved, found in the git history (`src/change/history.ts`), never by the delta on disk. A change sent back with `revise-intent` stays protected.
- The hint of a validation issue follows the hook: for a moved intent it names the agent. It moved to `src/issue-hints.ts`, because `src/hints.ts` would otherwise import the gates that import it.
- A ledger in order by itself is refused when the branch holds the default branch's tip but not its lines: the conflict was resolved to the branch's own file.
- What each prompt shows before its first question is one function (`intentPrompt`, `briefPrompt`, `acceptPrompt`), and that text is what is checked and, for an approval, compared before recording. An acceptance is compared by its hashes and by what it would be bound to.
