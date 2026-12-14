# Design: intent-format-and-validate

## Approach

Three layers, each depending only on the one before it:

1. **Parser** — a pure function that turns intent Markdown into an `IntentDoc`. One
   line-by-line pass that tracks fence state, the current element and the current
   criterion. It never throws; anything it cannot place is kept in `otherHeadings`
   for the validator to judge.
2. **Validator** — a pure function from an `IntentDoc` and a risk class to a sorted
   list of `Issue`s. All rules about what is required live here.
3. **Command** — finds the project root and the files, resolves each file's risk
   class, prints human or JSON output and decides the exit code. It returns its
   result instead of exiting, so it can be tested without spawning a process.

## Files

```
package.json, tsconfig.json, vitest.config.ts, .gitignore
bin/openintend.js              shebang, imports dist/cli.js
src/cli.ts                     commander program; registers commands
src/project.ts                 locating the openintend/ folder
src/intent/types.ts            IntentDoc, Risk, Issue
src/intent/parse.ts            Markdown → IntentDoc
src/intent/validate.ts         IntentDoc + Risk → Issue[]
src/commands/validate.ts       file discovery, output, exit code
tests/intent/parse.test.ts
tests/intent/validate.test.ts
tests/commands/validate.test.ts
tests/fixtures/*.md
```

## Decisions

- Warnings never change the exit code; only errors do.
- Risk resolution order: `--risk`, then the enclosing change's `change.yaml`, then
  `default_risk` in `config.yaml`.
- `changes/archive/` is never validated: archived changes are history.
- Mis-levelled item headings are errors, not silently ignored text.

## Done by hand in this change

`approve`, `gate`, `fidelity` and `archive` do not exist yet. Their file shapes are
fixed in the implementation plan so that later changes can read what this one wrote.
