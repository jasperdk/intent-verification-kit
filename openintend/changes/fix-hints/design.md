# Design: fix-hints

Every issue, refusal, usage error, guard finding and hook refusal ends with a fix hint:
one line that says what to do next and whose step it is. The change touches messages
all over `src/`, so each edit stays local: the message is kept, a hint is added after it.

## The hint

A hint is fixed text built by two functions in `src/hints.ts`:

| Function | Renders | Used when |
|---|---|---|
| `agentNext(text)` | `Next (agent): <text>` | the agent (or whoever ran an agent command) can resolve it |
| `ownerNext(text)` | `Next (owner): <text>. An agent stops here and says so.` | the step is the owner's: an owner command, or an edit of a file only the owner may change |

The format follows what `loop`, `block` and `override` already print (`Next (owner): …`).
A hint is never written by a model; names and paths are filled in from the files, so the
same state gives the same hint (constraint "Hints are fixed text").

`agentNext` never names an owner command (`approve`, `accept`, `verdict`,
`fidelity --review`, `override`) and never tells the agent to edit a file rule 2 or rule 4
protects. Where both parties have a part (write a proposal, then the owner applies it),
the two hints are given one after the other.

## Refusals and usage errors

`Refusal` (`src/change/approvals.ts`) and `UsageError` (`src/project.ts`) take the hint as
a second constructor argument:

```ts
new UsageError(reason: string, hint: string)
```

`error.message` is `<reason>\n<hint>`, so every place that prints `cause.message` prints
the hint without being edited. `error.reason` and `error.hint` keep the parts apart.
The argument is optional in the type only because the adoption evals (`evals/src`, the
owner's tool, outside `src/`) throw `UsageError` too; under `src/` and `adapters/` the
source scan in `tests/hints/complete.test.ts` fails on a missing or empty hint.

Results built directly go through two helpers in `src/hints.ts`:
`refused(message, hint)` (exit `1`) and `usage(message, hint)` (exit `2`). Each returns a
`CommandResult` with `stderr` `<message>\n<hint>`, and, besides, the optional fields
`message` and `hint`. These two are not enumerable: `--json` reads them, while a result
still compares and spreads as its exit code and output. `usageGuard` and the catch blocks
that turned an error into a result use `usageFailure(cause)` or `failure(code, cause)`,
which fill the same fields.

`approvalBlocker` and `reviewBlocker` return `{ reason, hint }` instead of a string: what
blocks an approval or an acceptance decides whose step is next (a closed intent gate is
the owner's, a missing verify run the agent's). A refused `archive` gets the owner's step
when its intent or accept gate is closed and the agent's otherwise, also when a file the
gates read is broken.

Results that are not refusals but answers that already name the next step (`loop`,
`status`) keep their text. `gate` with a closed gate gains a hint line: an `intent` gate
that is closed is the owner's (`openintend approve <id>`), a closed `accept` gate the
owner's (`openintend accept <id>`), and an `archive` gate the agent's
(`openintend verify <id>`).

## Issues

`Issue` (`src/intent/types.ts`) gains an optional `hint`. Parsers do not set it: the same
code means a different next step in a file the agent writes and in a file only the owner
may change. `ISSUE_FIXES` in `src/hints.ts` maps every issue code to the edit that
resolves it. `hintIssue(root, path, issue)` turns that into the hint by where the file
is:

| The file | Hint |
|---|---|
| a spec, a draft intent of a change with no approval, anything else | `agentNext(<fix>)` |
| an approved file of an open change (`change.yaml`, `intents/`, and for a change without `flow: 2` `design.md` and `tasks.md`) | `ownerNext(<fix> in <path>, then openintend approve <id>)` |
| a canonical file under `openintend/intents/` | `ownerNext(open a change for <capability> (openintend new <change> --capability <capability>), and in it <fix>)` |
| `openintend/config.yaml` (risk zones, loop budget) | `ownerNext(<fix>, in openintend/config.yaml)`; `config-not-read` stays the agent's |
| a hook file | `agentNext(run openintend hooks install)`; turned off by `disableAllHooks`: the owner's |

`validateFiles` adds the hint to each issue after it has gathered them, so `validate`,
`validate --json`, `show`, `verify` and `archive` show the same hint. Text output prints
it on its own line under the issue, indented by two spaces; JSON carries it as `hint`.

## JSON

Where a command has `--json`:

- each issue carries `hint` (`validate`, `show`);
- a closed gate (`gate --json`) and a refused archive (`archive --json`) carry `hint`
  beside the fields they have today;
- a refusal or usage error that today prints only text on stderr also prints
  `{ "error": { "exitCode", "message", "hint" } }` on stdout. `src/cli.ts` adds it
  (`withJson`) when the result has a hint and no stdout. stderr is unchanged.

No existing field is renamed or removed (constraint "Existing JSON fields stay").

## Guard and hook

`src/guard/guard.ts`: each finding gains a hint sentence after its text. `src/hooks/rules.ts`:
each refusal gains one; rule 1 names the owner command, rule 2 the proposal and
`openintend override`, rule 4 the command that writes the file. Other workers are
changing the guard (#309); the edits there are confined to the string of each finding.

## The unreadable change.yaml

`status` told the implementer to fix `change.yaml`, which rule 2 forbids once the change
is approved. It now gives the step to the owner: `who: owner`, the command
`repair openintend/changes/<id>/change.yaml, then openintend approve <id>`.

## Tests that keep it complete

`tests/hints/` holds:

- `complete.test.ts`: scans `src/` and `adapters/`: every `new Refusal(` and
  `new UsageError(` has a hint argument; no `exitCode: 1` or `exitCode: 2` literal stands
  outside `src/hints.ts`; every issue code the sources emit has an entry in
  `ISSUE_FIXES`; the README's issue-code tables have a Hint column with that text.
- `rules.test.ts`: no `agentNext` text names an owner command or an edit of a protected
  file; the unreadable `change.yaml` goes to the owner.
- `output.test.ts`: validate, gate, archive and a usage error print the hint and carry
  it in JSON; guard findings and hook refusals end with a hint.

## Out of scope

Rewording messages beyond the added hint and the unreadable `change.yaml`. New codes or
checks. Exit codes and decisions do not change (constraint "Exit codes and decisions are
unchanged").
