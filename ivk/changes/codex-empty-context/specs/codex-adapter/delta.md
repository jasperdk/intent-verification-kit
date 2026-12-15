# Spec delta: codex-adapter

## MODIFIED Criteria

### Criterion: A hunk is placed where Codex places it, or not at all
Serves: Every hunk is placed where Codex places it, Compared with Codex itself
For every update of a patch, the reader SHALL place each hunk where Codex places it, at or after
the end of the hunk before it, or SHALL leave the file's text untold, so the hook refuses the
patch as a hook failure where the rules need the text. A hunk whose `@@` line is `@@ `
followed by nothing or only spaces and tabs SHALL leave the text untold; a bare `@@` stays a hunk
without context.

#### Scenario: Hunks Codex places by its own rules
- GIVEN an unapproved change's `change.yaml` and a patch of several hunks that, as Codex applies it, adds an `approvals:` entry to it
- WHEN the hook is asked about the patch
- THEN it does not pass the patch: the text it judges is the one Codex leaves, or it refuses the patch as a hook failure
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch is judged by the text Codex leaves, hunk by hunk"`

#### Scenario: A hunk with an empty context
- GIVEN files whose text the rules need and an ordinary source file, each holding an empty line
- WHEN a patch updates each one with a hunk whose `@@` line has nothing, or only spaces and tabs, after the `@@ `
- THEN the reader leaves the text untold: the patches on files whose text the rules need are refused as a hook failure, and the one on the ordinary file passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk with an empty context leaves the text untold and refuses where it is needed"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk with an empty context is not placed"`

#### Scenario: The reader agrees with Codex
- GIVEN recorded patches, among them a hunk with an empty context, and the texts Codex's own `apply_patch` left for them
- WHEN the reader reads each patch
- THEN it gives Codex's text for every patch Codex placed and no text for every patch Codex refused; it gives no text for a patch Codex placed only where the recorded case is marked as one the reader leaves untold
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "the reader gives Codex's text for every recorded patch it does not leave untold by name"`
