#!/usr/bin/env node
// The class of a CI run (ci-skips-unchanged-code, docs/ci.md#the-class-of-a-run): owner record,
// draft or code, decided from the paths a pull request or a push changes.
//
//   node <judge>/scripts/ci-scope.mjs --event <pull_request|push> --base <rev>
//
// Run in the checkout to judge, from the base branch's tree (the judge), never from the pull
// request's copy: it imports the gate reading of the judge's own build (../dist) and the judge's
// packages. It writes a notice to stdout and, when the variables are set, the job summary, the
// test selection (GITHUB_ENV, only for an owner record or a draft) and, last, the class and
// whether to skip (GITHUB_OUTPUT). Exit 0 whenever a class is decided, code included; any
// other exit means the class could not be decided, which the workflow treats as code.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const JUDGE = fileURLToPath(new URL('..', import.meta.url));

/** The files of a change that only CI, the loop or the archive job write: any edit of one is code. */
const RECORDS = new Set(['queued.yaml', 'refused.yaml', 'verify.yaml', 'fidelity.md', 'loop.yaml']);
const LEDGER = 'ivk/ledger.jsonl';
const CHANGE_PATH = /^ivk\/changes\/([^/]+)\/(.+)$/;
const REGULAR = new Set(['100644', '100755']);
const ABSENT = '000000';
/** A path the test step may be given as a filter, word for word. */
const SAFE_PATH = /^[A-Za-z0-9._/-]+$/;

// ---------------------------------------------------------------------------------------------
// The tests that read this repository: one rule.

const SOURCE = /\.(ts|mts|cts|js|mjs|cjs)$/;

function sourcesUnder(root, dir) {
  const at = join(root, dir);
  if (!existsSync(at)) return [];
  return readdirSync(at, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourcesUnder(root, path);
    return entry.isFile() && SOURCE.test(entry.name) ? [path] : [];
  });
}

/** A `new URL('<path>', import.meta.url)` of `file` whose path leaves tests/; outside tests/, any. */
function climbsOut(root, file, text) {
  if (!file.startsWith('tests/') && /import\.meta\.url/.test(text)) return true;
  for (const m of text.matchAll(/new URL\(\s*(['"`])([^'"`]+)\1\s*,\s*import\.meta\.url\s*\)/g)) {
    const target = resolve(dirname(join(root, file)), m[2]);
    const inTests = relative(join(root, 'tests'), target);
    if (inTests === '..' || inTests.startsWith(`..${sep}`)) return true;
  }
  return false;
}

/**
 * The canonical forms by which a file names the repository's root: the names REPO or ROOT, the
 * working folder (the root, where the suite runs), the file's own folder, or a URL that leaves tests/.
 */
function namesRoot(root, file, text) {
  return (
    /\b(REPO|ROOT)\b/.test(text) ||
    /process\.cwd\(\)/.test(text) ||
    /import\.meta\.(dirname|filename)\b|\b__(dirname|filename)\b/.test(text) ||
    climbsOut(root, file, text)
  );
}

/** The relative modules a file imports, each with the names it takes ('*' for all of them). */
function importsOf(text) {
  const found = [];
  for (const m of text.matchAll(/(?:import|export)\s+(type\s+)?([^'"`;]*?)\s+from\s+(['"])(\.{1,2}\/[^'"]+)\3/g)) {
    const clause = m[2].trim();
    const braces = clause.match(/\{([^}]*)\}/);
    const named = braces
      ? braces[1]
          .split(',')
          .map((part) => part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim())
          .filter(Boolean)
      : [];
    // A default or namespace import, or `export *`, takes everything.
    const rest = clause.replace(/\{[^}]*\}/, '').replace(/,/g, '').trim();
    found.push({ from: m[4], names: rest === '' || rest === 'type' ? named : [...named, '*'] });
  }
  for (const m of text.matchAll(/import\s+(['"])(\.{1,2}\/[^'"]+)\1/g)) found.push({ from: m[2], names: ['*'] });
  for (const m of text.matchAll(/import\(\s*(['"`])(\.{1,2}\/[^'"`]+)\1\s*\)/g)) found.push({ from: m[2], names: ['*'] });
  return found;
}

/** The file under `root` a relative import of `file` names: `.js` may stand for `.ts`. */
function target(root, file, from) {
  const path = relative(root, resolve(dirname(join(root, file)), from)).split(sep).join('/');
  const candidates = [path, path.replace(/\.js$/, '.ts'), path.replace(/\.mjs$/, '.mts'), `${path}.ts`];
  return candidates.find((c) => existsSync(join(root, c)));
}

/**
 * The product (src/, adapters/) takes the project folder it works on as an argument, so an import
 * of it does not reach this repository's root; its own location names only its package.
 */
const PRODUCT = /^(src|adapters)\//;
/** Folders no rule reads: installed packages and build output. */
const NOT_SOURCE = /(^|\/)(node_modules|dist|\.git)\//;

/**
 * Every file under tests/ that reaches the root by the rule, and every module outside tests/ and
 * outside the product that a test imports, followed through imports to a fixed point.
 */
function reachingFiles(root) {
  const files = sourcesUnder(root, 'tests');
  const text = new Map(files.map((f) => [f, readFileSync(join(root, f), 'utf8')]));
  const edges = new Map();
  // Follow imports out of tests/ into modules beside it (evals/, scripts/, site/ ...).
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const found = importsOf(text.get(f)).map((e) => ({ ...e, to: target(root, f, e.from) }));
    edges.set(f, found);
    for (const { to } of found) {
      if (to === undefined || text.has(to) || PRODUCT.test(to) || NOT_SOURCE.test(to) || to.startsWith('..') || !SOURCE.test(to)) continue;
      text.set(to, readFileSync(join(root, to), 'utf8'));
      files.push(to);
    }
  }
  const reaches = new Set(files.filter((f) => namesRoot(root, f, text.get(f))));
  for (let grew = true; grew; ) {
    grew = false;
    for (const f of files) {
      if (reaches.has(f)) continue;
      // The built program (BIN) is code, which an owner record or a draft does not change.
      if (edges.get(f).some((e) => e.to !== undefined && reaches.has(e.to) && e.names.some((n) => n !== 'BIN'))) {
        reaches.add(f);
        grew = true;
      }
    }
  }
  return { files, text, reaches };
}

/**
 * The rule: the test files that reach this repository's root, by naming it or by importing
 * something other than the built program from a file that does. The test step's own exclude
 * leaves out the folder the suite never runs, in every class.
 */
export function selectedTests(root = JUDGE) {
  return [...reachingFiles(root).reaches].filter((f) => f.startsWith('tests/') && f.endsWith('.test.ts')).sort();
}

/** A call of node:fs whose path is a relative literal, so read from the working folder: the root. */
const RELATIVE_FS =
  /\b(readFileSync|writeFileSync|appendFileSync|existsSync|readdirSync|statSync|lstatSync|cpSync|copyFileSync|rmSync|mkdirSync|readFile|writeFile|readdir|stat|opendirSync|accessSync|realpathSync)\(\s*$/;

/**
 * The string literals of a source file that are written in its code, each with the code before
 * it; literals inside other literals (a fixture's code) and comments are not code. A rough lexer:
 * a template's `${...}` is read as part of the template.
 */
function codeLiterals(source) {
  const found = [];
  let code = '';
  for (let i = 0; i < source.length; ) {
    const c = source[i];
    if (c === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      i = end === -1 ? source.length : end;
    } else if (c === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end === -1 ? source.length : end + 2;
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < source.length && source[j] !== c) j += source[j] === '\\' ? 2 : 1;
      found.push({ before: code.slice(-200), text: source.slice(i + 1, j) });
      code += ' "" ';
      i = j + 1;
    } else {
      code += c;
      i += 1;
    }
  }
  return found;
}

/** Whether a file reads a path relative to the working folder with node:fs. */
const readsRelative = (text) =>
  codeLiterals(text).some(({ before, text: path }) => RELATIVE_FS.test(before) && path !== '' && !path.startsWith('/') && !path.startsWith('$'));

/** The files under tests/ that reach the root by another form, and that the rule does not see as reaching it. */
export function otherReaches(root = JUDGE) {
  const { files, text, reaches } = reachingFiles(root);
  return files.filter((f) => !reaches.has(f) && readsRelative(text.get(f))).sort();
}

// ---------------------------------------------------------------------------------------------
// The class.

function git(args, input) {
  const r = spawnSync('git', args, { encoding: 'buffer', maxBuffer: 1 << 30, ...(input === undefined ? {} : { input }) });
  return { ok: r.status === 0, out: r.stdout ?? Buffer.alloc(0), err: (r.stderr ?? Buffer.alloc(0)).toString().trim() };
}
const text = (args) => {
  const r = git(args);
  return r.ok ? r.out.toString().trim() : undefined;
};

class Unreadable extends Error {}

/** The commit the paths are compared with: the merge base of a pull request, main before a push. */
function baseCommit(event, base) {
  if (event === 'pull_request') {
    const mergeBase = base ? text(['merge-base', base, 'HEAD']) : undefined;
    if (!mergeBase) throw new Unreadable(`no merge base of ${base || 'an empty base'} and the pull request`);
    return mergeBase;
  }
  if (event === 'push') {
    if (!/^[0-9a-f]{40}$/.test(base ?? '') || /^0+$/.test(base)) throw new Unreadable(`the commit before the push is ${base ? 'all zeros or no commit name' : 'empty'}`);
    if (!git(['cat-file', '-e', `${base}^{commit}`]).ok) throw new Unreadable('the commit before the push is not in the checkout');
    if (!git(['merge-base', '--is-ancestor', base, 'HEAD']).ok) throw new Unreadable('the commit before the push is no ancestor of the pushed commit');
    return base;
  }
  throw new Unreadable(`unknown event ${event}`);
}

/** The changed entries between two commits, renames as a removal and an addition. */
function changedEntries(base) {
  const r = git(['diff', '--raw', '-z', '--no-renames', '--no-abbrev', base, 'HEAD']);
  if (!r.ok) throw new Unreadable(r.err || 'git diff failed');
  const parts = r.out.toString().split('\0');
  const entries = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const m = parts[i].match(/^:(\d{6}) (\d{6}) ([0-9a-f]+) ([0-9a-f]+) ([A-Z])\d*$/);
    if (!m) throw new Unreadable(`an entry of the diff does not read: ${parts[i]}`);
    entries.push({ oldMode: m[1], newMode: m[2], oldSha: m[3], newSha: m[4], status: m[5], path: parts[i + 1] });
  }
  return entries;
}

const blob = (sha) => {
  const r = git(['cat-file', 'blob', sha]);
  if (!r.ok) throw new Unreadable(`a file of the diff does not read: ${r.err}`);
  return r.out;
};

/**
 * The ivk/ folder of a commit, written into a temporary folder from its blobs as committed: no
 * attribute, filter or line-end conversion applies (git archive would apply them). Returns the
 * paths that are no regular file (a link, a submodule), which are not written.
 */
function extract(rev, into) {
  const tree = git(['ls-tree', '-r', '-z', '--full-tree', rev, '--', 'ivk']);
  if (!tree.ok) throw new Unreadable(`ivk/ of ${rev} could not be listed: ${tree.err}`);
  const files = [];
  const other = [];
  for (const line of tree.out.toString().split('\0').filter(Boolean)) {
    const m = line.match(/^(\d{6}) (\w+) ([0-9a-f]+)\t(.+)$/s);
    if (!m) throw new Unreadable(`an entry of ivk/ of ${rev} does not read: ${line}`);
    if (m[2] === 'blob' && REGULAR.has(m[1])) files.push({ sha: m[3], path: m[4] });
    else other.push(m[4]);
  }
  if (files.length === 0) return other;
  const batch = git(['cat-file', '--batch'], Buffer.from(`${files.map((f) => f.sha).join('\n')}\n`));
  if (!batch.ok) throw new Unreadable(`ivk/ of ${rev} could not be read: ${batch.err}`);
  let at = 0;
  for (const file of files) {
    const header = batch.out.indexOf(0x0a, at);
    const m = batch.out.subarray(at, header).toString().match(/^([0-9a-f]+) blob (\d+)$/);
    if (!m || m[1] !== file.sha) throw new Unreadable(`a file of ivk/ of ${rev} does not read: ${file.path}`);
    const size = Number(m[2]);
    const target = join(into, file.path);
    if (relative(into, target).startsWith('..')) throw new Unreadable(`a path of ivk/ of ${rev} leaves its folder: ${file.path}`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, batch.out.subarray(header + 1, header + 1 + size));
    at = header + 1 + size + 1;
  }
  return other;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Why an entry is no owner record, or undefined when it is one. */
function notOwnerRecord(entry) {
  const { path, status, oldMode, newMode } = entry;
  if (status !== 'M' || oldMode !== newMode || !REGULAR.has(newMode)) return `${path} is not an edited regular file`;
  if (path === LEDGER) {
    const before = blob(entry.oldSha);
    const after = blob(entry.newSha);
    const appended =
      after.length > before.length && after.subarray(0, before.length).equals(before) && (before.length === 0 || before.at(-1) === 0x0a);
    return appended ? undefined : `${path} changes a line that is on the base branch`;
  }
  const m = path.match(CHANGE_PATH);
  if (!m || m[1] === 'archive' || m[2] !== 'change.yaml') return `${path} is no change.yaml of an open change`;
  let before;
  let after;
  try {
    before = parse(blob(entry.oldSha).toString());
    after = parse(blob(entry.newSha).toString());
  } catch {
    return `${path} does not read as YAML`;
  }
  const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!isRecord(before) || !isRecord(after)) return `${path} does not read as a change`;
  const rest = (doc) => Object.fromEntries(Object.entries(doc).filter(([k]) => k !== 'approvals' && k !== 'reviews'));
  if (!same(rest(before), rest(after))) return `${path} changes more than its approvals and reviews`;
  for (const key of ['approvals', 'reviews']) {
    const was = before[key] ?? [];
    const now = after[key] ?? [];
    if (!Array.isArray(was) || !Array.isArray(now) || now.length < was.length || !same(now.slice(0, was.length), was)) {
      return `${path} changes or removes an entry of ${key}`;
    }
  }
  return undefined;
}

/** Why an entry is no draft path, before its gates are read; undefined when it may be one. */
function notDraftPath(entry) {
  const { path, status, oldMode, newMode } = entry;
  const m = path.match(CHANGE_PATH);
  if (!m) return `${path} is not in the folder of an open change`;
  if (m[1] === 'archive') return `${path} is in the archive`;
  const name = path.split('/').at(-1);
  if (RECORDS.has(name.toLowerCase())) return `${path} is the change's ${name}`;
  // Attributes change how git gives files out, so what is read could differ from what is committed.
  if (name.toLowerCase() === '.gitattributes') return `${path} is a git attributes file`;
  if (!['A', 'M', 'D'].includes(status) || ![oldMode, newMode].every((mode) => mode === ABSENT || REGULAR.has(mode))) {
    return `${path} is not a regular file`;
  }
  return undefined;
}

/** Read gates with the judge's build, as the guard does: the risk policy and the archives are the base's. */
function gateReader(runGate, baseDir, headDir, notRegular) {
  const cache = new Map();
  return (side, id) => {
    const key = `${side}:${id}`;
    if (cache.has(key)) return cache.get(key);
    const dir = side === 'base' ? baseDir : headDir;
    let answer;
    const odd = notRegular[side].find((path) => path.startsWith(`ivk/changes/${id}/`));
    if (odd !== undefined) answer = { state: 'unreadable', why: `${odd} is no regular file` };
    else if (!existsSync(join(dir, 'ivk', 'changes', id))) answer = { state: 'closed' };
    else if (unboundApproval(join(dir, 'ivk', 'changes', id, 'change.yaml'))) {
      // Such an approval is read against git history, which the copies here do not have.
      answer = { state: 'unreadable', why: 'an intent approval records no bound items' };
    } else {
      try {
        const r = runGate({ cwd: dir, change: id, step: 'intent', json: true, policyFrom: [baseDir], archives: baseDir });
        const out = JSON.parse(r.stdout);
        if (r.exitCode === 0 && out.open === true) answer = { state: 'open', why: typeof out.note === 'string' ? out.note : 'approved' };
        else if (r.exitCode === 1 && out.open === false) answer = { state: 'closed' };
        else answer = { state: 'unreadable', why: 'no answer' };
      } catch (cause) {
        answer = { state: 'unreadable', why: String(cause?.message ?? cause).split('\n')[0] };
      }
    }
    cache.set(key, answer);
    return answer;
  };
}

/**
 * Whether the gate of a change would be read against git history: an intent approval with a base
 * and without its bound items, on a change whose intent is a delta (an intent folder with
 * delta.md and no intent.md). The copies read here have no history.
 */
function unboundApproval(file) {
  if (!existsSync(file)) return false;
  const intents = join(dirname(file), 'intents');
  const delta =
    existsSync(intents) &&
    readdirSync(intents, { withFileTypes: true }).some(
      (e) => e.isDirectory() && existsSync(join(intents, e.name, 'delta.md')) && !existsSync(join(intents, e.name, 'intent.md')),
    );
  if (!delta) return false;
  try {
    const doc = parse(readFileSync(file, 'utf8'));
    const approvals = Array.isArray(doc?.approvals) ? doc.approvals : [];
    return approvals.some((a) => a !== null && typeof a === 'object' && a.step === 'intent' && typeof a.base === 'string' && !('bound' in a));
  } catch {
    return false;
  }
}

const WHERE = { base: 'on the base branch', head: 'in the pull request' };

/** Why a change's gates make an entry code, or undefined when the gate is closed on both sides. */
function gateReason(gate, path, id) {
  for (const side of ['base', 'head']) {
    const g = gate(side, id);
    if (g.state === 'unreadable') return `${path}: the intent gate of change ${id} could not be read ${WHERE[side]} (${g.why})`;
    if (g.state === 'open') return `${path}: the intent gate of change ${id} is open ${WHERE[side]} (${g.why})`;
  }
  return undefined;
}

/** The class of HEAD against `base`, with the first reason for code. */
export async function decide({ event, base }) {
  let mergeBase;
  let entries;
  try {
    mergeBase = baseCommit(event, base);
    entries = changedEntries(mergeBase);
  } catch (cause) {
    if (cause instanceof Unreadable) return { kind: 'code', why: `the paths could not be read (${cause.message})` };
    throw cause;
  }
  if (entries.length === 0) return { kind: 'code', why: 'no path changed' };

  const temp = mkdtempSync(join(tmpdir(), 'ivk-scope-'));
  try {
    const baseDir = join(temp, 'base');
    const headDir = join(temp, 'head');
    for (const dir of [baseDir, headDir]) mkdirSync(dir);
    const notRegular = { base: extract(mergeBase, baseDir), head: extract('HEAD', headDir) };
    const { runGate } = await import(new URL('../dist/commands/gate.js', import.meta.url).href);
    const gate = gateReader(runGate, baseDir, headDir, notRegular);

    // Owner record: only added approvals, reviews and ledger lines, and no gate it closes.
    const ownerReasons = entries.map(notOwnerRecord);
    if (ownerReasons.every((why) => why === undefined)) {
      for (const { path } of entries) {
        const id = path.match(CHANGE_PATH)?.[1];
        if (id === undefined) continue;
        const [was, now] = [gate('base', id), gate('head', id)];
        if (was.state === 'unreadable' || now.state === 'unreadable') return { kind: 'code', why: `${path}: the intent gate of change ${id} could not be read (${(was.why ?? now.why) || 'no answer'})` };
        if (was.state === 'open' && now.state !== 'open') return { kind: 'code', why: `${path} closes the intent gate of change ${id}` };
      }
      return { kind: 'owner-record', why: 'only approvals, reviews and ledger lines are added' };
    }

    // Draft: every path in the folder of a change whose gate is closed on both sides.
    for (const [i, entry] of entries.entries()) {
      const why = notDraftPath(entry) ?? gateReason(gate, entry.path, entry.path.match(CHANGE_PATH)[1]);
      if (why !== undefined && ownerReasons[i] !== undefined) return { kind: 'code', why };
    }
    for (const entry of entries) {
      const why = notDraftPath(entry) ?? gateReason(gate, entry.path, entry.path.match(CHANGE_PATH)[1]);
      if (why !== undefined) return { kind: 'code', why: `${why}, beside an owner record` };
    }
    return { kind: 'draft', why: 'only folders of changes whose intent gate is closed are changed' };
  } catch (cause) {
    if (cause instanceof Unreadable) return { kind: 'code', why: `the paths could not be read (${cause.message})` };
    throw cause;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const LABEL = { 'owner-record': 'owner record', draft: 'draft', code: 'code' };

/** The class, with the test selection for a skipped run; a selection that cannot be made is code. */
export function outcome(decision, tests) {
  if (decision.kind === 'code') return { ...decision, line: `code: ${decision.why}; nothing is skipped` };
  const bad = tests.find((path) => !SAFE_PATH.test(path));
  if (tests.length === 0 || bad !== undefined) {
    const why = bad === undefined ? 'no test reads this repository' : `a test path cannot be passed to the suite: ${JSON.stringify(bad)}`;
    return { kind: 'code', why, line: `code: ${why}; nothing is skipped` };
  }
  return {
    ...decision,
    tests,
    line:
      `${LABEL[decision.kind]}: ${decision.why}; skipped: the rest of the suite and the canonical verify (verify --results), ` +
      `so this run answers no canonical check; the base branch\u2019s answers stand. ` +
      `Run: validate, ledger --check, the guard and the ${tests.length} tests that read this repository`,
  };
}

function report(result) {
  const env = process.env;
  const skip = result.kind !== 'code';
  if (env.GITHUB_ENV && skip) appendFileSync(env.GITHUB_ENV, `IVK_CI_TESTS=${result.tests.join(' ')}\n`);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `### CI class: ${LABEL[result.kind]}\n\n${result.line}\n`);
  // Last, so that a run stopped before here skips nothing.
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `class=${result.kind}\nskip=${skip}\n`);
  process.stdout.write(`::notice title=CI class::${result.line}\n`);
}

function argument(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? undefined : (args[at + 1] ?? '');
}

async function main(args) {
  const event = argument(args, '--event');
  const base = argument(args, '--base');
  if (event === undefined || base === undefined) {
    process.stderr.write('usage: ci-scope.mjs --event <pull_request|push> --base <rev>\n');
    return 2;
  }
  const decision = await decide({ event, base });
  report(outcome(decision, decision.kind === 'code' ? [] : selectedTests(JUDGE)));
  return 0;
}

if (process.argv[1] !== undefined && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (cause) => {
      process.stderr.write(`ci-scope: ${cause?.stack ?? cause}\n`);
      process.exit(1);
    },
  );
}
