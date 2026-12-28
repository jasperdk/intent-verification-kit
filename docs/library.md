# The library and the schemas

Other tools can use Intent Verification Kit from code, not only through the CLI: the package
exports the functions that parse and validate intents, specs and deltas and that read
a change, and it ships a JSON Schema for each file format under `ivk/` and for
the `--json` output of each command.

## What is public

The public interface of the package is:

- the CLI's commands, options and exit codes, and their `--json` output
  ([commands.md](commands.md));
- the library: the functions and types the package's entry point exports, listed
  below;
- the JSON Schemas in `schemas/`, listed below.

Everything else in the package may change in any release: the modules under `dist/`,
their names and what they export. Node refuses an import of any other path of the
package (`ERR_PACKAGE_PATH_NOT_EXPORTED`). Before version 1 there is no stability
promise for the public interface either; a change to it is named in the change that
makes it.

## The library

```js
import { loadChange, parseIntentFile, validateIntentFile } from 'ivk';
import { readFileSync } from 'node:fs';

const file = parseIntentFile(readFileSync('ivk/changes/c/intents/cap/intent.md', 'utf8'));
for (const issue of validateIntentFile(file, 'standard')) {
  console.log(issue.line, issue.level, issue.code, issue.message);
}
const change = loadChange(process.cwd(), 'c');
console.log(change.id, change.risk, change.flow);
```

The import is by the package's `name` in `package.json`. The package is ESM only.
Type declarations ship with it (`dist/index.d.ts`).

| Function | What it does |
|---|---|
| `parseIntentFile(markdown: string, policy?: RiskPolicy): IntentFile` | Parse an intent file (`intent.md` of the intent-driven format). Never throws: what it cannot place is kept for the validation. |
| `validateIntentFile(file: IntentFile, risk: Risk, check?: IntentCheck): Issue[]` | The issues `ivk validate` reports for that intent at that risk. |
| `parseSpec(markdown: string): SpecFile` | Parse a spec (`spec.md`). Never throws. |
| `validateSpec(spec: SpecFile, intent: IntentFile, risk: Risk): Issue[]` | The issues of a spec against its intent. |
| `parseDelta(markdown: string, kind: DeltaKind): Delta` | Parse a delta (`delta.md`) of an intent (`kind` is `'intent'`) or of a spec (`'spec'`). Never throws. |
| `checkDelta(delta: Delta, canonicalText: string \| null, kind: DeltaKind): Issue[]` | The issues `ivk validate` reports for that delta against the text of the canonical `intent.md` or `spec.md` it changes; `null` when the capability has none. |
| `loadChange(root: string, id: string): Change` | Read the open change `id` of the project at `root`. Throws an `Error` whose message names the file for a missing change or a broken `change.yaml`. |

Both delta functions need the `kind`: a delta of an intent and one of a spec have
different operations. They judge the delta alone; `ivk validate` also checks the merged
file. A change of the [earlier workflow](earlier-workflow.md) makes `loadChange` throw.

The library gives the same answers as the CLI: `validate` calls these functions.
In a project whose `config.yaml` has a [risk policy](workflow.md#the-risk-policy)
(`risk:`), the answers are the same only when the policy is given: the library does not
read it. Pass a `RiskPolicy` with all three classes to `parseIntentFile`, and the same one
to `validateIntentFile` as `{ policy }`; without it the built-in rules apply. `settled:
true` beside it says the intent is approved or canonical, which turns what the policy
newly requires into warnings. An outcome or constraint with no text, or a name still a
placeholder such as `<name>`, is an `empty-item` error; `emptyItems: 'warning'` reports it
as `ivk validate` does for a canonical file, and `emptyItems: 'off'` leaves it out.

`loadChange` reads files; the others read nothing and write nothing.

Exported types: `IntentFile`, `IntentCheck`, `RiskPolicy`, `ClassPolicy`, `AcceptanceRule`, `SpecFile`, `SpecCriterion`, `SpecScenario`,
`ConstraintCheck`, `Check`, `Baseline`, `ReplayMark`, `Delta`, `DeltaKind`, `DeltaItem`,
`DeltaOperation`, `DeltaScenario`, `ItemAction`, `Change`, `Approval`, `Decision2`,
`Answer`, `RecordedAnswer`, `Issue`, `Risk`, `Heading`, `Range`, `Section`, `SectionDoc`
and `SItem`.

An `Issue` is `{ level: 'error' | 'warning', code, message, line?, hint? }`; the codes
are those of [validate](commands/validate.md). A `Risk` is `'low'`, `'standard'` or
`'high'`.

Nothing the library exports records an approval, an acceptance or a
verdict, or writes a `change.yaml`: those stay with the owner's commands. The
parser of the old intent format, the gates, the verify runner, the loop and the archive are not
exported.

## The schemas

Each schema is JSON Schema draft 2020-12, with an `$id` and a `title`, and stands
alone: it needs no other schema. A program reaches one through the package:

```js
const url = import.meta.resolve('ivk/schemas/config.schema.json');
const { default: schema } = await import(url, { with: { type: 'json' } });
```

A YAML file is checked as the data it parses to. Objects the code writes are closed
(`additionalProperties: false`), so a key the schema does not name is an error; maps
keyed by a name (a change's `performers`, an approval's `bound`, an archive line's
`content`) are open in their keys. A test in this repository checks every schema
against the files the workflow writes and against each command's output, so a change
to a format or to a `--json` output changes its schema in the same pull request.

### File formats

| Schema | Describes |
|---|---|
| `schemas/config.schema.json` | `ivk/config.yaml`; its keys are exactly those of [Config keys](file-formats.md#config-keys) |
| `schemas/change.schema.json` | `ivk/changes/<id>/change.yaml`, archived ones included |
| `schemas/capability.schema.json` | `ivk/intents/<capability>/capability.yaml` |
| `schemas/verify.schema.json` | `ivk/changes/<id>/verify.yaml` |
| `schemas/loop.schema.json` | `ivk/changes/<id>/loop.yaml` |
| `schemas/ledger-line.schema.json` | One line of `ivk/ledger.jsonl`: an unversioned line written by hand, an archive line of the [earlier workflow](earlier-workflow.md) (`v: 2`), an archive line (`v: 3`, `type: archive`) or a verdict (`type: verdict`) |

The formats themselves are described in [file-formats.md](file-formats.md).

### `--json` output

| Schema | Output of |
|---|---|
| `schemas/json/init.schema.json` | [`init --json`](commands/init.md) |
| `schemas/json/validate.schema.json` | [`validate --json`](commands/validate.md) |
| `schemas/json/gate.schema.json` | [`gate --json`](commands/gate.md) |
| `schemas/json/status.schema.json` | [`status --json`](commands/status.md), with and without a change |
| `schemas/json/instructions.schema.json` | [`instructions --json`](commands/instructions.md) |
| `schemas/json/show.schema.json` | [`show --json`](commands/show.md) |
| `schemas/json/show-prompt-approve.schema.json` | [`show <change> --prompt approve --json`](commands/show.md#an-owners-prompt---prompt): what `approve` shows and offers |
| `schemas/json/show-prompt-accept.schema.json` | [`show <change> --prompt accept --json`](commands/show.md#an-owners-prompt---prompt): what `accept` shows and offers |
| `schemas/json/show-prompt-verdict.schema.json` | [`show <change> --prompt verdict --json`](commands/show.md#an-owners-prompt---prompt): what `verdict` shows and offers |
| `schemas/json/verify.schema.json` | [`verify --json`](commands/verify.md): the project, `--list`, a change, `--red` and `--replay` |
| `schemas/json/loop.schema.json` | [`loop --json`](commands/loop.md) |
| `schemas/json/decisions.schema.json` | [`decisions --json`](commands/decisions.md) |
| `schemas/json/ledger.schema.json` | [`ledger --json`](commands/ledger.md), with and without `--check` |
| `schemas/json/archive.schema.json` | [`archive --json`](commands/archive.md), `--undo` included; its `event` is a ledger line |
| `schemas/json/hooks-status.schema.json` | [`hooks status --json`](commands/hooks.md#ivk-hooks-status---json) |

Each describes the output of a run that passes and of one that refuses, including
`{ "error": { "exitCode", "message", "hint" } }`, which a refusal or usage error that
prints nothing else prints with `--json` (see [commands.md](commands.md)). `guard`
has no `--json`.

### An owner's prompt

The three `show-prompt-*` schemas describe what an owner is shown and offered before an
approval, an acceptance or a verdict, for a page or an app that lets a person without a
terminal read it. `lines` holds every line the terminal prints, and every other fact of the
prompt is in those lines too. A tool that shows a person less than this output, or other
words, lets them decide on what they did not see. The output records nothing and gives a
tool that answers for a person nothing to answer with: the decision is still recorded only
by `ivk approve`, `ivk accept` or `ivk verdict` at an interactive terminal.
