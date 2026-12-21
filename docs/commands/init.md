# `ivk init [--risk <class>] [--dry-run] [--json]`

Makes the current folder an Intent Verification Kit project, or brings one up to date. It creates
what is missing of:

- `ivk/config.yaml`, with `version: 1`, `default_risk: <class>` and `loop.max_rounds: 3`
  (the [round budget](../loops.md) `ivk new` gives a change), after a comment that names
  `ivk new --max-rounds` and the change's `change.yaml` as the other places to set it
  (`--risk`, default `standard`);
- an empty `ivk/ledger.jsonl`;
- the folders `ivk/intents/` and `ivk/changes/`;
- the instructions block in `AGENTS.md`, creating the file when there is none;
- `ivk/README.md`, the [project README](../file-formats.md#the-project-readme): an overview of
  the project written from its canonical files.

Run again, it also rewrites the README when it is stale or in another format (`Updated
ivk/README.md: rewrote the project overview from the canonical files`): it is the step after
an archive left it in an older format, and after an upgrade of `ivk`. A README without the
format line was not written by ivk: `init` leaves it as it is and says so.

The instructions block is Intent Verification Kit's text for the agents of the project, between two
marker lines:

```
<!-- ivk:begin (written by "ivk init", which replaces the text between these markers: edit outside them) -->
## Intent Verification Kit
...
<!-- ivk:end -->
```

It states the four rules that are never broken (no approval, acceptance, review or
verdict recorded by an agent; no edit to an approved file of an open change; the gate
checked before implementing; no hand edit to the ledger, canonical intents, the
archive or a `loop.yaml`), the commands an agent runs on a change (`gate`, `status`,
`validate`, `verify`, `loop`, `block`, `archive`), how to start a change when someone
asks for new behaviour that no open change covers (open it, write the intent from their
answers as `ivk instructions elicit` says, validate, and stop for the approval), the
owner's commands, the
[loop contract](../loops.md) as `ivk instructions loop`
prints it, and that `ivk instructions <artefact>` prints how to write each
file. It names no person and nothing of any one repository. The rules keep the
numbers the hooks cite when they refuse a call. The block binds only an agent that
cooperates with it: the hooks and a CI guard, where the project installs them, are
what check the rules, and the block says so.

Run again, `init` creates only what is missing and replaces its block only when the
text of this version differs. It never overwrites `config.yaml` (with `--risk` it
says the option was not applied), the ledger, an intent or a change, and never
changes text outside its markers. A block between the markers of a version before the
rename ([an old project](../old-project.md)) is replaced in place. In an `AGENTS.md` without
markers it appends the block after the existing text. When nothing needs doing it says so.

It never edits `.gitattributes` or `CLAUDE.md`, and it installs no hooks. Instead it
prints:

- when no line of `.gitattributes` keeps `ivk/**` at `lf` line endings, the
  line `ivk/** text eol=lf` and why: approvals are hashes of file bytes, so a
  checkout that converts line endings reads every approval as stale;
- when no line of `.gitattributes` gives `ivk/README.md` `merge=union`, that line and why:
  every archive rewrites the README, and with it a merge of two archives leaves a stale README
  rather than conflict markers, which `ivk archive`, run again after the merge, rewrites;
- when a `CLAUDE.md` exists that does not mention `AGENTS.md`, the line `@AGENTS.md`
  to add to it, since Claude Code reads `CLAUDE.md`; when there is no `CLAUDE.md`, that
  Claude Code reads only `CLAUDE.md`, and the line to create it with. These notes come
  from the package's `adapters/claude-code/init.json` (`{ "file", "note", "line",
  "missing" }`): `init` reads the `init.json` of every adapter the project chose
  (`harnesses` in an existing `ivk/config.yaml`; with no choice, the adapters' default,
  Claude Code; see [Choose the harnesses](../hooks.md#choose-the-harnesses)), so nothing
  under `src/` names a harness and a harness that is not chosen gets no note;
- after it has written, the next steps: open a first change with
  `ivk new <id> --capability <name>`, and install the hooks with `ivk hooks install` when
  this version of Intent Verification Kit has that command (otherwise it says hooks are not in this
  version).

```
$ ivk init
Created ivk/config.yaml (default risk: standard)
Created ivk/ledger.jsonl
Created ivk/intents/
Created ivk/changes/
Created AGENTS.md (Intent Verification Kit instructions block)
Created ivk/README.md (the project overview)

.gitattributes has no line that keeps ivk/** at lf line endings. ...
    ivk/** text eol=lf

.gitattributes has no line that merges ivk/README.md by union. ...
    ivk/README.md merge=union

Next:
- Open a first change: ivk new <id> --capability <name>
- ...
```

`--dry-run` prints the same list as `Would create ...` and `Would update ...` lines and
writes nothing. `--json`, with or without `--dry-run`, prints
`{ "root", "dryRun", "files": [{ "path", "action" }], "notes", "next" }`, where
`action` is `create` or `update`, `notes` holds the `.gitattributes`, `CLAUDE.md` and
`--risk` notes, and `next` is empty on a dry run or when nothing was written.

Exit codes: `0` when it wrote what was missing, or nothing needed doing; `1` when the
current folder is inside another project (it names that project's folder: run `init`
there); `2` for a `--risk` other than `low`, `standard` or `high`, a file it cannot
read (`Cannot read <path>: <reason>`), an adapter's `init.json` it cannot parse, an `AGENTS.md` whose markers are damaged (one
marker without the other, a marker twice, or the end before the begin), or an
`ivk/config.yaml` that is not a file. Every problem is found before anything is
written, so a run that exits `2` writes nothing.
