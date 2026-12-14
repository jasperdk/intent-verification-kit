import { lstatSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EARLIER_SKILL, EARLIER_SKILL_MARKS } from './earlier-names.js';
import { agentNext } from './hints.js';
import { adapters, type Skill } from './hooks/harness.js';
import { UsageError } from './project.js';

/**
 * The one skill Intent Verification Kit offers, and its file in a project. Where a harness reads a
 * skill and in what format is its adapter's (`skillFile` in `hooks/harness.ts`). The
 * skill points to `ivk instructions spec` and repeats none of it, so it cannot
 * disagree with the tool. Nothing else reads the file: it is guidance, not a check.
 */
export const SPEC_SKILL: Skill = {
  name: 'ivk-spec',
  description:
    'Read this before writing or changing the spec of an Intent Verification Kit change (a file under ivk/changes/, in its specs/ folder), ' +
    'once the intent of the change is approved.',
  body: `The spec is where you decide what "done" means for this change. Before you write or
change it:

1. Run \`ivk gate <change> intent\`. Exit \`0\` means the intent is approved. On any
   other exit, stop and say what the command printed.
2. Run \`ivk instructions spec\` and follow what it prints. It explains the file
   for the installed version of Intent Verification Kit and for this project.
3. Write the spec, then run \`ivk validate\` and correct what it reports.
`,
};

/**
 * What makes a file Intent Verification Kit's. The wording stays the same in every version: a later
 * one recognises the file by it.
 */
const MARK = 'Written by "ivk skills install"';
/** Whether a file is Intent Verification Kit's: its mark, or one an earlier version wrote. */
const ours = (text: string) => text.includes(MARK) || EARLIER_SKILL_MARKS.some((mark) => text.includes(mark));
const MARK_LINE = `${MARK}, which replaces this file; an edit here is lost.`;

export type SkillState = 'current' | 'out of date' | 'missing' | "not Intent Verification Kit's";

export interface SkillReport {
  /** `<harness> <skill>`, as both commands name it. */
  id: string;
  /** Project-relative. */
  file: string;
  state: SkillState;
  /** What this version writes there. */
  text: string;
  /** The file under the skill's earlier name, when it is there and Intent Verification Kit's: install removes it. */
  earlier: string | null;
}

const reasonOf = (cause: unknown): string => (cause instanceof Error ? cause.message.split('\n')[0] : String(cause));

/** The text of a file, or null when nothing is there; anything else that is not a readable file is a UsageError. */
function readSkill(root: string, path: string): string | null {
  const file = join(root, path);
  const broken = (reason: string) =>
    new UsageError(`Cannot read ${path}: ${reason}`, agentNext(`find out what is at ${path}; the skill needs a readable file there, or nothing`));
  try {
    lstatSync(file);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw broken(reasonOf(cause));
  }
  try {
    // Asked before reading: a pipe would wait for a writer.
    if (statSync(file).isFile()) return readFileSync(file, 'utf8');
  } catch (cause) {
    throw broken(reasonOf(cause));
  }
  throw broken('it is not a regular file');
}

/** The skill file of every harness with a place for skills. Reads only. */
export function skillStates(root: string): SkillReport[] {
  return adapters().flatMap((harness) => {
    const wanted = harness.skillFile?.(SPEC_SKILL, MARK_LINE);
    if (wanted === undefined) return [];
    const found = readSkill(root, wanted.path);
    const before = harness.skillFile?.({ ...SPEC_SKILL, name: EARLIER_SKILL }, MARK_LINE)?.path;
    const earlierText = before === undefined ? null : readSkill(root, before);
    const earlier = before !== undefined && earlierText !== null && ours(earlierText) ? before : null;
    let state: SkillState;
    // A skill under its earlier name is there, and out of date.
    if (found === null) state = earlier === null ? 'missing' : 'out of date';
    // A checkout may have rewritten the line endings: that is no difference.
    else if (found.replace(/\r\n/g, '\n') === wanted.text) state = earlier === null ? 'current' : 'out of date';
    else state = ours(found) ? 'out of date' : "not Intent Verification Kit's";
    return [{ id: `${harness.name} ${SPEC_SKILL.name}`, file: wanted.path, state, text: wanted.text, earlier }];
  });
}

/**
 * Write the skill file where it is missing or out of date; every file is looked at
 * before the first is written. Returns what was found; a file that is not Intent Verification Kit's
 * is left as it is.
 */
export function installSkills(root: string, opts: { dryRun?: boolean } = {}): SkillReport[] {
  const reports = skillStates(root);
  if (opts.dryRun) return reports;
  for (const { file, state, text, earlier } of reports) {
    if (state !== 'missing' && state !== 'out of date') continue;
    try {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
      if (earlier !== null) {
        rmSync(join(root, earlier));
        // Its folder goes too when nothing else is in it.
        if (readdirSync(dirname(join(root, earlier))).length === 0) rmdirSync(dirname(join(root, earlier)));
      }
    } catch (cause) {
      throw new UsageError(`Cannot write ${file}: ${reasonOf(cause)}`, agentNext(`make ${file} a place that can be written, then run ivk skills install again`));
    }
  }
  return reports;
}
