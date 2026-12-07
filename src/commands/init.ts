import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GITATTRIBUTES_LINE, HOOKS_INSTALL, instructionsBlock, placeBlock } from '../agent-instructions.js';
import type { Risk } from '../intent/types.js';
import { type CommandResult, CONFIG_PATH, findProjectRoot, RISKS, usageGuard, UsageError } from '../project.js';

export interface InitOptions {
  cwd: string;
  /** `--risk`: the default risk of a `config.yaml` that `init` creates. */
  risk?: string;
  /** `--dry-run`: list what would be created or changed, and write nothing. */
  dryRun?: boolean;
  json?: boolean;
}

/** One file or folder `init` creates or changes. A folder's path ends in `/`. */
export interface InitAction {
  path: string;
  action: 'create' | 'update';
  /** For `AGENTS.md`: what happens to the instructions block. */
  what?: string;
}

const AGENTS = 'AGENTS.md';

/** What is at a path: nothing, a file or a folder. */
function kind(path: string): 'none' | 'file' | 'folder' {
  if (!existsSync(path)) return 'none';
  return statSync(path).isDirectory() ? 'folder' : 'file';
}

/** `true` when the path has to be created; a file where a folder must be, or the reverse, is a broken project file. */
function missing(root: string, rel: string, needs: 'file' | 'folder'): boolean {
  const found = kind(join(root, ...rel.split('/')));
  if (found === 'none') return true;
  if (found !== needs) throw new UsageError(`${rel} is a ${found}, and init needs a ${needs} there; it is left as it is`);
  return false;
}

/** A file's text, or `null` when there is no such file. A file that cannot be read is reported, not skipped. */
function readOptional(root: string, rel: string): string | null {
  const file = join(root, rel);
  if (!existsSync(file)) return null;
  try {
    return readFileSync(file, 'utf8');
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
    throw new UsageError(`Cannot read ${rel}: ${reason}`);
  }
}

/** Whether `.gitattributes` text keeps `openintend/**` at `lf` line endings. */
function keepsLf(text: string): boolean {
  return text.split(/\r?\n/).some((line) => {
    const words = line.trim().split(/\s+/);
    return words[0] === 'openintend/**' && words.includes('eol=lf');
  });
}

interface InitPlan {
  root: string;
  actions: InitAction[];
  /** What to write for each action that writes a file, by path. */
  contents: Record<string, string>;
  notes: string[];
  block: string;
}

/** Every check that can stop `init`, and what it would write. Reads only. */
function planInit(opts: InitOptions): InitPlan | CommandResult {
  if (opts.risk !== undefined && !(RISKS as readonly string[]).includes(opts.risk)) {
    throw new UsageError(`Invalid risk "${opts.risk}": use ${RISKS.join(', ')}`);
  }
  const root = resolve(opts.cwd);
  const isProject = existsSync(join(root, CONFIG_PATH));
  if (!isProject) {
    // The project is created here, in the current folder; a project above it is not extended.
    const above = findProjectRoot(root);
    if (above !== null) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: `This folder is already inside the OpenIntend project at ${above}: run "openintend init" there, or work in that project`,
      };
    }
  }

  const actions: InitAction[] = [];
  const contents: Record<string, string> = {};
  const notes: string[] = [];

  const hasFolder = !missing(root, 'openintend', 'folder');
  const needs = (rel: string, type: 'file' | 'folder') => !hasFolder || missing(root, rel, type);
  if (needs('openintend/config.yaml', 'file')) {
    actions.push({ path: 'openintend/config.yaml', action: 'create' });
    contents['openintend/config.yaml'] = `version: 1\ndefault_risk: ${(opts.risk ?? 'standard') as Risk}\n`;
  } else if (opts.risk !== undefined) {
    notes.push(`openintend/config.yaml exists and is kept: --risk ${opts.risk} was not applied`);
  }
  if (needs('openintend/ledger.jsonl', 'file')) {
    actions.push({ path: 'openintend/ledger.jsonl', action: 'create' });
    contents['openintend/ledger.jsonl'] = '';
  }
  for (const folder of ['openintend/intents', 'openintend/changes']) {
    if (needs(folder, 'folder')) actions.push({ path: `${folder}/`, action: 'create' });
  }

  const block = instructionsBlock();
  const agents = readOptional(root, AGENTS);
  if (agents === null) {
    actions.push({ path: AGENTS, action: 'create', what: 'the instructions block' });
    contents[AGENTS] = `${block}\n`;
  } else {
    const placed = placeBlock(agents, block);
    if ('damage' in placed) {
      throw new UsageError(
        `${AGENTS}: the instructions block is damaged (${placed.damage}); the file is left as it is. ` +
          'Put both marker lines back around the block, or remove the one that is left, and run "openintend init" again',
      );
    }
    if (placed.change !== 'none') {
      actions.push({ path: AGENTS, action: 'update', what: `${placed.change} the instructions block` });
      contents[AGENTS] = placed.text;
    }
  }

  const claude = readOptional(root, 'CLAUDE.md');
  if (claude !== null && !claude.includes(AGENTS)) {
    notes.push(
      'CLAUDE.md does not mention AGENTS.md, so an agent that reads only CLAUDE.md does not see these instructions.\n' +
        'init does not edit CLAUDE.md; add this line to it:\n' +
        '  @AGENTS.md',
    );
  }
  const attributes = readOptional(root, '.gitattributes');
  if (attributes === null || !keepsLf(attributes)) {
    notes.push(
      '.gitattributes has no line that keeps openintend/** at lf line endings. An approval is a hash of file content,\n' +
        'byte for byte: where git rewrites line endings on checkout, every approval reads as stale.\n' +
        'init does not edit .gitattributes; add this line to it:\n' +
        `  ${GITATTRIBUTES_LINE}`,
    );
  }
  return { root, actions, contents, notes, block };
}

/** Create what the plan lists. A file to create is written only where none exists. */
function writePlan(plan: InitPlan): void {
  for (const { path, action } of plan.actions) {
    const target = join(plan.root, ...path.split('/').filter((part) => part !== ''));
    if (path.endsWith('/')) {
      mkdirSync(target, { recursive: true });
      continue;
    }
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, plan.contents[path], action === 'create' ? { flag: 'wx' } : {});
  }
}

const NEXT = [
  'Open a first change: openintend new <id>',
  `Install the hooks that check the rules: ${HOOKS_INSTALL} (when "openintend --help" lists "hooks"; a version without it has no hooks to install yet)`,
];

/** "the instructions block" after Created, "added …"/"replaced …" after Updated, "add …"/"replace …" after Would update. */
function actionLine(action: InitAction, dryRun: boolean): string {
  const verb = dryRun ? `Would ${action.action}` : action.action === 'create' ? 'Created' : 'Updated';
  const what =
    action.what === undefined
      ? ''
      : dryRun || action.action === 'create'
        ? action.what
        : action.what.replace(/^add /, 'added ').replace(/^replace /, 'replaced ');
  return `${verb} ${action.path}${what === '' ? '' : ` (${what})`}`;
}

/**
 * Turn the current folder into an OpenIntend project: the project files and the
 * instructions block in AGENTS.md. Run again, it creates what is missing and replaces
 * its own block when the text differs. It never overwrites or deletes a file, and when
 * anything stops it, it writes nothing. The one command that runs where no project exists.
 */
export function runInit(opts: InitOptions): CommandResult {
  return usageGuard(() => {
    const plan = planInit(opts);
    if ('exitCode' in plan) return plan;
    const dryRun = opts.dryRun === true;
    if (!dryRun) writePlan(plan);
    const next = !dryRun && plan.actions.length > 0 ? NEXT : [];

    if (opts.json) {
      const data = { root: plan.root, dry_run: dryRun, actions: plan.actions, notes: plan.notes, next, block: plan.block };
      return { exitCode: 0, stdout: JSON.stringify(data, null, 2), stderr: '' };
    }
    const parts: string[] = [
      plan.actions.length === 0
        ? 'Nothing to do: the project files and the instructions block in AGENTS.md are current'
        : plan.actions.map((action) => actionLine(action, dryRun)).join('\n'),
    ];
    if (dryRun && plan.actions.some((action) => action.path === AGENTS)) {
      parts.push(`The instructions block for ${AGENTS}:\n\n${plan.block}`);
    }
    parts.push(...plan.notes);
    if (next.length > 0) parts.push(['Next:', ...next.map((line) => `- ${line}`)].join('\n'));
    return { exitCode: 0, stdout: parts.join('\n\n'), stderr: '' };
  });
}
