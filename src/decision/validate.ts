import { type Change, loadChange, openChangeIds } from '../change/load.js';
import type { Issue } from '../intent/types.js';
import { designDecisionIssues, reversalIssues } from './change.js';
import { publishedDecisions } from './records.js';
import { itemIssues } from '../items/change.js';

/** One file's decision issues, as `validate` reports them. */
export interface DecisionReport {
  path: string;
  issues: Issue[];
}

/** The open changes of the project that can be read as intent-driven ones. */
function openChanges(root: string): Change[] {
  const out: Change[] = [];
  for (const id of openChangeIds(root)) {
    try {
      const change = loadChange(root, id);
      if (change.flow === 2) out.push(change);
    } catch {
      // A change that cannot be loaded is reported by the other checks of validate.
    }
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** The decision issues of every open change: its design.md and the decisions: and items: of its change.yaml (`decision-records`, `item-states`). */
export function decisionReports(root: string): DecisionReport[] {
  const all = publishedDecisions(root);
  const reports: DecisionReport[] = [];
  for (const change of openChanges(root)) {
    const design = designDecisionIssues(change, all);
    if (design.length > 0) reports.push({ path: `ivk/changes/${change.id}/design.md`, issues: design });
    // And what it supersedes and removes of its items (`item-states`), named under items:.
    const yaml = [...reversalIssues(change, all), ...itemIssues(change)];
    if (yaml.length > 0) reports.push({ path: `ivk/changes/${change.id}/change.yaml`, issues: yaml });
  }
  return reports;
}
