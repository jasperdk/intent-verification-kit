# Delta: owner-step-publishing

## MODIFIED Outcomes

### Outcome: The setting is checked
`validate` reports a `publish.via` that is not one of the three, `via: command` without
a `publish.command`, a `publish.command` that is not a non-empty string, and a key under
`publish:` that is neither `via` nor `command`, as errors with their line. For a key that
looks misspelled it names the one that was probably meant. An owner step also stops on
such a key before it asks anything; `--no-pr` still works.
*My call:* a misspelled key was a warning, and the step then published by the default
route: `vai: none` opened a pull request the project had turned off. An older version
now refuses a key that a newer one adds here, which is better than publishing the wrong
way.
