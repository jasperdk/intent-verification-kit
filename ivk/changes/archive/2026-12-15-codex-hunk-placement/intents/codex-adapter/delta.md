# Delta: codex-adapter

## ADDED Outcomes

### Outcome: Every hunk is placed where Codex places it
For each file a patch updates, the hook places every hunk where Codex places it in that file,
in the patch's order, so the rules get the text Codex leaves. Where the hook cannot be sure of
Codex's place for a hunk, the text cannot be told and the patch is refused as a hook failure
wherever the rules need it; no patch is judged by a text Codex would not leave.

### Outcome: Compared with Codex itself
*My call (recommended):* the closing pull request shows the hook's text compared with what
Codex's own `apply_patch` leaves, for many generated patches, with the Codex version and the
number of differences, which is zero. The tests themselves still need no Codex.
