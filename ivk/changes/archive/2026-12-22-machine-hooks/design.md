# Design: machine-hooks

A project names, under `machine_hooks` in `ivk/config.yaml`, chosen harnesses whose hooks the
machine provides in that harness's own settings outside the project. This design says where
each part of the intent lives and the decisions the intent leaves to the build.

## The key

- `machine_hooks` is a list of adapter names. `src/hooks/harness.ts` reads it:
  `machineNames(config)` takes the names as written (a single word counts as one, as
  `chosenNames` does, so the hook and the guard judge an addition by what is written), and
  `machineHooksOf(config)` is the check `validate` runs through `CONFIG_KEYS`: a value that is
  not a list of names, or a name that is not a chosen harness, is a `UsageError`, so
  `validate` reports `config-invalid-value` on the key's line.
- `machineAdapters(root, chosen)` gives the chosen adapters on the list. A list `config.yaml`
  cannot read counts as empty there: the commands refuse an unreadable choice already.

## What the adapter adds

Optional members of `HarnessAdapter`, so an adapter without them cannot be put on the list
(`validate` says so: the harness has no machine settings):

| Member | What it gives |
|---|---|
| `machineFiles(env)` | The absolute paths of the harness's settings outside any project, in the order it reads them. Claude Code: `$CLAUDE_CONFIG_DIR/settings.json` or `~/.claude/settings.json` (from `HOME`), then its managed settings at the fixed path of the platform. |
| `machineSeen(machine, project)` | Its hooks as those files hold them, with the project's files that can turn them off. A hook is `current` when an entry is exactly what `machineEntry` writes for its prefix, through any command but the project launcher (which a machine cannot run for every project); `disabled` when a machine file or a project file turns hooks off. |
| `turnsOff(project)` | Whether the project's own files turn this harness's hooks off wherever they are installed. Claude Code: `disableAllHooks` or `allowManagedHooksOnly` other than `false` in either project settings file. A project settings file Claude Code skips does not count: skipping it drops only what it holds. |
| `machineEntry()` | The text to install, as `hooks status` and `hooks install` print it. Claude Code: the `hooks` object with the two entries, running `ivk hook claude-code <event>`. |
| `projectRoot(input, env, cwd)` | The project folder a hook call is for (Claude Code: `CLAUDE_PROJECT_DIR`, the input's `cwd`, the process's). |
| `withoutCli(event, input, message)` | The answer when the CLI that should judge is not installed: as the launcher's missing branch (refuse with exit `2`, except a shell command that is exactly `npm ci`; the stop hook lets the agent stop). |

Nothing under `src/` names a harness or a settings path.

## Install, status and validate

- `installHooks` skips the adapters on the list and prints, for each, that its hooks come from
  the machine, the file to put them in and `machineEntry()`. The guard workflow and the pre-push
  hook are written as before. Files already there stay.
- `hookStates(root, harnesses, env)` reports a harness on the list from `machineSeen`, with the
  machine file it was found in (the first of `machineFiles` when missing). Each report gets
  `place: 'project' | 'machine'`, only in a project whose list names a harness, so the JSON of
  every other project is as before.
- `hooks status`: a machine hook that is not current fails (exit `1`) as a project hook does.
  Missing, it adds the note that the project expects it from the machine, that agents here are
  checked only by the guard on their pull request, and the entry and the file. "Run ivk hooks
  install" is printed only when a project hook fails.
- `validate` leaves the harnesses on the list out of its hook warnings, so it reads no machine
  file. With a list and a `package.json` that does not list `ivk`, it warns
  `machine-hooks-no-package` on `ivk/config.yaml`, and `hooks status` prints the same.

## The hook

- `checkWrite` on `ivk/config.yaml`: after the harness-drop check, a name the edit adds to
  `machine_hooks`, or takes off it, is refused (`checkMachine`, beside `checkChoice`), naming the
  owner's step: the hook protects the machine's entry while the working tree lists the harness, so
  taking it off first would open the entry to an agent. The guard still reports only an addition.
  Shell writes to `config.yaml` are refused already.
- `checkHookWrite` of a project hook file: with a harness on the list, an edit after which
  `turnsOff` holds where it did not is refused, as a weakened hook. A tool-call hook added
  there is refused already: with no installed entry in the project, `widens` counts every one.
- A file in `machineFiles` of a harness on the root's list is a hook target of its own:
  `checkMachineWrite` compares `machineSeen` before and after with the same test as
  `weakened` (extracted as `weakenedIn`), and refuses a removed, altered or turned-off entry,
  and, through the adapter's `machineWidens`, a hook or plugin added beside it, as `widens` does
  for the project's settings. Other edits pass. `RuleOptions` gains `root`, which the Claude Code adapter passes, so that
  `checkCommand` refuses a shell write, removal, move or in-place edit of such a file or the folder
  that holds it, named by its absolute path, under `~`, or through any variable of the hook's
  environment (`$NAME`, `${NAME}`), so `src/` names no harness's variable.
- Which harnesses are taken from the machine is read from the working tree's `config.yaml` and, by
  git, from that of the last commit and of the default branch (`origin/HEAD`, else `origin/main`),
  so moving the folder or checking out an older commit does not end the protection. The git part
  is read once per hook process. A harness whose machine settings hold the installed entry (any
  state but missing, by the adapter's `machineSeen`) counts too for the machine's settings,
  whatever any list says and in every folder on that machine: the entry protects itself, because
  the refs and the folder are an agent's to change. This goes past the intent's "for a harness on
  the list", a deviation the owner accepted (decision A2) and the pull request lists.
- In a project with `machine_hooks`, and in every folder on a machine whose settings hold the
  installed entry (`machineOfRoot`), an edit, write or shell write of a file under
  `node_modules/ivk` is refused, its path normalised first, and so is one whose real path lies in
  the folder `node_modules/ivk` links to or in that of its `bin` (`linkedIvk`: pnpm's layout, a
  `file:` install; review round 6), or in the folder of a package it imports at run time, read
  from the installed package's own `dependencies` and theirs, each looked up as Node's ESM resolver
  and `require` look it up from the importing package's folder, with and without skipping a folder
  named `node_modules` (review rounds 7 and 8;
  anchored on the installed package, not the project's `package.json`). Every place looked at
  before the one found counts, all of them when none is found, and where a dangling link points;
  a copy, move or link whose result would hold or lie in one of these is refused (review round
  8), and so is a shell command that copies,
  moves or links into `node_modules` itself (also with its target folder by option: `-t`,
  `--target-directory`): that package judges every call where `package.json` lists `ivk`, and
  `package.json` is an agent's to edit, so its protection does not depend on what `package.json`
  lists (review round 5). Removing `node_modules` or moving it away is refused only in a project with
  `machine_hooks` or one whose `package.json` lists `ivk` on such a machine (`projectMachineOf`;
  `listsIvk` in `src/hooks/package.ts`, shared with the hand-over): any other project may remove
  it as before (owner decision A2). A project settings edit that turns hooks off is refused in
  every folder on such a machine (`machineOfRoot`, owner decision, review round 6), since it would
  turn the machine's entry off there. A project's `env` setting stays unjudged, an owner-accepted
  limit (follow-up #729). A removed `node_modules/ivk` makes the hand-over refuse all but `npm ci`. The refusal names the
  machine's settings, not `machine_hooks`, which such a project may not list. A package install is a program
  the hook does not see.
- The environment is the hook process's, which the harness gives it; an agent's own variables
  do not reach it.

## The guard

- Rule E leaves out, for a harness the base branch's list names, the hooks of that harness's
  files (a hook it reports as removed, changed or off), and instead reports a branch after
  which `turnsOff` holds for that harness where it did not on the base. This finding is not
  the owner's to waive, as rule E's are not.
- Rule E3: a name on the head's list that the base's list does not have is a finding only the
  label `owner-step` turns into a notice. Taking one off is no finding.

## The version

`runHook` (`src/commands/hook.ts`), before the adapter answers: the project folder is the
adapter's `projectRoot`. When that folder's `package.json` lists `ivk` among its dependencies:

- its `node_modules/ivk` is not there: the adapter's `withoutCli` answers, saying the hook
  failed and to run `npm ci`;
- it is there, at another version than the running CLI's (`version` of the two
  `package.json` files, compared without a build suffix: `0.1.0+<commit>` is `0.1.0`) and not this package itself: the call is handed to its `bin` with the
  same input, folder and environment, and its exit code, output and error are the answer; an exit
  code other than `0` and `2` (or a signal) refuses the call, and lets the agent stop for `stop`;
- otherwise the running CLI answers.

Only the project's own folder is read, not folders above it. A project that does not list
`ivk` is answered as before.

## Differences from the intent and the spec

- The first-run criterion "Where the CLI is installed in the project or on the machine, the
  hook SHALL answer as the CLI does" now holds only where the project does not list `ivk` or
  has it installed: a project that lists it and has not installed it is refused but for
  `npm ci`, as the outcome "The repository's ivk judges every call" asks.
- The managed settings of Claude Code are read at their fixed path and are not covered by a
  test: a test cannot write there.
