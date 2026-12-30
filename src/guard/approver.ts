import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { approversIn, countedApprovers, isNamed } from '../approvers.js';
import { type ApproverRecord, approverRecordsOf } from '../change/approver.js';
import { acceptanceDigest, flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { loadChange } from '../change/load.js';
import { adapters } from '../hooks/harness.js';
import { agentNext, ownerNext } from '../hints.js';
import { CONFIG_PATH, PROJECT_FOLDER } from '../project.js';
import { handsToApprover, riskPolicy } from '../risk-policy.js';
import { SPEC_SKILL } from '../skills.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../temp.js';
import { readRuns } from '../verify/record.js';

/**
 * ai-approver in the guard: who names the approvers (V1), who writes an approver record (V2),
 * who drops a change that holds one (V3), a record checked against the base branch and against
 * its GitHub review before a change is queued or archived (V4), and what an approver's yes does
 * not cover (V5). `guard.ts` calls these; the archive's preflight runs the review check of V4.
 */

const CHANGES = `${PROJECT_FOLDER}/changes`;

/** A review as GitHub shows it now. */
export interface ReviewShown {
  id: number;
  /** The id of the account that gave it; null when GitHub names none. */
  accountId: number | null;
  /** `APPROVED`, `CHANGES_REQUESTED`, `COMMENTED`, `DISMISSED` or `PENDING`. */
  state: string;
  /** The commit it was given at. */
  commit: string;
}

/** What GitHub says about the review a record names: the review, that there is none, or why it is not known. */
export type ReviewAsked = { review: ReviewShown } | { none: true } | { unknown: string };
export type AskReview = (record: ApproverRecord) => ReviewAsked;
/** The digest of a step of a change at a commit; null when it cannot be worked out. */
export type DigestAt = (change: string, step: 'intent' | 'accept', commit: string) => string | null;

const short = (commit: string) => commit.slice(0, 12);

/**
 * What is wrong with a record when it is held against GitHub: null when GitHub shows the review
 * the record names, from the same account, in a state that fits the answer, at the commit the
 * record names, and the digest worked out again at that commit is the record's. Not knowing is a
 * problem too: a gate rests on nothing that cannot be shown.
 */
export function reviewProblem(change: string, record: ApproverRecord, ask: AskReview | undefined, digestAt: DigestAt | undefined): string | null {
  const review = `review ${record.review.id}`;
  if (ask === undefined) return `the guard could not find out whether GitHub shows the ${review} (${record.review.url}): it was given nothing to ask with`;
  let asked: ReviewAsked;
  try {
    asked = ask(record);
  } catch (cause) {
    asked = { unknown: (cause instanceof Error ? cause.message : String(cause)).split('\n')[0] };
  }
  if ('unknown' in asked) return `it could not find out whether GitHub shows the ${review} (${record.review.url}): ${asked.unknown}`;
  if ('none' in asked) return `GitHub shows no ${review} (${record.review.url})`;
  const shown = asked.review;
  if (shown.id !== record.review.id) return `GitHub shows no ${review} (${record.review.url}): it answered with review ${shown.id}`;
  if (shown.accountId !== record.account_id) {
    return `GitHub shows the ${review} from account id ${shown.accountId ?? 'unknown'}, and the record names account id ${record.account_id} (${record.login})`;
  }
  const wanted = record.answer === 'approved' ? 'APPROVED' : 'CHANGES_REQUESTED';
  if (shown.state !== wanted) return `GitHub shows the ${review} as ${shown.state || 'no state'}, and the record's answer "${record.answer}" needs ${wanted}`;
  if (shown.commit !== record.review.commit) {
    return `GitHub shows the ${review} at another commit (${short(shown.commit)}) than the record names (${short(record.review.commit)})`;
  }
  // A refusal is bound to no text: its digest is not worked out again.
  if (record.answer !== 'approved') return null;
  let digest: string | null = null;
  try {
    digest = digestAt === undefined ? null : digestAt(change, record.step, record.review.commit);
  } catch {
    digest = null;
  }
  if (digest === null) return `it could not find out the digest of the ${record.step} step at the reviewed commit ${short(record.review.commit)}`;
  if (digest !== record.digest) {
    return `the digest of the ${record.step} step at the reviewed commit ${short(record.review.commit)} is not the record's digest: the review was given on other text`;
  }
  return null;
}

/** The review of a pull request as the REST API gives it, as `ReviewAsked`. */
export function reviewShownOf(answer: unknown): ReviewAsked {
  if (answer === null || typeof answer !== 'object' || Array.isArray(answer)) return { unknown: 'GitHub did not answer with a review' };
  const a = answer as Record<string, unknown>;
  const user = a.user !== null && typeof a.user === 'object' ? (a.user as Record<string, unknown>) : {};
  if (typeof a.id !== 'number' || typeof a.state !== 'string' || typeof a.commit_id !== 'string') return { unknown: 'GitHub did not answer with a review' };
  return { review: { id: a.id, accountId: typeof user.id === 'number' ? user.id : null, state: a.state, commit: a.commit_id } };
}

/**
 * What GitHub says about the review a record names, asked with `gh api` in `cwd` for the
 * repository the workflow runs for (`GITHUB_REPOSITORY`), with the token the workflow hands it
 * (`GH_TOKEN`, read-only). Never throws: what cannot be had is `unknown`, with the reason.
 */
export function askReview(env: NodeJS.ProcessEnv, cwd: string, record: ApproverRecord): ReviewAsked {
  const repo = env.GITHUB_REPOSITORY ?? '';
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return { unknown: 'GITHUB_REPOSITORY does not name a repository' };
  const pull = /\/pull\/(\d+)(?:[#/?]|$)/.exec(record.review.url);
  if (pull === null) return { unknown: `the record's review URL names no pull request (${record.review.url})` };
  const r = spawnSync('gh', ['api', `repos/${repo}/pulls/${pull[1]}/reviews/${record.review.id}`], {
    cwd,
    env: { ...env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60_000,
  });
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') return { unknown: 'the gh program is not installed' };
  if (r.status !== 0 && /\b404\b|Not Found/.test(`${r.stderr}${r.stdout}`)) return { none: true };
  if (r.error || r.status !== 0) return { unknown: `gh api failed: ${(r.stderr || r.error?.message || 'no answer').trim().split('\n')[0]}` };
  try {
    return reviewShownOf(JSON.parse(r.stdout));
  } catch {
    return { unknown: 'gh api did not answer with JSON' };
  }
}

/**
 * The digest of a step of a change at a commit, worked out from the commit's files written to a
 * temporary folder (git's index and work tree are not touched). Null when git cannot give the
 * commit or the change does not read there.
 */
export function digestAtCommit(cwd: string, change: string, step: 'intent' | 'accept', commit: string): string | null {
  if (!/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(commit)) return null;
  const folder = makeTemporaryFolder('ivk-approver-');
  try {
    const env = { ...process.env, GIT_INDEX_FILE: join(folder, 'index') };
    const git = (...args: string[]) => spawnSync('git', args, { cwd, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const top = git('rev-parse', '--show-toplevel');
    if (top.status !== 0) return null;
    const run = (...args: string[]) => spawnSync('git', args, { cwd: top.stdout.trim(), env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (run('read-tree', `${commit}^{tree}`).status !== 0) return null;
    if (run('checkout-index', '-a', `--prefix=${join(folder, 'tree')}/`).status !== 0) return null;
    const prefix = git('rev-parse', '--show-prefix').stdout.trim();
    const root = join(folder, 'tree', prefix);
    const at = loadChange(root, change);
    // The gates of the reviewed commit read its own settings: only the digest is taken from it.
    return step === 'intent' ? changeHashes(at).approval : acceptanceDigest({ ...at, policyFrom: [root] });
  } catch {
    return null;
  } finally {
    removeTemporaryFolder(folder);
  }
}

const read = (root: string, path: string): string => {
  try {
    return readFileSync(join(root, path), 'utf8');
  } catch {
    return '';
  }
};

/** The `approver:` value of a change.yaml as comparable text: `[]` without one. */
function recordsText(root: string, path: string): string {
  const text = read(root, path);
  if (!text) return '[]';
  try {
    const value = (parse(text) as Record<string, unknown> | null)?.approver;
    return JSON.stringify(value == null ? [] : value);
  } catch {
    return `unreadable: ${text}`;
  }
}

/** The well-formed approver records a change.yaml holds. */
export function recordsAt(root: string, path: string): ApproverRecord[] {
  try {
    return approverRecordsOf((parse(read(root, path) || '{}') as Record<string, unknown> | null)?.approver);
  } catch {
    return [];
  }
}

const same = (a: ApproverRecord, b: ApproverRecord) => JSON.stringify(a) === JSON.stringify(b);

/** `approvers` of a project as comparable text. */
function namesKey(root: string): string {
  const names = approversIn(root);
  if (names.set === null) return existsSync(join(root, CONFIG_PATH)) ? 'a config.yaml that does not read' : 'none';
  if (!names.set) return 'none';
  return names.issues.length > 0 ? `unreadable (${names.issues[0]})` : JSON.stringify([...names.names].sort());
}

/** V1. The names of the approvers change only by the owner: an approver's review opens gates by them. */
export function approverNameFindings(base: string, head: string): string[] {
  const [before, after] = [namesKey(base), namesKey(head)];
  if (before === after) return [];
  return [
    `${CONFIG_PATH}: the names of the approvers changed (approvers: ${before} -> ${after}). A named approver's review opens the gates ` +
      'the risk policy hands to it, so the names are changed only by the owner, with the label "owner-step": a pull request that named ' +
      `its own approver would otherwise count. ${agentNext(`take the change to ${CONFIG_PATH} out of the pull request (git checkout <base> -- ${CONFIG_PATH}): the owner names the approvers`)} ` +
      ownerNext("when this pull request holds the owner's own change of the names, the owner adds the label owner-step"),
  ];
}

/**
 * V2. No pull request writes an approver record: only the review-recording workflow does, on the
 * default branch. `pairs` gives, for each change of the head, where the base and the head hold its change.yaml.
 */
export function approverRecordFindings(base: string, head: string, pairs: Array<{ id: string; before: string | null; after: string }>): string[] {
  const findings: string[] = [];
  for (const { before, after } of pairs) {
    const [was, now] = [before === null ? '[]' : recordsText(base, before), recordsText(head, after)];
    if (was === now) continue;
    const what = was === '[]' ? 'added' : now === '[]' ? 'removed' : 'changed';
    findings.push(
      `${after}: an approver record was ${what}. An approver's answer (approver: in change.yaml) is written only by the review-recording ` +
        'workflow on the default branch, from the review GitHub shows; no pull request writes one, and the label owner-step does not cover it. ' +
        agentNext(
          before === null
            ? `take approver: out of ${after}; the approver answers with a pull request review`
            : `put approver: of ${after} back as it is on the base branch (merge the base branch if the record is new there)`,
        ),
    );
  }
  return findings;
}

/** V3. Whether an open change of the base holds an approver record: dropping it is the owner's. */
export function droppedWithRecord(base: string, id: string): string | null {
  if (recordsText(base, `${CHANGES}/${id}/change.yaml`) === '[]') return null;
  return (
    `${CHANGES}/${id}: an open change that holds an approver record is dropped: this pull request neither keeps it open nor archives it. ` +
    "A refusal goes to the owner, and an approver's yes is on record; only the owner drops such a change, with the label owner-step on the pull request. " +
    `${agentNext(`put ${CHANGES}/${id} back as it is on the base branch, or archive it with ivk archive ${id}`)} ` +
    ownerNext("when this pull request holds the owner's own record, the owner adds the label owner-step")
  );
}

/** The approver records the gates of an open change rest on, read with the policy of `policyFrom`. */
function gateRecords(root: string, id: string, policyFrom: string[]): ApproverRecord[] {
  try {
    const change = { ...loadChange(root, id), policyFrom };
    const gates = flowGates(change, changeHashes(change), readRuns(change.dir));
    return [gates.intent, gates.accept].flatMap((gate) => (gate.open && gate.approver !== undefined ? [gate.approver] : []));
  } catch {
    return [];
  }
}

export interface RestingChange {
  id: string;
  /** The records its gates rest on. */
  records: ApproverRecord[];
}

/** The records the gates of a queued change of the head rest on: by the base branch's policy, or by the head's own. */
export function queuedOnRecords(head: string, id: string, policyFrom: string[]): ApproverRecord[] {
  const found = [...gateRecords(head, id, policyFrom), ...gateRecords(head, id, [head])];
  return found.filter((record, n) => found.findIndex((other) => other.step === record.step) === n);
}

/**
 * V4. A change the pull request queues or archives whose gate rests on an approver record: the
 * base branch holds the same record and names its login, and GitHub shows the review. The label
 * covers none of it.
 */
export function restingFindings(input: { base: string; policyFrom: string[]; changes: RestingChange[]; askReview?: AskReview; digestAt?: DigestAt }): string[] {
  const findings: string[] = [];
  for (const { id, records } of input.changes) {
    const onBase = recordsAt(input.base, `${CHANGES}/${id}/change.yaml`);
    for (const record of records) {
      const unnamed = input.policyFrom.some((root) => {
        const names = approversIn(root);
        return !isNamed(names.set === true ? countedApproversIn(root) : [], record.login);
      });
      const problem = !onBase.some((other) => same(other, record))
        ? 'the base branch does not hold the record: only the review-recording workflow writes it, on the default branch'
        : unnamed
          ? `the base branch no longer names ${record.login} under approvers`
          : reviewProblem(id, record, input.askReview, input.digestAt);
      if (problem === null) continue;
      findings.push(
        `${CHANGES}/${id}: its ${record.step} gate rests on an approver record, and ${problem}. A change is queued or archived on an ` +
          "approver's answer only when the default branch holds the record, names the approver, and GitHub shows the review it was given by; " +
          `the label owner-step does not cover it. ${ownerNext(`ivk ${record.step === 'intent' ? 'approve' : 'accept'} ${id}, or the approver reviews again`)}`,
      );
    }
  }
  return findings;
}

function countedApproversIn(root: string): string[] {
  try {
    return countedApprovers((parse(read(root, CONFIG_PATH) || '{}') as Record<string, unknown> | null) ?? {});
  } catch {
    return [];
  }
}

/** The files that judge whether a review approves: the review check's workflow and script. */
export const REVIEW_CHECK_FILES = ['.github/workflows/review.yml', 'scripts/review-check.mjs'] as const;
/** What supplies the tool itself to the project: its dependency entry and the lockfile. */
export const DEPENDENCY_FILES = ['package.json', 'package-lock.json'] as const;

/** The package's `adapters/` folder: two levels up from both src/guard/ and dist/guard/. */
const ADAPTERS = fileURLToPath(new URL('../../adapters', import.meta.url));

/** The files agents take their instructions from: AGENTS.md, each harness's own instructions file, and the installed skill. */
export function instructionFiles(): string[] {
  const found = new Set<string>(['AGENTS.md']);
  try {
    for (const name of readdirSync(ADAPTERS)) {
      try {
        const init = JSON.parse(readFileSync(join(ADAPTERS, name, 'init.json'), 'utf8')) as { file?: unknown };
        if (typeof init.file === 'string' && init.file !== '') found.add(init.file);
      } catch {
        // An adapter without init.json names no instructions file.
      }
    }
  } catch {
    // No adapters folder: AGENTS.md alone.
  }
  for (const harness of adapters()) {
    const skill = harness.skillFile?.(SPEC_SKILL, '');
    if (skill !== undefined) found.add(skill.path);
  }
  return [...found];
}

/** Whether any of these projects' risk policies hands a step to the approver. */
export const handedIn = (roots: string[]): boolean => roots.some((root) => handsToApprover(riskPolicy(root)));

export type Opener = 'person' | 'approver' | 'other';

/** Who opened the intent gate of a change: a person's approval, an approver's record, or neither (closed, or the policy). */
export function intentOpener(root: string, id: string, policyFrom: string[]): Opener {
  try {
    const change = { ...loadChange(root, id), policyFrom };
    const gate = flowGates(change, changeHashes(change), []).intent;
    if (gate.open) return gate.approver !== undefined ? 'approver' : gate.policy !== undefined ? 'other' : 'person';
  } catch {
    // A change that does not read covers nothing; a record it holds still counts below.
  }
  return recordsAt(root, `${CHANGES}/${id}/change.yaml`).some((r) => r.step === 'intent' && r.answer === 'approved') ? 'approver' : 'other';
}

/**
 * V5. While the base branch hands a step to the approver, a protected path the pull request
 * changes needs a change it works on whose intent a person approved; a pull request that carries
 * a change the approver opened gets no cover from another. `worked` names the changes the pull
 * request works on or archives, each with who opened its intent gate.
 */
export function protectedFindings(input: { paths: string[]; worked: Array<{ id: string; by: Opener }> }): { findings: string[]; notices: string[] } {
  const byApprover = input.worked.find((c) => c.by === 'approver');
  const byPerson = input.worked.find((c) => c.by === 'person');
  const lead = 'while a step is handed to the approver,';
  if (byApprover === undefined && byPerson !== undefined) {
    return {
      findings: [],
      notices: input.paths.map((path) => `${path}: ${lead} a change to this protected path is covered by ${byPerson.id}, whose intent a person approved.`),
    };
  }
  const why =
    byApprover !== undefined
      ? `this pull request carries ${byApprover.id}, which the approver opened, and such a pull request gets no cover from another change`
      : 'this pull request works on no such change';
  return {
    findings: input.paths.map(
      (path) =>
        `${path}: ${lead} ${path} needs a change whose intent a person approved: ${why}. An approver's yes covers no owner-only file, no zone, ` +
        'no file that records or judges approvals and no agent instruction file. ' +
        `${agentNext(`take ${path} out of this pull request, and do that work in a change of its own`)} ` +
        ownerNext('approve the intent of the change that covers this work with ivk approve <change>, in a pull request that carries no change the approver opened'),
    ),
    notices: [],
  };
}
