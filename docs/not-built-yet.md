# Not built yet

These are designed but not in the CLI:

- **Removing the earlier workflow**: its code, the five approvals, `fidelity` and
  `fidelity --review`, once no open change needs them. Old-format canonical files and
  `v` 1 and 2 ledger lines stay readable after that.
- **Converting this repository's own intents** to the intent-driven format, with specs
  whose checks point at the existing tests, declared as
  [baselines](intents-and-specs.md#scenario-classes). Until then they are old-format, and the
  criteria of the root `openintend` intent describe the earlier workflow.
- **Installed agent skills** and instructions files other than `AGENTS.md`.
- **Inherited intents** in `config.yaml`. There is no key for them yet; one written
  in a config file is reported by `validate` as `config-unknown-key`.

The design of the intent-driven workflow is in
[docs/superpowers/specs/2026-11-23-intent-first-design.md](superpowers/specs/2026-11-23-intent-first-design.md);
the original target design in
[docs/superpowers/specs/2026-11-21-openintend-design.md](superpowers/specs/2026-11-21-openintend-design.md).
