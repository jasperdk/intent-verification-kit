# Design: product-name

How the change renames the product to Intent Verification Kit, with the command
`ivk`, without breaking a project set up under OpenIntend. Written with the intent
draft, so that the owner sees the inventory and the migration before approving; it is
not an approved file and is updated as the work teaches.

## Inventory

Counted again on 2026-12-10 on `main` with `intent-driven-naming` archived, with
`git grep -o -i openintend`: **13,527 uses in 682 files**, of which 7,759 are in the
archive. The counts of the first draft (5,059 uses in 371 files at 660fdc9) are
superseded; the decisions are not.

### (a) Prose and branding: 201 uses in 76 files, changed when built

- The product name `OpenIntend` in current text: `src/` 64 (messages, the hooks' file
  headers and refusals, `installed.ts`'s workflow and pre-push text, the skill's text,
  comments), `docs/` 47, `tests/` 40 (titles and expected text), `evals/` 18 (README,
  prompts, runner), `README.md` 12 (the title, prose), `adapters/claude-code/` 5,
  `scripts/` 5, `examples/` 4, `CLAUDE.md` 3, `.github/workflows/openintend-guard.yml` 2.
- The command `openintend <command>`: about 1,120 uses in 173 files outside canonical
  text and history, the `title` and `description` texts in `schemas/` included.
- Headings under `docs/commands/` that carry the command name, and the links to their
  anchors, become `ivk …`.
- `package.json`'s `description` already says "intent-driven development" and does
  not name the product.

### (b) Identifiers users type or depend on

The use counts in this table are those of the first draft.

| Identifier | Uses | Where | Decision |
|---|---|---|---|
| The command `openintend <command>` in text and code | ~800 in 108 files (README 167, `src/` 160, `tests/` 322, `evals/` 107, `CLAUDE.md` 37, `examples/` 36) | help, messages, refusals, README, instructions | becomes `ivk`; `openintend` stays an alias |
| `program.name('openintend')` in `src/cli.ts` | 1 | the usage line | `ivk` |
| `bin/openintend.js` | 95 in 19 files (`tests/` 63, `CLAUDE.md` 14) | `package.json` `bin`, CI, CLAUDE.md, tests | add `bin/ivk.js`; `bin/openintend.js` stays |
| The package name `openintend` | 5 (`package.json`, `package-lock.json`) | `name`, the lockfile | `ivk` |
| The hook command prefix `npx --no-install openintend` (`DEFAULT_COMMAND`) | 1 + tests | what `hooks install` writes | `npx --no-install ivk`; old prefixes still recognised (they are read from the file) |
| How the hooks recognise a CLI call: `openintend`, `openintend.js`, `dist/cli.js` (`src/hooks/shell.ts:142`) | 1 | the owner-only refusals | add `ivk`, `ivk.js` |
| `OPENINTEND_CHANGE`, `OPENINTEND_TEST_RESULTS` | 33 in 9 files | Stop hook, `vitest.config.ts`, CI | `IVK_CHANGE`, `IVK_TEST_RESULTS`; the old names still read |
| `OPENINTEND_CHECKOUT` (came with `replay`) | 7 files | set by `src/verify/replay.ts` for a project's `replay_setup` | the tool sets both `IVK_CHECKOUT` and the old name to the same path; this repository's `config.yaml` and the docs use the new one |
| The project folder `openintend/` | ~1,060 in 115 files (`tests/` 795, `src/` 96, README 47) | every project, every path, ledger, guard | **kept** |
| The init markers `<!-- openintend:begin …` / `<!-- openintend:end -->` (`src/process-rules.ts:43`, `src/commands/init.ts:31`) | 2 + tests | `AGENTS.md` of every project | **kept**; the text inside names `ivk init` |
| The pre-push mark `# Written by "openintend hooks install"` (`src/hooks/installed.ts:36`) | 1 | `.git/hooks/pre-push` of every project that opted in | the new text names `ivk`; both texts recognised |
| The skill `openintend-spec`, its folder, and its mark `Written by "openintend skills install"` (`src/skills.ts`) | came with `agent-skills` | a project that installed the skill | name and path **kept**; the new text and mark name `ivk`; both marks recognised, so an old file is out of date and not foreign |
| `.openintend-pr`, `<!-- openintend-task: … -->`, temporary folder prefixes | | guard workflow, `scripts/task-issues.mjs`, `src/` | **kept** |
| `.github/workflows/openintend-guard.yml` | 17 in 8 files | every project with the guard | **kept** as a path; its job is called `Guard`, so no required check is renamed |
| The capability ID `openintend` (`openintend/intents/openintend/`) | 1 in `src/` + paths | ledger lines, archive | **kept** |
| The eval arm `openintend` | ~120 in 33 files | eval runner, result folders under `evals/results/` | **kept** |
| `project: openintend` in this repository's `openintend/config.yaml` | 1 | this repository only | `intent-verification-kit` |
| Repository URL `github.com/Simplicitdk/OpenIntend` | 1 in `README.md` (clone, with `cd OpenIntend` below it), 2 CI run links in `docs/ci.md`, 1 pattern in `tests/ci.test.ts` | install instructions, dated CI evidence | see "The repository has moved" |
| Internal names `openintendCall`, `isOpenintend`, `openintendDir` | ~25 in 10 files | code only | renamed; no user sees them |
| Ledger fields, JSON keys, file formats | 0 | | nothing to do |

A further ~200 lowercase uses, mostly in `tests/`, mix the command and the folder in
one string; they follow the same two rules.

### (c) Canonical intents and specs, through `archive` only

`OpenIntend` is in 39 canonical files. What gets a delta:

- **23 intent deltas**, one per capability whose intent names the product. Each restates
  only the elements, outcomes and constraints that name it, with "OpenIntend" replaced by
  "Intent Verification Kit" and, inside that text, `openintend <command>` by
  `ivk <command>`. Nothing else differs from canonical text. The first draft had 11 and
  also restated text that named only the command. That is dropped for two reasons. The
  alias keeps that text true. And an approval is bound to each outcome and constraint a
  delta names, so restating them made this change and `remove-earlier-workflow`, which
  removes or modifies four of the same outcomes in `decision-prompts` and
  `decision-words`, close each other's gates.
- **One renamed outcome**, in `naming`: "The README maps the framework's terms to
  OpenIntend's" ends in "Intent Verification Kit's". A name cannot be modified, so it is
  removed and added.
- **No intent delta:** `evals`, `project-config` and `public-interfaces` name the product
  but have no Ethical Considerations, which a merged intent needs at this change's risk.
  `invariant-tests` names it too, but its constraint "Tests only" has `CHECK: none`, so
  touching it makes the owner accept that row again, as `intent-driven-naming` did twice.
  Its first-draft delta is removed.
  The five capabilities `convert-own-intents` rewrote do not name it. The rest name only the command,
  or nothing.
- **16 spec deltas.** They restate the criteria, constraint checks and assumptions that
  name the product or an `OPENINTEND_*` variable, and one criterion or constraint check
  for each outcome and constraint an intent delta modifies, because `verify` refuses a
  change whose modified items its own spec does not cover. `replay` and `risk-policy`
  have a spec delta only. No `CHECK:` line changes: a test title the build renames
  needs its check changed in the same delta, so keep the titles that checks select.
- The spec of the new capability, `specs/product-name/spec.md`, is written by the build.
  Every other row of this change has a check that can pass. Give each outcome and
  constraint of `product-name` a check too, and no acceptance is asked.
- `red-reasons` names `OPENINTEND_REPORT`, a file proposed in #215 and not built. That
  record stays; if it is built, it is built as `IVK_REPORT`.

### (d) History that must not change

| Where | Uses | Why it stays |
|---|---|---|
| `openintend/changes/archive/**` | 7,759 | the approved record, bound by hashes (rule 4) |
| `evals/results/**` and `evals/CHANGES.md` | 477 | dated eval transcripts and their log |
| `docs/superpowers/**` | 419 | dated specs and plans, linked by file name |
| `research_notes/**` | 215 | dated research, file names include "OpenIntend" |
| `reports/**` | 85 | dated reports, file names include "OpenIntend" |
| approved files of other open changes (`change.yaml`, `intents/`) | | editing them closes their gates (rule 2) |
| `openintend/ledger.jsonl` | | the ledger is append-only |

The unapproved `specs/` and `design.md` of other open changes belong to
those changes and are left to them.

## The repository has moved

Since 2026-12-09 the repository is github.com/jasperdk/intent-verification-kit. It was
created there and the history pushed; GitHub did not transfer it. So issues and pull
requests were copied, and CI runs were not: run 47805192197 answers "not found" in the
new repository. What follows:

- `README.md`: the clone line becomes
  `git clone https://github.com/jasperdk/intent-verification-kit.git` and the next line
  `cd intent-verification-kit`.
- `docs/ci.md`: the links to runs 47805192197 and 47814675559 keep the address
  `github.com/Simplicitdk/OpenIntend`. They are dated evidence that exists only there. A
  sentence beside them says that they are runs of the repository before it moved. When
  the old repository is deleted, or the durations are measured again, they are replaced
  by runs of the new one.
- `tests/ci.test.ts`, "the README states CI's duration before and after": the pattern
  accepts a run in either repository, `(?:Simplicitdk/OpenIntend|jasperdk/intent-verification-kit)`.
  The title stays, because `ci`'s spec selects it.
- The check that keeps the old name out of current text allows the address
  `github.com/Simplicitdk/OpenIntend/actions/runs/` as an identifier, and nothing else of
  the old address.
- `package.json` gets `repository`, `bugs` and `homepage` with the new address. The
  `$id`s in `schemas/` already have it.

## Approach

1. **Program.** Add `bin/ivk.js` (the same four lines as `bin/openintend.js`);
   `package.json` gets `"name": "ivk"`, `"bin": { "ivk": "bin/ivk.js", "openintend":
   "bin/openintend.js" }`, and `repository`, `bugs`, `homepage`.
   `program.name('ivk')`. `bin/openintend.js` only loads `bin/ivk.js`, so the two cannot
   differ. Messages keep the command as plain text; a constant would mean editing some
   330 strings, and the check in step 5 already keeps the old name out.
2. **Hooks and guard.** `src/hooks/shell.ts` treats `ivk` and `ivk.js` as the CLI, as
   it treats `openintend` today; the refusal tests are run once per name. The
   pre-push recogniser and `src/skills.ts` accept the old and the new mark. `installed.ts`, the adapter's
   `index.mjs` and `init.json` write the new names. Recognising an existing hook stays
   prefix-based, so an installed `npx --no-install openintend` prefix keeps working;
   the text around it is out of date and `ivk hooks install` refreshes it.
   **In two pull requests:** the guard that judges a pull request is the base branch's,
   and it accepts a changed guard workflow only when the text is exactly what the base
   branch writes. A test also requires this repository's workflow to be what
   `hooks install` writes, so one pull request cannot pass both. A small pull request
   first teaches the guard the exact new text, beside the old one (`renamedWorkflowText`
   in `src/hooks/installed.ts`); the build then writes it and removes that function.
   The command in this repository's workflow stays `node bin/openintend.js`, because a
   changed command counts as a weakened hook.
3. **Environment.** One helper reads `IVK_X ?? OPENINTEND_X`; the Stop hook and
   `vitest.config.ts` use it. CI sets `IVK_TEST_RESULTS`. A replay sets `IVK_CHECKOUT` and
   `OPENINTEND_CHECKOUT`.
4. **Text.** README and the documentation under `docs/` (except `docs/superpowers/`,
   which is dated history; page names there never contain the product name, so only
   text changes: the README's title, the "formerly OpenIntend" sentence, every command, the
   install URL, the anchors), `CLAUDE.md` (`node bin/ivk.js …`), `AGENTS.md` (no
   product name today), the `instructions` topics and templates, `init`'s block, the
   evals' README, prompts and runner messages, `examples/handover`, file headers and
   comments. Old-name prompts for the eval arm keep the arm ID.
5. **Check.** `tests/product-name.test.ts` scans current text for `OpenIntend` and
   `openintend <command>`, with the allowances the intent lists.
6. **Canonical.** The deltas above, and `specs/product-name/spec.md`.

Verification: `npm run build`, `npm test`, `validate`, `verify`, the guard, plus a
temporary project initialised by the code on `main` before the change: after the
change `hooks status` reports its hooks out of date (not missing), `ivk hooks install`
makes them current, `ivk init` replaces its block, and every gate gives the same
answer.

## Order with other open changes

`docs-split`, `decision-words-specs`, `publish-new-change`, `readable-approve`,
`intent-driven-naming` and `convert-own-intents` are archived first, and the deltas are
generated from canonical text after the last of them. None of the changes still open shares an outcome or a constraint
with this one, so they can be archived in any order without closing this change's gate,
and archiving this one closes none of theirs:

| Open change | What it touches | Shared with this change |
|---|---|---|
| `lasting-decisions` | one constraint each of `ledger-binding` and `guard-hardening`, and a new capability | the two capabilities; this change replaces only their Intent |
| `remove-earlier-workflow` (approved again in the same sitting) | outcomes and constraints of `decision-prompts`, `decision-words`, `red-before-green`, `task-planning`, and three complete intents | `decision-prompts` and `decision-words`; this change replaces only their Intent |
| `reproduce-first` | `red-before-green` | nothing |
| `scenario-discovery` | a new capability | nothing |

A replaced element (Intent, Domain Context, Out of Scope, Ethical Considerations) is not
bound by an approval: a later change that replaces one of the elements restated here
would be undone by this change's archive without any gate closing. No open change does.
Before archiving, compare each restated element with canonical text; they must differ in
the name only.

A change archived after this one can still bring the old name into canonical text
(Out of Scope in the intent).

## Out of scope

As the intent lists: publishing the package, the website, the method's name, the five
capabilities of `convert-own-intents`, `evals`, `invariant-tests`, `project-config` and
`public-interfaces`, other changes' approved text, a renamed project folder and a `migrate` command.
