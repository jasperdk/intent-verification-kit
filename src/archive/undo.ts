import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parse, stringify } from 'yaml';
import { canonicalDir, type Change, changesDir, readBytesIfExists, readIfExists } from '../change/load.js';
import { ledgerFile } from './publish.js';

/**
 * `archive <change> --undo`: take back an archive that is not on the default branch.
 * `archive` keeps what it replaced in `before.yaml` in the archive folder; undo puts it
 * back, moves the folder back to an open change and removes the ledger line.
 */

export const BEFORE = 'before.yaml';
const FILES = ['intent.md', 'spec.md', 'capability.yaml'] as const;

/** A file as `before.yaml` keeps it: its text, `{ base64 }` when it is not valid UTF-8, or null when absent. */
type Kept = string | { base64: string } | null;

export interface Before {
  capabilities: Array<{ capability: string; files: Record<(typeof FILES)[number], Kept> }>;
  /** `verify.yaml` as it was before `archive` set `published:`. */
  verify: string | null;
}

function keep(file: string): Kept {
  const bytes = readBytesIfExists(file);
  if (bytes === null) return null;
  const text = bytes.toString('utf8');
  return Buffer.from(text, 'utf8').equals(bytes) ? text : { base64: bytes.toString('base64') };
}

const bytesOf = (kept: Exclude<Kept, null>): Buffer =>
  typeof kept === 'string' ? Buffer.from(kept, 'utf8') : Buffer.from(kept.base64, 'base64');

/** What `archive` is about to replace. Read before it writes anything. */
export function readBefore(change: Change, capabilities: string[]): Before {
  return {
    capabilities: capabilities.map((capability) => ({
      capability,
      files: Object.fromEntries(
        FILES.map((name) => [name, keep(join(canonicalDir(change.root, capability), name))]),
      ) as Before['capabilities'][number]['files'],
    })),
    verify: readIfExists(join(change.dir, 'verify.yaml')),
  };
}

/** Write the record into the change's archive folder. */
export function writeBefore(archiveFolder: string, before: Before): void {
  writeFileSync(
    join(archiveFolder, BEFORE),
    `# What "openintend archive" replaced, for "openintend archive <change> --undo". Written by the CLI.\n${stringify({
      capabilities: before.capabilities,
      'verify.yaml': before.verify,
    })}`,
  );
}

/** The record `archive` left at `file`, or null when there is none that can be read. */
export function readBeforeFile(file: string): Before | null {
  try {
    const data = parse(readFileSync(file, 'utf8')) as { capabilities?: unknown; 'verify.yaml'?: unknown };
    if (!Array.isArray(data?.capabilities)) return null;
    const verify = data['verify.yaml'];
    return { capabilities: data.capabilities as Before['capabilities'], verify: typeof verify === 'string' ? verify : null };
  } catch {
    return null;
  }
}

function git(root: string, args: string[]): string | null {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
}

function gitBytes(root: string, args: string[]): Buffer | null {
  try {
    return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
}

/** The default branch of the remote, as the local `origin/HEAD` names it, or null. */
function defaultBranch(root: string): string | null {
  const name = git(root, ['rev-parse', '--abbrev-ref', 'origin/HEAD'])?.trim();
  if (!name || name === 'origin/HEAD') return null;
  return git(root, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]) === null ? null : name;
}

const ledgerLines = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

function lineOf(line: string): { type: string; id: string } {
  try {
    const entry = JSON.parse(line);
    return { type: String(entry?.type ?? ''), id: String(entry?.id ?? entry?.change ?? '') };
  } catch {
    return { type: '', id: '' };
  }
}

export interface UndoResult {
  refusals: string[];
  capabilities: string[];
}

/**
 * Take back the archive of `id`. Every refusal is found first; on any, nothing is written.
 * Refused when the archive's ledger line is not the last one, when the default branch
 * cannot be read, when the archive is on it, or when a file undo would write over is the
 * default branch's version.
 */
export function undoArchive(root: string, id: string): UndoResult {
  const refuse = (...refusals: string[]): UndoResult => ({ refusals, capabilities: [] });
  const ledger = ledgerFile(root);
  const text = readIfExists(ledger) ?? '';
  const lines = ledgerLines(text);
  const parsed = lines.map(lineOf);
  let own = -1;
  parsed.forEach((l, i) => {
    if (l.type === 'archive' && l.id === id) own = i;
  });
  if (own === -1) return refuse(`${id} is not archived: there is no archive line for it in the ledger`);
  if (own !== lines.length - 1) {
    return refuse(`a later line follows the archive line of ${id} in the ledger: take back the later archive first`);
  }

  const archiveDir = join(changesDir(root), 'archive');
  const folder = (existsSync(archiveDir) ? readdirSync(archiveDir) : [])
    .filter((name) => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id)
    .sort()
    .pop();
  const before = folder === undefined ? null : readBeforeFile(join(archiveDir, folder, BEFORE));
  if (folder === undefined || before === null) {
    return refuse(`the archive folder of ${id} has no readable ${BEFORE}: it was archived before undo existed`);
  }
  if (existsSync(join(changesDir(root), id))) return refuse(`openintend/changes/${id} exists`);

  const branch = defaultBranch(root);
  if (branch === null) {
    return refuse('the default branch cannot be read (no origin/HEAD); run "git remote set-head origin --auto" and fetch');
  }
  const onBranch = (path: string) => gitBytes(root, ['show', `${branch}:./${path}`]);
  const merged = ledgerLines(onBranch('openintend/ledger.jsonl')?.toString('utf8') ?? '')
    .map(lineOf)
    .some((l) => l.type === 'archive' && l.id === id);
  if (merged) return refuse(`${id} is archived on ${branch}: a merged archive is never taken back`);
  if (gitBytes(root, ['cat-file', '-e', `${branch}:./openintend/changes/archive/${folder}`]) !== null) {
    return refuse(`openintend/changes/archive/${folder} is on ${branch}: a merged archive is never taken back`);
  }
  for (const { capability, files } of before.capabilities) {
    for (const name of FILES) {
      const path = `openintend/intents/${capability}/${name}`;
      const now = readBytesIfExists(join(root, path));
      const was = files[name] ?? null;
      if (now === null || (was !== null && bytesOf(was).equals(now))) continue;
      const there = onBranch(path);
      if (there !== null && there.equals(now)) {
        return refuse(`${path} is as it is on ${branch}: records on the default branch are never taken back`);
      }
    }
  }

  // Write: the canonical files, the change folder, the ledger line last.
  for (const { capability, files } of before.capabilities) {
    const dir = canonicalDir(root, capability);
    for (const name of FILES) {
      const was = files[name] ?? null;
      if (was === null) rmSync(join(dir, name), { force: true });
      else writeFileSync(join(dir, name), bytesOf(was));
    }
    // Remove capability folders the archive created and that are empty now.
    const top = join(root, 'openintend', 'intents');
    for (let d = dir; d.startsWith(`${top}/`) && existsSync(d) && readdirSync(d).length === 0; d = dirname(d)) rmdirSync(d);
  }
  const target = join(changesDir(root), id);
  renameSync(join(archiveDir, folder), target);
  rmSync(join(target, BEFORE));
  if (before.verify === null) rmSync(join(target, 'verify.yaml'), { force: true });
  else writeFileSync(join(target, 'verify.yaml'), before.verify);
  const keptLines = text.slice(0, text.lastIndexOf(lines[own]));
  writeFileSync(ledger, keptLines);
  return { refusals: [], capabilities: before.capabilities.map((c) => c.capability) };
}
