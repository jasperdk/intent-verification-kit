# Design: project-guidance

## Approach

**One reader.** A new `src/guidance.ts` holds `projectTemplate(root, artefact)` and
`projectInstructions(root, artefact)`. Each returns `{ path, text }` for
`openintend/templates/<artefact>.md` or `openintend/instructions/<artefact>.md`, or
`null` when the file is absent. `src/templates.ts` stays pure: it keeps the built-in
text and gains no file access.

**Templates.** `TEMPLATE_ARTEFACTS` = `intent`, `delta`, `spec`, `design`, `tasks`.
`capabilityFile` in `src/commands/new.ts` uses the project template for `intent` or
`delta` when there is one, with every `<capability>` replaced by the capability's name.
`guidedIntent` in `src/guide.ts` takes the template text as an argument instead of
calling `intentTemplate` itself, so a guided `new` fills the project's headings the
same way. `askIntent` takes the template's `##` headings and skips each
step whose element has no heading there (the step counter counts only the steps it
asks), so no answer is given that the file has no place for. `stillEmpty` is
unchanged: a required element whose heading the template lacks gets no answer, so it
is listed as still empty, and `validate` refuses the change as today.

**instructions.** `instructionsFor(artefact)` stays pure. `runInstructions` adds the
project parts. `--json` gains two keys after `template`, in this order:

```json
"templateSource": "built-in",
"project": null
```

With project files they read `"templateSource": "openintend/templates/intent.md"` and
`"project": { "path": "openintend/instructions/intent.md", "text": "…" }`. For an
artefact without a template, `templateSource` is `null`. The human output shows the
source in the template heading (`Template (openintend/templates/intent.md):`); a
built-in template keeps today's plain `Template:` heading, so the human output without
the folders is unchanged. After
the rules and before the template, the project instructions under
`Project instructions (openintend/instructions/intent.md):` with the file's text as
written.

**validate.** A project-wide `validate` (no `path`) adds one report per file in either
folder that has an issue, beside the hook and config reports. Codes:

| Code | Level | When |
|---|---|---|
| `guidance-unknown-file` | error | A file in `templates/` whose name is not one of the five template artefacts, or in `instructions/` not one of the eight artefacts; a file that is not `.md` |
| `template-unreadable` | error | An `intent`, `delta` or `spec` template with a section the parser for that artefact does not know, or text it cannot place; the message is the parser's |

Only structural issues of the parsers count. Issues about empty or placeholder content
(an outcome with no text, a missing scenario) are left out, since a template is
expected to be unfilled. `validate <path>` and every other command are unchanged.

**README.** One section, "Project guidance", after `instructions`: both folders, the
artefacts each takes, the `<capability>` placeholder, the source marks and the two
codes, which also join the `validate` code table.

## Coordination with open changes

- `convert-own-intents` (approved, not built) rewrites the canonical `change-authoring`
  intent and keeps "Guidance lives in the code". This change leaves `change-authoring`
  alone and keeps that constraint true: the built-in guidance is not copied into a
  project. A delta against `change-authoring` cannot be written before it is converted.
- `fix-hints`: if it is on `main` first, the two new codes get fix hints (the agent
  fixes or removes the file).
- `docs-split`: if it is on `main` first, the section goes on the documentation page
  that covers `instructions`, with a line in the README, as its rules require.
- `strict-config`: this change adds no key to `config.yaml`.
- `red-before-green` adds a paragraph to the built-in rules for `spec` and `loop`
  (`GUIDANCE`, which this change does not edit), the `red` mark that `new` writes
  into `change.yaml` (`changeYaml`, not `capabilityFile`) and checks in
  `validate.ts`. The edits sit in different functions; whichever is built second
  merges `main` and reruns the tests.
- `results-formats` changes `verify --results` and touches none of these files.
- `product-name` keeps the `openintend/` folder, so the paths stay.
