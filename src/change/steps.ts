/**
 * The gated steps of a `flow: 2` change. Apart from `gates.ts`, which re-exports them, so
 * that the CLI names the steps in its help without loading the gates (ci-cost).
 */
export const FLOW2_STEPS = ['intent', 'accept', 'archive'] as const;
export type Step2 = (typeof FLOW2_STEPS)[number];

export function isStep2(value: string): value is Step2 {
  return (FLOW2_STEPS as readonly string[]).includes(value);
}
