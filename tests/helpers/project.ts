import { mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const LOW_OK = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
export const STANDARD_OK =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
  '### Criterion: C\nIt SHALL work.\n#### Scenario: S\nWHEN a THEN b\n' +
  '## Validation\nv\n## Constraints\n### Constraint: A\nx\n';

export const HIGH_OK = `${STANDARD_OK}## Ethical Considerations\nNobody is harmed.\n`;

/** A `standard`-valid intent in the intent-driven format: outcome `O`, constraint `A`. */
export const INTENT_OK =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n' +
  '## Outcomes\n### Outcome: O\nSomething is true.\n' +
  '## Constraints\n### Constraint: A\nx\n';

/** A spec for `INTENT_OK`: criterion `C` serving `O`, scenario `S`, constraint check `A`. */
export const SPEC_OK =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
  '## Constraint Checks\n### Constraint: A\n- CHECK: `check-a`\n';

/** `SPEC_OK` with constraint `A` declared unchecked: at high risk such a change needs a review. */
export const SPEC_UNCHECKED = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (by hand)');

export function write(root: string, files: Record<string, string>): void {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
}

/** A temporary Intent Verification Kit project. */
export function project(
  files: Record<string, string> = {},
  config = 'version: 1\ndefault_risk: standard\n',
): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-')));
  write(root, { 'openintend/config.yaml': config, 'openintend/ledger.jsonl': '', ...files });
  return root;
}

/** Files for an open change with one capability. */
export function changeFiles(
  id: string,
  options: { risk?: string; capability?: string; intent?: string; extra?: string } = {},
): Record<string, string> {
  const { risk = 'standard', capability = 'cap', intent = STANDARD_OK, extra = '' } = options;
  const dir = `openintend/changes/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nrisk: ${risk}\nimplementer: agent:test\n` +
      `performers:\n  intent: human\n  design: agent:test\n  tasks: agent:test\n  implement: agent:test\n${extra}`,
    [`${dir}/intents/${capability}/intent.md`]: intent,
    [`${dir}/design.md`]: '# Design\nd\n',
    [`${dir}/tasks.md`]: '# Tasks\n1. do it\n',
  };
}

/**
 * Files for a change of the earlier workflow, as one still on disk: no `flow: 2`, an
 * old-format intent, a design and a task list, and its approvals as they were recorded.
 * Written as text: no command and no helper makes such a change any more.
 */
export function earlierFiles(id: string, folder = id): Record<string, string> {
  const dir = `openintend/changes/${folder}`;
  const approvals = ['intent', 'design', 'tasks'].map(
    (step, i) => `  - seq: ${i + 1}\n    step: ${step}\n    by: A Reviewer\n    at: 2026-11-01T10:00:00.000Z\n    digest: ${'a1'.repeat(32)}\n`,
  );
  return {
    [`${dir}/change.yaml`]: `id: ${id}\nrisk: standard\nimplementer: agent:test\napprovals:\n${approvals.join('')}`,
    [`${dir}/intents/cap/intent.md`]: STANDARD_OK,
    [`${dir}/design.md`]: '# Design\nd\n',
    [`${dir}/tasks.md`]: '# Tasks\n1. do it\n',
  };
}

/** Files for an open `flow: 2` change with one capability; `spec: null` leaves the spec out. */
export function flow2Files(
  id: string,
  options: { risk?: string; capability?: string; intent?: string; spec?: string | null; extra?: string } = {},
): Record<string, string> {
  const { risk = 'standard', capability = 'cap', intent = INTENT_OK, spec = SPEC_OK, extra = '' } = options;
  const dir = `openintend/changes/${id}`;
  return {
    [`${dir}/change.yaml`]:
      `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\n` +
      `performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n${extra}`,
    [`${dir}/intents/${capability}/intent.md`]: intent,
    ...(spec === null ? {} : { [`${dir}/specs/${capability}/spec.md`]: spec }),
    [`${dir}/design.md`]: '# Design\nd\n',
  };
}

/** Every file under a folder with its content, for before/after comparison. */
export function snapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (entry.isSymbolicLink()) out[rel] = `-> ${readlinkSync(join(dir, entry.name))}`;
      else out[rel] = readFileSync(join(dir, entry.name), 'utf8');
    }
  };
  walk(root, '');
  return out;
}
