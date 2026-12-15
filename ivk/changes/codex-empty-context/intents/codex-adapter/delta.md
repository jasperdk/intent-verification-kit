# Delta: codex-adapter

## MODIFIED Outcomes

### Outcome: Every hunk is placed where Codex places it
For each file a patch updates, the hook places every hunk where Codex places it in that file,
in the patch's order, so the rules get the text Codex leaves. Where the hook cannot be sure of
Codex's place for a hunk, the text cannot be told and the patch is refused as a hook failure
wherever the rules need it; no patch is judged by a text Codex would not leave. A hunk whose
`@@` line is `@@ ` followed by nothing or only spaces and tabs is one of these: Codex reads it as
a hunk with an empty context and places it differently from a hunk whose context is an empty
line, so the hook leaves its text untold. A bare `@@` stays a hunk without context.
