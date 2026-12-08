# Design: product-name

How the change renames the product to Intent Verification Kit, with the command
`ivk`, without breaking a project set up under OpenIntend. Written with the intent
draft, so that the owner sees the inventory and the migration before approving; it is
not an approved file and is updated as the work teaches.

## Inventory

`git grep -o -i openintend` on `main` at 660fdc9 (case-insensitive, text files):
**5,059 uses in 371 files**. By spelling: `openintend` 4,463 (358 files),
`OpenIntend` 547 (142 files), `OPENINTEND` 47 (16 files, all in the two environment
variables), `Openintend` 2 (1 file). `openIntend` 0. Counts of kinds below come from a
classifier over each match's neighbouring text and are accurate to a few uses.

### (a) Prose and branding: 167 uses, changed when built

- The product name `OpenIntend` in current text: **134 uses in 43 files**. `src/` 43
  (messages, the hooks' file headers and refusals, `installed.ts`'s workflow and
  pre-push text, comments), `README.md` 34 (the title, prose), `tests/` 26 (titles and
  expected text), `evals/` 17 (README, prompts, runner), `examples/` 4, `CLAUDE.md` 3,
  `adapters/claude-code/` 3 (`index.mjs` headers, `init.json` note), `scripts/` 2,
  `.github/workflows/openintend-guard.yml` 2 (the header comment and the step name
  "OpenIntend guard").
- README anchors that carry the command name, such as
  `#openintend-hooks-status---json`: **33** in `README.md`. They follow the headings,
  which become `ivk …`.
- `package.json`'s `description` already says "intent-driven development" and does
  not name the product.

### (b) Identifiers users type or depend on: about 2,370 uses

| Identifier | Uses | Where | Decision |
|---|---|---|---|
| The command `openintend <command>` in text and code | ~800 in 108 files (README 167, `src/` 160, `tests/` 322, `evals/` 107, `CLAUDE.md` 37, `examples/` 36) | help, messages, refusals, README, instructions | becomes `ivk`; `openintend` stays an alias |
| `program.name('openintend')` in `src/cli.ts` | 1 | the usage line | `ivk` |
| `bin/openintend.js` | 95 in 19 files (`tests/` 63, `CLAUDE.md` 14) | `package.json` `bin`, CI, CLAUDE.md, tests | add `bin/ivk.js`; `bin/openintend.js` stays |
| The package name `openintend` | 5 (`package.json`, `package-lock.json`) | `name`, the lockfile | `ivk` |
| The hook command prefix `npx --no-install openintend` (`DEFAULT_COMMAND`) | 1 + tests | what `hooks install` writes | `npx --no-install ivk`; old prefixes still recognised (they are read from the file) |
| How the hooks recognise a CLI call: `openintend`, `openintend.js`, `dist/cli.js` (`src/hooks/shell.ts:142`) | 1 | the owner-only refusals | add `ivk`, `ivk.js` |
| `OPENINTEND_CHANGE`, `OPENINTEND_TEST_RESULTS` | 33 in 9 files | Stop hook, `vitest.config.ts`, CI | `IVK_CHANGE`, `IVK_TEST_RESULTS`; the old names still read |
| The project folder `openintend/` | ~1,060 in 115 files (`tests/` 795, `src/` 96, README 47) | every project, every path, ledger, guard | **kept** |
| The init markers `<!-- openintend:begin …` / `<!-- openintend:end -->` (`src/process-rules.ts:43`, `src/commands/init.ts:31`) | 2 + tests | `AGENTS.md` of every project | **kept**; the text inside names `ivk init` |
| The pre-push mark `# Written by "openintend hooks install"` (`src/hooks/installed.ts:36`) | 1 | `.git/hooks/pre-push` of every project that opted in | the new text names `ivk`; both texts recognised |
| `.github/workflows/openintend-guard.yml` | 17 in 8 files | every project with the guard | **kept** as a path; its job is called `Guard`, so no required check is renamed |
| The capability ID `openintend` (`openintend/intents/openintend/`) | 1 in `src/` + paths | ledger lines, archive | **kept** |
| The eval arm `openintend` | ~120 in 33 files | eval runner, result folders under `evals/results/` | **kept** |
| `project: openintend` in this repository's `openintend/config.yaml` | 1 | this repository only | `intent-verification-kit` |
| Repository URL `github.com/Simplicitdk/OpenIntend` | 1 in README (clone) + 2 CI run links + 1 test pattern | install instructions, dated CI evidence | clone URL changes; the run links stay (history), the test pattern accepts both |
| Internal names `openintendCall`, `isOpenintend`, `openintendDir` | ~25 in 10 files | code only | renamed; no user sees them |
| Ledger fields, JSON keys, file formats | 0 | | nothing to do |

A further ~200 lowercase uses, mostly in `tests/`, mix the command and the folder in
one string; they follow the same two rules.

### (c) Canonical intents and specs: 332 uses, through `archive` only

- `OpenIntend` 59 times in 19 canonical files. Of the 14 capabilities in the
  intent-driven format, 12 name the product in their intent: `check-reuse`, `ci`,
  `decision-prompts`, `decision-words`, `guided-intent`, `invariant-tests`, `loops`,
  `process-hooks`, `project-init`, `scenario-classes`, `spec-serves`. Each gets a
  delta in this change (`intents/<capability>/delta.md`) that restates every
  section and item that names the product or the command (`openintend <command>`, or `openintend` alone
  as code), with
  "OpenIntend" replaced by "Intent Verification Kit" and `openintend <command>` by
  `ivk <command>`. Some restated sections name only the command (for example `ci`'s
  Intent, `loops`' "status and loop agree", four outcomes of `process-hooks`). Nothing else in the restated text differs from canonical text. The
  deltas were generated by a script from canonical text at 660fdc9; the same script is
  run again when the draft is rebased (see Order).
- `evals` names the product once, in its Intent, and is left out (Out of Scope in the
  intent: a merged intent at risk `high` needs an Ethical Considerations element that
  `evals` does not have).
- The four old-format capabilities (`intent-first-workflow`, `openintend`,
  `governed-workflow`, `intent-format`; 19 uses of the name; the fifth, `change-authoring`,
  does not name it) cannot take a delta and keep the old
  name.
- Specs: `ci/spec.md`, `invariant-tests/spec.md`, `process-hooks/spec.md` and
  `project-init/spec.md` name the product or `OPENINTEND_*`. Spec deltas are written
  during the build, with the criteria for the new outcomes and constraints.
- The remaining ~270 canonical uses are the folder `openintend/` and
  `openintend <command>` in sections that do not name the product. Both stay true
  (the folder is kept, the alias runs the same program).

### (d) History that must not change: 2,156 uses

| Where | Uses | Why it stays |
|---|---|---|
| `openintend/changes/archive/**` | 998 | the approved record, bound by hashes (rule 4) |
| `evals/results/**` and `evals/CHANGES.md` | 474 | dated eval transcripts and their log |
| `docs/superpowers/**` | 419 | dated specs and plans, linked by file name |
| `research_notes/**` | 132 | dated research, file names include "OpenIntend" |
| `approved files of other open changes` (`change.yaml`, `intents/`) | 72 | editing them closes their gates (rule 2) |
| `reports/**` | 61 | dated reports, file names include "OpenIntend" |
| `openintend/ledger.jsonl` | 0 | the ledger never names the product; it is append-only anyway |

The unapproved `specs/` and `design.md` of other open changes (36 uses) belong to
those changes and are left to them.

## Approach

1. **Program.** Add `bin/ivk.js` (the same four lines as `bin/openintend.js`);
   `package.json` gets `"name": "ivk"`, `"bin": { "ivk": "bin/ivk.js", "openintend":
   "bin/openintend.js" }`, and `repository`, `bugs`, `homepage`.
   `program.name('ivk')`. One constant for the command name in messages (for example
   `CLI = 'ivk'` in a small `src/name.ts`), used by every message that names a
   command, so the name lives in one place.
2. **Hooks and guard.** `src/hooks/shell.ts` treats `ivk` and `ivk.js` as the CLI, as
   it treats `openintend` today; the refusal tests are run once per name. The
   pre-push recogniser accepts the old and the new mark. `installed.ts`, the adapter's
   `index.mjs` and `init.json` write the new names. Recognising an existing hook stays
   prefix-based, so an installed `npx --no-install openintend` prefix keeps working;
   the text around it is out of date and `ivk hooks install` refreshes it. The guard's
   rule E already lets a `hooks install` refresh through.
3. **Environment.** One helper reads `IVK_X ?? OPENINTEND_X`; the Stop hook and
   `vitest.config.ts` use it. CI sets `IVK_TEST_RESULTS`.
4. **Text.** README and the documentation under `docs/` (except `docs/superpowers/`,
   which is dated history; page names there never contain the product name, so only
   text changes): the README's title, the "formerly OpenIntend" sentence, every command, the
   install URL, the anchors), `CLAUDE.md` (`node bin/ivk.js …`), `AGENTS.md` (no
   product name today), the `instructions` topics and templates, `init`'s block, the
   evals' README, prompts and runner messages, `examples/handover`, file headers and
   comments. Old-name prompts for the eval arm keep the arm ID.
5. **Check.** `tests/product-name.test.ts` scans current text for `OpenIntend` and
   `openintend <command>`, with the allowances the intent lists.
6. **Canonical.** The deltas above; spec deltas for the criteria that name
   `OPENINTEND_*` or the product.

Verification: `npm run build`, `npm test`, `validate`, `verify`, the guard, plus a
temporary project initialised by the code on `main` before the change: after the
change `hooks status` reports its hooks out of date (not missing), `ivk hooks install`
makes them current, `ivk init` replaces its block, and every gate gives the same
answer.

## Order with other open changes

- **docs-split** (drafted in session openintend-105) moves detail from `README.md` into
  `docs/` and is built before both renames: a rename is a text sweep that re-runs
  cleanly over the moved text, a structural move rebases badly. It also puts deltas
  on `ci`, `decision-words`, `guided-intent`, `invariant-tests`, `loops`,
  `process-hooks`, `project-init` and `spec-serves`, which this change restates too,
  so this change is approved after docs-split is archived (or its deltas are
  generated again then).
- **intent-driven-naming (PR #303, issue #302)** renames the method ("intent-first" →
  "intent-driven") and leaves the product name out of scope; this change renames the
  product and leaves the method alone. They touch different words, but some lines
  contain both (for example the refusal `"<id>" is not an intent-first change: use "openintend …"` and the README line that quotes it, and messages in `src/cli.ts` and `src/commands/validate.ts`), and
  both changes restate `spec-serves`' Domain Context. Order:
  1. intent-driven-naming (and docs-split) are approved, built and archived first.
  2. Then this draft is rebased on `main`, its deltas are generated again from the
     canonical text as it is then (so they carry both renames, and gain a delta for
     the new `naming` capability if its text names the product), and the owner
     approves it. An archive that touches one of this change's capabilities after
     its approval would close its gate ("canonical changed").
  3. This change is built on top of the new wording, and archived after it.
  Where a current-text line has both old words, the build of this change only swaps
  the product name and the command in the line intent-driven-naming left.
- **decision-words-specs (#279), publish-new-change and readable-approve** also modify
  `decision-prompts`: approve this change after they are archived too, or regenerate
  the `decision-prompts` delta when they are.
- **verifier-evals** modifies `evals`, which this change leaves alone; no conflict.
- **openintend-103** (the website landing page) uses the new name; `homepage` points
  to intentverification.dev only once it serves a page.
- The repository transfer is the owner's step and can happen at any time: GitHub
  redirects the old URL, and the README and `package.json` point to the new one when
  this change is built.

## Out of scope

As the intent lists: the transfer and publishing, the website, the method's name, the
four old-format capabilities, `evals`, other changes' approved text, a renamed project
folder and a `migrate` command.
