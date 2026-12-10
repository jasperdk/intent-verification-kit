# Delta: spec-serves

## REPLACED Intent

A criterion of a spec names the outcomes and constraints it serves on its `Serves:`
line, separated by commas. An outcome or a constraint of an intent in the intent-driven format may
have a comma in its name, and `ivk validate` accepts that intent. The `Serves:`
line is then split at that comma, so the name arrives as two names that the intent
does not have. No criterion can serve the outcome. At risk `standard` and `high` the
spec cannot be made valid, and by then the intent is approved, so the only way out is
to edit an approved file and approve it again (issue #160).

This happened in the change `loop-contract`: its first approved intent had the outcome
"A loop ends in one of four ways, and each is recorded" and the constraint "Gates,
verify and archive are unchanged". The owner reworded both and approved the intent a
second time. The same shape of name is common in English and is already in use: the
canonical `evals` intent has the constraint "The tool is used, not changed", and the
open change `decision-prompts` has the outcome "A reason is picked, not composed" and
the constraint "Offered reasons come from the files, not from an agent".

The fix chosen here reads the `Serves:` line against the names the intent has before
it splits it, so a name with a comma can be served as written. The alternative was to
let `validate` reject a comma in the name of an outcome or a constraint, so the problem
is caught before the approval. It was not chosen because it would turn intents that are
valid and approved today into errors: the canonical `evals` intent could only be
renamed through a change of its own, and `decision-prompts` would have to be reworded
before its approval. It would also make authors avoid a natural way of naming things,
for a limit that only exists because of how one line is parsed.

Success is that an author names outcomes and constraints as they would say them, the
agent serves each one by writing its name on a `Serves:` line, and every command that
reads that line agrees on what it names.

## REPLACED Domain Context

- **Intent in the intent-driven format:** the `intent.md` or `delta.md` of a capability in a change
  with `flow: 2`, or a canonical intent with outcomes and constraints.
- **Serves line:** the `Serves:` line of a criterion in a spec or a spec delta: one or
  more names of outcomes or constraints of the intent, separated by commas.
- **Comma name:** the name of an outcome or a constraint that contains a comma.
- **Names compare** case-insensitively and ignore differences in whitespace, as
  everywhere else in Intent Verification Kit.
- **Commands that read a Serves line:** `validate` (unknown and unserved names),
  `verify` and `archive` (change coverage, and the fidelity report's "served by"),
  and `show` (the outline).
