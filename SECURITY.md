# Security

Report a security problem privately, not in a public issue or pull request:
[report a vulnerability](https://github.com/jasperdk/intent-verification-kit/security/advisories/new)
(on GitHub: the **Security** tab, then **Report a vulnerability**).

Say what you did, what happened, what you expected, and the commit you used. Leave real
passwords, keys and tokens out of the report.

Fixes are made on `main`; there are no older versions that receive them.

Some behaviour is a known limit and not a vulnerability. `ivk verify` runs the commands a spec
names with your permissions, approvals are records and not proof, and the hooks are not a
security boundary. See the [limits in the README](README.md#limits) and the
[limits of the hooks](docs/hooks.md#limits-of-the-hooks).
