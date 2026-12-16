# Delta: guard-hardening

## MODIFIED Outcomes

### Outcome: The hook covers every shell tool it has rules for
Every shell tool the hook's rules handle is matched in the hook configuration, and a test
fails when the two disagree. The adapter's matcher and the entry `ivk hooks install`
writes always agree with the tools the adapter checks. This repository's own
`.claude/settings.json` may lack such a tool only while its reinstall is pending: the
pull request that makes the adapter check the tool cannot also reinstall the settings,
since the guard judges that against the base branch, so the reinstall is a pull request
of its own after the merge. A pending reinstall is never silent and never permanent:
`ivk hooks status` reports the install as out of date, and the test fails once the
settings have the tool, once the adapter does not check it, and once its date has
passed. Other projects see no change. *My call:* the edit to `.claude/settings.json` is
the owner's to make or approve, since it is permission configuration. *My call:* a
pending tool is an entry in a named list in `tests/hooks/coverage.test.ts`, with a date
at most 14 days ahead; nothing outside the test reads it, and `ivk hooks status` needs no
change, since it already reads an entry that lacks a checked tool as out of date.
*My call:* the pull requests land in this order: this change's build; then #592
(claude-hook-hardening), with `.claude/settings.json` as on `main` and `Monitor` listed
as pending; then the reinstall, which runs `ivk hooks install` and empties the list.
