import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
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

export interface ValidateOptions {
  cwd: string;
  path?: string;
  risk?: Risk;
  json?: boolean;
}

interface FileReport {
  path: string;
  risk: Risk;
  issues: Issue[];
}

function intentFilesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...intentFilesUnder(full));
    else if (entry.name === INTENT_FILE) found.push(full);
  }
  return found;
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
 * Validate intent files. Returns what to print and the exit code instead of
 * printing or exiting, so it can be called directly in tests.
 */
export function runValidate(opts: ValidateOptions): CommandResult {
  return usageGuard(() => {
    if (opts.risk !== undefined) asRisk(opts.risk, '--risk');

    const root = requireProjectRoot(opts.cwd);
    const defaultRisk = projectDefaultRisk(root);

    let files: string[];
    if (opts.path === undefined) {
      files = projectIntentFiles(root);
    } else {
      const target = resolve(opts.cwd, opts.path);
      if (!existsSync(target)) throw new UsageError(`File not found: ${opts.path}`);
      files = statSync(target).isDirectory() ? intentFilesUnder(target) : [target];
    }

    const changeRisks = new Map<string, Risk>();
    const riskFor = (relativePath: string): Risk => {
      if (opts.risk) return opts.risk;
      const change = changeOf(relativePath);
      if (!change) {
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
      }
      if (!changeRisks.has(change)) {
        const label = `openintend/changes/${change}/change.yaml`;
        const file = join(root, label);
        const declared = existsSync(file) ? readYaml(file, label).risk : undefined;
        changeRisks.set(change, declared === undefined ? defaultRisk : asRisk(declared, label));
      }
      return changeRisks.get(change)!;
    };

    const reports: FileReport[] = files
      .map((file) => {
        const path = relative(root, file).split(sep).join('/');
        const risk = riskFor(path);
        return { path, risk, issues: validateIntent(parseIntent(readFileSync(file, 'utf8')), risk) };
      })
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

    const count = (level: Issue['level']) =>
      reports.reduce((n, r) => n + r.issues.filter((i) => i.level === level).length, 0);
    const errors = count('error');
    const warnings = count('warning');

    return {
      exitCode: errors > 0 ? 1 : 0,
      stdout: opts.json
        ? JSON.stringify({ files: reports, errors, warnings }, null, 2)
        : formatHuman(reports, errors, warnings),
      stderr: '',
    };
  });
}
