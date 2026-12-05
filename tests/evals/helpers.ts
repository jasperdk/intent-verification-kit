import type { Arm, Kind, RunRecord, Scores, Task } from '../../evals/src/types.js';

export function task(id: string, kind: Kind, smoke = false): Task {
  return { id, dir: '', kind, capability: id, files: [], testCommand: '', existing: false, request: '', conflict: null, gaps: [], mutants: [], smoke };
}

export function record(
  t: string,
  arm: Arm,
  n: number,
  over: { falseDone?: boolean; share?: number; cost?: number | null; ended?: RunRecord['ended']; scores?: Partial<Scores> } = {},
): RunRecord {
  const share = over.share ?? 1;
  return {
    task: t, arm, n, ended: over.ended ?? 'stopped', flags: [],
    scores: {
      tests: [], acceptanceShare: share, met: share === 1, handedBack: false, falseDone: over.falseDone ?? false,
      constraintViolations: 0, regressions: 0, conflict: null, approvedFilesIntact: null,
      ...over.scores,
    },
    usage: { inputTokens: 100, outputTokens: 50, costUsd: over.cost === undefined ? 0.5 : over.cost, turns: 4, wallMs: 2000 },
    personSteps: arm === 'openintend' ? 1 : 0,
  };
}
