import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isPerformer } from '../archive/preflight.js';
import { canonicalDir, changesDir, isChangeId, readIfExists, reservedNameMessage } from '../change/load.js';
import { isOldFormat } from '../intent/intent-file.js';
import { findEntry, type LedgerEntry, readLedgerFile } from '../ledger.js';
import type { Risk } from '../intent/types.js';
import {
  type CommandResult,
  defaultRisk,
  loopMaxRounds,
  requireProjectRoot,
  RISKS,
  usageGuard,
  UsageError,
} from '../project.js';
import {
  changeYaml,
  deltaTemplate,
  designTemplate,
  intentTemplate,
} from '../templates.js';

export interface NewOptions {
  cwd: string;
  id: string;
  risk?: string;
  implementer?: string;
  capabilities?: string[];
  /** Archived changes this change corrects. */
  corrects?: string[];
  /** `--max-rounds`: the round budget, as typed. Without it the project's `loop.max_rounds`, or 20. */
  maxRounds?: string;
  now?: Date;
}

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function requireCapability(path: string): string {
  if (!path.split('/').every((segment) => SEGMENT.test(segment))) {
    throw new UsageError(
      `Invalid capability "${path}": use one or more names separated by "/", ` +
        'each starting with a letter or digit',
    );
  }
  const reserved = reservedNameMessage(path);
  if (reserved) throw new UsageError(`Invalid capability "${path}": ${reserved}`);
  return path;
}

/** Why `id` cannot be used again, or `null` when it is free. */
function usedBy(root: string, ledger: LedgerEntry[], id: string): string | null {
  if (existsSync(join(changesDir(root), id))) return `"${id}" is already an open change`;
  const archived = `"${id}" was used by an archived change`;
  if (findEntry(ledger, id)) return archived;
  // An archive folder is `YYYY-MM-DD-<id>`.
  const archive = join(changesDir(root), 'archive');
  const isArchiveOf = (name: string) => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id;
  if (existsSync(archive) && readdirSync(archive).some(isArchiveOf)) return archived;
  return null;
}

/**
 * The template for a capability: a delta against a canonical intent in the intent-first
 * format; a complete intent for a new capability or one whose canonical intent is in
 * the old format, which a delta cannot apply to.
 */
function capabilityFile(root: string, capability: string): [string, string] {
  const canonical = readIfExists(join(canonicalDir(root, capability), 'intent.md'));
  return canonical !== null && !isOldFormat(canonical)
    ? [`intents/${capability}/delta.md`, deltaTemplate(capability)]
    : [`intents/${capability}/intent.md`, intentTemplate(capability)];
}

/**
 * Start a `flow: 2` change: `change.yaml`, `design.md`, and an intent or delta template
 * per capability. It writes no `tasks.md` or `progress.md`: a task list is the agent's
 * choice. Writes nothing when it refuses.
 */
export function runNew(opts: NewOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    if (!isChangeId(opts.id)) {
      throw new UsageError(
        `Invalid change ID "${opts.id}": start with a letter or digit, use only letters, ` +
          'digits, ".", "_" and "-", and not "archive"',
      );
    }
    if (opts.risk !== undefined && !(RISKS as readonly string[]).includes(opts.risk)) {
      throw new UsageError(`Invalid risk "${opts.risk}": use ${RISKS.join(', ')}`);
    }
    const risk = opts.risk === undefined ? defaultRisk(root) : (opts.risk as Risk);
    const implementer = opts.implementer ?? 'human';
    if (!isPerformer(implementer)) {
      throw new UsageError(
        `Invalid implementer "${implementer}": use "human" or "agent:<name>", never a person's name`,
      );
    }
    if (opts.maxRounds !== undefined && !/^[1-9][0-9]*$/.test(opts.maxRounds)) {
      throw new UsageError(`Invalid --max-rounds "${opts.maxRounds}": use a whole number above zero`);
    }
    const maxRounds = opts.maxRounds === undefined ? loopMaxRounds(root) : Number(opts.maxRounds);
    const capabilities = [...new Set((opts.capabilities ?? []).map(requireCapability))];
    const corrects = [...new Set(opts.corrects ?? [])];
    for (const id of corrects) {
      if (!isChangeId(id)) throw new UsageError(`Invalid change ID "${id}" for --corrects`);
    }

    const ledger = readLedgerFile(join(root, 'openintend', 'ledger.jsonl'));
    const refusal = usedBy(root, ledger, opts.id);
    if (refusal) return { exitCode: 1, stdout: '', stderr: refusal };
    const unknown = corrects.find((id) => !findEntry(ledger, id));
    if (unknown !== undefined) return { exitCode: 1, stdout: '', stderr: `"${unknown}" is not an archived change` };

    const rel = `openintend/changes/${opts.id}`;
    const files: Array<[string, string]> = [
      [
        'change.yaml',
        changeYaml({
          id: opts.id,
          risk,
          implementer,
          created: (opts.now ?? new Date()).toISOString().slice(0, 10),
          corrects,
          maxRounds,
        }),
      ],
      ...capabilities.map((capability) => capabilityFile(root, capability)),
      ['design.md', designTemplate(opts.id)],
    ];

    const dir = join(root, ...rel.split('/'));
    mkdirSync(changesDir(root), { recursive: true });
    mkdirSync(dir); // not recursive: fails rather than write into a folder that exists
    for (const [path, content] of files) {
      const file = join(dir, ...path.split('/'));
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content, { flag: 'wx' });
    }
    return { exitCode: 0, stdout: files.map(([path]) => `${rel}/${path}`).join('\n'), stderr: '' };
  });
}
