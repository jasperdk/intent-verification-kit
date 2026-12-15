# Spec delta: codex-adapter

## ADDED Criteria

### Criterion: A hunk is placed where Codex places it, or not at all
Serves: Every hunk is placed where Codex places it, Compared with Codex itself
For every update of a patch, the reader SHALL place each hunk where Codex places it, at or after
the end of the hunk before it, or SHALL leave the file's text untold, so the hook refuses the
patch as a hook failure where the rules need the text.

#### Scenario: Hunks Codex places by its own rules
- GIVEN an unapproved change's `change.yaml` and a patch of several hunks that, as Codex applies it, adds an `approvals:` entry to it
- WHEN the hook is asked about the patch
- THEN it does not pass the patch: the text it judges is the one Codex leaves, or it refuses the patch as a hook failure
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch is judged by the text Codex leaves, hunk by hunk"`

#### Scenario: The reader agrees with Codex
- GIVEN recorded patches and the texts Codex's own `apply_patch` left for them
- WHEN the reader reads each patch
- THEN it gives Codex's text, or no text, for every one
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "the reader places every hunk where Codex placed it, or not at all"`
