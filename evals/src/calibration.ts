import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { EARLIER_FOLDER } from '../../src/earlier-names.js';
import { UsageError } from '../../src/project.js';
import { armFolder, readJson, readManifest, readRecords, requireReal } from './run.js';
import { mulberry32 } from './stats.js';
import type { Arm, Kind, RunRecord, Task } from './types.js';

const ARMS: Arm[] = ['ivk', 'harness', 'bare'];
const KINDS: Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
const RATINGS = ['met', 'partly', 'missed'];

/** Where a sample lives, and what is read from it. */
export const calibrationDir = (results: string): string => join(results, 'calibration');
export const keyFile = (results: string): string => join(calibrationDir(results), 'key.json');
export const agreementFile = (results: string): string => join(calibrationDir(results), 'agreement.json');
export const ratingsFile = (results: string): string => join(results, 'ratings.csv');

export interface KeyEntry { task: string; arm: Arm; run: string }
export interface Agreement { rated: number; agree: number; disagreements: { k: number; task: string; rating: string; met: boolean }[] }

/**
 * What names an arm or the harness, removed in every arm so absence says nothing:
 * `AGENTS.md`, `CLAUDE.md` and `.claude` at any depth; at the root `ivk/`,
 * `.oi-eval*` and `docs/requirements.md`.
 */
function stripped(rel: string): boolean {
  const parts = rel.split('/');
  const [top] = parts;
  if (parts.some((p) => p === 'AGENTS.md' || p === 'CLAUDE.md' || p === '.claude')) return true;
  // A workspace of earlier results has the project folder under its earlier name.
  return top === 'ivk' || top === EARLIER_FOLDER || top.startsWith('.oi-eval') || rel === 'docs/requirements.md';
}

/** The runs a person can judge: first runs, except those that ended in error and those of a smoke task. */
function candidates(results: string, tasks: Task[]): { record: RunRecord; task: Task }[] {
  const known = new Map(tasks.map((t) => [t.id, t]));
  const records = readRecords(results).filter((r) => r.n === 1);
  const unknown = [...new Set(records.map((r) => r.task))].filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Refusal(`the results hold runs of tasks that are not in evals/tasks: ${unknown.join(', ')}`);
  return records.filter((r) => r.ended !== 'error' && !known.get(r.task)!.smoke).map((record) => ({ record, task: known.get(record.task)! }));
}

/** Cells of kind and arm in an order whose first picks differ in kind and in arm: arm shifts by one for each kind. */
function cellOrder(): [Kind, Arm][] {
  return ARMS.flatMap((_, round) => KINDS.map((kind, i): [Kind, Arm] => [kind, ARMS[(i + round) % ARMS.length]]));
}

function shuffle<T>(items: T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A blind sample of first runs for a person to rate: `n` runs drawn round-robin over
 * the cells of task kind and arm (within a cell by the seeded generator), numbered 1..n
 * in a shuffled order. `calibration/<k>/` holds the workspace without anything that
 * names the arm, the request as `REQUEST.md` and, for a task about an existing
 * capability, the current requirements as `CURRENT_REQUIREMENTS.md`; `calibration/key.json`
 * maps `k` to task, arm and run folder; `ratings.csv` has one empty row per `k`.
 */
export function sample(results: string, tasks: Task[], n = 20, seed = 1): void {
  requireReal(readManifest(results), 'sampled');
  if (existsSync(calibrationDir(results))) throw new Refusal(`${calibrationDir(results)} already exists; delete it to draw a new sample`);
  if (existsSync(ratingsFile(results)) && readRatings(results).some((row) => row.rating.trim() !== '')) {
    throw new Refusal(`${ratingsFile(results)} already holds ratings; move it away to draw a new sample`);
  }
  const all = candidates(results, tasks);
  if (all.length === 0) throw new Refusal(`${results} holds no finished first run to sample`);

  const next = mulberry32(seed);
  const cells = cellOrder().map(([kind, arm]) => shuffle(all.filter((c) => c.task.kind === kind && c.record.arm === arm), next)).filter((c) => c.length > 0);
  const drawn: typeof all = [];
  while (drawn.length < n && cells.some((c) => c.length > 0)) {
    for (const cell of cells) if (drawn.length < n && cell.length > 0) drawn.push(cell.shift()!);
  }
  const order = shuffle(drawn, next);

  // The first run of a record, also of earlier results under the arm's earlier name.
  const runOf = (record: RunRecord) => join(armFolder(results, record.task, record.arm), '1');
  // Everything that will be copied must exist before anything is written: a failure leaves no partial sample.
  for (const { record } of order) {
    const from = join(runOf(record), 'workspace');
    if (!existsSync(from)) throw new UsageError(`cannot sample ${relative(results, runOf(record))}: ${from} is missing`);
  }
  const base = calibrationDir(results);
  const key: Record<string, KeyEntry> = {};
  order.forEach(({ record, task }, i) => {
    const k = i + 1;
    const run = relative(results, runOf(record)).split('\\').join('/');
    const from = join(results, run, 'workspace');
    const to = join(base, String(k));
    cpSync(from, to, { recursive: true, filter: (src) => !stripped(src.slice(from.length + 1).split('\\').join('/')) });
    // docs/ may be left empty by the removal of its one file.
    if (existsSync(join(to, 'docs')) && readdirSync(join(to, 'docs')).length === 0) rmSync(join(to, 'docs'), { recursive: true });
    writeFileSync(join(to, 'REQUEST.md'), task.request);
    const current = join(task.dir, 'canonical', 'intent.md');
    if (task.existing && existsSync(current)) writeFileSync(join(to, 'CURRENT_REQUIREMENTS.md'), readFileSync(current, 'utf8'));
    key[String(k)] = { task: record.task, arm: record.arm, run };
  });
  writeFileSync(keyFile(results), `${JSON.stringify(key, null, 2)}\n`);
  writeFileSync(ratingsFile(results), `k,rating,note\n${order.map((_, i) => `${i + 1},,\n`).join('')}`);
}

/** CSV records as a spreadsheet leaves them: a BOM, CRLF, quoted fields with commas, quotes and line breaks. */
function parseCsv(text: string, file: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let kept = 0; // records so far that are not blank
  let startedIn = 0; // `kept` where the open quote began
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') {
      quoted = true;
      startedIn = kept;
    }
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && body[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((f) => f.trim() !== '')) kept++;
      rows.push(row);
      row = [];
    } else field += c;
  }
  if (quoted) throw new UsageError(`${file}: unterminated quote in ${startedIn === 0 ? 'the header' : `row ${startedIn}`}`);
  if (field !== '' || row.length > 0) rows.push([...row, field]);
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

interface Row { k: string; rating: string }

function readRatings(results: string): Row[] {
  const file = ratingsFile(results);
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    throw new UsageError(`cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const [head, ...rows] = parseCsv(text, file);
  const names = (head ?? []).map((h) => h.trim().toLowerCase());
  const [ik, ir] = [names.indexOf('k'), names.indexOf('rating')];
  if (ik < 0 || ir < 0) throw new UsageError(`${file}: the header must have the columns k and rating (k,rating,note)`);
  return rows.map((r) => ({ k: (r[ik] ?? '').trim(), rating: r[ir] ?? '' }));
}

/** Agreement of the ratings in `ratings.csv` with the acceptance results (`scores.met`) of the sampled runs. */
export function agreement(results: string): Agreement {
  const key = readJson<Record<string, KeyEntry>>(keyFile(results));
  const rows = readRatings(results);
  const seen = new Set<string>();
  const out: Agreement = { rated: 0, agree: 0, disagreements: [] };
  rows.forEach((row, i) => {
    const where = `${ratingsFile(results)} row ${i + 1}`;
    if (!/^\d+$/.test(row.k) || key[String(Number(row.k))] === undefined) throw new UsageError(`${where}: k "${row.k}" is not in key.json`);
    const k = Number(row.k);
    if (seen.has(String(k))) throw new UsageError(`${where}: duplicate k ${k}`);
    seen.add(String(k));
    const rating = row.rating.trim().toLowerCase();
    if (rating === '') return;
    if (!RATINGS.includes(rating)) throw new UsageError(`${where} (k ${k}): unknown rating "${row.rating.trim()}"; use met, partly or missed`);
    const entry = key[String(k)];
    const met = readJson<RunRecord>(join(results, entry.run, 'scores.json')).scores.met;
    out.rated++;
    if ((rating === 'met') === met) out.agree++;
    else out.disagreements.push({ k, task: entry.task, rating, met });
  });
  return out;
}
