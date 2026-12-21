// risk-policy-origin: `risk.<class>.request: required` limits every opener of the intent gate
// other than a person to a change that names an owner's request. GitHub is a stand-in here:
// the guard is handed the facts, and nothing reaches a hosting service.
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../src/commands/archive.js';
import { runGate } from '../src/commands/gate.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runLedger } from '../src/commands/ledger.js';
import { runLoop } from '../src/commands/loop.js';
import { runStatus } from '../src/commands/status.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import { guard } from '../src/guard/guard.js';
import { installHooks, WORKFLOW } from '../src/hooks/installed.js';
import { checkWrite } from '../src/hooks/rules.js';
import { approveIntentAs } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from './helpers/project.js';
import { onMain, repo } from './helpers/remote.js';
import { withCurrentReadme } from './helpers/readme.js';
import { passingRunner } from './helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

const NOW = new Date('2026-12-20T12:00:00.000Z');
const OWNER = 'owner-one';
const AGENT = 'agent-bot';
const REPO = 'acme/tool';
const CONFIG = 'ivk/config.yaml';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

const POLICY = `version: 1\ndefault_risk: standard\nowners: ["${OWNER}"]\nrisk:\n  standard:\n    intent: policy\n`;
const REQUIRED = `${POLICY}    request: required\n`;

const gate = (root: string, id: string) => runGate({ cwd: root, change: id, step: 'intent' });
const changeYaml = (root: string, id: string) => parse(readFileSync(join(root, 'ivk/changes', id, 'change.yaml'), 'utf8')) as Record<string, unknown>;
const lineOf = (root: string, id: string) =>
  readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>)
    .find((l) => l.id === id && l.type === 'archive')!;

function copyOf(root: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-request-head-')));
  cpSync(root, copy, { recursive: true });
  return copy;
}

const LABELLED = '2026-12-20T10:00:10Z';

interface Facts {
  kind: 'Issue' | 'PullRequest' | null;
  repository: string;
  baseRepository: string;
  title: string;
  createdAt: string;
  state: 'OPEN' | 'CLOSED';
  stateReason: string | null;
  labels: string[];
  label: { createdAt: string; updatedAt: string } | null;
  events: Array<{ type: 'labeled' | 'unlabeled'; label: string; actor: string; at: string }>;
  edits: Array<{ what: 'title' | 'text'; actor: string; at: string }>;
}

/** An issue an agent filed for `id`, which the owner then marked. */
const marked = (id = 'c1', over: Partial<Facts> = {}): Facts => ({
  kind: 'Issue',
  repository: REPO,
  baseRepository: REPO,
  title: `${id}: do the thing the owner asked for`,
  createdAt: '2026-12-20T10:00:00Z',
  state: 'OPEN',
  stateReason: null,
  labels: ['ivk-request'],
  label: { createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:00:00Z' },
  events: [{ type: 'labeled', label: 'ivk-request', actor: OWNER, at: LABELLED }],
  edits: [],
  ...over,
});

type Ask = (number: number) => Facts | { unknown: string };

/** The guard on a pull request that changes the spec of `id`, with GitHub answering `ask`. */
function judged(files: Record<string, string>, config: string, edit: (head: string) => void, ask: Ask) {
  const base = project(files, config);
  const head = copyOf(base);
  edit(head);
  const asked: number[] = [];
  const r = guard({
    base,
    head,
    askRequest: (n: number) => {
      asked.push(n);
      return ask(n);
    },
  } as Parameters<typeof guard>[0]);
  return { ...r, asked };
}

const specEdit = (id: string) => (head: string) => write(head, { [`ivk/changes/${id}/specs/cap/spec.md`]: `${SPEC_OK}\n` });
const withRequest = (id = 'c1', n = 12, extra = '') => flow2Files(id, { extra: `request: ${n}\n${extra}` });
const requestFindings = (violations: string[]) => violations.filter((v) => /request #\d+/.test(v));

test('risk-policy-origin: a change with a request opens by the policy', () => {
  const root = project(withRequest(), REQUIRED);
  const g = gate(root, 'c1');
  expect(g.exitCode, g.stdout).toBe(0);
  expect(g.stdout).toContain('request #12');
  expect(g.stdout).toContain('the guard checks');
  // status, loop and archive agree with the gate.
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).gates.intent.open).toBe(true);
  expect(runLoop({ cwd: root, change: 'c1' }).exitCode).toBe(1);
});

test('risk-policy-origin: a change without a request waits for a person', () => {
  const root = project(flow2Files('c1'), REQUIRED);
  const g = gate(root, 'c1');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('risk.standard.request');
  expect(g.stdout).toContain('ivk approve c1');
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).gates.intent.open).toBe(false);
  expect(runLoop({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(1);
  // A person opens it, request or not.
  approveIntentAs(root, 'c1');
  const after = gate(root, 'c1');
  expect(after.exitCode, after.stdout).toBe(0);
  expect(after.stdout).toContain('approved by');
});

test("risk-policy-origin: a person's step still waits with a request", () => {
  const config = `version: 1\ndefault_risk: standard\nowners: ["${OWNER}"]\nrisk:\n  high:\n    intent: policy\n    request: required\n`;
  const statement = 'risk_statements:\n  - capability: cap\n    from: high\n    to: standard\n    reason: "Text only."\n';
  const root = project(
    {
      'ivk/intents/cap/intent.md': HIGH_INTENT,
      'ivk/intents/cap/spec.md': SPEC_OK,
      'ivk/intents/cap/capability.yaml': 'risk: high\n',
      ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, extra: `request: 12\n${statement}` }),
    },
    config,
  );
  const g = gate(root, 'c1');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('risk statement');
  expect(g.stdout).toContain('ivk approve c1');
  // Without the statement the same request opens it.
  const plain = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, extra: 'request: 12\n' }), config);
  const opened = gate(plain, 'c1');
  expect(opened.exitCode, opened.stdout).toBe(0);
  expect(opened.stdout).toContain('request #12');
});

test('risk-policy-origin: validate reports a request key that cannot work', () => {
  const config = 'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    request: always\n  low:\n    request: required\n';
  const root = project(flow2Files('c1', { extra: 'request: twelve\n' }), config);
  withCurrentReadme(root);
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/ivk\/config\.yaml:5 error risk-policy-invalid risk\.standard\.request "always" is not required/);
  expect(r.stdout).toMatch(/ivk\/config\.yaml:7 error risk-policy-invalid risk\.low\.request: required needs owners/);
  expect(r.stdout).toMatch(/ivk\/changes\/c1\/change\.yaml:\d+ error request-invalid request "twelve" is not an issue number/);
});

test('risk-policy-origin: an issue an owner marked counts', () => {
  const r = judged(withRequest(), REQUIRED, specEdit('c1'), () => marked());
  expect(r.asked).toEqual([12]);
  expect(r.violations).toEqual([]);
});

test('risk-policy-origin: an item that is no issue of the base repository is no request', () => {
  const cases: Facts[] = [
    marked('c1', { kind: 'PullRequest', events: [{ type: 'labeled', label: 'ivk-request', actor: OWNER, at: LABELLED }] }),
    marked('c1', { repository: 'elsewhere/moved' }),
    marked('c1', { kind: null }),
  ];
  for (const facts of cases) {
    const r = judged(withRequest(), REQUIRED, specEdit('c1'), () => facts);
    const found = requestFindings(r.violations);
    expect(found, JSON.stringify(facts)).toHaveLength(1);
    expect(found[0]).toContain('no issue of the base repository');
    expect(found[0]).toContain('ivk approve c1');
  }
});

test('risk-policy-origin: a request that does not count is a finding', () => {
  const queue = (head: string) => write(head, { 'ivk/changes/c1/queued.yaml': 'queued: true\n' });
  const later = '2026-12-20T11:00:00Z';
  const cases: Array<[Facts, string]> = [
    [marked('c1', { events: [{ type: 'labeled', label: 'ivk-request', actor: AGENT, at: LABELLED }] }), "the owner's labelling does not stand"],
    [
      marked('c1', {
        labels: [],
        events: [
          { type: 'labeled', label: 'ivk-request', actor: OWNER, at: LABELLED },
          { type: 'unlabeled', label: 'ivk-request', actor: OWNER, at: later },
        ],
      }),
      "the owner's labelling does not stand",
    ],
    [marked('c1', { edits: [{ what: 'text', actor: AGENT, at: later }] }), `${AGENT} changed its text`],
    [marked('c1', { edits: [{ what: 'title', actor: AGENT, at: later }] }), `${AGENT} changed its title`],
    [marked('c1', { state: 'CLOSED', stateReason: 'NOT_PLANNED' }), 'closed as not planned'],
  ];
  for (const [facts, words] of cases) {
    const r = judged(withRequest(), REQUIRED, queue, () => facts);
    const found = requestFindings(r.violations);
    expect(found.join('\n'), JSON.stringify(facts)).toContain(words);
  }
  // Closed as completed still counts: the change's own pull request may close it.
  const done = judged(withRequest(), REQUIRED, specEdit('c1'), () => marked('c1', { state: 'CLOSED', stateReason: 'COMPLETED' }));
  expect(requestFindings(done.violations)).toEqual([]);
});

test('risk-policy-origin: only a title that starts with the id names the change', () => {
  for (const title of ['c2: another change', 'c1-more: a longer id', 'Do the thing (c1: in the text only)', 'C1: case differs']) {
    const r = judged(withRequest(), REQUIRED, specEdit('c1'), () => marked('c1', { title }));
    const found = requestFindings(r.violations);
    expect(found, title).toHaveLength(1);
    expect(found[0]).toContain('title does not name the change');
  }
});

test("risk-policy-origin: only the owner's latest labelling under that name counts", () => {
  const later = '2026-12-20T11:00:00Z';
  const cases: Facts[] = [
    // Another login took the label off and put it on again.
    marked('c1', {
      events: [
        { type: 'labeled', label: 'ivk-request', actor: OWNER, at: LABELLED },
        { type: 'unlabeled', label: 'ivk-request', actor: AGENT, at: later },
        { type: 'labeled', label: 'ivk-request', actor: AGENT, at: '2026-12-20T11:00:05Z' },
      ],
    }),
    // A label named otherwise when the owner added it, renamed to ivk-request later.
    marked('c1', { label: { createdAt: '2026-12-01T09:00:00Z', updatedAt: later } }),
    // The ivk-request label renamed to another name after the owner added it.
    marked('c1', { labels: ['wontfix'], label: null }),
  ];
  for (const facts of cases) {
    const r = judged(withRequest(), REQUIRED, specEdit('c1'), () => facts);
    const found = requestFindings(r.violations);
    expect(found, JSON.stringify(facts)).toHaveLength(1);
    expect(found[0]).toContain("the owner's labelling does not stand");
  }
});

test('risk-policy-origin: a reopened request counts by its current state', () => {
  const r = judged(withRequest(), REQUIRED, specEdit('c1'), () => marked('c1', { state: 'OPEN', stateReason: 'REOPENED' }));
  expect(r.asked).toEqual([12]);
  expect(r.violations).toEqual([]);
});

test("risk-policy-origin: the guard judges the head's request on the change's pull requests only", () => {
  const counts = (n: number) => (n === 12 ? marked() : marked('c1', { events: [{ type: 'labeled', label: 'ivk-request', actor: AGENT, at: LABELLED }] }));
  // The request swapped for one that does not count: the head's is judged.
  const swapped = judged(
    withRequest(),
    REQUIRED,
    (head) => write(head, { 'ivk/changes/c1/change.yaml': readFileSync(join(head, 'ivk/changes/c1/change.yaml'), 'utf8').replace('request: 12', 'request: 13') }),
    counts,
  );
  expect(swapped.asked).toEqual([13]);
  expect(requestFindings(swapped.violations).join('\n')).toContain('request #13');
  // A pull request beside the change asks nothing.
  const beside = judged(withRequest(), REQUIRED, (head) => write(head, { 'README.md': 'more words\n' }), counts);
  expect(beside.asked).toEqual([]);
  expect(requestFindings(beside.violations)).toEqual([]);
});

test('risk-policy-origin: a request named twice', () => {
  const root = project(withRequest('c1'), REQUIRED);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  const archived = runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner });
  expect(archived.exitCode, archived.stdout + archived.stderr).toBe(0);
  const head = copyOf(root);
  write(head, flow2Files('c2', { extra: 'request: 12\n', capability: 'cap2' }));
  const g = gate(head, 'c2');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('c1');
  expect(g.stdout).toContain('ivk approve c2');
  const r = guard({ base: root, head, askRequest: () => marked('c2') } as Parameters<typeof guard>[0]);
  expect(requestFindings(r.violations).join('\n')).toContain('c1');
  withCurrentReadme(head);
  const v = runValidate({ cwd: head });
  expect(v.exitCode).toBe(1);
  expect(v.stdout).toContain('request-twice');
});

test("risk-policy-origin: an owner's later edit is a notice", () => {
  const r = judged(withRequest(), REQUIRED, specEdit('c1'), () =>
    marked('c1', { edits: [{ what: 'text', actor: OWNER, at: '2026-12-20T11:00:00Z' }] }),
  );
  expect(r.violations).toEqual([]);
  expect(r.notices.join('\n')).toMatch(/request #12/);
  expect(r.notices.join('\n')).toContain(`${OWNER}, a named owner, changed its text`);
});

test('risk-policy-origin: the instructions ask to quote the request', () => {
  const root = project({}, REQUIRED);
  const intent = runInstructions({ cwd: root, artefact: 'intent' }).stdout;
  expect(intent).toContain('Where risk.<class>.request is required');
  expect(intent).toContain('quote the request');
  expect(intent).toContain('*My call*');
  expect(intent).toContain('ivk-request');
});

test('risk-policy-origin: the record names the request', () => {
  const root = project({ ...withRequest('c1'), ...flow2Files('c3', { extra: 'request: 14\n', capability: 'cap3' }) }, REQUIRED);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  const records = changeYaml(root, 'c1').policy;
  expect(records).toEqual([{ step: 'intent', key: 'risk.standard.intent', value: 'policy', commit: null, request: 12 }]);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('request #12');
  expect(runStatus({ cwd: root }).stdout).toMatch(/c3\s+intent \(risk\.standard\.intent: policy, request #14\)/);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  const line = lineOf(root, 'c1');
  expect(line.policy).toEqual(records);
  const row = runLedger({ cwd: root }).stdout.split('\n').find((l) => l.startsWith('c1  '))!;
  expect(row).toContain('by policy, request #12');
  const json = JSON.parse(runLedger({ cwd: root, json: true }).stdout);
  expect(json.rows.find((r: { id: string }) => r.id === 'c1').request).toBe(12);
  // No record says a person or an owner asked.
  for (const text of [JSON.stringify(records), JSON.stringify(line.policy)]) {
    expect(text).not.toMatch(/human|owner|asked/);
    expect(text).not.toContain(OWNER);
  }
});

test('risk-policy-origin: dropping the request is a weaker policy', () => {
  // A pull request that adds the key is no finding.
  const base = project(flow2Files('waits'), POLICY);
  const head = copyOf(base);
  write(head, { [CONFIG]: REQUIRED });
  const added = guard({ base, head } as Parameters<typeof guard>[0]);
  expect(added.violations).toEqual([]);
  // Once it is merged, the change's gate waits for a person.
  const r = repo(flow2Files('waits'));
  onMain(r, { [CONFIG]: POLICY }, 'policy at standard');
  expect(gate(r.root, 'waits').exitCode).toBe(0);
  onMain(r, { [CONFIG]: REQUIRED }, 'a request is required');
  const g = gate(r.root, 'waits');
  expect(g.exitCode).toBe(1);
  expect(g.stdout).toContain('ivk approve waits');
  // A pull request that takes it off again is a finding without the owner's label.
  const strict = project(flow2Files('waits'), REQUIRED);
  const loose = copyOf(strict);
  write(loose, { [CONFIG]: POLICY });
  const dropped = guard({ base: strict, head: loose } as Parameters<typeof guard>[0]);
  expect(dropped.violations.join('\n')).toContain('standard: request required -> none');
  // Removing the whole risk: map drops it too.
  write(loose, { [CONFIG]: `version: 1\ndefault_risk: standard\nowners: ["${OWNER}"]\n` });
  expect(guard({ base: strict, head: loose } as Parameters<typeof guard>[0]).violations.join('\n')).toContain('request required -> none');
});

test('risk-policy-origin: the hook refuses dropping the request', () => {
  const root = project({}, REQUIRED);
  const refusal = checkWrite(root, join(root, CONFIG), POLICY);
  expect(refusal).toMatch(/^Refused: /);
  expect(refusal).toContain('risk.standard.request: required -> none');
  expect(refusal).toContain('weaker');
  // Adding it passes.
  const loose = project({}, POLICY);
  expect(checkWrite(loose, join(loose, CONFIG), REQUIRED)).toBeNull();
});

test('risk-policy-origin: without the request key nothing changes', () => {
  // The gate, its record and the instructions are those of today, a request: or not.
  const root = project({ ...withRequest('c1'), ...flow2Files('c2', { capability: 'cap2' }) }, POLICY);
  for (const id of ['c1', 'c2']) {
    const g = gate(root, id);
    expect(g.exitCode).toBe(0);
    expect(g.stdout).toBe(`${id} intent: open (by policy risk.standard.intent: policy)`);
    expect(runVerify({ cwd: root, change: id, runner: passingRunner, now: NOW }).exitCode).toBe(0);
    expect(changeYaml(root, id).policy).toEqual([{ step: 'intent', key: 'risk.standard.intent', value: 'policy', commit: null }]);
  }
  const plain = project({}, 'version: 1\ndefault_risk: standard\n');
  expect(runInstructions({ cwd: root, artefact: 'intent' }).stdout).toBe(runInstructions({ cwd: plain, artefact: 'intent' }).stdout);
  // The guard asks GitHub nothing, also on a pull request that changes the change.
  const r = judged(withRequest(), POLICY, specEdit('c1'), () => {
    throw new Error('GitHub was asked');
  });
  expect(r.asked).toEqual([]);
  expect(r.violations).toEqual([]);
  // The guard workflow is today's: contents and pull requests read, nothing about issues.
  const hooked = project({}, POLICY);
  installHooks(hooked, { command: 'npx --no-install ivk' });
  const workflow = parse(readFileSync(join(hooked, WORKFLOW), 'utf8')) as { permissions: Record<string, string> };
  expect(workflow.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
  rmSync(hooked, { recursive: true, force: true });
});

test('risk-policy-origin: an archived change of the same id holds its request', () => {
  const root = project(withRequest('c1'), REQUIRED);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  // A change folder written by hand under the archived change's id, naming the same request.
  const head = copyOf(root);
  write(head, flow2Files('c1', { extra: 'request: 12\n', capability: 'cap4' }));
  const g = gate(head, 'c1');
  expect(g.exitCode, g.stdout).toBe(1);
  expect(g.stdout).toContain('archived');
  expect(g.stdout).toContain('ivk approve c1');
  const r = guard({ base: root, head, askRequest: () => marked('c1', { state: 'CLOSED', stateReason: 'COMPLETED' }) } as Parameters<typeof guard>[0]);
  expect(requestFindings(r.violations).join('\n')).toContain('archived');
  withCurrentReadme(head);
  const v = runValidate({ cwd: head });
  expect(v.exitCode).toBe(1);
  expect(v.stdout).toContain('request-twice');
  // The change's own archive is no second holder: the pull request that archives it passes.
  const open = project(withRequest('c1'), REQUIRED);
  expect(runVerify({ cwd: open, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  const archiving = copyOf(open);
  expect(runArchive({ cwd: archiving, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  const a = guard({ base: open, head: archiving, askRequest: () => marked('c1') } as Parameters<typeof guard>[0]);
  expect(requestFindings(a.violations)).toEqual([]);
});
