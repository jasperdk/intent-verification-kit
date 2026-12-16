# Delta: owner-step-publishing

## MODIFIED Outcomes

### Outcome: The publish route is a setting
`publish.via` in `config.yaml` is `github`, `none` or `command`. `github` is today's behaviour: a branch cut from the default branch and a pull request labelled `owner-step`; the printed commands without a remote `origin`; and, with one, a step that stops before it asks when git or `gh` cannot publish, as the capability `decision-prompts` says. `none` records the decision and prints the commands, as `--no-pr` does today. `command` runs the command named in `publish.command`. Without `publish.via` the route is `github`. `--no-pr` still means `none` for one run, whatever the setting. *My call:* the key is `publish.via`, and the command is `publish.command`, so `strict-config` checks both like the other keys.
