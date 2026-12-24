# Design: security-promise-lists

## Approach

The two lists are two more sections of the intent schema, without items. Everything that
reads an intent through the schema then knows them: `validate` reports no unknown heading,
and a delta writes one with `## REPLACED`, which already adds a section the canonical
intent lacks. One function judges their form, and three places ask for them: the
templates, the terminal dialogue and the instructions.

## Modules

- `src/intent/intent-file.ts`: `INTENT_SCHEMA` gains `What Is Protected` and
  `What Is Not Protected` after `Constraints`. `validateIntentFile` calls
  `securityListIssues` at `high`, outside a rule set, with a level the caller gives
  (`securityLists`, `error` by default).
- `src/intent/security-lists.ts` (new, pure): the two names, the open endings and
  `securityListIssues(doc, level)`.
- `src/commands/validate.ts`: a canonical intent, also one a change keeps, is judged with
  `securityLists: 'warning'`; a file of a change and its merged delta with `error`.
- `src/hints.ts`: the fix of each new code.
- `src/templates.ts`: `intentTemplate` and `deltaTemplate` take the risk; at `high` they
  hold the two headings. The guidance of `intent`, `delta` and `elicit`.
- `src/guide.ts`: a third kind of step, `list`, asked only at `high`; `elicitSteps` renders
  it from the same table.
- `src/commands/new.ts`: passes the risk to the templates.

## Issue codes

| Code | When |
|---|---|
| `security-list-missing` | one of the two lists without the other; reported at the line of the one that is there |
| `security-list-empty` | a list with no text outside comments; at its heading |
| `security-list-not-a-list` | a line in a list that is not a list item; at that line |
| `security-list-open` | a list item that ends open; at that line |

All four only at `high`: an error in a file of an open change and in its merged delta, a
warning in a canonical intent. `status` needs no change: a draft with a validation error
already has `ivk validate` as the implementer's next step.

## Decisions the intent leaves open

- A list line is a Markdown list item on one line (`-`, `*`, `+` or a number), indented or
  not, with text after the marker. Any other non-blank line outside an HTML comment is
  `security-list-not-a-list`, a wrapped continuation line too: one asset per line is what
  makes a line checkable.
- An item ends open when its text, before closing punctuation, ends in `etc.` (also
  without the full stop), `and so on` or `…` (also written `...`). `etc` straight after
  `/`, `\`, `.`, `-`, `_` or `~` is part of a path (`/etc`) and does not end it open.
- In a delta, a list the delta replaces is judged on its `REPLACED` operation, so each
  issue names its line in `delta.md` (`validate.ts`, `deltaSecurityListIssues`); a list
  the canonical intent gives is judged in the merged intent, without a line.
- A rule set holds rules only: a list in it stays `rule-set-section`, and at `high` its
  delta template gets neither heading.
- The risk is the one the file is validated at: for a delta, the higher of the change's
  risk and the capability's stored risk, as for every other rule.
- A project's own intent or delta template is written as the project has it: the two
  headings are added only to the built-in templates. The dialogue asks for the lists only
  where the template holds the headings.
- In the dialogue an empty first answer removes both headings from the file. When the
  person names what is protected and no limit, What Is Not Protected keeps the template's
  empty heading, which `validate` reports as `security-list-empty`.
- A dialogue that ends early (`/done`) before the question leaves both headings as the
  template has them: the person has not decided yet.
- `ivk instructions intent` and `ivk instructions delta` take no risk and print the
  template every class gets, without the two headings; their rules name the headings as
  they are written and say when to add them.

## Out of scope

- `approve` shows the lists no more than it shows Out of Scope: the summary names the
  path of the full text. The intent asks for nothing there.
- Whether a line names a real asset or file: `validate` checks form only.
