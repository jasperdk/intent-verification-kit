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
<!-- Written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->
# <project name: the title of ivk/rules/intent.md, else the folder name>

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
| `src/archive/verified.ts`, `src/archive/undo.ts` | write the README after publishing, and after restoring |
| `src/commands/validate.ts` | warning `readme-stale` / `readme-missing`, naming `ivk init` |
| `src/hooks/rules.ts` | rule 4 path: `ivk/README.md` (case-insensitive, as the other protected paths) |
| `src/guard/guard.ts` | new finding (below) |
| docs | `README.md`, `docs/file-formats.md`, `docs/commands/init.md`, `archive.md`, `validate.md`, `docs/hooks.md`, `docs/commands/guard.md` |

## The guard

The guard runs the base branch's tool and never the pull request's, so a pull request that
changes the renderer cannot be judged by its own renderer. The finding is therefore:

> `ivk/README.md` differs from the base branch, and also from what the base branch's tool
> renders from the head's canonical files.

So the README may stay unchanged, even if it is stale, or be changed to exactly what the
tool writes. A hand edit is neither. A pull request that changes the renderer leaves the
README alone; `validate` then warns on `main`, and the next `ivk init` or `ivk archive`
rewrites it, which the new base tool accepts. The `owner-step` label does not turn this
finding into a notice, because no owner step writes the README.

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
Chosen: `ivk/README.md` is rendered only from canonical files, and no command reads it.
Reason: two sources of truth would drift, and an approval bound to a generated file would close gates on every archive.
Rejected: an owner-written section inside the README approved by hash; a `purpose.md` file with its own approval.
- CHECK: `npx vitest run tests/readme/render.test.ts -t "no command reads the project README"`

## Out of scope

Open changes in the README; ids and states (`item-states`); a summary field in intents;
per-context READMEs.
