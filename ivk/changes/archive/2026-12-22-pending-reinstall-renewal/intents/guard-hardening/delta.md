# Delta: guard-hardening

## MODIFIED Outcomes

### Outcome: The hook covers every shell tool it has rules for
Every shell tool the hook's rules handle is matched in the adapter's matcher and in the
entry `ivk hooks install` writes, and a test fails when they disagree. This repository's
own `.claude/settings.json` names each of them too, except a tool whose reinstall is
pending: the pull request that makes the adapter check a tool cannot also reinstall the
settings, since the guard judges that against the base branch, so the reinstall is a pull
request of its own after the merge. A pending reinstall is never silent: `ivk hooks
status` reports the install as out of date, and once its date has passed every CI run
shows a warning. A pending reinstall cannot be put off: once a tool is listed, no pull
request moves its date later, so it is overdue at most 14 days after it was first listed.
An overdue reinstall does not stop unrelated work; it stops only a pull request that
touches the hook files, the adapter or the pending list without finishing the reinstall.
A pending entry for a tool the settings already have fails at once. Other projects see no
change. *My call:* the edit to `.claude/settings.json` is the owner's to make or approve,
since it is permission configuration. *My call:* pending tools are listed, each with a
date at most 14 days ahead, in a file under `tests/hooks/`; a script that CI runs prints
the warning and, on a pull request, compares with the base branch. *My call:* the same
comparison refuses a pull request whose list gives a tool the base lists a later date,
with no owner exception: a reinstall that needs longer stays overdue, which stops only
hook work. *My call:* the pull requests of hook-reinstall-lag land in this order: its
build; then #592 (claude-hook-hardening), with `.claude/settings.json` as on `main` and `Monitor`
listed as pending; then the reinstall, which runs `ivk hooks install` and empties the
list.
