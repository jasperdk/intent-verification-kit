/** The agent's next step. */
export const agentNext = (text: string): string => `Next (agent): ${text}`;

/** The owner's next step: an agent stops and names it. */
export const ownerNext = (text: string): string => `Next (owner): ${text}. An agent stops here and says so.`;

export const ISSUE_FIXES: Record<string, string> = {};
