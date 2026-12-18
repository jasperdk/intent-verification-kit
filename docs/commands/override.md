# `ivk override <change> <file> --from <path> [--no-pr]`

The owner's way through an edit a hook refuses, such as a correction to an approved
intent file. `<file>` is relative to the change folder and must be an approved file of
that change (`change.yaml` or a file under `intents/`). `--from` names a file holding the new text: the agent
writes its proposal there, outside the change, and the owner runs:

```sh
ivk override shift-handover intents/handover/intent.md --from proposed-intent.md
```

It needs an interactive terminal (exit `2` without one) and the tool-call hook refuses
it to an agent. With a remote `origin` it refuses before it shows anything (exit `1`) when git
has no identity or `gh` is not installed or not logged in, and a publish that fails before
the push takes the edit back (exit `1`): see [An owner step opens its own pull request](../commands.md#an-owner-step-opens-its-own-pull-request). It shows the diff and the gates the edit will close, asks `Write it` or
`Do not write`, writes the one file, and opens a pull request labelled `owner-step`
for it as the other owner steps do (`--no-pr` prints the commands instead, and a project can set another
route: see [Publishing owner steps](../file-formats.md#publishing-owner-steps)). The pull
request holds the file exactly as written, `change.yaml` as much as an intent file;
when the default branch's file is no longer the one the diff was shown against,
nothing is committed or pushed, the file stays written in your checkout, and the
commands that publish it are printed. It
approves nothing: the gates the edit closes stay closed until
`ivk approve <change>`. A `change.yaml` whose approvals or reviews would change
is refused. It stores no permission anywhere: there is no flag, variable or file an
agent can set to let an edit through. Applying the edit in your own shell, outside the
agent's harness, works too.
