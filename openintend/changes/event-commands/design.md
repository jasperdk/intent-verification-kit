# Design: event-commands

## Approach

**Config.** `on` joins `CONFIG_KEYS` in `src/project.ts` as five read keys,
`on.approved`, `on.verified`, `on.blocked`, `on.accepted` and `on.archived`, each with
the default `none` and a check `eventCommandsOf` that accepts a string or a list of
non-empty strings. `strict-config`'s `checkConfig` then reports an unknown event key
(with its nearest name) and a refused value with its line. The intent asks for an
unknown event to be an error, where other unknown keys are warnings: `src/project.ts`
lists `on` in `CLOSED_MAPS`, and `checkConfig` makes an unknown key under a closed map
an error. An `on:` that is not a map is refused by the check of `on.approved` only, so
it is reported once.

**One runner.** A new `src/events.ts` holds
`fireEvent(root, event, base, fields, runner)`, which returns the runs
(`{ event, command, exitCode, timedOut }`), the warnings and whether the config has an
`on:` key. It reads `on.<event>` from the
config, and for each command calls the runner `src/verify/run.ts` already uses for
checks, with `verifyTimeoutMs(root)` and the payload as stdin (the runner gains an
optional `input` argument, passed through `src/verify/child.ts` to the shell's
stdin). It returns the runs; it never throws: a config it cannot read gives no runs
and one warning. Each warning is one stderr text per failed
run: `event <event>: "<command>" exited <code>` (or `timed out after <n>s`, or
`could not start`), followed by the last 20 lines of its output.

**Where events fire.** Each step calls `fireEvent` as its last act, after its
records are written and after any owner-step pull request is opened, and appends
the warnings to its `stderr` (`withWarnings`). The exit code is the step's own.

| Event | Fired by | Payload fields beyond the common ones |
|---|---|---|
| `approved` | `src/commands/approve.ts`, once per change that got an approval | `steps`: the steps approved, `by` |
| `verified` | `src/commands/verify.ts` for `verify <change>` with a passing run | `run`: the run's `n`, `checks`, `passed`, `failed` and `unchecked` |
| `blocked` | `src/commands/block.ts` when a block is recorded (not `--lift`) | `reason` |
| `accepted` | `src/commands/accept.ts` after `recordDecision` | `answer`, `reason` |
| `archived` | `src/commands/archive.ts` after publish (not `--undo`) | `ledger`: the archive line as written, read back from the ledger so it holds `prev` |

**Payload.** One JSON object, keys in this order:

```json
{ "version": 1, "event": "blocked", "change": "event-commands", "risk": "high",
  "at": "2026-12-09T10:00:00.000Z", "reason": "the intent is silent on retries" }
```

**JSON output.** `verify <change> --json` and `archive --json` gain a top-level
`events` key: `[{ "event", "command", "exitCode", "timedOut" }]`, `[]` when nothing
ran. The key is present only when `config.yaml` has an `on:` key: the constraint that
a project without an `on:` map sees the same output as today decides it (an earlier
draft of this design had it always present).

**Guard.** `src/guard/guard.ts` gains finding I (H is the risk policy's), in two parts. I1: the commands
under `on.approved` or `on.accepted` on the head include one that is not on the base.
I2: the pull request adds, changes or removes a file named by a command under
`on.approved` or `on.accepted` on the base or on the head. `namedFiles(command, root)`
splits the command on whitespace and the shell's `;|&<>()` (quotes stripped), keeps
each word that, relative to the project root, is a file in the base or head tree, and
adds `package.json` when a word is `npm` (which covers `npm run <script>` and
`npm <script>` anywhere in the command). It does not follow imports: the README says
so. The helpers live in `src/guard/events.ts`. It compares the parsed
lists, not the text, so reordering or reformatting is not a finding, and removing is
not either. I is waived only by `owner-step`, like F and G. The guard did not report a head `config.yaml` it cannot parse, so I
also reports a changed `config.yaml` whose `on:` map cannot be read: otherwise an
unreadable map would hide a new owner-event command.

**Docs.** `README.md` gets a short "Event commands" section and a row in the config
table; `docs/file-formats.md` holds the `on:` map, the payload per event and the
warning; `docs/commands/guard.md` gains finding I; `docs/commands/verify.md` and
`docs/commands/archive.md` gain the `events` key.

## Coordination with open changes

- `strict-config` is archived; this change only adds keys to its table.
- `risk-policy` (drafted, not built) also adds keys to `CONFIG_KEYS` and a guard
  finding about `config.yaml`. Whichever is built second takes the other's lines in a
  merge; neither depends on the other.
- `project-guidance` (drafted, not built) touches neither the config keys nor the
  guard.

## Risks

- `src/commands/approve.ts`, `src/commands/accept.ts` and `src/guard/guard.ts` are in
  `force_high` zones, hence the risk `high` (the issue suggested `standard`). The
  edits to the two commands are one call and one stderr append each.
- A long event command delays the end of `approve` by up to the check time limit.
  Accepted: the limit is the project's own setting.
