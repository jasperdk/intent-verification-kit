# Hooks

The rules an agent never breaks (no approval, acceptance, review or verdict
recorded by an agent; no edit of an approved file, the ledger, a canonical intent or
spec, the archive or a `loop.yaml`) hold only where something checks them. OpenIntend
ships the checks, and one command puts them in a project:

| Hook | Where | What it does |
|---|---|---|
| `claude-code pre-tool-use` | `.claude/settings.json`, `PreToolUse` | Before each shell command (`Bash`, `PowerShell`) and file edit of a Claude Code agent: refuses one that breaks a rule, and tells the agent why |
| `claude-code stop` | `.claude/settings.json`, `Stop` | When the agent tries to end its session: keeps it working while `openintend loop` says continue (only when `OPENINTEND_CHANGE` names a change) |
| `ci guard workflow` | `.github/workflows/openintend-guard.yml` | On every pull request: runs the base branch's `openintend guard` on the pull request and fails it on a finding |
| `git pre-push` (optional) | the clone's `.git/hooks/pre-push` | Before every push: runs `openintend guard` |

```sh
npm install --save-dev openintend   # so the hooks and CI find the CLI
npx openintend hooks install         # Claude Code hooks and the CI guard workflow
npx openintend hooks install --pre-push   # and a git pre-push hook in this clone
npx openintend hooks status          # is each one there and current?
```

Commit `.claude/settings.json` and the workflow. Then make the `guard` check a
required check for the default branch in the hosting service's branch protection: a
workflow that is not required can fail and still be merged, and none of what follows
holds without it.

**What binds.** The tool-call hook is an early warning: it stops an agent before a
broken rule reaches a commit, and it sees only the agent's tool calls. The guard in CI
is the check that binds: it compares what a pull request would merge with its base,
however the files were written. It runs from the base branch
(`pull_request_target`): the workflow, the guard and the CLI build that judge a pull
request are the base branch's, and the pull request is checked out beside them only to
be read, never installed, built or run. A pull request that edits the guard, the gate
code or the workflow is still judged by the versions on the base branch. The label
`owner-step` covers only the findings an owner step causes; every other finding fails
with or without it.

**Harnesses.** Claude Code is covered through its project settings. Every harness is
covered through the pre-push hook and the CI guard, which see the files an agent
wrote, however it wrote them. The rules themselves do not depend on Claude Code: they
take a shell command, or a file and the text it would be left with, and answer allow
or refuse with a reason. Another harness is added as an adapter for
`openintend hook <harness> <event>`, without touching the rules. An adapter is a
folder in the package's `adapters/` (the Claude Code one is `adapters/claude-code/`),
outside the product's own code: nothing in `src/` names a harness, so the loop and
every other command are the same whatever the harness, and a test holds `src/` to
that.

## Limits of the hooks

- **A hook sees an agent's tool calls, not every file a program writes.** A script the
  agent runs (`node -e`, `python`) can write a protected file without a tool call the
  hook can see. The pre-push hook and the guard in CI catch such writes afterwards;
  they are why both exist.
- **Only Claude Code has a tool-call hook today.** Other harnesses rely on the
  pre-push hook and CI until an adapter is added for them.
- **Settings outside the project can turn hooks off.** Claude Code's user settings and
  managed settings can disable hooks; `hooks status` reads only the project's own.
- **The guard binds only as a required check.** It runs from the base branch, so a
  pull request cannot change its own judge, but a check that is not required can fail
  and still be merged. Making it required is the owner's setting on the hosting
  service; OpenIntend cannot read it from the project. The pull request that first
  switches a project to the base-branch workflow is judged by neither workflow on
  GitHub; read it yourself.
- **A hook that fails closed refuses work the rules allow** until it is fixed. Its
  message says the hook failed, not a rule; the owner can make the change in their own
  shell or with `openintend override` meanwhile.
- **The pre-push hook lives in one clone and can be skipped.** It is not committed,
  and `git push --no-verify` skips it; the tool-call hook refuses that to an agent,
  and CI does not depend on it.
- **The hooks bound an agent that cooperates with its harness.** They are not a
  security boundary, and an approval is still a record, not proof that a person acted.
