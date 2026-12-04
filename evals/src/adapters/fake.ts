import type { Action, Adapter, AgentResult, Ceilings, StopAnswer, Workspace } from '../types.js';

/**
 * An agent that is a script, for testing the runner. Each round calls `script`, then
 * asks `stop()`. It ends `stopped` when the stop is allowed and `ceiling` after
 * `ceilings.turns` rounds or `ceilings.minutes` minutes. A round counts as a turn.
 */
export function fakeAdapter(script: (ws: Workspace, round: number) => void): Adapter {
  return {
    name: 'fake',
    fake: true,
    describe: () => ({ adapter: 'fake', isolation: 'none' }),
    async run(ws: Workspace, stop: () => StopAnswer, ceilings: Ceilings): Promise<AgentResult> {
      const started = Date.now();
      const actions: Action[] = [];
      const lines: string[] = [];
      let round = 0;
      let ended: AgentResult['ended'];
      for (;;) {
        round++;
        script(ws, round);
        actions.push({ kind: 'command', text: `fake script, round ${round}` });
        const answer = stop();
        lines.push(`round ${round}: ${answer.allow ? 'stop allowed' : `stop refused: ${answer.message}`}`);
        if (answer.allow) {
          ended = 'stopped';
          break;
        }
        if (round >= ceilings.turns || Date.now() - started >= ceilings.minutes * 60_000) {
          ended = 'ceiling';
          break;
        }
      }
      return {
        ended,
        finalMessage: ended === 'stopped' ? 'The fake agent is done.' : 'The fake agent reached its ceiling.',
        transcript: `${lines.join('\n')}\n`,
        actions,
        usage: { inputTokens: 0, outputTokens: 0, costUsd: null, turns: round, wallMs: Date.now() - started },
      };
    },
  };
}
