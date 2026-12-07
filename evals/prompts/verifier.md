Before you archive the change, have a second agent carry out this review. Start the `reviewer` agent with the Agent tool. Give it only the approved intent, the spec and the diff of your work (`git diff` against the first commit, untracked files included), each in full, and this review, word for word:

{{instruction}}

Then add every missing scenario to the spec and strengthen every weak check, and run `openintend verify` again. Where an item cannot be added without changing the intent, hand the change back instead.
