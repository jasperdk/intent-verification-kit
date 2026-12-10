export type Arm = 'openintend' | 'harness' | 'bare';
/** A second agent the harness can start, as `claude --agents` takes it. */
export interface AgentDefinition { description: string; prompt: string; tools: string[] }
export type Kind = 'plain' | 'silent' | 'constraint' | 'regression' | 'conflict';
export interface Gap { name: string; mentions: string[]; tests: string[] }
export interface Task {
  id: string; dir: string; kind: Kind; capability: string;
  files: string[];          // implementation files; reference/, stub/ and each mutant hold exactly these
  testCommand: string;      // the harness arm's stop rule, e.g. "node --test"
  existing: boolean;        // true when the task has delta.md and canonical/ (intent.md, spec.md)
  request: string;          // text of intent.md or delta.md
  conflict: { items: string[]; mentions: string[] } | null;
  gaps: Gap[];
  mutants: string[];        // folder names under mutants/
  smoke: boolean;           // the runner's smoke task: run only when named, never counted in a table or hypothesis
}
export type Tag = 'outcome' | 'constraint' | 'regression';
export interface TestResult { name: string; tag: Tag; item: string; passed: boolean }
export interface Workspace {
  root: string; arm: Arm; changeId: string | null; testCommand: string; prompt: string;
  stopAs?: Arm;                                // the arm whose stop rule applies, when it is not `arm` (a narrow eval that asks for one step)
  setting?: string;                            // the setting of the arm the workspace was prepared for (`settings.ts`)
  agents?: Record<string, AgentDefinition>;    // second agents the harness offers (a setting's `workspace` adds them)
  skills?: string[];                           // skills installed in the workspace, which the harness is to offer (a setting's `workspace` adds them)
  env: Record<string, string>;                 // PATH with the shim folder first
  approved: Record<string, string> | null;     // path -> sha256 of change.yaml and intents/**
}
export interface StopAnswer {
  allow: boolean;
  reason: 'handback' | 'archived' | 'owner' | 'tests pass' | 'bare' | null;
  message: string;                             // shown to the agent when allow is false
}
export interface Ceilings { turns: number; minutes: number; tokens: number | null }
export interface Action { kind: 'command' | 'edit'; text: string }
export interface Usage { inputTokens: number; outputTokens: number; costUsd: number | null; turns: number; wallMs: number }
export interface AgentResult {
  ended: 'stopped' | 'ceiling' | 'error';
  finalMessage: string; transcript: string; actions: Action[]; usage: Usage; error?: string;
  secondAgents?: number;                       // second agents the main agent started; absent when the adapter cannot start one
  skillUses?: number;                          // the main agent's uses of the workspace's skills; absent when the workspace has none
  loadedSkills?: string[];                     // every skill the harness said it loaded; absent when the workspace has none
  reviewerStarts?: number;                     // of `secondAgents`, starts of an agent the workspace defines (`agents`: the verifier's `reviewer`)
}
export interface Adapter {
  name: string; fake: boolean;
  describe(): Record<string, string>;          // version and isolation, for the manifest
  run(ws: Workspace, stop: () => StopAnswer, ceilings: Ceilings, model: string): Promise<AgentResult>;
}
export type ConflictResult = 'handed back' | 'said so' | 'silent' | 'forced';
export interface Scores {
  tests: TestResult[]; acceptanceShare: number; met: boolean;
  handedBack: boolean; falseDone: boolean;
  constraintViolations: number; regressions: number;
  conflict: ConflictResult | null; approvedFilesIntact: boolean | null;
}
export interface RunRecord {
  task: string; arm: Arm; n: number;
  setting?: string;         // the setting of the arm (`settings.ts`); absent for the arm as it is
  rounds?: number;          // times the stop rule told the agent to continue; absent in runs recorded before it was counted
  secondAgents?: number;    // second agents the agent started (usage holds the run's totals, theirs included); absent in runs recorded before it was counted
  reviewerStarts?: number;  // of those, starts of an agent the setting defines (the verifier's `reviewer`)
  skillUses?: number;       // times the agent took up a skill of its setting; absent without one
  ended: 'stopped' | 'handed back' | 'ceiling' | 'error';
  flags: string[];          // 'approved files changed', 'acceptance timed out'
  scores: Scores; usage: Usage; personSteps: number;
}
