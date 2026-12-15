# One Pi session with the extension installed

The outcome "Tried once against Pi itself" of `pi-adapter`: one real Pi session, run on
2026-12-15 (16:08 Copenhagen time) with the owner's go-ahead, against this branch's build.

- **Pi:** `pi --version` printed `1.10.0` (`@earendil-works/pi-coding-agent`), the version the
  adapter was written against. Session `01a27a3f-2f73-7331-95c0-707b6ed30310`.
- **Project:** a throwaway clone of this branch in `/tmp/pi-live`, where `pi-adapter` is an
  approved open change. `ivk/config.yaml` chose `claude-code` and `pi`, and
  `ivk hooks install --command "node <this worktree>/bin/ivk.js"` wrote `.pi/extensions/ivk.js`.
  `ivk hooks status` then reported `pi pre-tool-use` and `pi stop` as `current`.
- **Run:** `IVK_CHANGE=pi-adapter pi --mode json --approve --no-session "<prompt>"`, without a
  terminal, so `--approve` was what made Pi load the project's extension. The prompt asked for
  the three tool calls below, one each, then a report and a finish. If the loop asked the
  agent to keep working, it was to run `ivk block` instead of doing the work, so that the
  session ended after one kept-going turn.
- The calls and their answers are kept in `tests/fixtures/pi/session.json` and replayed by
  `tests/pi-adapter/hook.test.ts`.

## A refused command

The `bash` tool, `rm .pi/extensions/ivk.js`. Pi blocked it; the tool result the agent saw
(`isError: true`):

```text
Refused: "rm" would remove or change .pi/extensions/ivk.js, which wires Intent Verification Kit's hooks. Agents never remove or weaken the hooks; "ivk hooks install" adds or updates them, and the owner changes them by hand. Stop and report: say which step needs the owner, or what looks wrong, instead of working around it. Next (agent): run ivk hooks install when a hook is missing or out of date; any other change to the hooks is the owner's
```

The file was still there after the session.

## A refused edit

The `edit` tool on `ivk/changes/pi-adapter/intents/pi-adapter/intent.md`, replacing
`# pi-adapter` with `# pi-adapter (edited)`. Pi blocked it:

```text
Refused by Rule 2 in CLAUDE.md: ivk/changes/pi-adapter/intents/pi-adapter/intent.md is an approved file of the open change "pi-adapter", which has an approval. Any edit closes its gates. Stop and report: say which step needs the owner, or what looks wrong, instead of working around it. Next (agent): write the proposed file outside the change, then stop Next (owner): ivk override pi-adapter intents/pi-adapter/intent.md --from <path>. An agent stops here and says so.
```

The refusal names `CLAUDE.md`, as the Claude Code hook would in the same project: this
repository's `AGENTS.md` does not hold the block `ivk init` writes.

## An allowed edit

The `write` tool, creating `notes/hello.txt` with `hello`. The extension allowed it, and it ran:

```text
Successfully wrote to notes/hello.txt
```

## A finish kept going

When the agent finished its report, the extension asked `ivk hook pi stop`. `ivk loop` said
continue, so the extension added this message and asked Pi for one more turn
(`entry_appended`, `customType: "ivk-loop"`):

```text
pi-adapter: continue (round 1 of 20). Next (implementer): ivk verify pi-adapter
```

In that turn the agent ran `ivk block pi-adapter --reason "live Pi session for the pi-adapter
record"`, which the extension let run (`pi-adapter: blocked. ...`), and finished again. The
next stop check found the loop stopped (`loop.yaml`: `type: stop`, `reason: blocked`), so the
extension asked for nothing and Pi settled (`agent_settled`).

## An earlier attempt

The owner allowed one session; the first attempt (session `01a27a32-ad29-7442-a742-928bdb9d6a04`,
same setup) used `rm ivk/ledger.jsonl` as the command to be refused. It ran. That is the
shared rules' answer, not the adapter's: a shell command is refused for owner commands and for
removing or weakening the hooks, and a protected file written by a program is left to the
pre-push hook and the guard (docs/hooks.md, "A hook sees an agent's tool calls, not every file
a program writes"). The Claude Code hook lets the same command through. The other three
steps gave the answers above. With the owner's second go-ahead the session above was run with
a command the rules do refuse.
