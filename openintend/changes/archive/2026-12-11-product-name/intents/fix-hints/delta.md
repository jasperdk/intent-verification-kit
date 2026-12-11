# Delta: fix-hints

## REPLACED Intent

An agent that is refused acts on the text of the refusal. Intent Verification Kit's messages are uneven in what they give it. `ivk loop` and `ivk status` name the next command. Many `validate` issues and command refusals say only what is wrong, and the agent has to work out what to do, or guesses. One message tells the implementer to do something the rules forbid: `status` says to fix `change.yaml` when it cannot be read, although the implementer may not edit that file. Teams that run agents at scale report that the cheapest control they have is an error message written as the instruction for what to do next.

Success is that every issue and every refusal Intent Verification Kit reports says what to do next and whose step it is, that a tool can read that as a field, and that a test keeps it so when new codes are added.
