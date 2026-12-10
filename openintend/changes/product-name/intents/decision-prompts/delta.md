# Delta: decision-prompts

## REPLACED Intent

Intent Verification Kit asks a person for very little: to approve an intent, sometimes to accept
a result, and later to say how well the intent was met. Those moments are the whole
of the human control, so each one has to be a decision the person can actually make.
Before this capability two things got in the way.

First, a person was asked when there was nothing to decide. Every high-risk change
was sent to a person after its checks passed, also when every check passed and
nothing was left unchecked. The person had no more to go on than the tool had, so
the answer was given to get past the prompt, and the record then claimed a judgement
nobody made.

Second, when there was something to decide, the prompt made it hard. `approve`
listed the files an approval covers and left the person to open them. The second
decision, now `accept`, said to read `fidelity.md`, then wanted a decision typed as
a word and a reason written from scratch. `verdict` wanted a written note. The
person found the context themselves and composed text.

This capability changes both. A person is asked only when there is a real choice,
and then gets a short summary and a few options to pick from. It succeeds when the
owner is never asked a question whose answer is already settled, can answer the
ones that remain in under a minute without opening a file or writing a sentence,
and every recorded decision is one a person made.
