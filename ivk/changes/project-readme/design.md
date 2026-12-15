# Design: project-readme

## Approach

The project README is a pure function of the canonical files: `renderReadme(root): string`.
It holds no owner-written text of its own. The owner's words in it are copied from approved
canonical files: the purpose from `ivk/rules/intent.md`, rule text from the rule sets, the
first sentence of each intent, and each context's purpose. Writing the README is therefore
never a decision, and checking it is a comparison: render from the canonical files, then
compare the result with the file.

## What it holds

```markdown
<!-- ivk:readme format 1: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->
# Project overview

## Purpose
<the ## Intent section of ivk/rules/intent.md, verbatim>
(or: "No purpose is written yet. It is the ## Intent section of the project rule set, ivk/rules/intent.md, which a change adds.")

## Rules
### rules
- **<rule name>**: <first sentence>. ([text](rules/intent.md))
### rules/<context>
- ...

## Contexts and capabilities
### <context>: <first sentence of the context's purpose>
- [<capability>](contexts/<context>/intents/<capability>/intent.md): <first sentence of ## Intent>
### Not in a context
- [<capability>](intents/<capability>/intent.md): <first sentence>

## Decisions
- [<decision>](decisions/<slug>.md): <Chosen: line> (project | context <name>)
```

Everything is sorted by name, and sections whose source is empty say "None yet." There are
no dates, counts of open changes or absolute paths, so two machines render the same bytes.
The first sentence is the text up to the first `. ` or the end of the first paragraph, with
Markdown left as written. A sentence over 200 characters is cut at a word boundary and ends
in `…`.

## Modules

| Module | Change |
|---|---|
| `src/readme/render.ts` (new) | `renderReadme(root)`, `readmeState(root): 'current' \| 'stale' \| 'missing'`. Pure; reads through `context/layout`, `rules/sets`, `decision/records` and `change/load` |
| `src/commands/init.ts` | `init` creates `ivk/README.md` with the other project files (in a new project it renders the empty overview), and on a later run rewrites it when it is stale: after `AGENTS.md`, the second file `init` updates in place, and the only one it writes whole. The step is listed in the plan, `--dry-run` and `--json` like the others. The `AGENTS.md` block gains one line: read `ivk/README.md` first. `init` still never edits `.gitattributes`: when no line gives `ivk/README.md` `merge=union`, it prints that line beside the `eol=lf` note |
| `src/commands/archive.ts` | after publishing, after `--undo`, and when run again after a merge (already archived, or its line followed): `refreshAfterArchive` rewrites the README when it is missing or in this tool's format, and the output and `--json` (`readme`) say what was done. Kept in the command, so the guard's bench, which runs `archiveVerified`, writes no README |
| `src/commands/status.ts` | the `README:` line when the README's format is older than this tool's (see "A change to the renderer") |
| `src/commands/validate.ts` | warning `readme-stale` / `readme-missing` / `readme-format-old`, naming `ivk init` |
| `src/hooks/rules.ts` | rule 4 path: `ivk/README.md` (case-insensitive, as the other protected paths) |
| `src/guard/guard.ts` | new finding O (below), judged last and left out when a canonical file is already a finding: what the README should be is then not known |
| `schemas/json/archive.schema.json` | the optional key `readme` |
| docs | `README.md`, `docs/file-formats.md`, `docs/commands/init.md`, `archive.md`, `validate.md`, `docs/hooks.md`, `docs/commands/guard.md` |

## The guard

The guard runs the base branch's tool and never the pull request's, so a pull request that
changes the renderer cannot be judged by its own renderer. The finding is therefore:

> `ivk/README.md` differs from the base branch, and also from what the base branch's tool
> renders from the head's canonical files.

So the README may stay unchanged, even if it is stale, or be changed to exactly what the
base tool writes. A hand edit is neither. The `owner-step` label does not turn this finding
into a notice, because no owner step writes the README.

## A change to the renderer

`archive` runs the head's code. If a change alters what the README looks like, its archive
would write a README that the base tool cannot reproduce, and the hook refuses putting the
old one back by hand. Example: `item-states` adding ids to the README. So such a change
could never be archived in its own pull request. The format line closes that gap:

- The first line of the README names its format:
  `<!-- ivk:readme format <n>: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->`.
  `README_FORMAT` in `src/readme/render.ts` is `1`, and any change to what the renderer
  writes raises it. A snapshot test of a fixture project is named after the format, so a
  changed output with an unchanged number fails it.
- `archive` and `archive --undo` rewrite the README only when the README in the working
  tree is missing or has the format this tool writes. Otherwise they leave it as it is and
  print one line: `ivk/README.md is format <n>, and this version writes <m>: left as it is.
  Once this version is on the default branch, the next pull request runs ivk init to rewrite it.` The archive
  itself is not refused, and nothing else changes.
- The closing pull request of a renderer change therefore leaves the README unchanged, and
  the guard passes. Its description ends with the line `After merge: run ivk init in the
  next pull request; the README is in the old format.`
- After that, only `init` rewrites the README. Every later `archive` runs the new tool on an
  old-format README and leaves it alone by the rule above. What makes sure `init` is run is
  `ivk status <change>`, the first step on every change: when the README's format is older
  than the one this tool writes, it prints
  `README: format <n>, this version writes <m>. Run ivk init and commit ivk/README.md in this pull request, unless this pull request changes the README format itself.`
  The agent of the next change does it in its own pull request, whatever that change is
  about. Its base is now the new tool, which renders the same README, so the guard passes.
  `validate` warns as well (`readme-format-old`, naming `ivk init`), and the "left as it
  is" line of `archive` says the same. So the README is in the old format on `main` for one
  pull request at most, as long as each change starts with `status`, as CLAUDE.md and the
  `AGENTS.md` block require.
- `init` always rewrites a stale README, whatever its format. Run in the same pull request
  as the renderer change or the upgrade, it fails the guard, and the guard says so:
  `ivk/README.md: not what the base branch's ivk writes from this pull request's
  canonical files. A hand edit is never allowed. After a change to the README format or an
  upgrade of ivk, rewrite it with ivk init in a pull request after that change is merged.`
- Rejected: letting `archive` also rewrite an old-format README that has not changed since
  the default branch. In the renderer change's own pull request that is also true, so
  `archive` cannot tell the two cases apart, and the guard would fail that pull request.
- A project that upgrades the installed ivk works the same way: the upgrade pull request
  can archive, and the README follows in the next one.

The guard rule is unchanged and stays strict: a README of any format that differs from the
base and from what the base tool writes fails, so the format line cannot be used to slip a
hand edit through. No closing-pull-request exception is added to CLAUDE.md, because the
renderer change archives in its own pull request.

This change's own pull request is the first case: its base tool knows no README, so its
archive writes format `1` and the base guard has no finding to make.

## Two archives at once

Every archive rewrites the README, so two archive branches conflict on it, as they already
do on the ledger. This repository's `.gitattributes` gets `ivk/README.md merge=union` (another
project is shown the line by `init`, as above): a merge of `main` then
produces a stale README rather than conflict markers. The documented "run `ivk archive <id>`
again after merging `main`" step rewrites it, and the guard fails the pull request until it
does. `--undo` followed by a re-archive works the same way.

This repository: the archive of this change writes the first `ivk/README.md` (its archive
runs the new code). The repository has no project rule set yet, so its purpose section says
where the purpose is written. Adding `ivk/rules/` is a separate change for the owner.

### Decision: The project README is derived, never a source
Applies to: project
Chosen: `ivk/README.md` is rendered only from canonical files, and no command takes anything from it but its format line.
Reason: two sources of truth would drift, and an approval bound to a generated file would close gates on every archive.
Rejected: an owner-written section inside the README approved by hash; a `purpose.md` file with its own approval.
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"`

## Out of scope

Open changes in the README; ids and states (`item-states`); a summary field in intents;
per-context READMEs.
