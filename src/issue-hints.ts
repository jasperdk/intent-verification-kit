import { agentNext, fixOf, ownerNext } from './hints.js';
import { protectedFiles } from './hooks/rules.js';
import type { Issue } from './intent/types.js';

/**
 * The hint of an issue in the file at the project-relative `path`. A file only the
 * owner may change (an approved file of an open change, a canonical file, the setting
 * that turns the hooks off) gets the owner's step; anything else the agent's.
 */
export function issueHint(root: string, path: string, code: string): string {
  const fix = fixOf(code);
  if (code === 'old-format' || code === 'config-not-read') return agentNext(fix);
  // A zone may name a path that does not exist yet (zone-no-match): the agent goes on and names it.
  if (code === 'force-high-no-match') return agentNext(fix);
  // config.yaml holds the owner's settings: risk zones (`force_high`), the risk policy (`risk:`) and the loop budget.
  if (path === 'ivk/config.yaml') return ownerNext(`${fix}, in ${path}`);
  const canonical = /^ivk\/intents\/(.+)\/[^/]+$/.exec(path);
  if (canonical) {
    return ownerNext(
      `open a change for ${canonical[1]} (ivk new <change> --capability ${canonical[1]}), and in it ${fix}: ` +
        `${path} is canonical and written only by ivk archive`,
    );
  }
  const inChange = /^ivk\/changes\/([^/]+)\/(.+)$/.exec(path);
  // An archive moved a named item of the change: corrected after the archive, and approved again (archive-keeps-main-green).
  if (code === 'delta-item-moved' && inChange && inChange[1] !== 'archive') {
    return ownerNext(`have ivk/changes/${inChange[1]}/intents/ corrected to fit the canonical text (${path}), then ivk approve ${inChange[1]}`);
  }
  if (inChange && inChange[1] !== 'archive' && protectedFiles(root, inChange[1])?.test(inChange[2])) {
    return ownerNext(`in the approved ${path}, ${fix}, then ivk approve ${inChange[1]}`);
  }
  if (code === 'hooks-disabled') return ownerNext(`${fix} (${path})`);
  return agentNext(fix);
}

/** The issue with its hint. */
export function hintIssue(root: string, path: string, issue: Issue): Issue {
  return { ...issue, hint: issueHint(root, path, issue.code) };
}
