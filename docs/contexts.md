# Contexts

A project can group its capabilities into **contexts**, in the sense of a bounded
context: an area with its own language and its own code. A team then finds everything
about its area in one folder, and an agent working in one area reads that area only. A
project that has no `ivk/contexts/` folder works exactly as before: every capability is
in the **flat layout**, `ivk/intents/<capability>/`. Both layouts can be used in one
project.

## The layout

```
ivk/
  intents/<capability>/                         the flat layout
  contexts/
    <context>/context.md                        what the context is for, its language and its paths
    <context>/intents/<capability>/             a capability in the context
      intent.md, spec.md, capability.yaml       the same files as in the flat layout
```

The files of a capability, that is `ivk/contexts/<context>/intents/<capability>/` with
`intent.md`, `spec.md` and `capability.yaml`, are those of the flat layout, and every
command reads, checks and publishes them in the same way. A context name is one segment
that starts with a letter or digit, followed by letters, digits, `.`, `_` and `-`.
Contexts inside contexts are not supported. Technical topics such as the build and CI
can be a context of their own, for example `platform`.

**A capability keeps its name wherever it lives.** Capability names are unique in the
whole project, not per context: a change names a capability by its name alone (under
its `intents/` and `specs/`, in `capabilities:` and in `place:`), and the tool finds where
it lives. A move therefore changes no name, no file of an open change and no decision
already made. Changes and the ledger stay at the root of `ivk/`: a change can touch
several contexts, and the ledger is one chain.

## The context file

`ivk/contexts/<context>/context.md`:

```markdown
# Context: billing

## Purpose
Everything about charging customers: invoices, payments and refunds.

## Language
- **Invoice:** a request for payment for one order.
- **Refund:** money paid back for an invoice that was paid.

## Paths
- `src/billing/**`
- `docs/billing.md`
```

- `## Purpose`: what the context is for. Not empty.
- `## Language`: the terms of the context, one per line as `- **<term>:** <meaning>`. At
  least one.
- `## Paths`: the files of the repository that belong to the context, one pattern per
  line in backticks, in the syntax of the [zones](workflow.md#zones-the-autonomy-boundary): `*` within one
  segment, `**` across segments, and a pattern also matches every file under a folder it
  matches. At least one.

The title is free. The file names no person: who owns an area is the hosting service's
to say.

**The language reaches the capabilities.** `ivk show <capability>` prints the context
and its terms after the capability's name, and the [approval summary](commands/approve.md)
gives the terms of the context beside each capability in one. An intent in a context
explains only the terms it adds: for a capability that lives, or is placed, in a context
whose file has a language, the context's language meets the requirement for
`## Domain Context`, so `validate` does not report it missing.

## Creating a context and moving a capability

A context is created, its context file altered and a capability moved only by
`ivk archive` of an approved change. Two parts of a change say so, and both are
approved files: the owner's approval covers them by hash, the hook refuses an edit of
them once the change is approved, and an edit closes the `intent` gate.

- `ivk/changes/<id>/contexts/<context>/context.md`: a complete context file. Archive
  writes it to `ivk/contexts/<context>/context.md`: a new context, or the context's new
  file. There is no delta for a context file.
- `place:` in `change.yaml`: where capabilities live after the archive, a map from
  capability name to context name, or `null` for the flat layout:

  ```yaml
  place:
    invoices: billing
    old-report: null
  ```

  For a capability the change creates, `place:` says where archive publishes it; without
  it a new capability goes to the flat layout. For a capability that exists, a different
  place is a **move**. A capability `place:` names is touched by the change, so its checks
  run when the change is verified.

A move alters no text: archive writes the capability's `intent.md`, `spec.md` and
`capability.yaml` at the new place exactly as they were (the stored risk too, unless the
change also changes the capability) and removes them at the old place. Because decisions
are bound to a capability's name and text, no approval or acceptance of another open
change ends because of a move.

A change that only writes a context file still needs a check that runs: name a
capability of the context under `capabilities:`, or create the context together with
its first capability or a move. A context is not removed by a change: a context without
capabilities stays.

`ivk approve` shows each context file the change creates or alters and each move before
the intent. The archive's ledger line records them: `contexts` holds the hash of each
context file written, `moves` each move, and `content.<capability>.context` the context
each published capability lives in ([file formats](file-formats.md#the-ledger)).
`ivk archive <change> --undo` takes back the context files and the moves too.
`ivk status <change>` and `ivk show <change>` print a line such as
`Contexts: invoices in billing, old-report -> billing` when a capability the change
touches is, or will be, in a context.

## What validate checks

| Code | When |
|---|---|
| `context-file-unreadable` | a folder under `ivk/contexts/` whose name is not a context name, or that has no readable `context.md` |
| `context-file-invalid` | a context file without one of its three sections, with one empty, or with a line under Language or Paths that is not a term or a pattern |
| `context-path-claimed` | two contexts list the same path pattern, or a pattern of one covers a pattern of the other |
| `capability-twice` | a capability name in two places |
| `place-unknown-context` | `place:` names a context neither the project nor the change has |
| `place-unknown-capability` | `place:` names a capability that is neither canonical nor in the change |

Two patterns that only partly overlap, such as `src/*.ts` and `src/a*`, are not found.
The context files a change supplies are checked the same way. See
[validate](commands/validate.md) for every code and its hint.

## What protects contexts

Everything that protects the flat layout protects `ivk/contexts/` in the same way:

- the [hook](hooks.md) refuses an edit of any file under `ivk/contexts/` (rule 4), and of
  a context file of an approved change (rule 2);
- the [guard](commands/guard.md) reports a file under `ivk/contexts/` that no archive of
  the pull request writes, works out again what each archive writes there, moves
  included, and compares the ledger line's `contexts` and `moves` with it. It reports a
  copy of a capability outside the place the archive gives it, and a file under a folder
  whose name differs from `ivk/contexts` or `ivk/intents` only in case, also before the
  project has either folder;
- [`ivk archive`](commands/archive.md) refuses a context file of a change that `validate`
  reports an error on, and `--undo` keeps the default branch's records in a context as in
  the flat layout;
- [`ivk ledger --check`](commands/ledger.md) checks each capability at the place its
  latest ledger line names, reports it when it is found in a second place, and checks each
  context file against the latest hash written for it.
