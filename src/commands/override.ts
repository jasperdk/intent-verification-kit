import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, resolve } from 'node:path';
import { parse } from 'yaml';
import { type Change, loadChange } from '../change/load.js';
import { OwnerStep, type PublishOptions } from '../owner-step.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { runGate } from './gate.js';
import { agentNext, failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';

export interface OverrideOptions {
  cwd: string;
  change: string;
  /** The file, relative to the change folder. */
  file: string;
  /** The proposed text, as a file. */
  from: string;
  terminal: Terminal;
  publish?: PublishOptions;
}

const OLD_FLOW_STEPS = ['intent', 'design', 'tasks', 'fidelity', 'archive'];

/** The steps whose gates an edit of this approved file closes, or null when it is not an approved file. */
function stepsOf(change: Change, file: string): string[] | null {
  if (change.flow === 2) return file === 'change.yaml' || file.startsWith('intents/') ? ['intent'] : null;
  if (file === 'change.yaml' || file.startsWith('intents/')) return OLD_FLOW_STEPS;
  if (file === 'design.md') return OLD_FLOW_STEPS.slice(1);
  if (file === 'tasks.md') return OLD_FLOW_STEPS.slice(2);
  return null;
}

/** A unified-style line diff: `-` removed, `+` added, two spaces kept. */
export function lineDiff(before: string, after: string): string[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  }
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      out.push(`  ${a[i]}`);
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) {
      out.push(`+${b[j++]}`);
    } else {
      out.push(`-${a[i++]}`);
    }
  }
  // Show changed lines with two lines of context.
  const keep = out.map((line, k) => out.slice(Math.max(0, k - 2), k + 3).some((l) => !l.startsWith('  ')));
  return out.flatMap((line, k) => (keep[k] ? [line] : k > 0 && keep[k - 1] ? ['  ...'] : []));
}

const recordsOf = (text: string) => {
  try {
    const data = parse(text) as Record<string, unknown> | null;
    return JSON.stringify([data?.approvals ?? [], data?.reviews ?? []]);
  } catch {
    return null;
  }
};

/**
 * `openintend override <change> <file> --from <path>`: the owner's way through a
 * refused edit. At an interactive terminal only, it shows the diff and the gates the
 * edit closes, asks, writes the one file, and publishes it as an `owner-step` pull
 * request. It stores no permission: the command makes the edit and ends. It writes only
 * an approved file of an open change, never changes approvals or reviews, and approves
 * nothing: the gates the edit closes stay closed until the owner approves again.
 */
export async function runOverride(opts: OverrideOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  const again = `openintend override ${opts.change} ${opts.file} --from ${opts.from}`;
  try {
    if (!terminal.isTTY) throw new UsageError(`override ${NEEDS_TERMINAL}`, terminalHint(again));
    const root = requireProjectRoot(opts.cwd);
    const change = loadChange(root, opts.change);
    const file = normalize(opts.file).split('\\').join('/');
    if (isAbsolute(opts.file) || file.startsWith('..')) {
      throw new UsageError(
        `"${opts.file}" is not a file of the change: give a path inside openintend/changes/${change.id}/`,
        ownerNext(`openintend override ${change.id} <file> --from ${opts.from}, with <file> relative to openintend/changes/${change.id}/`),
      );
    }
    if (file === 'loop.yaml') {
      return refuse(
        `loop.yaml is the record of the loop: only "openintend loop" and "openintend block" write it`,
        ownerNext(`lift or record a stop with openintend block ${change.id}, or approve again with openintend approve ${change.id}`),
      );
    }
    const steps = stepsOf(change, file);
    if (steps === null) {
      return refuse(
        `${file} is not an approved file of "${change.id}": no hook refuses an edit of it, so edit it directly`,
        agentNext(`write ${file} of the change directly: it is not approved`),
      );
    }
    const fromPath = resolve(opts.cwd, opts.from);
    if (!existsSync(fromPath)) {
      throw new UsageError(`File not found: ${opts.from}`, ownerNext(`openintend override ${change.id} ${file} --from <path>, naming the proposed file`));
    }
    const proposed = readFileSync(fromPath, 'utf8');
    const target = join(change.dir, file);
    const current = existsSync(target) ? readFileSync(target, 'utf8') : '';
    if (proposed === current) return refuse(`${file} already holds that text: nothing to write`, ownerNext('nothing: the file already holds the proposal'));
    if (file === 'change.yaml' && recordsOf(proposed) !== recordsOf(current)) {
      return refuse(
        'An override never records or changes an approval, an acceptance or a review: approvals and reviews must stay as they are',
        ownerNext(`${again}, with a proposal that keeps approvals: and reviews: as they are`),
      );
    }

    const step = new OwnerStep(root, opts.publish);
    const path = `openintend/changes/${change.id}/${file}`;
    const wait = step.waitFor([path], `openintend override ${change.id} ${file} --from ${opts.from}`);
    if (wait) return refuse(`${change.id}: ${wait}`, waitHint(again));

    const open = steps.filter((s) => runGate({ cwd: root, change: change.id, step: s }).exitCode === 0);
    terminal.write(
      [
        `Owner override: ${path}`,
        ...lineDiff(current, proposed),
        '',
        open.length > 0
          ? `Writing it closes the ${open.join(', ')} gate${open.length > 1 ? 's' : ''} of "${change.id}" until you approve again.`
          : `No gate of "${change.id}" is open now; writing it closes none.`,
        'This approves nothing.',
      ].join('\n') + '\n',
    );
    const confirmed = await askChoice(terminal, [
      { value: true, label: 'Write it', detail: `${path} gets the text of ${opts.from}` },
      { value: false, label: 'Do not write', detail: 'nothing changes' },
    ]);
    if (confirmed === null) return refuse('Nothing written: the answers were incomplete', ownerNext(`${again}, answering every question`));
    if (!confirmed) return refuse('Nothing written: not confirmed', ownerNext(`${again} again, when the file should be written`));
    if ((existsSync(target) ? readFileSync(target, 'utf8') : '') !== current) {
      return refuse(`Nothing written: ${path} changed while you were asked; run the command again`, ownerNext(again));
    }

    const before = step.watch([path]);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, proposed);
    const published = step.finish({
      step: 'override',
      changes: [change.id],
      before,
      madeOn: [],
      branch: `${change.id}-override`,
      subject: `change: owner override of ${file} in ${change.id}`,
      body:
        `The owner's edit of \`${path}\`, made with \`openintend override\` at an interactive terminal.\n\n` +
        `It approves nothing: the edit closes ${open.length > 0 ? `the ${open.join(', ')} gate(s)` : 'no open gate'}, ` +
        `and \`openintend approve ${change.id}\` opens them again. Merging it is the owner's.`,
    });
    return {
      exitCode: 0,
      stdout: [`${change.id}: wrote ${file} (owner override)`, ...published, `Next (owner): openintend approve ${change.id}`].join('\n'),
      stderr: '',
    };
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
