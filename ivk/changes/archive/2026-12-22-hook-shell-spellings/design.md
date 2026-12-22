# Design: hook-shell-spellings

## Why this change exists

The change claude-hook-hardening promised that a shell command which removes, moves or
overwrites a hook file is refused however it spells the path. Building that inside its
pull request took eleven review rounds without converging, and the owner split the
outcome off. This change is that outcome, designed as a whole. Five things the rounds
showed, which this design answers instead of repeating:

1. **Listing forms does not converge.** sh, bash and zsh each have their own pattern,
   brace, quoting, redirection and option syntax, and options can be set outside the
   command (a user's shell start-up files). A fix for one form broke another.
2. **The hook was slower than its timeout**, twice, and a timeout lets the call run.
3. **Honest everyday commands were refused** on the way: quoted editing scripts,
   long here-documents, brace lists.
4. **Caps truncated and carried on** instead of refusing or judging conservatively.
5. **Narrowing a class rule** to let one honest command through reopened holes; at the
   end the branch allowed several hundred commands that `main` refuses.

Public text (this file, the intent, the spec, the issue, the pull request and the test
titles) names categories and outcomes only. Exact inputs stay out of it.

## What needs protecting

Hook files are of two kinds, and weakening them bites at different times:

- **Wiring:** the files that tell a harness to run the hooks (the harness's project
  settings, hook lists, plugin and extension files) and the guard workflow. (The archive
  job is guarded by its own rule in the guard and is outside this change.) Claude Code's documentation says it reads its hook settings once, at session
  start; opencode and Pi load their plugin or extension when they start. So weakened
  wiring mostly bites the *next* session, and in a pull request, where the guard reports
  it. (The build's trial confirms the start-up reading for each harness, Codex included.)
- **Code the hook runs on every call:** the launcher and what it loads. Rewriting it
  bites at once, for the rest of the session.

The process-hooks intent already puts "making it impossible for an agent with shell
access to break a rule" out of scope, and `docs/hooks.md` already states that a program
the agent runs can write any file. That applies to hook files as much as to the ledger:
no reading of shell spellings closes it, because a short script writes the file without
any spelling of its path in the command. A promise of "refused however spelled" was
therefore stronger than any spelling reader can keep.

## Options

### A. Model the shell syntax, with a real reader per shell

Parse each command as sh, bash and zsh would, with every option set, and expand
patterns, braces and paths against the disk.

- **A determined agent can still:** run a program that writes the file; build the path
  at run time from variables, substitutions, functions or aliases; rely on options set
  in the user's start-up files, which the hook cannot see; use a writer the reader does
  not know (archivers, editors, sync and patch tools); hit a version difference between
  the reader and the installed shell.
- **Honest work blocked:** whatever the reader misreads; the rounds hit quoted editing
  scripts, here-documents and brace lists.
- **Review:** the reference is three shells' grammars times their options times their
  versions. A differential against `main` is finite, but "every spelling" is not, so
  each round can find a new form. This is the approach the rounds took.
- **Cost:** a large parser in `src/hooks`, disk reads for patterns (the slow part), a
  budget on all of it, and upkeep as shells change.
- **Harnesses:** shared, but each harness runs a different shell (Claude Code runs the
  user's own), so the reader has to assume the union of all of them.

### B. A conservative rule on names instead of syntax

In a writing position, refuse any word that after decoding contains a hook folder or
hook file name, or holds any character that is special to any of the three shells
under any option, unless the fixed text around it rules out every hook path (a fixed
first folder that holds no hook file, with no step up). A bare file name that ends a
hook file's path counts where the working folder is not known.

- **A determined agent can still:** run a program; build the path at run time; use a
  writer the rule does not list; go through a link or a function defined earlier.
- **Over-refuses, stated:** removing with a pattern at the project root or above a hook
  folder (cleaning the whole project, or hidden files); patterns whose fixed text does
  not pin a folder; a writing word that starts with a variable or substitution; another
  tool's file whose bare name equals a hook file's name, from an unknown folder.
- **Review:** smaller than A, but of the same kind: the decoder (quotes, escapes, the
  shells' special quoting, braces) is still per-shell syntax, and most of the rounds'
  regressions were in decoding and splitting words.
- **Harnesses:** shared.

### C. Stop judging spellings; notice the files instead

Protect hook files by their state, not by how a command names them. Three ways:

- **C1. Check before every call.** The tool-call hook compares the hook files with a
  committed baseline, with the guard's own reading of "weakened", and while one reads
  weaker refuses everything but restoring. Catches every means, programs included, one
  call later.
- **C2. A post-tool hook.** The same check right after each call. It adds an installed
  entry in four harnesses (each with a different post event), so every project
  reinstalls, and it gains only the last call of a session over C1.
- **C3. Rely on the guard.** It already reports a weakened hook file in a pull request;
  state the local gap as a limit. Cheapest, but an agent then works unhooked in later
  sessions until its pull request.

For C1:

- **A determined agent can still:** rewrite the launcher or other code the hook runs,
  which ends the check for that session; weaken a file in the last call before the
  session ends, where no stop hook answers (opencode has none; the person may end any
  session), after which the next session may start without the removed wiring; move the
  commit the check compares with in the same command; work in a folder with no commit.
  The weakening call itself runs, but the rest of that call is judged by the other rules
  as today. The guard in CI binds in every one of these cases.
- **Honest work blocked:** none while the hook files are intact, since the check reads
  file states and no command text. While a file is weakened, everything but restoring
  and reading is refused. An owner who weakens a hook by hand in the checkout an agent
  works in stops that agent until the weakening is on the default branch and merged in,
  which is the intended reading.
- **Review:** finite. The states are the guard's own list of what weakens a hook
  (removed, emptied, entry removed or altered, turned off), times the hook files, times
  four harnesses, times three means (shell, program, edit). The judgement is
  `weakened()`, which the guard already runs on every pull request.
- **Harnesses:** each adapter calls one shared function first in its tool-call hook,
  and in its stop hook (Claude Code, Codex, Pi). No installed text changes.

### D. A mix (recommended)

C1, plus `main`'s shell rules for hook files left as they are, plus the three corpus
properties (nothing the base refuses is allowed, the everyday set passes, every call
answers within one budget). The shell rules stay the fast, specific early warning for
the plain spellings they already refuse; the check covers every other way; the
properties keep the shell rules from getting weaker or slower later.

| | A | B | C1 | D |
|---|---|---|---|---|
| Programs that write a hook file | open | open | caught next call | caught next call |
| Spellings the reader misses | open, unbounded | open, fewer | caught next call | caught next call |
| Plain spellings | refused before | refused before | caught next call | refused before |
| Honest work at risk | high | stated list | none while intact | none while intact |
| Review | unbounded | per-shell decoder | finite states | finite states plus corpora |
| Installed hooks change | no | no | no | no |
| Four harnesses | shared, union of shells | shared | shared, stop in three | shared, stop in three |

*My call:* D. It is the only option whose review has an end, it catches the class of
writes A and B cannot (programs), and it changes nothing a project has installed. What
it gives up against A and B is the timing: a spelling the shell rules miss runs once,
and the refusal comes at the next call.

## How D works

### The check

A new harness-neutral module `src/hooks/intact.ts` answers "which hook files read
weaker than the baseline":

- **Disk side:** `readHookFiles()` from `src/hooks/installed.ts`, limited to the files
  git tracks or the fixed hook paths, so that it does not walk the whole tree on every
  call (`treeHookFiles()` walks it; the guard can afford that, a per-call hook cannot).
- **Baseline:** the same files in the commit HEAD shares with the default branch, read
  from git's objects in one process with the remaining budget as its timeout. The
  default branch is `origin/HEAD`, as the gates read it (the current decision "Gates
  read the policy from the default branch"), else the local default branch. Without a shared commit, HEAD; without HEAD, no baseline: the hook
  judges as today, and the limits say so.
  - *Not HEAD alone:* a command that weakens a file and commits would move HEAD with it.
  - *Not "what install would write":* that would refuse every agent in a project whose
    hooks are out of date or not yet installed, which is honest and common.
- **Judgement:** `weakened(baseline, disk)` from `installed.ts`, the guard's function,
  for what it judges: the chosen harnesses' hooks and the guard workflow. The archive
  job is not among them; the guard's own rule for it reports a change in a pull request,
  and this check does not extend `weakened()` to it. The pre-push
  hook is not compared: it is not committed. A hook file that is not tracked (a local
  settings file) is compared with its absence, which `weakened()` reads as an addition
  unless it turns the hooks off.

### While a hook file reads weaker

Each adapter's tool-call hook runs the check first. While any file reads weaker it
refuses every shell command and edit except:

- `ivk hooks install`, in the forms the rules already read as an `ivk` call;
- restoring the weakened files from the baseline or HEAD with git;
- the read-only commands of the unbuilt wrapper's recovery list (looking at the state
  and the difference);
- an edit of a weakened file whose result does not read weaker (judged by its text, as
  edits of hook files are today).

The refusal names the file, the hook it weakens, `ivk hooks install` and the git
command that restores it. Each stop hook (Claude Code, Codex, Pi) runs the check before
it looks at `IVK_CHANGE`, and keeps the agent working with the same message. A failure
inside the check is a refusal, as every hook failure is today.

### The shell rules

They stay `main`'s. This change adds no reading of a shell form. Their only change is
that they take the call's budget (below). The unbuilt wrapper (`scripts/claude-hook.mjs`)
does not change: before a build it already refuses everything but the recovery
commands.

### One budget per call

`src/hooks/budget.ts` (new) holds one deadline per hook call, created where the call is
read (`src/commands/hook.ts` for the command-run hooks, the in-process entry for opencode
and Pi) and passed to the check, `checkCommand` and `checkWrite`. Every loop whose work
grows with the input, and every spawn, checks it; a spawn gets the time left as its
timeout. Past the deadline the call ends in a refusal that says the hook ran out of
time; nothing catches that and carries on.

- *My call:* 2 seconds. The shortest installed timeout is Claude Code's 10; Codex's
  is 30; opencode and Pi run the hook in their own process with no timeout, where a slow
  hook stalls the harness.
- The hook reads its whole input and states the largest input it reads; a larger one
  is refused as too large, not cut. The generated budget inputs go up to that size.

### The corpus and the three properties

Under `tests/hooks/corpus/`:

- **The generator** builds commands from categories: path forms (normalised, relative,
  absolute, other letter case, steps up), quoting and escapes, each shell's patterns and
  their options, braces, redirections, writer programs and their options, nested shells
  and evaluated text, working folders, and wrappers; for each hook file of each harness.
  It is seeded, so it gives the same list every run, and it adds every command the hook
  tests pass to the shell rules.
- **The recording** holds the base commit's answer (refused or not) for each command and
  names the commit. A script builds that commit in a temporary checkout and writes it;
  the test "the recording is the base's" does the same and compares. A later change to
  the shell rules records again from its own base, so the line only ever rises.
- **The everyday set** is a named list with a category per command (the intent names
  the minimum). It only grows unless the owner approves otherwise.
- **The budget** is asserted with a faked clock at each site that checks it, and the
  corpora are run through the built hook with wall time as a sanity bound well under the
  installed timeout. "Every call within the budget" fails at red only if the base is
  slow on the largest generated inputs; if the red run shows it passing, the build
  declares it a baseline with that reason instead of fitting the inputs to the base.

Each harness is driven through its adapter with that harness's own input shape, from
the project folder, a subfolder and no working folder.

**Why the review has an end.** A reviewer checks the generator's categories against
this list, the property assertions, and the check's states against `weakened()`. A
spelling the shell rules miss is not a finding unless it also gets past the check, and
the check reads no spelling. A finding is then one of: a weakening state the check does
not see, a property that fails, or a call over the budget, each a bounded question.

## Modules and files

| File | What changes |
|---|---|
| `src/hooks/intact.ts` (new) | The check: hook files on disk against the baseline, with `weakened()` |
| `src/hooks/budget.ts` (new) | One deadline per call; the out-of-time refusal |
| `src/hooks/installed.ts` | Reading the hook files at a commit from git's objects; the tracked-files listing |
| `src/hooks/rules.ts`, `src/hooks/shell.ts` | Take the budget and check it in their input-dependent loops; no new shell reading |
| `src/commands/hook.ts` | Creates the budget for a command-run hook |
| `adapters/claude-code`, `codex`, `opencode`, `pi` | Run the check first in the tool-call hook and in the stop hook; create the budget in-process |
| `docs/hooks.md`, `README.md` | Protection by noticing, and the limits the intent lists |
| `tests/hooks/hook-shell-spellings.test.ts`, `tests/hooks/corpus/*` | The scenarios, the generator, the recording, the everyday set |

**Risk.** High. `src/hooks/**` and `adapters/**` are `force_high` zones in
`ivk/config.yaml`, and the change decides what every harness's hook lets through.

## Relation to other changes

- **claude-hook-hardening.** The owner's override (pull request #647) removes its outcome
  "A hook file is named in any spelling", and its pull request #592 goes back to `main`'s
  shell handling. Its outcome "Before a build, the same paths are protected" refers to the
  spellings the built hook refuses; under D those stay `main`'s, so nothing there moves.
  Both changes edit `src/hooks/rules.ts` and the adapters: build this one after #592 is
  merged.
- **machine-hooks** replaces process-hooks' Out of Scope. Out of Scope is one prose
  element, so a second replacement here would close one of the two gates when the other
  archives. What this change does not promise is therefore an outcome (the documented
  limits), not a replaced Out of Scope.
- **No reinstall.** The constraint keeps `hooks install`'s text as it is, so no pending
  reinstall entry is needed.

## Open choices for the owner

1. D, or another option above.
2. The baseline: the commit shared with the default branch (recommended), HEAD, or what
   install writes.
3. The budget: 2 seconds.
4. Stop hooks keep the agent working on a weakened hook file even without a change named
   for the loop (recommended).
5. Out of Scope: left to machine-hooks now; a later change can fold the limits in once
   machine-hooks is archived.
