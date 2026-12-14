# Release notes

## 0.1.0

The first published version of Intent Verification Kit, the package and command `ivk`.

### What it does

- You write what a change must achieve in a short Markdown file, an **intent**, and approve it.
  An agent may build only once the intent is approved (`ivk gate <change> intent`).
- The agent derives a **spec** from the intent: criteria, scenarios and checks. `ivk verify`
  runs the checks and writes a fidelity report; `ivk archive` publishes the change and adds
  a line to the **ledger**, a hash-chained record of results kept in your repository.
- At `high` risk you are asked to accept the result when the spec leaves something
  unchecked. Later you can record a **verdict** on whether the change met its intent.
- `ivk loop` tells an agent whether it may stop, and `ivk block` hands a change back to you.
- Hooks for Claude Code and a guard for CI (`ivk hooks install`) stop an agent from
  recording your approvals or editing approved files.
- Everything lives in plain files under `ivk/` in your repository. There is no server and
  no account.

### What it does not do

- It does not prove that the intent was met. A passing check proves only what its command
  tests; the agent writes both the scenarios and the checks.
- It is not a security boundary. Anyone who can write to the repository, including an agent
  with shell access, can edit the files the gates read; the guard in CI is the check that binds.
- It does not write code or start an agent. It works with the agent you already use.
- Only Claude Code has a tool-call hook. Other harnesses rely on the guard in CI.
- [Not built yet](not-built-yet.md) lists what is designed but not in the CLI, and the
  README's [Limits](../README.md#limits) say the rest.

### Requirements

Node.js 26 or later, and git.

### Install

From npm, in your project:

```sh
npm install --save-dev ivk
npx ivk init
```

Or from source, as in the README's [Install](../README.md#install):

```sh
git clone https://github.com/jasperdk/intent-verification-kit.git
cd intent-verification-kit
npm ci
npm run build
npm link
```

A project of a version from before the rename, called OpenIntend, moves to `ivk/` as
[An old project](old-project.md) says.
