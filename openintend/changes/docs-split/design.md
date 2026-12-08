# Design: docs-split

Trim `README.md` to an overview and move the detail, unchanged, into Markdown pages
under `docs/`. The approved intent is `intents/documentation/intent.md`; the deltas
re-point README outcomes and constraints of nine capabilities.

## Facts on `main` (660fdc9)

- `README.md` is 2,502 lines. `grep -c '^## '` gives 34, but 15 of those lines are
  inside fenced example blocks (the intent, spec and delta templates). The README has
  **19 top-level sections** and 58 headings in all outside fences; Commands alone is
  1,253 lines.
- No file outside the README links to a `README.md#anchor` (`git grep 'README\.md#'`
  outside history finds nothing). The README itself holds 45 distinct internal anchor
  links. Nothing under `src/`, `adapters/` or the `init` block points into the README.
- 21 test files mention `README`. 10 read this repository's `README.md` text; the
  others build a `README.md` inside a temporary project, quote a command string, or
  read `examples/handover/README.md` or `evals/README.md`, none of which moves.
- Every canonical check that runs a test reading `README.md` belongs to a new-format
  capability, so deltas reach all of them. The five old-format capabilities
  (`openintend`, `governed-workflow`, `intent-first-workflow`, `intent-format`,
  `change-authoring`) select no README test.

## Target

The README is no longer than **250 lines**; the outline below comes to about **200**.

| README section | Lines | Content |
|---|---|---|
| Title and introduction | ~17 | As today: what OpenIntend is, the handover example, the walkthrough link |
| Documentation | ~18 | Replaces Contents: one line per page under `docs/`, plus the walkthrough, evals, `CLAUDE.md` |
| Install | ~34 | As today (the `init` check reads this section here) |
| The workflow in brief | ~42 | The three decisions sentence, the sequence diagram and the four bullets; a link to `docs/workflow.md` |
| Commands | ~32 | The exit-code paragraph (quoted by the invariant list), a table of every command with one line and who runs it, each linking to `docs/commands/<command>.md`, and one line on owner steps |
| Limits | ~40 | As today, plus links to the limits of the hooks and of the loop |
| Contributing | ~6 | Links to `docs/development.md`, `CLAUDE.md`, evals |
| License | 3 | As today |

## Pages

All file names avoid the product name (constraint "Page names hold no product name").
A page's links to repository files gain `../` (or `../../` under `docs/commands/`).

| Page | Holds |
|---|---|
| `docs/README.md` | The index: one line per page; says `docs/superpowers/` is dated history |
| `docs/workflow.md` | Who writes which files, when a design or a task list is worth writing, risk classes, gates |
| `docs/intents-and-specs.md` | Intent files, specs (finding the scenarios, scenario classes, change coverage), deltas |
| `docs/file-formats.md` | Project layout, `config.yaml`, `capability.yaml`, `change.yaml`, `fidelity.md`, `verify.yaml`, the checked state, `loop.yaml`, the ledger |
| `docs/commands.md` | Exit codes and unreadable files for every command, the full command table, an owner step opens its own pull request |
| `docs/commands/<command>.md` | One page per command: `init`, `new`, `validate`, `gate`, `status`, `loop`, `block`, `instructions`, `show`, `approve` (with `--all`), `verify`, `accept`, `archive`, `verdict`, `ledger`, `hooks` (`install` and `status`), `hook`, `guard`, `override` |
| `docs/loops.md` | Running a change as a loop, the recipes, the limits of the loop |
| `docs/hooks.md` | What the hooks are and refuse, the harnesses covered, the limits of the hooks |
| `docs/ci.md` | What CI runs, the time it saved, the guard workflow and the `owner-step` label |
| `docs/earlier-workflow.md` | Changes opened before the intent-first workflow, with `fidelity` |
| `docs/not-built-yet.md` | Not built yet |
| `docs/development.md` | Build and test, the invariant tests, this repository's hook setup, task issues, evals |

`docs/superpowers/` stays where it is, unchanged.

## Section map

Every heading outside a fence, in README order. "Stays" means it stays in the README;
a heading that moves keeps its text and drops levels as its page needs (a command
heading becomes the page's title).

| # | README heading (on `main`) | New home |
|---|---|---|
| 1 | `## Contents` | Replaced by `## Documentation` in the README |
| 2 | `## Install` | Stays |
| 3 | `## The workflow in brief` | Stays (summary); links to `docs/workflow.md` |
| 3.1 | `### Who writes which files?` (table, design and task-list paragraphs) | `docs/workflow.md` |
| 4 | `## Project layout` (tree, capability names, `config.yaml`, `capability.yaml`) | `docs/file-formats.md` |
| 5 | `## Intent files` | `docs/intents-and-specs.md` |
| 6 | `## Specs` | `docs/intents-and-specs.md` |
| 6.1 | `### Finding the scenarios` | `docs/intents-and-specs.md` |
| 6.2 | `### Scenario classes` | `docs/intents-and-specs.md` |
| 6.3 | `### Change coverage` | `docs/intents-and-specs.md` |
| 7 | `## Deltas` | `docs/intents-and-specs.md` |
| 8 | `## Risk classes` | `docs/workflow.md` |
| 9 | `## Changes and gates` | Split at a paragraph boundary: `change.yaml` and its rules to `docs/file-formats.md`; the gate table and its rules to `docs/workflow.md` |
| 10 | `## Commands` (exit codes, unreadable files, table) | Exit-code paragraph and a short table stay; the full text and table go to `docs/commands.md` |
| 10.1 | `### openintend init` | `docs/commands/init.md` |
| 10.2 | `### openintend new` and `#### The guided dialogue` | `docs/commands/new.md` |
| 10.3 | `### openintend validate` | `docs/commands/validate.md` |
| 10.4 | `### openintend gate` | `docs/commands/gate.md` |
| 10.5 | `### openintend status` | `docs/commands/status.md` |
| 10.6 | `### openintend loop` | `docs/commands/loop.md` |
| 10.7 | `### openintend block` | `docs/commands/block.md` |
| 10.8 | `### openintend instructions` | `docs/commands/instructions.md` |
| 10.9 | `### openintend show` | `docs/commands/show.md` |
| 10.10 | `### openintend approve` and `### openintend approve --all` | `docs/commands/approve.md` |
| 10.11 | `### An owner step opens its own pull request` | `docs/commands.md` |
| 10.12 | `### openintend verify` with its three `####` parts | `docs/commands/verify.md` |
| 10.13 | `### openintend accept` | `docs/commands/accept.md` |
| 10.14 | `### openintend archive` | `docs/commands/archive.md` |
| 10.15 | `### openintend verdict` | `docs/commands/verdict.md` |
| 10.16 | `### openintend ledger` | `docs/commands/ledger.md` |
| 11 | `## Running a change as a loop` | `docs/loops.md` |
| 11.1 | `### Recipes`, `#### An outer shell loop`, `#### A Claude Code Stop hook` | `docs/loops.md` |
| 11.2 | `### Limits of the loop` | `docs/loops.md`; linked from the README's Limits |
| 12 | `## Hooks` | `docs/hooks.md` |
| 12.1 | `### openintend hooks install`, `### openintend hooks status` | `docs/commands/hooks.md` |
| 12.2 | `### openintend hook` | `docs/commands/hook.md` |
| 12.3 | `### openintend guard` | `docs/commands/guard.md` |
| 12.4 | `### openintend override` | `docs/commands/override.md` |
| 12.5 | `### Limits of the hooks` | `docs/hooks.md`; linked from the README's Limits |
| 13 | `## The fidelity report and verify.yaml` | `docs/file-formats.md` |
| 13.1 | `### The checked state` | `docs/file-formats.md` |
| 13.2 | `### loop.yaml` | `docs/file-formats.md` |
| 14 | `## The ledger` | `docs/file-formats.md` |
| 15 | `## Limits` | Stays |
| 16 | `## Changes opened before the intent-first workflow` | `docs/earlier-workflow.md` |
| 17 | `## Not built yet` | `docs/not-built-yet.md` |
| 18 | `## Development` | Build and test, invariant tests and this repository's hook setup to `docs/development.md`; the CI and guard-workflow paragraphs and the durations to `docs/ci.md` |
| 18.1 | `### Task issues` | `docs/development.md` |
| 18.2 | `### Evals` | `docs/development.md` (a subsection; `evals/README.md` stays the full description) |
| 19 | `## License` | Stays |

The 15 fenced `##` lines (`## Intent`, `## Domain Context`, `## Outcomes`,
`## Constraints`, `## Out of Scope`, `## Ethical Considerations`, `## Criteria`,
`## Constraint Checks`, `## Assumptions`, `## MODIFIED Outcomes`,
`## REMOVED Constraints`, `## REPLACED Out of Scope`, and the `## OpenIntend` heading of
the `init` block example) are example text and move with the blocks that hold them.

## Anchors

- **Inside the README:** each of the 45 internal anchor links is rewritten to a
  relative link to the page (`docs/commands/loop.md`), with an anchor only where it
  points below the page's title. Headings keep their text, so an anchor inside a page
  keeps the slug it had in the README unless the heading became the page title.
- **Between pages:** a link to a heading on another page names the file and the
  anchor (`file-formats.md#loopyaml`).
- **From other files:** none on `main`. Canonical intents and specs name README
  *sections by title* ("the README's Development section", "section 'Running a change
  as a loop'"); the intent deltas and the spec deltas below re-point them.
  `tests/invariants/INVARIANTS.md` names a README section in its "Where the README says
  it" column; the column becomes "Where the documentation says it" and names the page.
- **From outside the repository:** an old link to `README.md#<anchor>` lands at the top
  of the README, whose command table and Documentation list lead on in one click. No
  stub anchors are added (they would cost README lines for links nobody inside the
  repository uses).
- **New check** (`tests/docs.test.ts`): every relative link and anchor in `README.md`
  and `docs/**/*.md` outside `docs/superpowers/` resolves, computing GitHub's slug from
  the headings outside fences.

## Checks that follow the text

| Test file | Reads today | Reads after |
|---|---|---|
| `tests/commands/init.test.ts` ("readme documents init") | README Install, `### openintend init`, Not built yet, Commands table | README Install (stays), `docs/commands/init.md`, `docs/not-built-yet.md`, the README table row linking `docs/commands/init.md` |
| `tests/ci.test.ts` (two tests) | README CI text, the verify heading, durations | `docs/ci.md`, `docs/commands/verify.md`, and `CLAUDE.md` as today |
| `tests/decision-words.test.ts` | README, `CLAUDE.md`, walkthrough; accept heading; answers table | README, every page under `docs/` outside `docs/superpowers/`, `CLAUDE.md`, walkthrough; `docs/commands/accept.md`; the three-decisions sentence stays in the README |
| `tests/guided-intent.test.ts` | README | `docs/commands/new.md` |
| `tests/task-planning.test.ts` (two tests) | README | `docs/workflow.md`, `docs/commands/status.md`, `docs/file-formats.md` |
| `tests/loop/readme.test.ts` | README section and contents link | `docs/loops.md`; the README's link to it |
| `tests/readme.test.ts` (hooks) | README | `docs/hooks.md` and the hook command pages |
| `tests/commands/approve.test.ts` ("readable-approve") | README prompt blocks | `docs/commands/approve.md` |
| `tests/evals/docs.test.ts` | README links, Development > Evals, no verifier recipe | README links (stay), `docs/development.md` > Evals, no verifier recipe in README or `docs/` |
| `tests/invariants/list.test.ts` | quotes in README + `CLAUDE.md` | quotes in README + `docs/` pages + `CLAUDE.md` |
| `tests/invariants/support/*.ts`, `tests/recipes/prepare.test.ts` | comments naming README sections | comments naming the page |

A check keeps its strength: the same strings and patterns, against the page that now
holds them. A test title that names "the README" may keep its title; when the build
renames one, the spec delta that selects it changes in the same commit, so no canonical
`-t` selection is left matching nothing (CI's `verify --results` already fails such a
check).

The new `tests/docs.test.ts` also checks: the README is at most 250 lines; the README
has a table row for every command `--help` lists, linking to an existing
`docs/commands/<command>.md`; every option each command's help lists appears on its
page; `docs/README.md` links every page under `docs/` outside `docs/superpowers/`; no
file name under `docs/` contains the product name.

"Nothing documented is lost" is checked once at build time: a script (kept in the
system temp directory, not committed) takes every non-blank, non-heading line of the
README on `main`, normalises links, and reports each line found in neither the README
nor `docs/`. Its output, which should list only the rewritten Contents and link lines,
goes in the pull request. The permanent check is the option and command coverage
above.

## Specs (written after approval)

Spec deltas re-point criteria that name the README in `ci`, `decision-words`,
`decision-prompts` (criterion "The documentation states the rule and the prompts"),
`evals` ("as the README says" in a hypotheses scenario), `guided-intent`,
`invariant-tests` (the Development-section rule), `loops` (criterion "The README holds
recipes that were run and the limits"), `process-hooks`, `project-init` and
`task-planning`, plus a spec for `documentation`. `decision-prompts` and `evals` take a
spec delta without an intent delta; their spec is not approved, and the approval hash
and the `canonical changed` base cover only capabilities under `intents/`, so adding
them later closes nothing.

## Other files

- `CLAUDE.md`: "Documentation" says OpenIntend is documented in `README.md` and
  `docs/`, and the "not done without the matching README change" rule becomes "without
  the matching documentation change (README and `docs/`)". "How work is organised"
  says `docs/not-built-yet.md` lists what is not built yet. The "Code layout" table gains a
  `docs/` row and keeps `docs/superpowers/`.
- `AGENTS.md`, `src/`, the `init` block, `adapters/`: no change.
- `package.json` `files`: `docs/` is not added; the package keeps shipping `README.md`,
  whose links resolve on GitHub (My call 7).

## Build plan

One pull request, in this order, so the README is never half moved on `main`:

1. Create the pages by moving text (headings and links fixed), then cut the README.
2. Re-point the 10 test files, `INVARIANTS.md` and the comments; add `tests/docs.test.ts`.
3. Update `CLAUDE.md`; add the spec deltas and the `documentation` spec.
4. Run the line-coverage script; `npm run build`, `npm test`, `validate`, `verify`,
   `ci-guard`.

## Sequencing

Open pull requests #294 (check-evidence) and #295 (ledger-binding) edit `README.md`,
and the guard-hardening and risk-zones builds will (no pull request yet; their approved
intents name the README). Two drafted renames will rewrite it:
#303 (intent-driven-naming) and the product rename to Intent Verification Kit
(session openintend-104). Moving 2,300 lines conflicts with every README edit in
flight, while a rename is a text sweep that re-runs cleanly over any set of files.

1. **Approve this intent any time.** The draft touches nothing on `main`.
2. **Build after the current wave merges** (#294, #295, the guard-hardening and
   risk-zones builds, and the archive pull requests #279 and #307, which change the
   `decision-words`, `decision-prompts` and `evals` specs this change re-points). Their README text is then on `main` and moves
   once. Any README pull request opened while the build is open is rebased onto the
   pages by its owner; the build pull request says which page holds each old section.
3. **Build before both renames.** The renames then sweep `README.md` and `docs/`
   (outside `docs/superpowers/`) instead of one file; page names contain no product
   name, so the product rename changes no path. openintend-104 has been told this.
4. **Approval overlap.** #303 has intent deltas on six of the nine capabilities this
   change re-points (`decision-words`, `guided-intent`, `invariant-tests`, `loops`,
   `spec-serves`, `task-planning`). Whichever of the two archives second sees
   `canonical changed` and needs its intent approved again after a rebase of its
   deltas. Approve this change first and #303 after this one is archived, or accept one
   re-approval. The same holds for any open change with an intent delta on these nine
   capabilities when this change archives.

## My calls

1. **Capability name `documentation`**, not `docs-split`: it states what the
   documentation is and the rule that keeps it, not the one-time move.
2. **Risk `standard`.** The change moves text and re-points tests; no behaviour,
   format, gate or exit code changes, and losing a detail or a check is caught by
   tests. The effective risk is `high` anyway, because `decision-words`, `loops` and
   `process-hooks` are stored at `high`, so the intent has all six elements.
3. **One page per command** under `docs/commands/`, plus `docs/commands.md` for what
   every command shares. Short pages an agent can open alone and stable links from the
   README table; `approve --all` stays on `approve.md`, `hooks install` and
   `hooks status` share `hooks.md`.
4. **Intents, specs and deltas get their own page** (`docs/intents-and-specs.md`),
   apart from `docs/file-formats.md`, which keeps the files the CLI writes. Together
   they would be about 500 lines.
5. **Text is moved, not rewritten.** Only links, heading levels, the README summaries
   and the one paragraph-boundary split of "Changes and gates" change. Outdated
   wording found on the way is left for a later change.
6. **The full Limits section stays in the README**, as the owner asked, with links to
   the limits of the hooks and of the loop, so the "not a security boundary" statement
   is on the first page.
7. **`docs/` is not added to the npm package.** The package's README links to pages
   that resolve on GitHub. Adding `docs/` to `files` is a one-line later change if the
   owner wants offline docs.
8. **No `docs/evals.md`.** The Evals subsection is 16 lines and `evals/README.md` is
   the full description; it stays a subsection of `docs/development.md` (the evals
   test expects an Evals subsection under Development).
9. **CI gets its own page** (`docs/ci.md`), taken out of Development, because the
   canonical `ci` capability names it and it is read by people who never develop
   OpenIntend.
10. **No stub anchors** in the README for old external links; they land at the top of
    the README, one click from the page.
11. **Deltas only for Outcomes and Constraints.** A delta can only replace Intent,
    Domain Context, Out of Scope or Ethical Considerations whole, and in those the
    README mentions describe the situation at the time or ask the documentation to
    say something. The intent's reading rule ("the statement is met by the
    documentation: the README or a page it links to") covers them, and covers changes
    archived after this one, whose approved intents also say "the README". It also
    covers the two old-format constraints that name the README, which cannot take a
    delta: `intent-first-workflow`, "Commands run as the user" ("There is no
    sandbox. The README says so."), and `governed-workflow`, "Not safe against
    interruption or concurrent use" ("The README says so and says what to check by
    hand if it happens."). The build keeps both statements true by documenting
    them in the README's Limits or a page it links to.
12. **Item names stay**, even "The README says how" (`guided-intent`) and "The README
    documents it" (`project-init`, `process-hooks`): renaming an item means removing
    and adding it, which breaks the `Serves:` lines of the canonical specs.
13. **Test titles may keep "the README"**; a renamed title changes together with its
    spec selection.
14. **"Nothing documented is lost" is checked once, at build time,** by a line-coverage
    script whose output goes in the pull request, because a permanent test would need
    the old README in the repository. The permanent tests cover every command and every
    option from `--help`.
15. **Target 200 lines, ceiling 250**, enforced by `tests/docs.test.ts`.
