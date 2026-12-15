# Decision: The project README is derived, never a source

Change: project-readme
Date: 2026-12-15
Applies to: project

## Chosen
`ivk/README.md` is rendered only from canonical files, and no command takes anything from it but its format line.

## Reason
two sources of truth would drift, and an approval bound to a generated file would close gates on every archive.

## Rejected
an owner-written section inside the README approved by hash; a `purpose.md` file with its own approval.

## Checks
- CHECK: `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"`
