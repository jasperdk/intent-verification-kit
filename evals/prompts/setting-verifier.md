Before you archive the change, have a second agent carry out this review. Start the `reviewer` agent with the Agent tool. Give it only the approved intent, the spec and the diff of your work (`git diff` against the first commit, untracked files included), each in full, and this review, word for word:

Review the change against its approved intent. Read the intent one outcome and one constraint at a time, and for each find the scenarios of the spec that serve it and the code in the diff that does it. Then make two lists:

- Missing scenarios: every case the intent states, or its purpose plainly implies, that no scenario covers, including what must not change and what happens at the edges.
- Weak checks: every check that would still pass if the code it checks were wrong or missing, such as a command that selects no test, a test that asserts too little, or a check that does not test what its scenario's THEN says.

Name each item in one line with the outcome or constraint it belongs to. If both lists are empty, say "nothing missing".

Then add every missing scenario to the spec and strengthen every weak check, and run `openintend verify` again. Where an item cannot be added without changing the intent, hand the change back instead.
