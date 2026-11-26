import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { readIfExists } from '../change/load.js';
import { mergedIntent, storedRisk } from '../change/merged.js';
import { parseIntent } from '../intent/parse.js';
import type { Issue, Risk } from '../intent/types.js';
import { validateIntent } from '../intent/validate.js';
import {
  asRisk,
  type CommandResult,
  defaultRisk as projectDefaultRisk,
  readYaml,
  requireProjectRoot,
  usageGuard,
  UsageError,
} from '../project.js';

const INTENT_FILE = 'intent.md';
const DELTA_FILE = 'delta.md';
const MERGED = ' (in the merged intent)';

export interface ValidateOptions {
  cwd: string;
  path?: string;
  risk?: Risk;
  json?: boolean;
}

export interface FileReport {
  path: string;
  risk: Risk;
  issues: Issue[];
}

/** `intent.md` and `delta.md` files under `dir`; deltas are filtered later by where they are. */
function intentFilesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...intentFilesUnder(full));
    else if (entry.name === INTENT_FILE || entry.name === DELTA_FILE) found.push(full);
  }
  return found;
}

/** Why `file` is not a regular file that can be read. */
function whyNotAFile(file: string): string {
  try {
    return statSync(file).isDirectory() ? 'it is a folder, not a file' : 'it is not a regular file';
  } catch (cause) {
    return cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
  }
}

function projectIntentFiles(root: string): string[] {
  const files = intentFilesUnder(join(root, 'openintend', 'intents'));
  const changes = join(root, 'openintend', 'changes');
  if (existsSync(changes)) {
    for (const entry of readdirSync(changes, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name !== 'archive') {
        files.push(...intentFilesUnder(join(changes, entry.name, 'intents')));
      }
    }
  }
  return files;
}

/** The open change a project-relative path belongs to, if any. */
function changeOf(relativePath: string): string | null {
  const parts = relativePath.split('/');
  if (parts[0] === 'openintend' && parts[1] === 'changes' && parts.length > 3 && parts[2] !== 'archive') {
    return parts[2];
  }
  return null;
}

/** For `openintend/changes/<id>/intents/<capability>/delta.md`: the change and capability. */
function deltaOf(relativePath: string): { change: string; capability: string } | null {
  const match = /^openintend\/changes\/([^/]+)\/intents\/(.+)\/delta\.md$/.exec(relativePath);
  if (!match || match[1] === 'archive') return null;
  return { change: match[1], capability: match[2] };
}

function formatHuman(reports: FileReport[], errors: number, warnings: number): string {
  const lines: string[] = [];
  for (const report of reports) {
    for (const issue of report.issues) {
      const where = issue.line === undefined ? report.path : `${report.path}:${issue.line}`;
      lines.push(`${where} ${issue.level} ${issue.code} ${issue.message}`);
    }
  }
  lines.push(`${reports.length} file(s), ${errors} error(s), ${warnings} warning(s)`);
  return lines.join('\n');
}

/**
 * Validate the given intent and delta files (absolute paths) of the project at
 * `root`. A `delta.md` counts only inside a change's `intents/` folder; anywhere
 * else it is skipped. `risk` overrides every risk the project declares.
 */
export function validateFiles(
  root: string,
  files: string[],
  risk?: Risk,
): { reports: FileReport[]; errors: number; warnings: number } {
  const defaultRisk = projectDefaultRisk(root);

  const changeRisks = new Map<string, Risk>();
  const changeRisk = (change: string): Risk => {
    if (!changeRisks.has(change)) {
      const label = `openintend/changes/${change}/change.yaml`;
      const file = join(root, label);
      const declared = existsSync(file) ? readYaml(file, label).risk : undefined;
      changeRisks.set(change, declared === undefined ? defaultRisk : asRisk(declared, label));
    }
    return changeRisks.get(change)!;
  };
  const riskFor = (relativePath: string): Risk => {
    if (risk) return risk;
    const change = changeOf(relativePath);
    if (change) return changeRisk(change);
    // A canonical capability keeps the risk it was archived with.
    if (relativePath.startsWith('openintend/intents/')) {
      const label = relativePath.replace(/intent\.md$/, 'capability.yaml');
      const file = join(root, label);
      if (existsSync(file)) {
        const stored = readYaml(file, label).risk;
        if (stored !== undefined) return asRisk(stored, label);
      }
    }
    return defaultRisk;
  };

  const reports: FileReport[] = [];
  for (const file of files) {
    const path = relative(root, file).split(sep).join('/');
    if (basename(file) !== DELTA_FILE) {
      const fileRisk = riskFor(path);
      const text = readIfExists(file);
      // A discovered file that is not a readable regular file (a link to nothing,
      // a link to a folder) is a broken project file, not an empty intent.
      if (text === null) throw new UsageError(`Cannot read ${path}: ${whyNotAFile(file)}`);
      reports.push({ path, risk: fileRisk, issues: validateIntent(parseIntent(text), fileRisk) });
      continue;
    }
    const where = deltaOf(path);
    if (!where) continue;
    const merged = mergedIntent(root, join(root, 'openintend', 'changes', where.change), where.capability);
    const deltaRisk = risk ?? storedRisk({ root, risk: changeRisk(where.change) }, where.capability, merged.exists);
    const issues = [...merged.issues];
    if (merged.source === 'delta' && !issues.some((issue) => issue.level === 'error')) {
      for (const { line: _line, ...issue } of validateIntent(parseIntent(merged.text), deltaRisk)) {
        issues.push({ ...issue, message: issue.message + MERGED });
      }
    }
    reports.push({ path, risk: deltaRisk, issues });
  }
  reports.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  const count = (level: Issue['level']) =>
    reports.reduce((n, r) => n + r.issues.filter((i) => i.level === level).length, 0);
  return { reports, errors: count('error'), warnings: count('warning') };
}

/**
 * Validate intent files. Returns what to print and the exit code instead of
 * printing or exiting, so it can be called directly in tests.
 */
export function runValidate(opts: ValidateOptions): CommandResult {
  return usageGuard(() => {
    if (opts.risk !== undefined) asRisk(opts.risk, '--risk');

    const root = requireProjectRoot(opts.cwd);

    let files: string[];
    if (opts.path === undefined) {
      files = projectIntentFiles(root);
    } else {
      const target = resolve(opts.cwd, opts.path);
      if (!existsSync(target)) throw new UsageError(`File not found: ${opts.path}`);
      files = statSync(target).isDirectory() ? intentFilesUnder(target) : [target];
    }

    const { reports, errors, warnings } = validateFiles(root, files, opts.risk);
    return {
      exitCode: errors > 0 ? 1 : 0,
      stdout: opts.json
        ? JSON.stringify({ files: reports, errors, warnings }, null, 2)
        : formatHuman(reports, errors, warnings),
      stderr: '',
    };
  });
}
