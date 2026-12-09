import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { ARTEFACTS, type Instructions, instructionsFor, isArtefact } from '../templates.js';
import { agentNext } from '../hints.js';

export interface InstructionsOptions {
  cwd: string;
  artefact: string;
  json?: boolean;
}

function toHuman(i: Instructions): string {
  // An artefact without a template is not a file to fill in: its list is what to do.
  const isFile = i.template !== '';
  const list = isFile ? 'A good one contains:' : i.artefact === 'elicit' ? 'The questions, in order:' : 'Each round:';
  return [
    i.purpose,
    '',
    list,
    ...i.contains.map((line) => `- ${line}`),
    '',
    'Rules:',
    ...i.rules.map((line) => `- ${line}`),
    ...(isFile ? ['', 'Template:', '', i.template] : []),
  ].join('\n');
}

/** What an artefact is for, what a good one contains, its rules and its template. Reads nothing but the project marker. */
export function runInstructions(opts: InstructionsOptions): CommandResult {
  return usageGuard(() => {
    requireProjectRoot(opts.cwd);
    if (!isArtefact(opts.artefact)) {
      throw new UsageError(
        `Unknown artefact "${opts.artefact}": use ${ARTEFACTS.join(', ')}`,
        agentNext(`run openintend instructions with one of ${ARTEFACTS.join(', ')}`),
      );
    }
    const instructions = instructionsFor(opts.artefact);
    return {
      exitCode: 0,
      stdout: opts.json ? JSON.stringify(instructions, null, 2) : toHuman(instructions),
      stderr: '',
    };
  });
}
