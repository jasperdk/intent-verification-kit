# Design: linked-change-folders

## Approach

One module says what a change folder is, and everything that lists open changes reads it.
`src/change/folders.ts` holds `openChangeIds` (the plain folders under `ivk/changes/` with a
`change.yaml`, except `archive`), `linkedChangeFolders` and `isLinkedChangeFolder`. It imports
nothing of the change module, so that `src/change/request.ts` can read it without an import
cycle; `src/change/load.ts` exports the three again.

- `status`, `loop`, `block`, `approve` (through `status.ts`), `verify`, the decision checks of
  `validate` and `requestHolders` call `openChangeIds`. Before, most of them had their own copy
  of the same filter; the guard's copy followed links.
- `loadChange` refuses a change folder that is a link with `LinkedChangeError` (a `UsageError`,
  exit `2`), also a link that leads nowhere or to a folder without a `change.yaml`. `gate`,
  `verify`, `archive`, `decisions --change` and `show` get the refusal from it. `status`, `loop`
  and `block` look the ID up in the ledger before they load, so they call `refuseLinkedChange`
  first: a link under the ID of an archived change is refused too.
- `validate` adds one report per link under `ivk/changes/`, against the path of the link, with
  the error `change-folder-link`. Nothing behind the link is validated.
- `ivk new <id>` refuses an ID whose place holds a link, a dangling one too.

## The guard

Two things are kept apart in `src/guard/guard.ts`:

- `openChanges` (exported) is `openChangeIds`: the guard's list of open changes. Only these
  cover work: rule F (a zone) and the coverage rule (P, Q) ask a covering gate of a plain folder
  only, since a folder that is a link is no change. (The review of #770: a linked folder whose
  `change.yaml` names a request has its gate opened by the policy, so it must not cover.)
- `judgedFolders` is the list the file rules walk (A, A2, S, B, L, D, the queued archive and
  today's rules, and the request check T): the open changes and each link under `ivk/changes/`
  with a `change.yaml` behind it. A request named behind a link is judged as before, so a request
  that does not count stays a finding. This is the constraint "Findings behind a link stay": the files are judged by
  their paths under `ivk/changes/<id>/`, read through the link, exactly as before. For that the
  guard alone passes `throughLink` to `loadChange` and to `runGate` (not a command-line
  option), as it already passes `archives` and `policyFrom`. Rule U (`refused.ts`) already read
  every name under `ivk/changes/` and is not changed.

The new finding is in `src/guard/unseen.ts`, which already walks every path of the project
folder without following links. `survey` returns two lists:

- `hidden`, as before: a link out of the project and the like, which end the judging, because
  the guard cannot read what lies behind them as the pull request's;
- `links`: each link the head has in the project folder (the folder itself included) that the
  base does not have with the same text, and that stays inside the project. The command adds
  these to the violations and goes on judging, so the finding of an edit behind the link is
  reported beside it. They are never among the owner step's findings, so the label does not
  cover them.

A link in the project folder that leads out of the project keeps its earlier finding and
message. A link whose text the pull request changes counts as one the base did not have, as
it already does for a link out of the project.

## Choices a reader would otherwise guess

- The message of a command: `"<id>" is no open change: the change folder ivk/changes/<id> is a
  link, and a change folder is a plain folder`, with the next step `put the folder itself
  there: …`. The guard's: `<path>: is a link (to <text>), and nothing in the project folder is
  a link: …` with `put the folder or file itself there`.
- `archive` under `ivk/changes/` is not judged by the list (the intent says "other than
  `archive`"); as a link it is the guard's finding like any other path of the project folder.
- The history test holds the new rule against every commit up to the default branch this
  change was built on (`LINKS_BUILT_ON`), beside the earlier pin, which stays where it was.

## Out of scope

- The hook does not refuse making a link (the intent says so); the guard binds.
- Links outside the project folder: judged as before.
- A link deeper inside a change folder that the base already holds: not reported by the guard,
  and `validate` reports only the change folder itself.
