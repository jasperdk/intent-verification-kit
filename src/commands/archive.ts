import { readFileSync } from 'node:fs';
import { archiveVerified } from '../archive/verified.js';
import { ledgerFile } from '../archive/publish.js';
import { afterAcceptanceLine } from '../change/accepted.js';
import { approverGateRecords, flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Change, loadChange } from '../change/load.js';
import { type AskReview, askReview, type DigestAt, digestAtCommit, reviewProblem } from '../guard/approver.js';
import { agentNext, ownerNext } from '../hints.js';
import { gateHint } from './gate.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { headCommit } from '../archive/queue.js';
import { followDefaultBranch, startOver } from '../archive/follow.js';
import { undoArchive } from '../archive/undo.js';
import { refreshAfterArchive } from '../readme/render.js';
import { type Runner, shellRunner } from '../verify/run.js';
import { eventsKey, type Fired, fireEvent, withWarnings } from '../events.js';

export interface ArchiveOptions {
  cwd: string;
  change: string;
  json?: boolean;
  now?: Date;
  /** Runs the checks; tests pass a fake. */
  runner?: Runner;
  /** Run the checks again, whatever the earlier runs say. */
  fresh?: boolean;
  /** Take back an archive that is not on the default branch (`--undo`). */
  undo?: boolean;
  /** Queue the archive for the job on the default branch instead of publishing (`--queue`). */
  queue?: boolean;
  /** Test reports that answer the test selections (`--results`). */
  results?: string;
  /** Run no command: a check the reports do not answer is a refusal (`--no-run`, with `--results`). */
  noRun?: boolean;
  /** What GitHub says about the review an approver record names (ai-approver); by default asked with `gh`. */
  askReview?: AskReview;
  /** The digest of a step of the change at a commit (ai-approver); by default worked out with git. */
  digestAt?: DigestAt;
}

/** What to do after a refused archive: the owner's step when a gate before it is closed. */
function archiveHint(change: Change): string {
  let gates: ReturnType<typeof flowGates> | null = null;
  try {
    gates = flowGates(change, changeHashes(change), []);
  } catch {
    // A file the gates read is broken; the refusal names it, and the agent's step follows.
  }
  if (gates && (!gates.intent.open || !gates.accept.open)) return gateHint(change.id, 'accept', gates);
  return agentNext(
    `resolve what is listed above, run ivk verify ${change.id} until it passes, then ivk archive ${change.id} again`,
  );
}

/**
 * Publish a change on passing checks. Checks everything first and, on any refusal, exits 1
 * having published nothing. Archiving an archived change is a no-op, but for a branch
 * that merged the default branch since: its ledger line is put after the default branch's.
 */
export function runArchive(opts: ArchiveOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const out = (exitCode: 0 | 1, data: Record<string, unknown>, text: string, hint?: string, fired: Fired | null = null): CommandResult => {
      const warnings = withWarnings('', fired ?? []);
      if (opts.json) {
        const body = { ...data, ...(opts.undo || data.alreadyArchived ? {} : eventsKey(fired, root)), ...(hint === undefined ? {} : { hint }) };
        return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: warnings };
      }
      return exitCode === 0
        ? { exitCode, stdout: text, stderr: warnings }
        : { exitCode, stdout: '', stderr: hint === undefined ? text : `${text}\n${hint}` };
    };
    const now = opts.now ?? new Date();
    /** The project README after the canonical files changed (project-readme): rewritten or left, and why. */
    const readme = () => {
      const line = refreshAfterArchive(root);
      return { data: line === null ? {} : { readme: line }, text: line === null ? '' : `\n${line}` };
    };
    /** `archived` fires after the ledger line, the canonical files and the archived folder are written. */
    const fireArchived = (change: Change, written: unknown): Fired => {
      // The line as written, with the `prev` the ledger added; the event itself if it cannot be read back.
      let ledger = written;
      try {
        const last = readFileSync(ledgerFile(root), 'utf8').trimEnd().split('\n').at(-1);
        if (last !== undefined) ledger = JSON.parse(last) as unknown;
      } catch {
        // keep the event
      }
      return fireEvent(root, 'archived', { change: change.id, risk: change.risk, at: now.toISOString() }, { ledger });
    };

    if (opts.noRun && opts.results === undefined) {
      throw new UsageError('--no-run needs --results: the checks are answered from test reports', agentNext(`run ivk archive ${opts.change} --results <dir> --no-run`));
    }
    if (opts.queue && (opts.undo || opts.results !== undefined || opts.noRun)) {
      throw new UsageError('--queue cannot be used with --undo, --results or --no-run', agentNext(`run ivk archive ${opts.change} --queue alone`));
    }
    if (opts.undo && (opts.results !== undefined || opts.noRun)) {
      throw new UsageError('--undo cannot be used with --results or --no-run', agentNext(`run ivk archive ${opts.change} --undo alone`));
    }

    if (opts.undo) {
      if (opts.fresh) throw new UsageError('--undo and --fresh cannot be used together', agentNext(`run ivk archive ${opts.change} --undo alone`));
      const { refusals, capabilities } = undoArchive(root, opts.change);
      if (refusals.length > 0) {
        return out(
          1,
          { change: opts.change, undone: false, refusals },
          [`${opts.change}: undo refused; nothing written`, ...refusals.map((r) => `  - ${r}`)].join('\n'),
          agentNext(
            `resolve what is listed above and run ivk archive ${opts.change} --undo again; ` +
              `a merged archive stays, and a new change corrects it (ivk new <id> --corrects ${opts.change})`,
          ),
        );
      }
      const after = readme();
      return out(
        0,
        { change: opts.change, undone: true, capabilities, ...after.data },
        `${opts.change}: archive taken back; the change is open again in ivk/changes/${opts.change}, ` +
          `the canonical files of ${capabilities.join(', ')} and the ledger are as they were before it${after.text}`,
      );
    }

    // Asked before the ledger is read as one: during a merge it holds git's conflict markers.
    const follow = followDefaultBranch(root, opts.change);
    if (follow.outcome === 'refused') {
      const branch = follow.branch ?? 'the default branch';
      return out(
        1,
        { change: opts.change, archived: true, alreadyArchived: true, refusals: follow.refusals },
        [`${opts.change}: already archived, and its ledger line cannot follow ${branch}; nothing written`, ...follow.refusals.map((r) => `  - ${r}`)].join('\n'),
        agentNext(
          follow.mergeFirst
            ? `merge ${branch}, then run ivk archive ${opts.change} again`
            : startOver(opts.change, branch),
        ),
      );
    }
    if (follow.outcome === 'followed') {
      const after = readme();
      return out(
        0,
        { change: opts.change, archived: true, alreadyArchived: true, followed: true, ...after.data },
        `${opts.change}: already archived; its ledger line now follows the default branch's${after.text}`,
      );
    }

    if (findEntry(readLedgerFile(ledgerFile(root)), opts.change)) {
      // After a merge of the default branch the README may be stale: run again, archive rewrites it.
      const after = readme();
      return out(
        0,
        { change: opts.change, archived: true, alreadyArchived: true, ...after.data },
        `${opts.change}: already archived; ${after.text === '' ? 'nothing written' : 'nothing else written'}${after.text}`,
      );
    }

    const change = loadChange(root, opts.change);
    let queuedOn: string | undefined;
    if (opts.queue) {
      const head = headCommit(root);
      if (head === null) {
        return out(
          1,
          { change: change.id, archived: false, refusals: ['--queue needs git'] },
          `${change.id}: queue refused; nothing written\n  - --queue needs git: the queue record names the commit it was made at, and the archive job finds the merge that queued it`,
          agentNext(`archive in this pull request instead: ivk archive ${change.id}`),
        );
      }
      queuedOn = head;
    }
    // ai-approver: a gate that rests on an approver record is archived only when GitHub shows the review it was
    // given by, as the guard judges it. Queuing asks nothing: the guard and the archive job do.
    if (!opts.queue) {
      let resting: ReturnType<typeof approverGateRecords> = [];
      try {
        resting = approverGateRecords(change);
      } catch (cause) {
        // A project file the gates cannot read: the archive itself reports it, as before.
        if (!(cause instanceof UsageError)) throw cause;
      }
      const refusals = resting
        .filter((record) => record.answer === 'approved')
        .flatMap((record) => {
          const problem = reviewProblem(
            change.id,
            record,
            opts.askReview ?? ((r) => askReview(process.env, root, r)),
            opts.digestAt ?? ((id, step, commit) => digestAtCommit(root, id, step, commit)),
          );
          return problem === null ? [] : [`its ${record.step} gate rests on an approver record, and ${problem}`];
        });
      if (refusals.length > 0) {
        return out(
          1,
          { change: change.id, archived: false, refusals },
          [`${change.id}: archive refused; nothing written`, ...refusals.map((r) => `  - ${r}`)].join('\n'),
          ownerNext(`ivk approve ${change.id} or ivk accept ${change.id}, whichever step the record opened; or the approver reviews again`),
        );
      }
    }
    const result = archiveVerified(change, now, opts.runner ?? shellRunner, opts.fresh === true, {
      queue: opts.queue,
      queuedOn,
      results: opts.results,
      noRun: opts.noRun,
    });
    const { capabilities, event, run } = result;
    const reused = result.reused === true;
    const waitingLine = `the owner's acceptance is all that is missing: run ivk accept ${change.id} (the owner's step); the archive job archives the change once the acceptance is on the default branch`;
    if (result.queued) {
      return out(
        0,
        { change: change.id, archived: false, queued: true, run: run?.n ?? null, reused, waiting: result.waiting === true },
        `${change.id}: queued; ${
          reused ? `verify run ${run?.n} passed earlier and no file has changed since, so no check was run again` : `verify run ${run?.n} passed`
        }; ivk/changes/${change.id}/queued.yaml written, nothing published. The archive job archives it after the merge` +
          (result.waiting ? `\n${waitingLine}` : ''),
      );
    }
    if (!event) {
      const written = run
        ? `verify run ${run.n} is recorded in verify.yaml and fidelity.md, nothing else written`
        : 'nothing written';
      return out(
        1,
        { change: change.id, archived: false, refusals: result.refusals, run: run ?? null, ...(result.waiting ? { waiting: true } : {}) },
        [`${change.id}: ${opts.queue ? 'queue' : 'archive'} refused; ${written}`, ...result.refusals.map((r) => `  - ${r}`)].join('\n'),
        archiveHint(change),
      );
    }
    const { acceptance } = result;
    const after = readme();
    const fired = fireArchived(change, event);
    return out(
      0,
      { change: change.id, archived: true, capabilities, event, run: run?.n ?? null, reused, ...(acceptance ? { acceptance } : {}), ...after.data },
      `${change.id}: archived ${capabilities.length} capability(ies) (${capabilities.join(', ')}); ${
        reused
          ? `verify run ${run?.n} passed earlier and no file has changed since, so no check was run again`
          : `verify run ${run?.n} passed`
      }; one ledger line written` +
        // A change with an acceptance says whether the files published are those it was made on.
        (acceptance
          ? `\n${afterAcceptanceLine(acceptance)}${acceptance.state === 'changed' && acceptance.files !== null ? ': see fidelity.md' : ''}`
          : '') +
        after.text,
      undefined,
      fired,
    );
  });
}
