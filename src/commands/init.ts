import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BLOCK_END, instructionsBlock } from '../process-rules.js';
import { type CommandResult, CONFIG_PATH, findProjectRoot, RISKS, usageGuard, UsageError } from '../project.js';

export interface InitOptions {
  cwd: string;
  risk?: string;
  dryRun?: boolean;
  json?: boolean;
  /** The command that installs the hooks, when the CLI has one. */
  hooksCommand?: string;
}

export interface PlannedFile {
  path: string;
  action: 'create' | 'update';
}

interface Step extends PlannedFile {
  /** Text to write; undefined for a folder. */
  content?: string;
  /** What the human output says about it. */
  says: string;
}

const AGENTS = 'AGENTS.md';
const BEGIN_LINE = /^<!-- openintend:begin\b.*$/gm;
const END_LINE = new RegExp(`^${BLOCK_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ \\t\\r]*$`, 'gm');
const LF_LINE = 'openintend/** text eol=lf';

function readText(root: string, path: string): string {
  try {
    return readFileSync(join(root, path), 'utf8');
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
    throw new UsageError(`Cannot read ${path}: ${reason}`);
  }
}

/** The new text of AGENTS.md and how it changes, or null when its block is current. */
function agentsStep(root: string): Step | null {
  const block = instructionsBlock();
  if (!existsSync(join(root, AGENTS))) {
    return { path: AGENTS, action: 'create', content: `${block}\n`, says: 'OpenIntend instructions block' };
  }
  const text = readText(root, AGENTS);
  const begins = [...text.matchAll(BEGIN_LINE)];
  const ends = [...text.matchAll(END_LINE)];
  if (begins.length === 0 && ends.length === 0) {
    const sep = text === '' ? '' : text.endsWith('\n') ? '\n' : '\n\n';
    return { path: AGENTS, action: 'update', content: `${text}${sep}${block}\n`, says: 'added the OpenIntend instructions block' };
  }
  const begin = begins[0];
  const end = ends[0];
  if (begins.length !== 1 || ends.length !== 1 || begin.index >= end.index) {
    const problem =
      begins.length === 0 ? 'an end marker without a begin marker'
      : ends.length === 0 ? 'a begin marker without an end marker'
      : begins.length > 1 || ends.length > 1 ? 'a marker more than once'
      : 'the end marker before the begin marker';
    throw new UsageError(
      `AGENTS.md has damaged OpenIntend markers (${problem}); it was left as it is. Fix or remove the ` +
        'marker lines by hand, then run "openintend init" again.',
    );
  }
  const endAt = end.index + end[0].replace(/[ \t\r]+$/, '').length;
  if (text.slice(begin.index, endAt) === block) return null;
  return {
    path: AGENTS,
    action: 'update',
    content: `${text.slice(0, begin.index)}${block}${text.slice(endAt)}`,
    says: 'replaced the OpenIntend instructions block',
  };
}

/** Whether a line of .gitattributes keeps openintend/** at lf line endings. */
function keepsLf(line: string): boolean {
  const words = line.trim().split(/\s+/);
  return ['openintend/**', 'openintend/**/*', '*', '**'].includes(words[0]) && words.slice(1).includes('eol=lf');
}

interface Plan {
  root: string;
  steps: Step[];
  notes: string[];
}

function planInit(opts: InitOptions): Plan {
  if (opts.risk !== undefined && !(RISKS as readonly string[]).includes(opts.risk)) {
    throw new UsageError(`Invalid risk "${opts.risk}": use low, standard or high`);
  }
  const root = resolve(opts.cwd);
  const steps: Step[] = [];
  const notes: string[] = [];
  const exists = (path: string) => existsSync(join(root, path));

  if (exists(CONFIG_PATH)) {
    if (!statSync(join(root, CONFIG_PATH)).isFile()) throw new UsageError(`${CONFIG_PATH} is not a file`);
    if (opts.risk !== undefined) notes.push(`${CONFIG_PATH} exists and was kept: --risk was not applied.`);
  } else {
    const risk = opts.risk ?? 'standard';
    steps.push({ path: CONFIG_PATH, action: 'create', content: `version: 1\ndefault_risk: ${risk}\n`, says: `default risk: ${risk}` });
  }
  if (!exists('openintend/ledger.jsonl')) steps.push({ path: 'openintend/ledger.jsonl', action: 'create', content: '', says: '' });
  for (const dir of ['openintend/intents', 'openintend/changes']) {
    if (!exists(dir)) steps.push({ path: `${dir}/`, action: 'create', says: '' });
  }
  const agents = agentsStep(root);
  if (agents) steps.push(agents);

  if (exists('CLAUDE.md') && !readText(root, 'CLAUDE.md').includes('AGENTS.md')) {
    notes.push(
      'CLAUDE.md does not mention AGENTS.md, and Claude Code reads CLAUDE.md. To point it to the ' +
        'OpenIntend instructions, add this line to CLAUDE.md:\n    @AGENTS.md',
    );
  }
  const attributes = exists('.gitattributes') ? readText(root, '.gitattributes') : '';
  if (!attributes.split('\n').some(keepsLf)) {
    notes.push(
      `.gitattributes has no line that keeps openintend/** at lf line endings. Approvals are hashes ` +
        'of file bytes, so a checkout that converts line endings (core.autocrlf on Windows) reads every ' +
        `approval as stale. Add this line to .gitattributes:\n    ${LF_LINE}`,
    );
  }
  return { root, steps, notes };
}

function carryOut(plan: Plan): void {
  for (const step of plan.steps) {
    const file = join(plan.root, step.path);
    if (step.content === undefined) {
      mkdirSync(file, { recursive: true });
      continue;
    }
    mkdirSync(join(file, '..'), { recursive: true });
    // A file it creates must not exist yet; AGENTS.md is the one file it updates.
    writeFileSync(file, step.content, { flag: step.action === 'create' ? 'wx' : 'w' });
  }
}

function nextSteps(opts: InitOptions): string[] {
  return [
    'Open a first change: openintend new <id>',
    opts.hooksCommand
      ? `Install the hooks that check the rules: ${opts.hooksCommand}`
      : 'Hooks that check the rules are not in this version of OpenIntend; until they are, the rules ' +
        'in AGENTS.md bind only an agent that cooperates.',
  ];
}

function fileLine(step: Step, dryRun: boolean): string {
  if (step.action === 'create') {
    const detail = step.says ? ` (${step.says})` : '';
    return `${dryRun ? 'Would create' : 'Created'} ${step.path}${detail}`;
  }
  return dryRun
    ? `Would update ${step.path}: ${step.says.replace(/^added/, 'add').replace(/^replaced/, 'replace')}`
    : `Updated ${step.path}: ${step.says}`;
}

/** Turn the current folder into an OpenIntend project, or bring one up to date. */
export function runInit(opts: InitOptions): CommandResult {
  return usageGuard(() => {
    const found = findProjectRoot(opts.cwd);
    const here = resolve(opts.cwd);
    if (found !== null && found !== here) {
      return {
        exitCode: 1,
        stdout: '',
        stderr:
          `${here} is inside the OpenIntend project at ${found}: nothing was written. Run "openintend init" ` +
          'in that folder to bring it up to date.',
      };
    }
    const plan = planInit(opts);
    const dryRun = opts.dryRun === true;
    if (!dryRun) carryOut(plan);
    const next = dryRun || plan.steps.length === 0 ? [] : nextSteps(opts);
    if (opts.json) {
      const files: PlannedFile[] = plan.steps.map(({ path, action }) => ({ path, action }));
      return { exitCode: 0, stdout: JSON.stringify({ root: plan.root, dryRun, files, notes: plan.notes, next }, null, 2), stderr: '' };
    }
    const lines =
      plan.steps.length === 0
        ? [`Nothing to do: ${plan.root} is an OpenIntend project and its AGENTS.md block is current.`]
        : plan.steps.map((step) => fileLine(step, dryRun));
    if (dryRun && plan.steps.length > 0) lines.push('Nothing was written (dry run).');
    for (const note of plan.notes) lines.push('', note);
    if (next.length > 0) lines.push('', 'Next:', ...next.map((line) => `- ${line}`));
    return { exitCode: 0, stdout: lines.join('\n'), stderr: '' };
  });
}
