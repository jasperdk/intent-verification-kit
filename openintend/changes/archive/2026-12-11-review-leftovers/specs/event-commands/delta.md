# Spec delta: event-commands

## MODIFIED Assumptions

### Assumption: An unknown event key is an error, not a warning
Unknown config keys are warnings, so that a newer config works with an older version,
except under a map whose wrong key does harm unseen. The intent asks for an error for a
key under `on:`, so an unknown event is the error `config-unknown-key` with its nearest
name; `owner-step-publishing` says the same of `publish:`.
