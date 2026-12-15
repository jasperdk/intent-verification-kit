# `ivk skills`

A harness (the program that runs an agent) may offer its agent *skills*: texts with a
one-line description, read only when the work at hand matches it. Intent Verification Kit has one
skill, `ivk-spec`, for the moment an agent writes or changes the spec of a change
whose intent is approved. It leads the agent to
[`ivk instructions spec`](instructions.md), which the block `init` writes into
`AGENTS.md` only names in its last line.

You ask for the skill; `init` and `hooks install` neither install nor mention it.

**Its effect is not measured yet.** Whether a skill makes an agent write better specs
than the block alone is what the `spec-skill` setting of the
[evals](../../evals/README.md#the-spec-skill) is for, and no model run of it has been made.
A skill also binds only an agent that cooperates: it is text an agent may ignore or
never take up. An installed skill says nothing about how good a spec is. What holds
whether or not it is there is the [gate](gate.md), [`verify`](verify.md) and the
[guard](guard.md), and none of them reads the skill file.

| Harness | The skill file |
|---|---|
| Claude Code | `.claude/skills/ivk-spec/SKILL.md` |
| Codex | `.agents/skills/ivk-spec/SKILL.md` |
| Pi | `.agents/skills/ivk-spec/SKILL.md` |
| opencode | `.agents/skills/ivk-spec/SKILL.md` |

opencode also reads `.claude/skills/` and takes a skill's id from its folder, so a project
with both sees one `ivk-spec` there. Other harnesses are not covered: a harness gets the skill when its adapter (its folder in
the package's `adapters/`) has a place for skills.

Both commands cover the harnesses the project chose (`harnesses` in `ivk/config.yaml`; with
no choice, Claude Code; see [Choose the harnesses](../hooks.md#choose-the-harnesses)). A file
two chosen harnesses read is written once and listed once, its line naming both in the order
chosen (`codex, pi ivk-spec`); two that would write different text into it are refused with
exit `2`, naming the file and both, and nothing is written. The file of a harness that is
not chosen is left as it is. A choice that names a harness the package has no adapter for is
exit `2`.

## `ivk skills install [--dry-run]`

Writes the skill file for every chosen harness covered, and nothing else. It prints one line per
file with what was done: `added`, `updated` or `unchanged`. Run again, it changes nothing.
`--dry-run` prints the same lines (`would add`, `would update`) and writes nothing.

```text
.claude/skills/ivk-spec/SKILL.md: added claude-code ivk-spec
```

The file holds a marker line that says Intent Verification Kit wrote it. A file with the marker is
replaced when it differs from what this version writes, edits included. A file at that
place without the marker is not Intent Verification Kit's: it is named and left as it is. To keep a
version of your own, take the marker line out.

Exit `0`, or `2` when a file was left alone, when something at the path is not a
readable file (`Cannot read <path>: <reason>`, and nothing is written), or outside a
project.

Commit the file, so that every agent in the repository is offered the skill. To remove the
skill, delete the file: nothing else refers to it.

## `ivk skills status`

Lists each skill file with its state, and writes nothing:

| State | Meaning |
|---|---|
| `current` | What this version of Intent Verification Kit writes; rewritten line endings do not count |
| `out of date` | It has the marker and other text, or the skill is still under its earlier name ([an old project](../old-project.md)): `ivk skills install` updates it and removes the earlier one |
| `missing` | There is no file |
| `not Intent Verification Kit's` | There is a file without the marker |

```text
claude-code ivk-spec  current  (.claude/skills/ivk-spec/SKILL.md)
```

Exit `0` when every file is `current`; `1` when one is not; `2` outside a project or when
something at the path is not a readable file. [`validate`](validate.md) says nothing about
skills: one that is missing or old breaks no rule.

## What the skill says

After its name, its description and the marker, the file holds this text. It points to the
command and repeats none of its rules, so an agent always gets the instructions of the
installed version, with the project's own
[template and rules](instructions.md#project-guidance) where it has them.

```markdown
The spec is where you decide what "done" means for this change. Before you write or
change it:

1. Run `ivk gate <change> intent`. Exit `0` means the intent is approved. On any
   other exit, stop and say what the command printed.
2. Run `ivk instructions spec` and follow what it prints. It explains the file
   for the installed version of Intent Verification Kit and for this project.
3. Write the spec, then run `ivk validate` and correct what it reports.
```

Its description, which the agent sees before it takes the skill up:

> Read this before writing or changing the spec of an Intent Verification Kit change (a file under ivk/changes/, in its specs/ folder), once the intent of the change is approved.
