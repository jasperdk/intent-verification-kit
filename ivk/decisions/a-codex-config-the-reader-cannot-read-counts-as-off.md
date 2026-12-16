# Decision: A Codex config the reader cannot read counts as off

Change: codex-adapter-hardening
Date: 2026-12-16
Applies to: project

## Chosen
the reader tokenizes the TOML forms Codex accepts for keys, headers, strings and inline
tables, and reads anything else as off, also a valid text that leaves hooks on.

## Reason
a false "on" lets a pull request turn the hooks off unseen; a false "off" costs one
rewrite of `config.toml` in a plain form, and the message says so.

## Rejected
a TOML dependency (the runtime dependencies stay `commander` and `yaml`); the line
reader with more special cases (each Codex release can add a form).

## Checks
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"`
