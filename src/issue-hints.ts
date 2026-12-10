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
  // config.yaml holds the owner's settings: risk zones (`force_high`), the risk policy (`risk:`) and the loop budget.
  if (path === 'openintend/config.yaml') return ownerNext(`${fix}, in ${path}`);
  const canonical = /^openintend\/intents\/(.+)\/[^/]+$/.exec(path);
  if (canonical) {
    return ownerNext(
      `open a change for ${canonical[1]} (openintend new <change> --capability ${canonical[1]}), and in it ${fix}: ` +
        `${path} is canonical and written only by openintend archive`,
    );
  }
  const inChange = /^openintend\/changes\/([^/]+)\/(.+)$/.exec(path);
  if (inChange && inChange[1] !== 'archive' && protectedFiles(root, inChange[1])?.test(inChange[2])) {
    return ownerNext(`in the approved ${path}, ${fix}, then openintend approve ${inChange[1]}`);
  }
  if (code === 'hooks-disabled') return ownerNext(`${fix} (${path})`);
  return agentNext(fix);
}

/** The issue with its hint. */
export function hintIssue(root: string, path: string, issue: Issue): Issue {
  return { ...issue, hint: issueHint(root, path, issue.code) };
}
