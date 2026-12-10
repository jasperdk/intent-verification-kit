import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { agentNext, ISSUE_FIXES, ownerNext } from '../../src/hints.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { callArguments, sources } from '../helpers/source.js';

/** A command an agent never runs: the owner's. */
const OWNER_COMMAND = /openintend\s+(approve|accept|verdict|override|review)\b|fidelity\b[^.]*--review/;
/** An edit of a file rule 2 or rule 4 protects. */
const PROTECTED_EDIT =
  /\b(edit|fix|change|correct|repair|rewrite|update|remove)\b[^.]*(change\.yaml|ledger\.jsonl|loop\.yaml|openintend\/intents\/|changes\/archive)/i;

function agentTexts(): { where: string; text: string }[] {
  const found: { where: string; text: string }[] = [];
  for (const { path, text } of sources()) {
    for (const m of text.matchAll(/\bagentNext\(/g)) {
      const [arg] = callArguments(text, m.index! + m[0].length - 1);
      if (arg === undefined || /^text$/.test(arg)) continue;
      found.push({ where: `${path}:${text.slice(0, m.index).split('\n').length}`, text: arg });
    }
  }
  for (const [code, fix] of Object.entries(ISSUE_FIXES)) found.push({ where: `ISSUE_FIXES.${code}`, text: fix });
  return found;
}

test('no agent hint names an owner command or a protected edit', () => {
  const texts = agentTexts();
  expect(texts.length).toBeGreaterThan(60);
  const bad = texts.filter(({ text }) => OWNER_COMMAND.test(text) || PROTECTED_EDIT.test(text)).map((t) => `${t.where}: ${t.text}`);
  expect(bad).toEqual([]);
});

test('the two hints say whose step it is', () => {
  expect(agentNext('run openintend verify c1')).toBe('Next (agent): run openintend verify c1');
  expect(ownerNext('openintend approve c1')).toBe('Next (owner): openintend approve c1. An agent stops here and says so.');
});

test("an unreadable change.yaml is the owner's to repair", () => {
  const root = project(flow2Files('x'));
  write(root, { 'openintend/changes/broken/change.yaml': 'id: broken\nflow: 7\n' });
  const text = runStatus({ cwd: root });
  const line = text.stdout.split('\n').find((l) => l.startsWith('broken'))!;
  expect(line).toMatch(/^broken {2}unreadable {2}owner: repair openintend\/changes\/broken\/change.yaml, then openintend approve broken \(/);
  expect(line).not.toMatch(/implementer/);
  const json = JSON.parse(runStatus({ cwd: root, json: true }).stdout);
  const broken = json.changes.find((c: { change: string }) => c.change === 'broken');
  expect(broken.next.who).toBe('owner');
  expect(broken.next.command).toBe('repair openintend/changes/broken/change.yaml, then openintend approve broken');
});

test('the same state gives the same hint', () => {
  const root = project(flow2Files('c1', { spec: '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' }));
  approveIntentAs(root, 'c1');
  const first = runValidate({ cwd: root, json: true }).stdout;
  const second = runValidate({ cwd: root, json: true }).stdout;
  expect(first).toBe(second);
  expect(first).toContain('"hint"');
}, 30_000);

test('runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
