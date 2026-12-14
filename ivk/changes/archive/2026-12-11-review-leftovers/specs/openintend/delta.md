# Spec delta: openintend

## MODIFIED Constraint Checks

### Constraint: Plain files only
- CHECK: `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch|publish: without a remote, without gh"`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands|publish.via command runs the publish command and nothing else publishes"`
- BASELINE: state has been in plain files since the seed, and the publish route a setting since `publish-providers`; only the sentence was out of date
