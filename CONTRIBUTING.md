# Contributing

[docs/development.md](docs/development.md) says how to build and test Intent Verification Kit. You need
Node.js 26 or later. [CLAUDE.md](CLAUDE.md) holds the rules, for people as well as agents.

- **Open an issue first** for anything larger than a small fix. New behaviour starts with an
  intent that the repository owner approves before work is built.
- **Work on a branch** and open the pull request against `main`. Write the test first, and update
  the documentation in the same pull request.
- **Before you open it**, these must succeed: `npm run build`, `npm test`, `node bin/ivk.js validate`
  and `node bin/ivk.js verify`.
- **Leave the records alone.** Only the owner records approvals, acceptances, reviews and verdicts
  and adds the label `owner-step`. The ledger, the canonical intents and the archive are never
  edited by hand. The guard in CI fails a pull request that breaks these rules.

Report a security problem as [SECURITY.md](SECURITY.md) says, not in an issue.
