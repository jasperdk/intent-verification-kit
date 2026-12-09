import { type ProjectText, projectInstructions, projectTemplate } from '../guidance.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { ARTEFACTS, type Instructions, instructionsFor, isArtefact } from '../templates.js';
import { agentNext } from '../hints.js';

export interface InstructionsOptions {
  cwd: string;
  artefact: string;
  json?: boolean;
}

/** The built-in instructions with the project's parts and where each came from. */
interface ShownInstructions extends Instructions {
  /** `built-in`, the path of the project template, or `null` for an artefact without a template. */
  templateSource: string | null;
  /** The project instructions, or `null` when the project has none for the artefact. */
  project: ProjectText | null;
}

function toHuman(i: ShownInstructions): string {
  // An artefact without a template is not a file to fill in: its list is what to do.
  const isFile = i.template !== '';
  const list = isFile ? 'A good one contains:' : i.artefact === 'elicit' ? 'The questions, in order:' : 'Each round:';
  const heading = i.templateSource === 'built-in' ? 'Template:' : `Template (${i.templateSource}):`;
  return [
    i.purpose,
    '',
    list,
    ...i.contains.map((line) => `- ${line}`),
    '',
    'Rules:',
    ...i.rules.map((line) => `- ${line}`),
    ...(i.project ? ['', `Project instructions (${i.project.path}):`, '', i.project.text.trimEnd()] : []),
    ...(isFile ? ['', heading, '', i.template] : []),
  ].join('\n');
}

/**
 * What an artefact is for, what a good one contains, its rules and its template, with
 * the project's own template and instructions where it has them. Reads; writes nothing.
 */
export function runInstructions(opts: InstructionsOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    if (!isArtefact(opts.artefact)) {
      throw new UsageError(
        `Unknown artefact "${opts.artefact}": use ${ARTEFACTS.join(', ')}`,
        agentNext(`run openintend instructions with one of ${ARTEFACTS.join(', ')}`),
      );
    }
    const builtIn = instructionsFor(opts.artefact);
    const template = builtIn.template === '' ? null : projectTemplate(root, opts.artefact);
    const shown: ShownInstructions = {
      ...builtIn,
      template: template?.text ?? builtIn.template,
      templateSource: builtIn.template === '' ? null : (template?.path ?? 'built-in'),
      project: projectInstructions(root, opts.artefact),
    };
    return {
      exitCode: 0,
      stdout: opts.json ? JSON.stringify(shown, null, 2) : toHuman(shown),
      stderr: '',
    };
  });
}
