# Design: publish-providers

## Approach

Keep the publishing path of `src/owner-step.ts` as it is for `github`, and add one
branch in front of it. The fix of #333 (`override-change-yaml`) stays untouched: the
`command` route never reaches `publish()`, `layOnto` or `restore`.

**Config.** `src/project.ts` adds two read keys to `CONFIG_KEYS`: `publish.via`
(default `github`, check `publishViaOf`: `github`, `none` or `command`) and
`publish.command` (default `none`, check: a non-empty string, and required when `via`
is `command`). `strict-config`'s `checkConfig` reports unknown keys under `publish`
and refused values with their line; nothing new in `src/config.ts`.

**Mode.** `OwnerStep.detect` reads `publish.via` first:

| Setting | `--no-pr` | Mode |
|---|---|---|
| absent or `github` | no | today's detection: `publish` or `print` |
| any | yes | `print` (`--no-pr was given`), as today |
| `none` | no | `print` with the reason `publish.via is none in config.yaml` |
| `command` | no | new `{ kind: 'command', top, prefix, command }` |

`publishing` stays true only for `publish`, so `openPr` and `waitFor` do nothing for
the `command` and `none` routes.

**Command route.** In `finish`, after `written` is known: when the mode is `command`,
build the payload, run the command and return its lines. The payload, one JSON
object with keys in this order:

```json
{ "version": 1, "step": "approve", "changes": ["publish-providers"],
  "files": ["openintend/changes/publish-providers/change.yaml"],
  "subject": "change: approve publish-providers", "body": "…",
  "branch": "owner-step/publish-providers-intent" }
```

`step` is the command's name and `changes` the change IDs the run recorded on:
`FinishInput` gains these two fields and the five callers set them. `files` is `opening.named`
(the written files and, for a change new to the default branch, its approved files),
so a command publishes the same set as `github`. The command runs through the runner
`src/verify/run.ts` uses for checks, with `verifyTimeoutMs(root)` and the payload on
stdin; if `event-commands` is built first its `input` argument is reused, otherwise
this change adds it. Lines printed: `Published by "<command>" (exit 0).` and the last
20 lines of its output, or `Not published: "<command>" exited <code>` (or `timed
out after <n>s`, `could not start`) with the same tail and the reminder that the
decision is recorded in the written files.

**Guard.** `src/guard/guard.ts` gains a finding next to G: the base's and the head's
`publish.via` and `publish.command` differ, or a file named by either command
changed. It is waived only by `owner-step`, like F and G. Naming files reuses
`namedFiles` from `event-commands` when it exists; otherwise this change adds it with
the full rule: each whitespace-separated word of the command (quotes stripped) that,
relative to the project root, is a file in the base or head tree, plus `package.json`
when the command starts with `npm run ` or `npm ` followed by a script name. The
second change to be built takes the other's function. A test covers
`publish.command: npm run <script>` with a pull request that changes only that script
in `package.json`.

**Docs.** `README.md`: a row for `publish` in the config table and a short
"Publishing owner steps" section with the GitLab recipe, and the note that a `command`
that opens a GitHub pull request adds the label `owner-step` itself, or the guard
reports the owner's own records in it. `docs/file-formats.md`: the
`publish` map and the payload. `docs/commands/approve.md` (and the other owner-step
pages, which link there): the routes. `docs/commands/guard.md`: the new finding.

## Coordination with open changes

- `event-commands` (drafted, not approved) adds the stdin `input` to the check runner
  and `namedFiles` to the guard. Neither depends on the other: whichever is built
  second reuses the other's code in a merge.
- `risk-policy` (drafted) also adds keys to `CONFIG_KEYS` and a guard finding on
  `config.yaml`; a merge takes both.

## Risks

- `src/guard/guard.ts` is in a `force_high` zone, hence the risk `high`.
- A `command` route skips the owner-step pull-request wait and the laying onto the
  tip; a project on that route numbers records as its checkout holds them. Stated in
  the docs; the gates and the ledger chain still catch a doubled number.
