# Design: scratch-copies

## Approach

The shell rule refuses a write to a hook file by the end of its path, in any folder
(`checkHookCommand` in `src/hooks/rules.ts`: `writesTo(words, namesConfig)`). This change adds
one case that passes, an allow-list read as `fixture-config` reads a fixture's `config.yaml`,
and one line to the refusal. Nothing is taken out of the rule: the case is asked only for a
command the rule refuses today, and when it does not hold the command is refused as before.

## Modules

- `src/hooks/fixture.ts` keeps `fixture-config`'s case and gives its parts a name each so that a
  second case can use them: the temporary folder, a literal path, where a path really lands
  (`placeOf`), the identity of the folders above a file, whether a place is or holds one of a
  list of protected files (`isOrHolds`), and the places a command line names (`readPlaces`:
  redirects, the operands of a writer the rules know, a folder destination joined with each
  source's name). Its answers for a `config.yaml` do not change.
- `src/hooks/scratch.ts` (new) holds the case:
  - `projectHookFiles(root)`: the absolute paths of the project's hook files. Those in the
    project folder (`hookConfigFiles()`, which lists both names of the guard workflow, and the
    files adapters own anywhere in the tree); the pre-push hook git runs for the project
    (`prePushPath`, which follows the git data, and `.git/hooks/pre-push` in the folder); and
    each settings file an adapter finds outside the project from the hook's own environment
    (`machineFiles(process.env)` of every shipped adapter, whether or not the project lists it
    under `machine_hooks`).
  - `writesScratchHookFile(words, root, names)`: whether a simple command is the case.
  - `scratchPath(word, root, startsIn)`: the absolute path the refusal may name, or null.
- `src/hooks/rules.ts`: `checkHookCommand` asks the case before it refuses; the line check
  (`steadyLine`) answers for both cases in one walk; `HOOKS_REFUSAL` takes the added line;
  `RuleOptions` gains `startsIn` (the folder the harness says the call starts in, used for the
  message only) and `scratchCase` (false once the line leaves the case).
- `adapters/*/index.mjs`: each passes the start folder its harness gives (`cwd` for Claude Code,
  Codex and Pi, `directory` for opencode) as `startsIn`. No other adapter change, so every
  harness answers as the shared rule does.

## The case

A simple command passes when all of these hold; otherwise it is refused as today.

1. The project folder is known, and the line is one the rule can read whole, as for
   `fixture-config`, with two differences: `cd` beside one writer that links, moves or copies
   does not end the case (every place is an absolute path, and git finding its repository from
   the folder it starts in is allowed), and a `GIT_…=` assignment anywhere on the line ends it.
2. Only assignments stand before the program, none of them `GIT_…=`; the program is read by
   `readPlaces`, where git takes no option before its subcommand but `-C`.
3. Every place is a literal absolute path in plain path characters (letters, digits and
   `. _ / - @ + : % =`) whose landing can be told, and no word holds a `<` or `>` outside a
   redirect the reading recognises: a shell or PowerShell can read any other character as the
   start of a second place (review of 2384cccb, finding 1). It neither is nor holds one of the
   project's hook files, judged cheapest first (see "Cost" below): a place the rule names must
   not lie in the project folder as written; a place that is or holds the project folder, or a
   settings file found from the environment, by path or identity, is refused; a file with a
   second name (a hard link) is refused as one whose identity cannot be told; a place inside the
   project folder (real path) is refused when it is a folder, a place the rule names (a hook
   folder that is not there yet among them: finding 2) or a path that names a hook file, the
   rule's predicate asked of the word, its real path and its project path, so a doubled slash or
   a link names no other place (re-review of 109443b9); and
   last every place is compared with the full list `projectHookFiles` gives, placed once per
   call, so a hook file that is a link elsewhere, and the pre-push hook wherever the git data
   sits, are judged by their real place.
4. Every place the rule names as a hook file or hook folder, and every place that is a folder,
   lands inside the temporary folder. A folder outside it could hold a hook file, and the rule
   does not walk it to find out. A place that is neither (a plain file the command reads or
   writes beside the hook file) may lie anywhere.
5. Every word the rule names as a hook file or hook folder is one of those places: no option
   value or script hides another.

## Decisions a reader would otherwise guess

- **Which places are judged.** The intent judges "every place that is a hook file or a hook
  folder", where a hook folder is also any folder that holds a hook file. Point 4 reads that
  without walking folders: a folder counts as one that may hold a hook file.
- **Outside settings.** Only Claude Code's adapter names settings outside the project
  (`machineFiles`). The other adapters name none, so the list holds none for them. Their user
  settings are still refused when not inside the temporary folder, which is where they are on a
  real machine.
- **The added line.** Every refusal of a shell write to a hook file ends its reason with: "One
  shell write passes: a scratch copy, when every hook file and hook folder the command names is
  an absolute path inside the system temporary folder (`<folder>`) and none is this project's
  own." When a named place is a relative path, the start folder is known, and the resolved path
  would pass points 3 and 4, it adds "Written that way, `<word>` is `<absolute path>`." The
  start folder follows a plain `cd` earlier on the line. A file edit's refusal, and a machine
  settings file's, keep their text.
- **Red and the baselines.** The four baseline scenarios assert today's reason only; the added
  line is asserted by the new scenario "Refusals near the temporary folder", since a baseline
  has to pass before the code.

## Cost

The hook has one budget of 2 seconds per call, and `hook-shell-spellings` judges a corpus of
about 228,000 calls. A first build listed every hook file of the project for each judged command
(a walk of the tree, git, a real path and the folders above each file) and made that corpus about
four times slower. Now nothing is read on disk before a string-only sieve has decided most
calls: a place in plain path characters, no stray `<` or `>`, and a place the rule names not in
the project folder and inside the temporary folder, as written; and a refusal names no path for a
relative word that resolves into the project folder. What a call is judged against (the temporary
folder, the project folder, the settings outside it) is placed once per call (`newCall`, since
nothing changes while a call is judged). Only a command that passes every cheaper test reaches the
full list of the project's hook files (a walk of the tree and git, once per call). On the corpus
(a fixed 1-in-10 sample, run by the test's own `judge.mjs`) this build takes 24.9 to 25.9 s against
25.9 s for `main`'s, with the same answers.

## Out of scope

As the intent says: a key that marks a folder as scratch, shell writes outside the temporary
folder or by a relative path, reads refused today, and refusing a push from the temporary
folder. Also not built: a refusal that tells a worktree of the project from a clone (the issue
asks for "use a fresh clone" there; the approved intent asks only for the path that passes, and
a worktree's shared pre-push hook is refused by identity with today's text).
