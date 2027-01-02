#!/usr/bin/env node
// The tools whose reinstall into this repository's .claude/settings.json is pending
// (tests/hooks/pending-reinstall.json; hook-reinstall-lag, docs/ci.md#a-pending-hook-reinstall).
//
//   node scripts/pending-reinstall.mjs                 a warning annotation per overdue entry; exit 0
//   node scripts/pending-reinstall.mjs --base <ref>    also exit 1 when the base's list has an
//                                                      overdue entry and this branch does hook work
//                                                      without leaving the list empty, or when this
//                                                      branch gives a listed tool a later date than
//                                                      the base's (pending-reinstall-renewal), drops a
//                                                      listed tool its settings do not name, or lists
//                                                      a new tool more than 14 days ahead
//                                                      (pending-reinstall-judge)
//
// On a pull request CI runs the base branch's copy of this script, built by the class
// step, with the pull request's checkout as the working folder: the list, the settings and
// the diff are read from there, the code that judges them is the base's.
//
// Exit 2 when the list cannot be read or git fails.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hookConfigFiles } from '../dist/hooks/installed.js';
import { readBase } from '../dist/guard/base-ref.js';

export const LIST = 'tests/hooks/pending-reinstall.json';
const ADAPTER = 'adapters/claude-code/index.mjs';
const SETTINGS = '.claude/settings.json';
const MAX_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

/** A calendar date as YYYY-MM-DD; a day its month lacks (2026-02-31, which Date.parse rolls over) is none. */
const isDate = (text) => {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text;
};
const addDays = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/** The entries of a list whose date has passed, or whose date is not a date (it cannot be known to be due later). */
export const overdue = (list, now) => list.filter((entry) => !isDate(entry?.until) || entry.until < now);

/** How an overdue entry's date reads in a message. */
const due = (entry) => (isDate(entry?.until) ? `by ${entry.until}` : `by ${JSON.stringify(entry?.until)}, which is not a date`);

/**
 * The soundness rule: each listed tool is listed once, is one the adapter checks and the
 * settings lack, with a date at most 14 days after `today` (a date that has passed is sound), and every
 * checked tool the settings lack is listed. One line per problem; empty when sound.
 */
export function checkList(list, { checked, settings, today: now }) {
  if (!Array.isArray(list)) return [`${LIST}: not a list`];
  const problems = [];
  const checkedSet = new Set(checked);
  const settingsSet = new Set(settings);
  const latest = addDays(now, MAX_DAYS);
  const seen = new Set();
  for (const entry of list) {
    const tool = typeof entry?.tool === 'string' ? entry.tool : JSON.stringify(entry);
    if (typeof entry?.tool !== 'string') problems.push(`${tool}: an entry names no tool`);
    else if (seen.has(tool)) problems.push(`${tool}: listed more than once; keep one entry`);
    else if (!checkedSet.has(tool)) problems.push(`${tool}: not a tool the adapter checks`);
    else if (settingsSet.has(tool)) problems.push(`${tool}: the settings already name it; take it off the list`);
    if (typeof entry?.tool === 'string') seen.add(tool);
    if (!isDate(entry?.until)) problems.push(`${tool}: until ${JSON.stringify(entry?.until)} is not a date (YYYY-MM-DD)`);
    else if (entry.until > latest) problems.push(`${tool}: until ${entry.until} is more than ${MAX_DAYS} days ahead (latest ${latest})`);
  }
  const listed = new Set(list.map((entry) => entry?.tool));
  for (const tool of checked) {
    if (!settingsSet.has(tool) && !listed.has(tool)) {
      problems.push(`${tool}: the adapter checks it and the settings lack it, but ${LIST} does not list it`);
    }
  }
  return problems;
}

/** Whether a changed path is hook work: a hook file, the Claude Code adapter or the list. */
export function hookWork(path) {
  return path === ADAPTER || path === LIST || hookConfigFiles().includes(path);
}

/**
 * The tools a settings file's Intent Verification Kit tool-call hook entry names: every
 * `PreToolUse` entry whose command ends in ` hook claude-code pre-tool-use`. Settings that
 * cannot be read name no tool.
 */
export function settingsTools(text) {
  let settings;
  try {
    settings = JSON.parse(text);
  } catch {
    return [];
  }
  const entries = Array.isArray(settings?.hooks?.PreToolUse) ? settings.hooks.PreToolUse : [];
  const tools = new Set();
  for (const entry of entries) {
    const ours = Array.isArray(entry?.hooks) && entry.hooks.some((hook) => typeof hook?.command === 'string' && / hook claude-code pre-tool-use$/.test(hook.command));
    if (!ours || typeof entry.matcher !== 'string') continue;
    for (const name of entry.matcher.split('|')) tools.add(name.trim());
  }
  return [...tools];
}

/**
 * The rules for a pull request, one line per problem; empty when it passes. The overdue
 * rule: when the base's list has an overdue entry and the pull request changes a hook file,
 * the adapter or the list without leaving the list empty, one line per overdue tool. The
 * renewal rule (laterRule): no listed tool's date moves later than the base's. The listed
 * rule (listedRule): a tool the base lists stays listed until `settings`, the tools the pull
 * request's settings name, include it. The new-entry rule (newRule): a tool the base gives
 * no date is due within 14 days of `today`.
 */
export function judgePull({ baseList, headList, changed, today: now, settings = [] }) {
  return [
    ...overdueRule({ baseList, headList, changed, today: now }),
    ...laterRule({ baseList, headList }),
    ...listedRule({ baseList, headList, settings }),
    ...newRule({ baseList, headList, today: now }),
  ];
}

/** The base's earliest date for each tool it lists with a date. */
function bounds(baseList) {
  const bound = new Map();
  for (const entry of Array.isArray(baseList) ? baseList : []) {
    if (typeof entry?.tool !== 'string' || !isDate(entry?.until)) continue;
    const known = bound.get(entry.tool);
    if (known === undefined || entry.until < known) bound.set(entry.tool, entry.until);
  }
  return bound;
}

/**
 * The listed rule (pending-reinstall-judge): a tool the base's list names stays on the
 * pull request's list until the pull request's settings name it, so it is never listed
 * afresh with a new date. One line per dropped tool; empty otherwise.
 */
export function listedRule({ baseList, headList, settings = [] }) {
  const listed = new Set((Array.isArray(headList) ? headList : []).map((entry) => entry?.tool));
  const named = new Set(settings);
  const tools = new Set((Array.isArray(baseList) ? baseList : []).map((entry) => entry?.tool).filter((tool) => typeof tool === 'string'));
  return [...tools]
    .filter((tool) => !listed.has(tool) && !named.has(tool))
    .map(
      (tool) =>
        `${tool} is listed on the base, and this pull request takes it off ${LIST} while ${SETTINGS} does not name it: ` +
        `a pending tool stays listed until the reinstall. Keep its entry, or reinstall the settings (ivk hooks install).`,
    );
}

/**
 * The new-entry rule (pending-reinstall-judge): an entry for a tool the base's list gives no
 * date has a date at most 14 days after `today`. One line per such entry; empty otherwise.
 */
export function newRule({ baseList, headList, today: now }) {
  const bound = bounds(baseList);
  const latest = addDays(now, MAX_DAYS);
  const problems = [];
  for (const entry of Array.isArray(headList) ? headList : []) {
    if (typeof entry?.tool !== 'string' || bound.has(entry.tool)) continue;
    if (!isDate(entry?.until)) {
      problems.push(`${entry.tool} is listed by this pull request until ${JSON.stringify(entry?.until)}, which is not a date (YYYY-MM-DD).`);
    } else if (entry.until > latest) {
      problems.push(`${entry.tool} is listed by this pull request until ${entry.until}, more than ${MAX_DAYS} days ahead (latest ${latest}).`);
    }
  }
  return problems;
}

/**
 * The renewal rule (pending-reinstall-renewal): for a tool the base lists with a date, no
 * entry of the pull request's list gives it a later date, or one that is not a date. The
 * base's earliest date for a tool binds. One line per such entry; empty otherwise.
 */
export function laterRule({ baseList, headList }) {
  const bound = bounds(baseList);
  const problems = [];
  for (const entry of Array.isArray(headList) ? headList : []) {
    const base = typeof entry?.tool === 'string' ? bound.get(entry.tool) : undefined;
    if (base === undefined) continue;
    if (!isDate(entry?.until)) {
      problems.push(
        `${entry.tool} is listed until ${base} on the base, and this pull request gives it ${JSON.stringify(entry?.until)}, ` +
          `which is not a date: a pending reinstall's date cannot move later. Keep ${base} or an earlier date.`,
      );
    } else if (entry.until > base) {
      problems.push(
        `${entry.tool} is listed until ${base} on the base, and this pull request moves it to ${entry.until}: ` +
          `a pending reinstall's date cannot move later. Keep ${base} or an earlier date.`,
      );
    }
  }
  return problems;
}

/** The overdue rule: hook work that leaves the list non-empty while the base has an overdue entry. */
function overdueRule({ baseList, headList, changed, today: now }) {
  const late = overdue(baseList, now);
  if (late.length === 0) return [];
  const work = changed.filter(hookWork);
  if (work.length === 0 || headList.length === 0) return [];
  return late.map(
    (entry) =>
      `${entry?.tool} was to be reinstalled ${due(entry)}: this pull request changes ${work.join(', ')} ` +
      `but leaves ${LIST} non-empty. Reinstall the settings (ivk hooks install) and empty the list, or leave those files alone.`,
  );
}

function parse(text, where) {
  const list = JSON.parse(text);
  if (!Array.isArray(list)) throw new Error(`${where}: not a JSON list`);
  return list;
}

function main(argv) {
  const at = argv.indexOf('--base');
  const base = at === -1 ? undefined : argv[at + 1];
  if (at !== -1 && (base === undefined || base.startsWith('-'))) {
    console.error('usage: node scripts/pending-reinstall.mjs [--base <ref>]');
    return 2;
  }
  const now = today();
  let headList;
  try {
    headList = existsSync(LIST) ? parse(readFileSync(LIST, 'utf8'), LIST) : [];
  } catch (error) {
    console.error(`pending-reinstall: cannot read ${LIST}: ${error.message}`);
    return 2;
  }
  for (const entry of overdue(headList, now)) {
    console.log(
      `::warning title=Hook reinstall overdue::${entry?.tool} was to be added to .claude/settings.json ${due(entry)}: ` +
        `run ivk hooks install and empty ${LIST} in a pull request of its own.`,
    );
  }
  if (base === undefined) return 0;

  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  // strict-base: the base is read as exactly the ref its name means, and git is given its commit.
  const read = readBase((args) => {
    try {
      return git(...args);
    } catch {
      return null;
    }
  }, base);
  if (!read.ok) {
    console.error(`pending-reinstall: ${read.problem}: ${read.fix}`);
    return 2;
  }
  const commit = read.commit;
  let baseList;
  let changed;
  try {
    const files = git('ls-tree', '-r', '--name-only', commit, '--', LIST).trim();
    baseList = files === '' ? [] : parse(git('show', `${commit}:${LIST}`), `${base}:${LIST}`);
    changed = git('diff', '--name-only', `${commit}...HEAD`).split('\n').filter((line) => line !== '');
  } catch (error) {
    console.error(`pending-reinstall: ${String(error.stderr || error.message).trim()}`);
    return 2;
  }
  const settings = existsSync(SETTINGS) ? settingsTools(readFileSync(SETTINGS, 'utf8')) : [];
  const late = overdueRule({ baseList, headList, changed, today: now });
  const moved = laterRule({ baseList, headList });
  const dropped = listedRule({ baseList, headList, settings });
  const fresh = newRule({ baseList, headList, today: now });
  for (const problem of late) console.error(`::error title=Hook reinstall overdue::${problem}`);
  for (const problem of moved) console.error(`::error title=Hook reinstall date moved later::${problem}`);
  for (const problem of dropped) console.error(`::error title=Hook reinstall taken off the list::${problem}`);
  for (const problem of fresh) console.error(`::error title=Hook reinstall listed too far ahead::${problem}`);
  return late.length + moved.length + dropped.length + fresh.length === 0 ? 0 : 1;
}

/** Whether this file is the script node was started with, also through a linked path. */
function isMain() {
  if (process.argv[1] === undefined) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  process.exitCode = main(process.argv.slice(2));
}
