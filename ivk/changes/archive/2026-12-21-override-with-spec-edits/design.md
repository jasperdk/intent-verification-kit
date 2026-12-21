# Design: override-with-spec-edits

## Approach

Two small parts, each beside code that already decides the same question.

**The guard (`src/guard/guard.ts`).** Rule A asks `ownerStepEdit` whether the files a pull
request changed in a change folder are what an owner step writes. Today an override is
"exactly one approved file, approvals and reviews unchanged". It becomes: exactly one
approved file (`change.yaml`, a file under `intents/` or under `contexts/`), approvals and
reviews unchanged, and any number of companion files beside it: files under `specs/`,
`design.md` and `tasks.md`, and no other. When companion files are among the changed
files, four more conditions must hold, else the closed gate is a finding as today:

1. The pull request archives no change. An override's pull request never does, and an
   archive in the same pull request can close or help close the gate (canonical text moved).
   Without this, an intent edit beside `design.md` in a pull request that archives another
   change would turn from a finding into a notice, which the guard fails today.
2. The base branch's `change.yaml` of the change says `flow: 2`. The head's may be the
   overridden file itself, so it is not read for this.
3. The companion files leave the change as the gates read it: on a copy of the head's
   `ivk/` folder with the change's `specs/`, `design.md` and `tasks.md` put back as on the
   base branch, the change touches the same capabilities and has the same effective risk
   as on the head.
4. On that copy the intent gate, read as rule A reads it on the head, is closed for the
   same reason.

So the label covers the closed gate only when the override alone closes it. The copy is
made only when companion files changed beside an override, and removed afterwards (`temp.ts`).
Anything that cannot be read or worked out on the copy is no owner step: the guard fails
closed. Every other rule runs as before; nothing outside `ownerStepEdit` and its one
caller changes.

**The override (`src/commands/override.ts`).** Before it asks, the override copies the
project's `ivk/` folder, writes the proposal there, and runs the project's own `validate`
on both. The errors of the change's files with the codes that say intent and spec
disagree (`unknown-serves`, `outcome-not-served`, `constraint-not-covered`) that the copy
has and the project does not are listed, each with its message, followed by the line that
the agent hands the spec edit to the owner, who pushes it to the override's branch. The
same lines go into the pull request's body. Reusing `validate` keeps one meaning of
"agree": a rename shows as both a criterion serving the old name and the new name served
by no criterion. The override writes no spec file and takes no second file.

## Modules and files

- `src/guard/guard.ts`: `ownerStepEdit` and the companion check; its doc comment.
- `src/commands/override.ts`: the disagreement lines and the pull request body.
- Tests: `tests/ci-guard.test.ts`, `tests/commands/override.test.ts`, `tests/intent/serves.test.ts`.
- Docs: `docs/commands/guard.md`, `docs/ci.md`, `docs/commands/override.md`, `README.md`, `CLAUDE.md`.

## Notes

- A change of the earlier workflow gets no companions (condition 2). Its intent gate is
  never open in this tool, so rule A does not reach it today; the condition keeps it so
  if that changes.
- Today companions reach the intent gate only through the touched capabilities and the
  effective risk, and both are pinned by condition 3. Condition 4 is the general rule a
  future gate that reads `specs/` would have to keep.
- An agent's push to the override's branch ends the owner's step as today; nothing here
  changes who may push.

## Out of scope

- Any change to `validate`: intent and spec still agree both ways.
- The hook: it already lets an agent write the change's `specs/`, `design.md` and `tasks.md`.
