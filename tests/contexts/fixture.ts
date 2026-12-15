// Shared files for the tests of the change `contexts` (#465).
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INTENT_OK, SPEC_OK } from '../helpers/project.js';

/** A context file with a purpose, one term and the given path patterns. */
export function contextFile(name: string, paths: string[] = [`src/${name}/**`], term = 'Invoice', meaning = 'a request for payment for one order'): string {
  return (
    `# Context: ${name}\n\n## Purpose\nEverything about ${name}.\n\n## Language\n- **${term}:** ${meaning}\n\n` +
    `## Paths\n${paths.map((p) => `- \`${p}\``).join('\n')}\n`
  );
}

/** A context with its file. */
export const context = (name: string, paths?: string[]) => ({ [`ivk/contexts/${name}/context.md`]: contextFile(name, paths) });

/** The three canonical files of a capability at a folder. */
const capabilityAt = (folder: string, capability: string, risk = 'standard', intent = INTENT_OK) => ({
  [`${folder}/${capability}/intent.md`]: intent,
  [`${folder}/${capability}/spec.md`]: SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`),
  [`${folder}/${capability}/capability.yaml`]: `risk: ${risk}\n`,
});

/** A canonical capability in the flat layout. */
export const flat = (capability: string, risk = 'standard', intent = INTENT_OK) => capabilityAt('ivk/intents', capability, risk, intent);

/** A canonical capability in a context. */
export const inContext = (name: string, capability: string, risk = 'standard', intent = INTENT_OK) =>
  capabilityAt(`ivk/contexts/${name}/intents`, capability, risk, intent);

/** An intent valid at standard risk but for its missing Domain Context. */
export const INTENT_NO_DOMAIN = INTENT_OK.replace('## Domain Context\nd\n', '');

/** An open change, written by hand: `body` holds the keys after `implementer:`, `files` the change's files by path in the folder. */
export function change(id: string, body = '', files: Record<string, string> = {}, risk = 'standard'): Record<string, string> {
  const dir = `ivk/changes/${id}`;
  return {
    [`${dir}/change.yaml`]: `id: ${id}\nflow: 2\nrisk: ${risk}\nimplementer: agent:test\n${body}`,
    ...Object.fromEntries(Object.entries(files).map(([path, text]) => [`${dir}/${path}`, text])),
  };
}

/** A copy of a project folder: the base of a pull request. */
export function copy(root: string): string {
  const to = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-ctx-')));
  cpSync(root, to, { recursive: true });
  return to;
}

/** The archive folder of a change. */
export const archiveFolder = (root: string, id: string) =>
  `ivk/changes/archive/${readdirSync(join(root, 'ivk/changes/archive')).find((f) => f.endsWith(`-${id}`))!}`;

/** The last line of the ledger, parsed. */
export const lastLine = (root: string): Record<string, unknown> => {
  const lines = readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').split('\n').filter((l) => l.trim());
  return JSON.parse(lines.at(-1)!) as Record<string, unknown>;
};

export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
