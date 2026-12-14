# Design: first-run

How the build keeps the approved intent of `first-run`. The project folder is `ivk/`.

## Order and overlap

Built in one pull request, in two parts. Part 1 is everything outside `src/hooks/`: the README
and `approve` text, the label made by the owner step, the route without GitHub, the `init` note,
the rules file a refusal names (in the adapter), the instructions block and the empty change.
Part 2 waits for `guard-gaps` to be on `main`: the launcher, the pre-push text, `hooks status`
and the hook's refusal of an agent that creates the label. All tests and the red run come first,
before either part. This change touches `src/hooks/installed.ts` (the default command, the pre-push
text, the accepted old text), `src/hooks/rules.ts` and `src/hooks/shell.ts` (the label
creation refused to an agent) and `adapters/claude-code/` (the launcher, the rules file, the
`init` note). Each of them is merged in first, and their tests run with this one's.

`stored-risk` is built, so "empty" includes "no risk statement".

## 1. A missing tool stops the agent; no hook asks a registry

**Today.** `hooks install` writes `npx --no-install ivk hook claude-code <event>` into
`.claude/settings.json`. Where `ivk` is not installed, `npx` asks the registry for `ivk`,
gets nothing and exits `1`; Claude Code blocks only on `2`, so the call goes through. The
pre-push hook runs `npx --no-install ivk guard` and asks the registry the same way.

**Decision: a launcher file, owned by the Claude Code adapter.** Nothing under `src/` names a harness, so the
launcher's text and its command live in `adapters/claude-code/launcher.mjs`; `src/hooks/` keeps the
harness-neutral parts (the pre-push text, which prefixes are out of date, and the replacement `weakened`
accepts). `hooks install` writes `.claude/ivk-hook.mjs`, and the default
command becomes `node "$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs" <event>`. The launcher uses
Node's own modules only and finds `ivk` without a registry, in this order:

1. the project's own install: `node_modules/ivk`, found with `createRequire` from the
   project root;
2. an `ivk` on `PATH`, as `npm link` gives.

It then runs `ivk hook claude-code <event>` with the same input and passes its exit code and
output on. When neither is there:

- **pre-tool-use:** it refuses with exit `2` and says that `ivk` is not installed here, what
  to run (`npm ci`, or the install steps when the project does not bring it), and that this
  is the hook failing, not a rule. The one call it lets through is a shell command that is
  exactly `npm ci`, apart from spaces at either end. That is a build command `guard-hardening`
  already lets through when the hook's code cannot load, so nothing is widened.
- **stop:** the agent may stop, and stderr says the same, as `guard-hardening` decides for
  the Stop hook that cannot load.
- input it cannot read is refused, as today.

*Weighed:* a shell form (`command -v ivk || exit 2`) needs no file, but cannot let `npm ci`
through without parsing JSON in the shell, and its text would differ between shells. A
file is one text that `hooks status` can compare.

**The pre-push hook** gets the same search in shell: the project's `node_modules/.bin/ivk`,
then `ivk` on `PATH`, else a message and exit `1`, which stops the push. It never calls
`npx`.

**The CI guard workflow is unchanged.** It runs `npm ci` first, and a registry is how a
project that depends on `ivk` gets it there.

**Upgrading.** `hooks status` reports an entry with the old default command as `out of date`,
and `hooks install` replaces it. The guard and the hook accept exactly that replacement,
from the old default text to the new one, as they accepted the renamed workflow text (#401).
Any other edit of the entry, or of the launcher once installed, is a weakened hook as today.
An entry with a project's own `--command` is left as it is, unless it runs the CLI by an
earlier name: a pre-push hook or an agent hook whose command runs `openintend` or
`bin/openintend.js` reads `out of date`, and `install` writes it with the present name, as
`movedCommand` already gives. Until now such a hook read `current` and every push failed.

## 2. Hooks say when they work only here

`hooks install` and `hooks status` read the project's `package.json`. When `ivk` is in none of
`dependencies`, `devDependencies` and `optionalDependencies`, or there is no `package.json`,
they add one warning after the list:

```text
note: ivk is only on this machine: the project does not bring it, so a teammate's agent is
refused until ivk is installed, and the CI guard cannot run. See docs/hooks.md#install-the-cli-in-a-project
```

The exit codes stay. `--json` gets `localOnly: true|false`. The README's install step 2 links
to the same section.

## 3. After approving, you know what comes next

`approve` (and `approve --all`) adds one line before the name is asked, and one after it has
published. The lines depend on the route:

| Route | Before | After |
|---|---|---|
| `github`, publishing | `After you approve, a pull request opens. Merge it and pull: then the agent can start.` | `Next: merge <url>, then git pull. Then the agent can start.` |
| printed commands (no remote, no `gh`, `none`, `--no-pr`) | `After you approve, the decision counts in this project folder.` | section 5 |
| `command` | `After you approve, "<command>" publishes it.` | `When what it published reaches your checkout, the agent can start.` |

`accept` and `verdict` are left as they are. The README's workflow says the same in one
sentence where it first names `ivk approve`.

## 4. A missing label does not stop an approval

In `OwnerStep.publish`, after the push and before `gh pr create`, the step asks
`gh label list --search owner-step --json name`. When no label has exactly that name, it runs
`gh label create owner-step --description "An owner's decision, published by ivk" --color 0E8A16`.
When that fails, as without the right to create labels, it does not call `gh pr create`: it
prints the exact command that creates the label, then the `gh pr create` command, as it prints
the remaining commands today. It runs only in a run that
recorded a person's answer, as every other publishing step.

The hook refuses an agent's `gh label create owner-step` and `gh api` calls that create it, in
`shell.ts`, beside the refusal to add the label.

## 5. A project without GitHub can go on

When the step prints the commands instead of publishing, it now says first:

```text
The decision already counts in this project folder: the agent can start here. To commit it:
  git add -- <files>
  git commit -m '<subject>' -m '<body>' -- <files>
For a pull request on GitHub instead:
  <the commands printed today>
```

The two commit lines are the same commands as today's, without the branch, so
`decision-prompts`' rule on printed commands holds for both groups. Without a git repository
it says only that the decision counts in the folder.

## 6. Claude Code finds the rules

`adapters/claude-code/init.json` gets a second note for a project without `CLAUDE.md`:
"Claude Code reads CLAUDE.md, not AGENTS.md. Create CLAUDE.md with this line:" and `@AGENTS.md`.

A refusal names the first of these that exists: `AGENTS.md` with the instructions block, then
`CLAUDE.md`. When neither exists it names `the rules that "ivk init" writes into AGENTS.md`. In this
repository that is `CLAUDE.md`, as today.

## 7. An agent knows how to start

The instructions block gets a part before "Working on a change":

```text
### Starting a change

When someone asks for new behaviour and no open change covers it: open one with
`ivk new <id> --capability <name>`, follow `ivk instructions elicit` to write the intent from
their answers, run `ivk validate`, then stop: the owner approves with `ivk approve <id>`.
```

The README gets, under install step 3, one prompt to paste:

```text
Read AGENTS.md. I want <the behaviour>. Open an ivk change for it, write the intent with me,
and stop when it is ready for my approval.
```

## 8. An empty change does not look ready

A change is empty when `touchedCapabilities` is empty (no folder under `intents/` or `specs/`,
no `capabilities:`) and `risk_statements:` holds no entry. A risk statement for a capability that
does not exist still makes it not empty: `validate` already warns about that one.

- `validate` reports the error `change-empty` on its `change.yaml`, with the fix: add an intent
  with `ivk new` or write one from `ivk instructions intent`.
- `status` names that fix as the next step, the implementer's, not `approve`.
- `approve` refuses with exit `1` and asks nothing; `approve --all` lists it as skipped with the
  reason.
- `init`'s next step reads `ivk new <id> --capability <name>`.

`new` still writes such a change when no capability is given (`guided-intent`).

## README

It has 230 lines; this adds about 8 (one sentence in step 2, the prompt, one sentence in the
workflow). Nothing moves out.

## Documentation

`docs/hooks.md` (the launcher, the local-only note), `docs/commands/hooks.md`,
`docs/commands/approve.md`, `docs/commands.md` (publishing: the label, the local route),
`docs/commands/init.md`, `docs/commands/validate.md` (`change-empty`), `docs/commands/status.md`,
`docs/commands/hook.md` (what a missing tool does).
