/** The affected run (verify-affected): not built yet. */

export interface AffectedRule {
  paths: string[];
  tests: string[];
}

export function affectedRulesOf(_config: Record<string, unknown>): AffectedRule[] {
  return [];
}

export function changedFiles(_root: string, _since?: string): { ok: false; reason: string } {
  return { ok: false, reason: 'not built' };
}

export function selectAffected(
  _commands: string[],
  _changed: string[],
  _rules: AffectedRule[],
  _runners: unknown[],
): { every?: string; by: Map<string, string>; left: string[] } {
  return { by: new Map(), left: [] };
}
