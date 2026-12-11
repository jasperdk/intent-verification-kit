# Delta: ledger-binding

## REPLACED Intent

The ledger is Intent Verification Kit's record of what was archived and what a person later said about it. A line says that a change was archived, with its risk and its counts. It does not say what content was published, and nothing ties one line to the line before it. That an archived line or a canonical file was edited afterwards can be seen only by the CI guard, by comparing a pull request with its base branch; the tool itself cannot tell. The ledger also holds what is needed to see whether the risk classes are set right, namely which changes were later corrected and which verdicts were recorded, but no command shows it per class.

Success is that each archive line is bound to the content it published and to the line before it, that one command checks the ledger and the canonical files against each other, and that the owner can read from the ledger how often changes of each risk class needed correcting. The owner can then lower or raise the default risk on evidence instead of by feel.
