# Delta: ivk

## ADDED Outcomes

### Outcome: Wrong usage exits 2 for every command
A command called the wrong way exits `2`, also when the mistake is found before the command runs: no command or an unknown one, an unknown option, a missing or extra argument, or an option without its value. The message says what is wrong, and `--json` gives the same error object as for the commands' own usage errors. `--help` and `--version` still exit `0`. So `loop`, where `1` means keep working, and `gate`, where `1` means closed, never read a typo as an answer. The README and the command documentation say so.
