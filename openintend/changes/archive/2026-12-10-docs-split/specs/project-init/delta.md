# Spec delta: project-init

## MODIFIED Criteria

### Criterion: The README documents init
Serves: The README documents it
README.md SHALL use `init` in Install in place of the hand-made files and link `init`'s
row of its command table to the command's page, `docs/commands/init.md` SHALL give
its options, output and exit codes, and `docs/not-built-yet.md` SHALL no longer list it.

#### Scenario: README sections
- GIVEN README.md, `docs/commands/init.md` and `docs/not-built-yet.md`
- WHEN the README's Install and Commands sections and the two pages are read
- THEN Install runs `openintend init` and has no `mkdir -p openintend`, the command table links `docs/commands/init.md`, which names `--risk`, `--dry-run`, `--json` and exit codes, and "Not built yet" does not mention init
- CHECK: `npx vitest run tests/commands/init.test.ts -t "readme documents init"`
