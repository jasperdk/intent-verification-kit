import { type ProjectText, projectInstructions, projectTemplate } from '../guidance.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { ARTEFACTS, type Instructions, instructionsFor, isArtefact } from '../templates.js';
import { agentNext } from '../hints.js';
import { riskPolicy, setsRequest } from '../risk-policy.js';

/** The rule on a request (risk-policy-origin), added to the intent's rules only where a class requires one. */
export const REQUEST_RULE =
  'Where risk.<class>.request is required in ivk/config.yaml, the policy opens the intent gate only for a change that ' +
  'names its request: put the issue number under request: in change.yaml. It counts when it is an issue of the ' +
  'project\'s repository whose title starts with the change id and a colon, and an owner added the label ivk-request. ' +
  'Quote the request in the Intent, and mark each element you added beyond it as *My call*.';

function withRequestRule(instructions: Instructions, root: string): Instructions {
  if (instructions.artefact !== 'intent' || !setsRequest(riskPolicy(root))) return instructions;
  return { ...instructions, rules: [...instructions.rules, REQUEST_RULE] };
}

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
        agentNext(`run ivk instructions with one of ${ARTEFACTS.join(', ')}`),
      );
    }
    const builtIn = withRequestRule(instructionsFor(opts.artefact), root);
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
