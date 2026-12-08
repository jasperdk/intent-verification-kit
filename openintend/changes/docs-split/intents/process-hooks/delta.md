# Delta: process-hooks

## MODIFIED Outcomes

### Outcome: The owner has a way through
When the owner has decided that an edit a hook refuses should be made (such as a
correction to an approved intent file), they can let it through from an interactive
terminal, in the same way as `openintend approve`: an agent cannot run that step, no
flag, environment variable or file an agent can set has the same effect, and the hook
refuses an agent that tries it. The permission names the change and the file it
covers and does not outlast the edit it was given for. Letting an edit through does
not approve it: an edited approved file still closes the gates it closes today, and
the guard still reports it unless the pull request carries the owner's `owner-step`
label. *My call:* the owner applying the edit in their own shell, outside the
harness, stays a valid way through, and the documentation says so.

### Outcome: Harnesses are named honestly
The documentation says which harnesses are covered: Claude Code now, through its
project settings, and every harness through the pre-push hook and the CI guard. The
rule logic does not depend on Claude Code: it takes a shell command or a file path and
answers allow or refuse with a reason, and a harness is added by translating its hook
input and output to that, without touching the rules.

### Outcome: The README documents it
The documentation page on hooks and the pages of the commands it names, all linked
from the README, describe the commands added, what each installs and where, how to
check that the hooks are current, what the hooks refuse, the owner override, the
harnesses covered and the limits below. The Stop hook recipe becomes the installed
Stop hook.
