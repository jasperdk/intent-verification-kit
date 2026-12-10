# Delta: spec-serves

## REPLACED Domain Context

- **Intent in the intent-driven format:** the `intent.md` or `delta.md` of a
  capability in a change with `flow: 2`, or a canonical intent with outcomes and
  constraints.
- **Serves line:** the `Serves:` line of a criterion in a spec or a spec delta: one or
  more names of outcomes or constraints of the intent, separated by commas.
- **Comma name:** the name of an outcome or a constraint that contains a comma.
- **Names compare** case-insensitively and ignore differences in whitespace, as
  everywhere else in Intent Verification Kit.
- **Commands that read a Serves line:** `validate` (unknown and unserved names),
  `verify` and `archive` (change coverage, and the fidelity report's "served by"),
  and `show` (the outline).
