# Delta: codex-adapter

## MODIFIED Outcomes

### Outcome: Every hunk is placed where Codex places it
For each file a patch updates, the hook places every hunk where Codex places it in that file,
in the patch's order, so the rules get the text Codex leaves. Where the hook cannot be sure of
Codex's place for a hunk, the text cannot be told and the patch is refused as a hook failure
wherever the rules need it; no patch is judged by a text Codex would not leave. The hook is sure
only of a hunk whose old lines, and its `@@` context line if it has one, each occur exactly once
in the whole file, exactly as written, and where Codex looks for them: the context line at or
after the end of the hunk before it, and the old lines after that context line and at or after
the end of the hunk before it. So it does not copy the leniency of Codex's search; any other
hunk leaves the text untold. A hunk whose `@@` line is `@@ ` followed by
nothing or only spaces and tabs also leaves it untold: Codex reads it as a hunk with an empty
context, not as a context line that is empty. A bare `@@` stays a hunk without context.
