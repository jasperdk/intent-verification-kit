import { stopDecision } from './stop.js';
import type { Arm } from './types.js';

// The agent's Stop hook: exit 0 lets it stop, exit 2 shows stderr to it and it goes on.
// Reads OI_EVAL_ARM, OI_EVAL_CHANGE and OI_EVAL_TEST from the environment.

const arm = process.env.OI_EVAL_ARM;
if (arm !== 'openintend' && arm !== 'harness' && arm !== 'bare') {
  process.stderr.write(`OI_EVAL_ARM must be openintend, harness or bare, not "${arm ?? ''}"\n`);
  process.exit(1);
}
const answer = stopDecision(process.cwd(), arm as Arm, {
  changeId: process.env.OI_EVAL_CHANGE || null,
  testCommand: process.env.OI_EVAL_TEST ?? '',
});
if (answer.allow) process.exit(0);
process.stderr.write(`${answer.message}\n`);
process.exit(2);
