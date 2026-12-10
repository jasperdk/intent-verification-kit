# Delta: project-init

## REPLACED Intent

A project adopts Intent Verification Kit today by reading the README and creating files by hand:
the `openintend/` folder, `config.yaml`, an empty ledger, and whatever it tells its
agents. Nothing tells an agent in that project what the rules are, so the first thing
an adopter has to do is write their own version of this repository's `CLAUDE.md`.
That is the largest step between installing the tool and a first change, and each
adopter does it differently.

Success is that one command turns any repository into a working Intent Verification Kit project:
the files the CLI needs, and instructions an agent reads that state the process rules
and how to work on a change. A person who has just installed Intent Verification Kit can run it,
then `ivk new`, without opening the README.

## REPLACED Domain Context

- **Project:** a folder that contains `openintend/config.yaml`.
- **Project files:** what the CLI needs to run: `openintend/config.yaml`,
  `openintend/ledger.jsonl`, `openintend/intents/` and `openintend/changes/`.
- **Agent instructions file:** the file a harness gives its agent at the start of a
  session, `AGENTS.md` at the project root.
- **Instructions block:** the text Intent Verification Kit writes into the agent instructions
  file, between two marker lines, so that it can find and replace its own text and
  leave the rest alone.
- **Process rules:** the rules an agent never breaks, as the `process-hooks` intent
  defines them.
- **Installed hooks:** what `process-hooks` puts in place to check the process rules.

## REPLACED Ethical Considerations

The block is read by agents as instruction, so text Intent Verification Kit writes into a
person's repository changes how every agent there behaves. It must say only what the
tool enforces or the process requires, be visibly marked as Intent Verification Kit's, and be
shown before it is written (`--dry-run`). The harm to avoid is false assurance: a
block that tells an owner's agents "never record an approval" reads as protection,
but it is text an agent can ignore. The block and the README therefore say that the
instructions bind only a cooperating agent and that the hooks and the CI guard are
what check the rules.
