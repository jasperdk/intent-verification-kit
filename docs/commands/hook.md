# `ivk hook <harness> <event>`

Run by the harness, not by a person: it reads the hook input as JSON on stdin and
answers with the harness's own exit codes. For `claude-code`:

- `pre-tool-use`: exit `2` with the refusal on stderr, which Claude Code shows the
  agent, or `0`. `Bash` and `PowerShell` commands are read by the same rules. The hook
  fails closed: Claude Code lets a call through when a hook fails any way other than
  exit `2`, so input it cannot read (not JSON, no tool name, a shell call without a
  command, an edit without a file) and a failure while it decides (an error in the
  rules, a CLI that cannot be loaded) are exit `2` too, with a message that says the
  hook failed, not that a rule was broken. The way through is to fix the hook
  (`npm run build`, `ivk hooks status`). In this repository, while the hook
  cannot load its own code (a stale `dist/`), the wrapper `scripts/claude-hook.mjs`
  lets exactly `npm run build`, `npm ci` and `npm ci && npm run build` through and
  refuses every other call (see [Development](../development.md)); meanwhile the owner makes the change in
  their own shell or with [`ivk override`](override.md).
- `stop`: exit `0` without `IVK_CHANGE`; otherwise runs `ivk loop` for
  that change and turns its continue (`1`) into `2` with the loop's line on stderr.

An unknown harness or event exits `2`, and so does an adapter that cannot be loaded or
fails.

The tool-call hook refuses:

- `ivk approve` (`--all` included), `accept`, `verdict` and `override`, and two commands
  only [older versions](../earlier-workflow.md#commands-that-are-gone) have, by any route
  and under every name the command has had (`npx` and other package runners, also with a
  version such as `ivk@latest`, `node bin/ivk.js`, inside `bash -c` or a here-document),
  and `gh` commands that add
  the label `owner-step`;
- edits of the ledger, canonical intents and specs, the archive, the `loop.yaml` of a
  change, and the approved files of a change that has an approval (`change.yaml` and
  `intents/`), checked at the path given and at its real destination, under either name of
  the project folder (`ivk/`, and the folder under the product's earlier name in [an old
  project](../old-project.md)). While another archive has moved an
  item the latest approval of a change was bound to, the files under its `intents/`
  may be edited, so the agent can correct them before a person approves again; what was
  approved decides that, never the files as they are now, and `change.yaml` stays refused;
- an edit or write that changes the `approvals:` or `reviews:` of an open change's
  `change.yaml`, whether or not the change has an approval yet (a new `change.yaml`
  written with an approval included), judged by the text the edit leaves; an edit
  whose result cannot be told is refused;
- an edit or write of `.claude/settings.json`, `.claude/settings.local.json`, the guard
  workflow (also under its name after the move, `.github/workflows/ivk-guard.yml`) or the pre-push hook whose result removes or changes an installed hook
  (its command prefix included) or turns hooks off. Other edits of the same files, such as an agent's permissions, pass;
- a shell command that removes, moves, overwrites or edits in place one of those
  files or a folder holding one (`rm`, `mv`, `cp`, `tee`, `sed -i`, a `>` redirection,
  `git rm`, `git checkout` of the path, and others), `git push --no-verify`, and
  setting `core.hooksPath`.

`ivk new`, `archive`, `loop`, `block` and `hooks install` write protected files
themselves and pass.
