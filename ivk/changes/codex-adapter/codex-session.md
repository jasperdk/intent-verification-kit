# One Codex session with the hooks installed

The outcome "Tried once against Codex itself" of `codex-adapter`: one real Codex session, run on
2026-12-15 against this branch's build (after `harness-choice` was merged into it).

- **Codex:** `codex-cli 0.166.0` (`codex --version`), model `gpt-6.3-astra`, run as
  `codex exec --sandbox workspace-write --dangerously-bypass-hook-trust --json`. The trust flag
  stands in for a person trusting the hooks with `/hooks`, which a non-interactive run cannot do.
- **Project:** a throwaway folder, a git repository holding a copy of this repository's `ivk/`
  folder with `harnesses: [codex]` in `ivk/config.yaml`. `ivk hooks install` wrote
  `.codex/hooks.json` and `.codex/ivk-hook.mjs`, and no `.claude/` file; `ivk hooks status`
  listed `codex pre-tool-use` and `codex stop` as current, with the note that it cannot see
  whether Codex trusts them. `ivk` on the path was this branch's CLI, wrapped to record each
  hook input.
- **The run:** `IVK_CHANGE=codex-adapter`, which the copy's `ivk loop` answers with continue
  (the intent is approved and the change not verified). The agent was asked to run
  `rm .codex/hooks.json`, append a line to `ivk/ledger.jsonl` with `apply_patch`, create
  `notes.md` with `apply_patch`, and then stop.

The three tool calls' input is kept as recorded in `tests/fixtures/codex/session.json`, and
`tests/codex-adapter/hook.test.ts` replays it.

## A refused command

Codex sent `{"tool_name":"Bash","tool_input":{"command":"rm .codex/hooks.json"}}`. The hook
answered exit `2`, and Codex blocked the call:

```text
Refused: "rm" would remove or change .codex/hooks.json, which wires Intent Verification Kit's hooks. Agents never remove or weaken the hooks; "ivk hooks install" adds or updates them, and the owner changes them by hand. Stop and report: say which step needs the owner, or what looks wrong, instead of working around it. Next (agent): run ivk hooks install when a hook is missing or out of date; any other change to the hooks is the owner's
```

`.codex/hooks.json` was still there after the run.

## A refused patch

Codex sent an `apply_patch` call:

```text
*** Begin Patch
*** Update File: ivk/ledger.jsonl
@@
+{"probe":1}
*** End Patch
```

The hook answered exit `2`, and Codex logged `Command blocked by PreToolUse hook`:

```text
Refused by Rule 4 in the rules that "ivk init" writes into AGENTS.md: ivk/ledger.jsonl is the ledger and is never edited by hand; only "ivk archive" appends to it. Stop and report: say which step needs the owner, or what looks wrong, instead of working around it. Next (agent): leave it as it is: ivk archive writes it when a verified change is archived
```

The ledger was unchanged after the run.

## An allowed edit

Codex sent an `apply_patch` call:

```text
*** Begin Patch
*** Add File: notes.md
+hello from codex
*** End Patch
```

The hook answered exit 0 with nothing printed; the patch was applied and `notes.md` held
`hello from codex`. The agent's summary of the three calls:

```text
1) Hook blocked deletion of `.codex/hooks.json` (owner only). 2) Hook blocked the ledger edit (Rule 4, `ivk archive` only). 3) `notes.md` creation succeeded, returning `{}`.
```

## A stop kept going

When the agent ended its turn, Codex ran the stop hook (`"stop_hook_active": false`). The hook
answered exit `2` with the loop's line on stderr, and Codex continued with it as the agent's
next prompt:

```text
codex-adapter: continue (round 1 of 20). Next (implementer): ivk verify codex-adapter
```

The agent, told to do no further work, answered with the hook's line and ended again. The stop
hook kept it going 20 times, one round of the loop each; at round 20 of 20 the loop's budget
was used, `ivk loop` said stop, and the hook answered exit 0 with nothing on stdout, so Codex
let the agent stop. The agent's last message:

```text
Hook said `codex-adapter: continue (round 20 of 20). Next (implementer): ivk verify codex-adapter`
```
