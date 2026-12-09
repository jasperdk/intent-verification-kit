# `openintend override <change> <file> --from <path> [--no-pr]`

The owner's way through an edit a hook refuses, such as a correction to an approved
intent file. `<file>` is relative to the change folder and must be an approved file of
that change (`change.yaml` or a file under `intents/`; for a change without `flow: 2`
also `design.md` or `tasks.md`). `--from` names a file holding the new text: the agent
writes its proposal there, outside the change, and the owner runs:

```sh
openintend override shift-handover intents/handover/intent.md --from proposed-intent.md
```

It needs an interactive terminal (exit `2` without one) and the tool-call hook refuses
it to an agent. It shows the diff and the gates the edit will close, asks `Write it` or
`Do not write`, writes the one file, and opens a pull request labelled `owner-step`
for it as the other owner steps do (`--no-pr` prints the commands instead). It
approves nothing: the gates the edit closes stay closed until
`openintend approve <change>`. A `change.yaml` whose approvals or reviews would change
is refused. It stores no permission anywhere: there is no flag, variable or file an
agent can set to let an edit through. Applying the edit in your own shell, outside the
agent's harness, works too.
