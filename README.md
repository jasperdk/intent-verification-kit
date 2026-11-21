# OpenIntend

Intent-driven development in your repository: intent files, risk dials and fidelity,
enforced by a CLI.

OpenIntend is a small CLI plus a folder of Markdown and YAML (`openintend/`) that makes
the Intent-Driven Development loop concrete and checkable. Intent Specifications use
six elements (Intent, Domain Context, Success Criteria, Validation, Constraints,
Ethical Considerations). Risk Dials set to Red block a step until a human approval is
recorded. Every archived change records its intent fidelity in an append-only ledger.
The CLI provides `validate`, `gate`, `approve`, `fidelity` and `archive` commands.
OpenIntend is built using itself. See the [design](docs/superpowers/specs/2026-11-21-openintend-design.md)
and the [implementation plan](docs/superpowers/plans/2026-11-21-openintend-seed-and-validate.md).

## Development

Requires Node.js 26 or later.

```sh
npm ci          # install dependencies
npm run build   # compile TypeScript
npm test        # run the test suite (vitest)
```

## License

MIT
