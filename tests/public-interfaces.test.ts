import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, relative } from 'node:path';
import Ajv2020Module from 'ajv/dist/2020.js';
import { parse } from 'yaml';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runVerify } from '../src/commands/verify.js';
import { appendLine, type VerdictEvent } from '../src/ledger.js';
import { CONFIG_KEYS } from '../src/project.js';
import { REPO } from './helpers/build.js';
import { approveIntentAs, cli } from './helpers/cli.js';
import { afterMainArchive, archive as carriedArchive, H_LINE1, M_LINE2, verify as carriedVerify, writeH } from './carried-edits/setup.js';
import { git } from './close-in-one-pr/fixture.js';
import { canonical as itemsCanonical, change as itemsChange, intentDelta } from './items/fixture.js';
import { earlierFiles, flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, STANDARD_OK } from './helpers/project.js';
import { writeReport } from './helpers/reports.js';
import { decideAs, passingRunner } from './helpers/workflow.js';

// Most tests here start the built binary, some of them twenty times over.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

/* ------------------------------------------------------------------ the public interface */

const FUNCTIONS = ['checkDelta', 'loadChange', 'parseDelta', 'parseIntentFile', 'parseSpec', 'validateIntentFile', 'validateSpec'];
const TYPES = ['IntentFile', 'SpecFile', 'Delta', 'Change', 'Issue', 'Risk', 'IntentCheck', 'RiskPolicy'];
const FORMATS = ['config', 'change', 'capability', 'verify', 'loop', 'ledger-line'];
const JSON_COMMANDS = ['init', 'validate', 'gate', 'status', 'instructions', 'show', 'verify', 'loop', 'ledger', 'archive', 'hooks-status', 'decisions', 'show-prompt-approve', 'show-prompt-accept', 'show-prompt-verdict'];
const RECORDING = /^(record|save|approve|accept|verdict|review|override)/i;
const RECORDING_CALLS = ['recordIntentApproval', 'recordDecision', 'saveChange'];

const PACKAGE = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as {
  name: string;
  bin: Record<string, string>;
  exports?: Record<string, unknown>;
};

/* ------------------------------------------------------------------ helpers */

// ajv is CommonJS: its default export arrives as `default` or as the module itself.
const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;

const schemaFile = (name: string) => join(REPO, 'schemas', `${name}.schema.json`);
const readSchema = (name: string) => JSON.parse(readFileSync(schemaFile(name), 'utf8')) as Record<string, unknown>;

function validator(name: string) {
  const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
  const json = join(REPO, 'schemas', 'json');
  // The --json schemas share the error answer through `$ref`.
  if (existsSync(json)) {
    for (const file of readdirSync(json).filter((f) => f.startsWith('_'))) ajv.addSchema(JSON.parse(readFileSync(join(json, file), 'utf8')));
  }
  const validate = ajv.compile(readSchema(name));
  return (value: unknown): string | null => (validate(value) ? null : ajv.errorsText(validate.errors, { separator: '\n' }));
}

/** A folder outside the repository with the package installed as `node_modules/<name>`. */
let consumer = '';
function makeConsumer(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-consumer-')));
  mkdirSync(join(dir, 'node_modules'));
  symlinkSync(REPO, join(dir, 'node_modules', PACKAGE.name), 'dir');
  writeFileSync(join(dir, 'package.json'), '{ "type": "module" }\n');
  return dir;
}

/** Run an ES module in the consumer folder; its stdout parsed as JSON. */
function runModule(code: string): { status: number | null; stdout: string; stderr: string } {
  const file = join(consumer, `m-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(file, code);
  const r = spawnSync('node', [file], { cwd: consumer, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** Every file under a folder whose base name is `name`. */
function filesNamed(root: string, name: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (entry.name === name) out.push(join(dir, entry.name));
    }
  };
  if (existsSync(root)) walk(root);
  return out;
}

const SCHEMA_OF: Record<string, string> = {
  'config.yaml': 'config',
  'change.yaml': 'change',
  'capability.yaml': 'capability',
  'verify.yaml': 'verify',
  'loop.yaml': 'loop',
};

/** Check every file of every format under a project's `ivk/`; the count of each format checked. */
function checkProject(root: string): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(FORMATS.map((f) => [f, 0]));
  const failures: string[] = [];
  for (const [file, name] of Object.entries(SCHEMA_OF)) {
    const check = validator(name);
    for (const path of filesNamed(join(root, 'ivk'), file)) {
      counts[name]++;
      const why = check(parse(readFileSync(path, 'utf8')) ?? {});
      if (why !== null) failures.push(`${relative(root, path)}:\n${why}`);
    }
  }
  const ledger = join(root, 'ivk', 'ledger.jsonl');
  const checkLine = validator('ledger-line');
  for (const [i, line] of (existsSync(ledger) ? readFileSync(ledger, 'utf8').split('\n') : []).entries()) {
    if (line.trim() === '') continue;
    counts['ledger-line']++;
    const why = checkLine(JSON.parse(line));
    if (why !== null) failures.push(`ledger line ${i + 1}:\n${why}`);
  }
  expect(failures).toEqual([]);
  return counts;
}

/* ------------------------------------------------------------------ test projects */

/** A spec for `INTENT_OK` whose checks run and pass. */
const SPEC_TRUE = SPEC_OK.replace('check-s', 'true').replace('check-a', 'true');
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nnothing\n## Ethical Considerations\nNobody is harmed.\n`;
const SPEC_FALSE = SPEC_OK.replace('check-s', 'false').replace('check-a', 'true');

/** A project with a risk policy that names a project section, which its change and its capability hold. */
function policyProject(): string {
  const intent = `${INTENT_OK}## Security\nNobody else reads it.\n`;
  return project(
    {
      ...flow2Files('sec', { intent, spec: SPEC_TRUE }),
      'ivk/intents/kept/intent.md': intent,
      'ivk/intents/kept/spec.md': SPEC_TRUE,
      'ivk/intents/kept/capability.yaml': 'risk: standard\n',
    },
    'version: 1\nrisk:\n  standard:\n    sections: [Intent, Domain Context, Security]\n    acceptance: always\n  high:\n',
  );
}

/** A project with event commands, one change that passes and one, bound to red, whose check cannot run. */
function eventProject(): string {
  const root = project(
    {
      ...flow2Files('fires', { spec: SPEC_TRUE, capability: 'fires-cap' }),
      ...flow2Files('errs', { spec: SPEC_OK.replace('check-s', 'no-such-command-here').replace('check-a', 'true'), capability: 'errs-cap', extra: 'red: required\n' }),
    },
    "version: 1\non:\n  verified: 'true'\n  archived:\n    - 'true'\n    - 'false'\n  blocked:\n",
  );
  approveIntentAs(root, 'fires');
  approveIntentAs(root, 'errs');
  return root;
}

/**
 * A project the workflow has been through: a flow 2 change verified, looped, blocked,
 * lifted and archived through the built binary; a high-risk flow 2 change accepted with
 * gaps, with a red run; an archived change of the earlier workflow, as it was recorded; a
 * verdict line; installed hooks.
 */
/** Run a command in a setup project; its output is shown when the exit code is not one of `exits`. */
function step(root: string, args: string[], exits: number[]): void {
  const r = cli(root, args);
  expect(exits, `${args.join(' ')}: exit ${r.exitCode}\n${r.stdout}${r.stderr}`).toContain(r.exitCode);
}

const EARLIER_LINE = {
  v: 2, id: 'old', date: '2026-11-01', risk: 'standard', implementer: 'human', performers: { intent: 'human' },
  completeness: 100, correctness: 100, consistency: null, alignment: null, overall: 100, decision: 'accept', revisions: 1,
};

function workedProject(): string {
  const root = project({
    ...flow2Files('done', { spec: SPEC_TRUE, capability: 'done-cap' }),
    ...flow2Files('gaps', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED.replace('check-s', 'true'), capability: 'gaps-cap' }),
    ...flow2Files('open', { spec: SPEC_FALSE, capability: 'open-cap' }),
    ...earlierFiles('old', 'archive/2026-11-01-old'),
    'ivk/intents/old-cap/intent.md': STANDARD_OK,
    'ivk/intents/old-cap/capability.yaml': 'risk: standard\n',
    'ivk/ledger.jsonl': `${JSON.stringify(EARLIER_LINE)}\n`,
  });
  step(root, ['hooks', 'install'], [0]);

  approveIntentAs(root, 'done');
  step(root, ['verify', 'done', '--red'], [0, 1]);
  step(root, ['loop', 'done'], [0, 1]);
  step(root, ['block', 'done', '--reason', 'A and B conflict', '--item', 'O'], [0]);
  step(root, ['loop', 'done'], [0]);
  step(root, ['block', 'done', '--lift'], [0]);
  step(root, ['verify', 'done'], [0]);
  step(root, ['loop', 'done'], [0, 1]);

  approveIntentAs(root, 'gaps');
  const gaps = runVerify({ cwd: root, change: 'gaps', runner: passingRunner });
  expect(gaps.exitCode, gaps.stdout + gaps.stderr).toBe(0);
  decideAs(root, 'gaps', 'accept-with-gaps', 'by hand');

  approveIntentAs(root, 'open');
  step(root, ['verify', 'open'], [1]);
  step(root, ['loop', 'open'], [1]);

  step(root, ['archive', 'done'], [0]);
  expect(runArchive({ cwd: root, change: 'gaps', runner: passingRunner }).exitCode).toBe(0);
  const verdict: VerdictEvent = { v: 3, type: 'verdict', id: 'done', date: '2026-12-09', verdict: 'met', note: 'as asked' };
  appendLine(join(root, 'ivk', 'ledger.jsonl'), verdict);
  return root;
}

let worked = '';

beforeAll(() => {
  consumer = makeConsumer();
  worked = workedProject();
});

/* ------------------------------------------------------------------ the library */

describe('the library', () => {
  test('exports exactly the public functions', () => {
    const r = runModule(
      `const m = await import(${JSON.stringify(PACKAGE.name)});\n` +
        'console.log(JSON.stringify(Object.keys(m).sort().map((k) => [k, typeof m[k]])));\n',
    );
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout)).toEqual(FUNCTIONS.map((name) => [name, 'function']));
  });

  test('declares the public types', () => {
    const consumerTs = join(consumer, 'types');
    mkdirSync(consumerTs, { recursive: true });
    writeFileSync(
      join(consumerTs, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { module: 'NodeNext', moduleResolution: 'NodeNext', target: 'ES2022', strict: true, noEmit: true, types: ['node'], typeRoots: [join(REPO, 'node_modules', '@types')], skipLibCheck: false }, include: ['use.ts'] }),
    );
    writeFileSync(
      join(consumerTs, 'use.ts'),
      `import { ${FUNCTIONS.join(', ')} } from '${PACKAGE.name}';\n` +
        `import type { ${TYPES.join(', ')} } from '${PACKAGE.name}';\n` +
        "const risk: Risk = 'standard';\n" +
        "const file: IntentFile = parseIntentFile('# T\\n');\n" +
        "const policy: RiskPolicy = { low: { sections: [], acceptance: 'never' }, standard: { sections: ['Security'], acceptance: 'always' }, high: { sections: [], acceptance: 'when-unchecked' } };\n" +
        'const check: IntentCheck = { policy };\n' +
        'const issues: Issue[] = validateIntentFile(file, risk, check);\n' +
        "const spec: SpecFile = parseSpec('# Spec: t\\n');\n" +
        'const specIssues: Issue[] = validateSpec(spec, file, risk);\n' +
        "const delta: Delta = parseDelta('# Delta: t\\n', 'intent');\n" +
        "const deltaIssues: Issue[] = checkDelta(delta, null, 'intent');\n" +
        'const load: (root: string, id: string) => Change = loadChange;\n' +
        'export { issues, specIssues, deltaIssues, load };\n',
    );
    const tsc = join(REPO, 'node_modules', 'typescript', 'bin', 'tsc');
    const ok = spawnSync('node', [tsc, '-p', consumerTs], { cwd: consumerTs, encoding: 'utf8' });
    expect(ok.stdout + ok.stderr).toBe('');
    expect(ok.status).toBe(0);
    // A call as it was for the deltas of the earlier workflow is a type error, not another meaning in silence.
    writeFileSync(join(consumerTs, 'use.ts'), `import { parseDelta } from '${PACKAGE.name}';\nexport const d = parseDelta('# Delta: t');\n`);
    expect(spawnSync('node', [tsc, '-p', consumerTs], { cwd: consumerTs, encoding: 'utf8' }).status).not.toBe(0);
    // A wrong use is a type error, so the types are checked and not `any`.
    writeFileSync(join(consumerTs, 'use.ts'), `import { parseIntentFile } from '${PACKAGE.name}';\nconst n: number = parseIntentFile('x');\nexport { n };\n`);
    expect(spawnSync('node', [tsc, '-p', consumerTs], { cwd: consumerTs, encoding: 'utf8' }).status).not.toBe(0);
  });

  test('library validates as validate does', () => {
    const intent = '# T\n## Intent\nwhy\n## Outcomes\n### Outcome: O\n\n## Constraints\n### Constraint: A\nx\n';
    const root = project(flow2Files('lib', { intent, spec: null }));
    const path = 'ivk/changes/lib/intents/cap/intent.md';
    const v = cli(root, ['validate', path, '--json']);
    const fromCli = (JSON.parse(v.stdout) as { files: Array<{ path: string; issues: Array<{ code: string; line: number }> }> }).files.find(
      (f) => f.path === path,
    )!;
    expect(fromCli.issues.length).toBeGreaterThan(0);
    writeFileSync(join(consumer, 'intent.md'), intent);
    const r = runModule(
      `import { readFileSync } from 'node:fs';\nimport { parseIntentFile, validateIntentFile } from ${JSON.stringify(PACKAGE.name)};\n` +
        "const issues = validateIntentFile(parseIntentFile(readFileSync('intent.md', 'utf8')), 'standard');\n" +
        'console.log(JSON.stringify(issues.map((i) => ({ code: i.code, line: i.line }))));\n',
    );
    expect(r.stderr).toBe('');
    const pick = (issues: Array<{ code: string; line: number }>) => issues.map((i) => ({ code: i.code, line: i.line }));
    expect(JSON.parse(r.stdout)).toEqual(pick(fromCli.issues));
  });

  test('the library checks intent-driven deltas as validate does', () => {
    const canonical = { intent: INTENT_OK, spec: SPEC_OK };
    const deltas = {
      fits: { intent: '# Delta: cap\n## ADDED Outcomes\n### Outcome: N\nnew\n', spec: '# Spec delta: cap\n## ADDED Assumptions\n### Assumption: B\nx\n' },
      misfit: {
        intent: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: Nope\nx\n## REMOVED Constraints\n### Constraint: A\n',
        spec: '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: Nope\nServes: O\nIt SHALL x.\n',
      },
    };
    const root = project({
      'ivk/intents/cap/intent.md': canonical.intent,
      'ivk/intents/cap/spec.md': canonical.spec,
      'ivk/changes/lib/change.yaml': 'id: lib\nflow: 2\nrisk: standard\n',
      'ivk/changes/lib/intents/cap/delta.md': deltas.misfit.intent,
      'ivk/changes/lib/specs/cap/delta.md': deltas.misfit.spec,
    });
    const { files } = JSON.parse(cli(root, ['validate', '--json']).stdout) as { files: Array<{ path: string; issues: Array<{ code: string; line?: number }> }> };
    const pick = (issues: Array<{ code: string; line?: number }>) => issues.filter((i) => i.code.startsWith('delta-')).map((i) => ({ code: i.code, line: i.line }));
    const of = (kind: string) => pick(files.find((f) => f.path === `ivk/changes/lib/${kind}s/cap/delta.md`)!.issues);

    writeFileSync(join(consumer, 'deltas.json'), JSON.stringify({ canonical, deltas }));
    const r = runModule(
      `import { readFileSync } from 'node:fs';\nimport { checkDelta, parseDelta } from ${JSON.stringify(PACKAGE.name)};\n` +
        "const { canonical, deltas } = JSON.parse(readFileSync('deltas.json', 'utf8'));\n" +
        "const check = (text, kind, base = canonical[kind]) => checkDelta(parseDelta(text, kind), base, kind).map((i) => ({ code: i.code, line: i.line }));\n" +
        "const out = {};\nfor (const kind of ['intent', 'spec']) out[kind] = { fits: check(deltas.fits[kind], kind), misfit: check(deltas.misfit[kind], kind), alone: check(deltas.fits[kind], kind, null) };\n" +
        'console.log(JSON.stringify(out));\n',
    );
    expect(r.stderr).toBe('');
    const out = JSON.parse(r.stdout);
    expect(of('intent').map((i) => i.code)).toEqual(['delta-item-missing', 'delta-removal-without-reason']);
    expect(of('spec').map((i) => i.code)).toEqual(['delta-item-missing']);
    for (const kind of ['intent', 'spec']) {
      expect(out[kind].fits, kind).toEqual([]);
      expect(pick(out[kind].misfit), kind).toEqual(of(kind));
      expect(out[kind].alone.map((i: { code: string }) => i.code), kind).toEqual(['delta-for-new-capability']);
    }
  });

  test('reads a change through the library', () => {
    const root = project(flow2Files('lib', { risk: 'high' }));
    const r = runModule(
      `import { loadChange } from ${JSON.stringify(PACKAGE.name)};\n` +
        `const c = loadChange(${JSON.stringify(root)}, 'lib');\n` +
        'console.log(JSON.stringify({ id: c.id, risk: c.risk, flow: c.flow }));\n' +
        `try { loadChange(${JSON.stringify(root)}, 'nope'); console.log('no throw'); } catch (e) { console.log(e.message); }\n`,
    );
    expect(r.stderr).toBe('');
    const [first, second] = r.stdout.trim().split('\n');
    expect(JSON.parse(first)).toEqual({ id: 'lib', risk: 'high', flow: 2 });
    expect(second).toContain('nope');
  });

  test('refuses a deep import', () => {
    for (const deep of ['dist/commands/approve.js', 'dist/change/load.js', 'src/index.ts']) {
      const r = runModule(`await import('${PACKAGE.name}/${deep}');\n`);
      expect(r.status).not.toBe(0);
      expect(r.stderr).toContain('ERR_PACKAGE_PATH_NOT_EXPORTED');
    }
  });

  test('no recording function is exported or reachable', () => {
    const r = runModule(`const m = await import(${JSON.stringify(PACKAGE.name)});\nconsole.log(JSON.stringify(Object.keys(m)));\n`);
    const names = JSON.parse(r.stdout) as string[];
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => RECORDING.test(n))).toEqual([]);
    // Nothing the entry point loads calls a recording function.
    const seen = new Set<string>();
    const walk = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/^\s*(?:import|export)\s(?!type\s)[^;]*?from\s+'(\.[^']+)'/gms)) {
        walk(normalize(join(dirname(file), m[1].replace(/\.js$/, '.ts'))));
      }
    };
    walk(join(REPO, 'src', 'index.ts'));
    const calls: string[] = [];
    for (const file of seen) {
      const text = readFileSync(file, 'utf8');
      for (const name of RECORDING_CALLS) {
        for (const m of text.matchAll(new RegExp(`(function\\s+)?\\b${name}\\s*\\(`, 'g'))) {
          if (m[1] === undefined) calls.push(`${relative(REPO, file)}: ${name}`);
        }
      }
    }
    expect(calls).toEqual([]);
    for (const banned of ['src/change/approvals.ts', 'src/change/gates.ts']) {
      expect([...seen].map((f) => relative(REPO, f))).not.toContain(banned);
    }
  });
});

/* ------------------------------------------------------------------ the package */

describe('the package', () => {
  test('file format schemas are shipped', () => {
    for (const name of FORMATS) {
      const r = runModule(
        `const url = import.meta.resolve('${PACKAGE.name}/schemas/${name}.schema.json');\n` +
          "const { default: s } = await import(url, { with: { type: 'json' } });\n" +
          'console.log(JSON.stringify({ schema: s.$schema, id: s.$id, title: s.title }));\n',
      );
      expect(r.stderr, name).toBe('');
      const s = JSON.parse(r.stdout) as { schema: string; id?: string; title?: string };
      expect(s.schema).toBe('https://json-schema.org/draft/2020-12/schema');
      expect(s.id).toMatch(/\S/);
      expect(s.title).toMatch(/\S/);
      expect(() => validator(name)).not.toThrow();
    }
  });

  test('every --json command has a schema', () => {
    for (const name of JSON_COMMANDS) {
      const r = runModule(`console.log(import.meta.resolve('${PACKAGE.name}/schemas/json/${name}.schema.json'));\n`);
      expect(r.stderr, name).toBe('');
      expect(() => validator(`json/${name}`)).not.toThrow();
      expect(readSchema(`json/${name}`).$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    }
    const shipped = readdirSync(join(REPO, 'schemas', 'json'))
      .filter((f) => !f.startsWith('_'))
      .map((f) => f.replace(/\.schema\.json$/, ''))
      .sort();
    expect(shipped).toEqual([...JSON_COMMANDS].sort());
  });

  test('the packed package holds the schemas and types', () => {
    const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: REPO, encoding: 'utf8' });
    expect(r.status).toBe(0);
    const files = (JSON.parse(r.stdout) as Array<{ files: Array<{ path: string }> }>)[0].files.map((f) => f.path);
    for (const name of FORMATS) expect(files).toContain(`schemas/${name}.schema.json`);
    for (const name of JSON_COMMANDS) expect(files).toContain(`schemas/json/${name}.schema.json`);
    expect(files).toContain('dist/index.js');
    expect(files).toContain('dist/index.d.ts');
    expect(files).not.toContain('bin/openintend.js');
  });

  test('the bin entry stays', () => {
    // `ivk` was added beside it; the entry a project may already use is as it was.
    expect(PACKAGE.bin).toEqual({ ivk: 'bin/ivk.js' });
  });
});

/* ------------------------------------------------------------------ schemas and code agree */

describe('schemas and code agree', () => {
  test('repository files match their schemas', () => {
    const counts = checkProject(REPO);
    for (const name of FORMATS) expect(counts[name], name).toBeGreaterThan(0);
  });

  test('workflow files match their schemas', () => {
    const init = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-init-')));
    expect(cli(init, ['init']).exitCode).toBe(0);
    checkProject(init);
    checkProject(policyProject());
    const counts = checkProject(worked);
    for (const name of FORMATS) expect(counts[name], name).toBeGreaterThan(0);
    // Every line format a ledger is written in was checked: flow 1, archive and verdict.
    const lines = readFileSync(join(worked, 'ivk', 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines.map((l) => l.type ?? `v${l.v}`)).toEqual(['v2', 'archive', 'archive', 'verdict']);
    // A red run, a flow 2 acceptance and every kind of loop event were checked.
    const archived = join(worked, 'ivk', 'changes', 'archive');
    const verifyFiles = filesNamed(archived, 'verify.yaml').map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(verifyFiles).toContain('kind: red');
    const loopFiles = filesNamed(archived, 'loop.yaml').map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const type of ['round', 'stop', 'block', 'lift']) expect(loopFiles).toContain(`type: ${type}`);
    const changeFilesText = filesNamed(archived, 'change.yaml').map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(changeFilesText).toContain('accept-with-gaps');
  });

  // stored-risk (#415): the key it added to change.yaml is in the schema too.
  test('a change.yaml with risk statements matches its schema', () => {
    const root = project({
      ...flow2Files('c1'),
      'ivk/changes/c1/change.yaml':
        'id: c1\nflow: 2\nrisk: standard\nimplementer: agent:test\n' +
        'risk_statements:\n  - capability: cap\n    from: high\n    to: standard\n    reason: "Text only."\n',
    });
    expect(checkProject(root).change).toBeGreaterThan(0);
  });

  // #568: an approval of a change that alters existing items records bound and bound_ids
  // (item-states-hardening); the schema of change.yaml takes both.
  test('an approval with bound and bound_ids matches its schema', () => {
    const root = project({
      ...itemsCanonical(),
      ...itemsChange('c1', { intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n') }),
    });
    approveIntentAs(root, 'c1');
    const [approval] = parse(readFileSync(join(root, 'ivk', 'changes', 'c1', 'change.yaml'), 'utf8')).approvals;
    expect(approval.bound).toEqual({ 'cap: Outcome "Second"': expect.any(String) });
    expect(approval.bound_ids).toEqual({ 'cap: Outcome "Second"': 'O2' });
    expect(checkProject(root).change).toBeGreaterThan(0);
  });

  // #568: an archive line of a change that carried another archive's edits records carried (carried-edits).
  test('an archive line with carried edits matches its schema', { timeout: 60_000 }, () => {
    const root = afterMainArchive();
    writeH(root, H_LINE1, M_LINE2);
    carriedVerify(root, 'h');
    if (carriedArchive(root, 'h').exitCode !== 0) {
      decideAs(root, 'h', 'accept');
      expect(carriedArchive(root, 'h').exitCode).toBe(0);
    }
    const lines = readFileSync(join(root, 'ivk', 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    const line = lines.find((l) => l.type === 'archive' && l.id === 'h');
    expect(line.carried).toEqual([{ from: 'm', capability: 'cap', item: 'Outcome "O"' }]);
    expect(validator('ledger-line')(line)).toBeNull();
    checkProject(root);
  });

  test('a broken file fails its schema', () => {
    const change = { id: 'x', flow: 2, risk: 'extreme', implementer: 'agent:x' };
    expect(validator('change')(change)).not.toBeNull();
    expect(validator('change')({ ...change, risk: 'high' })).toBeNull();
    const loop = { events: [{ n: 1, at: '2026-12-09T10:00:00Z', type: 'pause' }] };
    expect(validator('loop')(loop)).not.toBeNull();
    expect(validator('loop')({ events: [{ n: 1, at: '2026-12-09T10:00:00Z', type: 'lift' }] })).toBeNull();
    const line = { v: 3, type: 'verdict', id: 'a', date: '2026-12-09', verdict: 'met', note: '' };
    expect(validator('ledger-line')(line)).toBeNull();
    expect(validator('ledger-line')({ ...line, approved_by: 'someone' })).not.toBeNull();
    expect(validator('config')({ version: 1, default_risk: 'standard' })).toBeNull();
    expect(validator('config')({ version: 1, defualt_risk: 'standard' })).not.toBeNull();
    expect(validator('config')({ risk: { high: { acceptance: 'always' } } })).toBeNull();
    expect(validator('config')({ on: { approved: 'a', archived: ['a', 'b'] } })).toBeNull();
    expect(validator('config')({ on: { merged: 'a' } })).not.toBeNull();
    expect(validator('config')({ on: { approved: ' ' } })).not.toBeNull();
    expect(validator('config')({ risk: { medium: {} } })).not.toBeNull();
    expect(validator('config')({ risk: { high: { acceptance: 'sometimes' } } })).not.toBeNull();
    expect(validator('config')({ risk: { high: { sections: ['# Security'] } } })).not.toBeNull();
    expect(validator('capability')({ risk: 'none' })).not.toBeNull();
    expect(validator('verify')({ runs: [{ n: 1 }] })).not.toBeNull();
  });

  test('config schema allows exactly the known keys', () => {
    type S = { properties?: Record<string, S>; oneOf?: S[]; anyOf?: S[] };
    const paths = (schema: S, prefix: string): string[] => {
      const out: string[] = [];
      for (const [key, sub] of Object.entries(schema.properties ?? {})) {
        const objects = [sub, ...(sub.oneOf ?? []), ...(sub.anyOf ?? [])].filter((s) => s.properties !== undefined);
        if (objects.length === 0) out.push(prefix + key);
        else for (const o of objects) out.push(...paths(o, `${prefix}${key}.`));
      }
      return out;
    };
    const allowed = [...new Set(paths(readSchema('config') as S, ''))].sort();
    expect(allowed).toEqual(CONFIG_KEYS.map((k) => k.path).sort());
  });
});

/* ------------------------------------------------------------------ --json output */

type Run = { command: string; args: string[]; root: string; exit: number[] };

/** Run a command with --json in a project and check its output against the command's schema. */
function checkJson(runs: Run[]): void {
  const failures: string[] = [];
  for (const run of runs) {
    const r = cli(run.root, [...run.args, '--json']);
    const label = `${run.args.join(' ')} (exit ${r.exitCode})`;
    if (!run.exit.includes(r.exitCode ?? -1)) {
      failures.push(`${label}: expected exit ${run.exit.join(' or ')}\n${r.stdout}${r.stderr}`);
      continue;
    }
    let value: unknown;
    try {
      value = JSON.parse(r.stdout);
    } catch {
      failures.push(`${label}: stdout is not JSON:\n${r.stdout}`);
      continue;
    }
    const why = validator(`json/${run.command}`)(value);
    // The ledger line archive wrote is checked against the ledger-line schema as well.
    const event = run.command === 'archive' ? (value as { event?: unknown }).event : undefined;
    const eventWhy = event === undefined ? null : validator('ledger-line')(event);
    if (eventWhy !== null) failures.push(`${label} event:\n${eventWhy}`);
    if (why !== null) failures.push(`${label}:\n${why}\n${JSON.stringify(value, null, 2).slice(0, 2000)}`);
  }
  expect(failures).toEqual([]);
}

describe('--json output', () => {
  test('passing --json output matches its schema', () => {
    const empty = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-empty-')));
    const root = project({ ...flow2Files('open', { spec: SPEC_TRUE }), ...flow2Files('one', { capability: 'one-cap' }) });
    approveIntentAs(root, 'open');
    const policy = policyProject();
    // The project sections are in the output, so their shape is checked.
    for (const name of ['sec', 'kept']) expect(cli(policy, ['show', name, '--json']).stdout, name).toContain('"sections"');
    // Changes without a capability: every list in their output is empty.
    const bare = project({ 'ivk/changes/bare1/change.yaml': 'id: bare1\nflow: 2\nrisk: standard\nimplementer: agent:test\n' });
    step(bare, ['new', 'bare2'], [0]);
    for (const id of ['bare1', 'bare2']) expect(JSON.parse(cli(bare, ['show', id, '--json']).stdout).capabilities, id).toEqual([]);
    const runs: Run[] = [
      { command: 'show', args: ['show', 'bare1'], root: bare, exit: [0] },
      { command: 'show', args: ['show', 'bare2'], root: bare, exit: [0] },
      { command: 'status', args: ['status'], root: bare, exit: [0] },
      { command: 'status', args: ['status', 'bare1'], root: bare, exit: [0] },
      { command: 'status', args: ['status', 'bare2'], root: bare, exit: [0] },
      { command: 'verify', args: ['verify'], root: bare, exit: [0] },
      { command: 'verify', args: ['verify', 'bare2', '--list'], root: bare, exit: [0] },
      { command: 'ledger', args: ['ledger'], root: bare, exit: [0] },
      { command: 'ledger', args: ['ledger', '--check'], root: bare, exit: [0] },
      { command: 'validate', args: ['validate'], root: bare, exit: [0, 1] },
      { command: 'show', args: ['show', 'sec'], root: policy, exit: [0] },
      { command: 'show', args: ['show', 'kept'], root: policy, exit: [0] },
      { command: 'validate', args: ['validate'], root: policy, exit: [0] },
      { command: 'status', args: ['status', 'sec'], root: policy, exit: [0] },
      { command: 'init', args: ['init', '--dry-run'], root: empty, exit: [0] },
      { command: 'init', args: ['init'], root: empty, exit: [0] },
      { command: 'validate', args: ['validate'], root: worked, exit: [0] },
      { command: 'validate', args: ['validate', 'ivk/changes/open/intents/open-cap/intent.md'], root: worked, exit: [0] },
      { command: 'gate', args: ['gate', 'open', 'intent'], root, exit: [0] },
      { command: 'status', args: ['status'], root: worked, exit: [0] },
      { command: 'status', args: ['status', 'open'], root: worked, exit: [0] },
      { command: 'status', args: ['status', 'open'], root, exit: [0] },
      { command: 'status', args: ['status', 'one'], root, exit: [0] },
      { command: 'status', args: ['status', 'done'], root: worked, exit: [0] },
      { command: 'instructions', args: ['instructions', 'intent'], root, exit: [0] },
      { command: 'instructions', args: ['instructions', 'spec'], root, exit: [0] },
      { command: 'show', args: ['show', 'done-cap'], root: worked, exit: [0] },
      { command: 'show', args: ['show', 'open'], root: worked, exit: [0] },
      { command: 'show', args: ['show', 'one'], root, exit: [0] },
      { command: 'show', args: ['show', 'old-cap'], root: worked, exit: [0] },
      { command: 'verify', args: ['verify'], root: worked, exit: [0] },
      { command: 'verify', args: ['verify', 'open', '--list'], root, exit: [0] },
      { command: 'verify', args: ['verify', 'open', '--red'], root, exit: [0, 1] },
      { command: 'verify', args: ['verify', 'open'], root, exit: [0] },
      { command: 'loop', args: ['loop', 'open'], root, exit: [0, 1] },
      { command: 'ledger', args: ['ledger'], root: worked, exit: [0] },
      { command: 'ledger', args: ['ledger', '--check'], root: worked, exit: [0] },
      { command: 'archive', args: ['archive', 'open'], root, exit: [0] },
      { command: 'loop', args: ['loop', 'open'], root, exit: [0] },
      { command: 'hooks-status', args: ['hooks', 'status'], root: worked, exit: [0] },
    ];
    checkJson(runs);
  });

  test('refusing --json output matches its schema', () => {
    const root = project({ ...flow2Files('open', { spec: SPEC_FALSE }), ...flow2Files('bad', { intent: '# T\n', spec: null }) });
    const runs: Run[] = [
      { command: 'init', args: ['init', '--risk', 'extreme'], root, exit: [2] },
      { command: 'validate', args: ['validate'], root, exit: [1] },
      { command: 'validate', args: ['validate', 'nope.md'], root, exit: [1, 2] },
      { command: 'gate', args: ['gate', 'bad', 'intent'], root, exit: [1] },
      { command: 'gate', args: ['gate', 'nope', 'intent'], root, exit: [2] },
      { command: 'status', args: ['status', 'nope'], root, exit: [2] },
      { command: 'instructions', args: ['instructions', 'nope'], root, exit: [2] },
      { command: 'show', args: ['show', 'nope'], root, exit: [1, 2] },
      { command: 'verify', args: ['verify', 'open'], root, exit: [1] },
      { command: 'verify', args: ['verify', 'nope'], root, exit: [2] },
      { command: 'loop', args: ['loop', 'open'], root, exit: [1] },
      { command: 'loop', args: ['loop', 'nope'], root, exit: [2] },
      { command: 'ledger', args: ['ledger', '--check'], root: brokenLedger(), exit: [1] },
      { command: 'archive', args: ['archive', 'open'], root, exit: [1] },
      { command: 'archive', args: ['archive', 'nope'], root, exit: [2] },
      { command: 'hooks-status', args: ['hooks', 'status'], root, exit: [1] },
    ];
    approveIntentAs(root, 'open');
    expect(cli(root, ['verify', 'open']).exitCode).toBe(1);
    checkJson(runs);
  });

  test('--json output with event commands and red errors matches its schema', () => {
    const root = eventProject();
    checkJson([
      { command: 'verify', args: ['verify', 'errs', '--red'], root, exit: [1] },
      { command: 'verify', args: ['verify', 'errs'], root, exit: [1] },
      { command: 'status', args: ['status', 'errs'], root, exit: [0] },
      { command: 'show', args: ['show', 'errs'], root, exit: [0] },
      { command: 'archive', args: ['archive', 'errs'], root, exit: [1] },
      { command: 'verify', args: ['verify', 'fires'], root, exit: [0] },
      { command: 'archive', args: ['archive', 'fires'], root, exit: [0] },
      { command: 'archive', args: ['archive', 'fires'], root, exit: [0] },
    ]);
    // What was checked holds the keys this test is about.
    const errs = JSON.parse(cli(root, ['verify', 'errs', '--json']).stdout);
    expect(errs.events).toEqual([]);
    expect(errs.missing_red.map((m: { red: string }) => m.red)).toContain('error');
    const reasons = filesNamed(join(root, 'ivk', 'changes', 'errs'), 'verify.yaml').map((f) => readFileSync(f, 'utf8')).join('');
    expect(reasons).toContain('not_red: not runnable');
    expect(reasons).toContain('not_red: passed');
    const counts = checkProject(root);
    expect(counts.verify).toBe(2);
  });

  test('--json output of undo, acceptance, reports, a stalled loop and a broken config matches its schema', () => {
    // An archive not on the default branch is taken back; a second undo has nothing to take back.
    const undone = project(flow2Files('back', { spec: SPEC_TRUE }));
    approveIntentAs(undone, 'back');
    git(undone, 'init', '-q', '-b', 'main');
    git(undone, 'add', '-A');
    git(undone, 'commit', '-q', '-m', 'approved');
    git(undone, 'update-ref', 'refs/remotes/origin/main', 'main');
    git(undone, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
    git(undone, 'checkout', '-q', '-b', 'work');
    step(undone, ['archive', 'back'], [0]);

    // A high-risk change with an unchecked row, accepted.
    const accepted = project(
      flow2Files('gaps', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED.replace('check-s', 'true') }),
    );
    approveIntentAs(accepted, 'gaps');
    step(accepted, ['verify', 'gaps'], [0]);
    decideAs(accepted, 'gaps', 'accept-with-gaps', 'by hand');
    const archived = cli(accepted, ['archive', 'gaps', '--json']);
    expect(archived.exitCode, archived.stdout + archived.stderr).toBe(0);
    expect(JSON.parse(archived.stdout)).toHaveProperty('acceptance');
    expect(validator('json/archive')(JSON.parse(archived.stdout))).toBeNull();

    // A canonical check answered from a test report.
    const selection = 'npx vitest run tests/a.test.ts -t "one"';
    const reported = project({
      'ivk/intents/cap/intent.md': INTENT_OK,
      'ivk/intents/cap/spec.md': SPEC_TRUE.replace('`true`', `\`${selection}\``),
      'ivk/intents/cap/capability.yaml': 'risk: standard\n',
    });
    writeReport(reported, 'out/a.json', { 'tests/a.test.ts': [['one', 'passed']] });

    // Rounds that fail the same checks, until the loop stops for no progress.
    const stalled = project(flow2Files('stall', { spec: SPEC_FALSE, extra: 'loop:\n  max_rounds: 20\n' }));
    approveIntentAs(stalled, 'stall');
    step(stalled, ['verify', 'stall'], [1]);
    for (let round = 1; round <= 3; round++) step(stalled, ['loop', 'stall'], [1]);

    const broken = project(flow2Files('x', { spec: SPEC_TRUE }), 'version: 1\ndefault_risk: hgh\n');

    checkJson([
      { command: 'archive', args: ['archive', 'back', '--undo'], root: undone, exit: [0] },
      { command: 'archive', args: ['archive', 'back', '--undo'], root: undone, exit: [1] },
      { command: 'verify', args: ['verify', '--results', 'out'], root: reported, exit: [0] },
      { command: 'loop', args: ['loop', 'stall'], root: stalled, exit: [0] },
      { command: 'validate', args: ['validate'], root: broken, exit: [1] },
    ]);
    // What was checked is what this test is about.
    expect(JSON.parse(cli(reported, ['verify', '--results', 'out', '--json']).stdout).results).toMatchObject({ reports: 1, answered: 1 });
    expect(cli(broken, ['validate', '--json']).stdout).toContain('"skipped": "default_risk"');
    expect(filesNamed(join(stalled, 'ivk', 'changes', 'stall'), 'loop.yaml').map((f) => readFileSync(f, 'utf8')).join('')).toContain('reason: no-progress');
  });

  test.skipIf(process.platform === 'win32')('--json output of a check ended by a signal matches its schema', () => {
    const spec = SPEC_TRUE.replace('`true`', () => '`kill -TERM $$`');
    const root = project({
      ...flow2Files('open', { spec }),
      'ivk/intents/kept/intent.md': INTENT_OK,
      'ivk/intents/kept/spec.md': spec,
      'ivk/intents/kept/capability.yaml': 'risk: standard\n',
    });
    approveIntentAs(root, 'open');
    checkJson([
      { command: 'verify', args: ['verify'], root, exit: [1] },
      { command: 'verify', args: ['verify', 'open', '--red'], root, exit: [1] },
      { command: 'verify', args: ['verify', 'open'], root, exit: [1] },
      { command: 'archive', args: ['archive', 'open'], root, exit: [1] },
    ]);
    for (const args of [['verify'], ['verify', 'open']]) {
      const { failures } = JSON.parse(cli(root, [...args, '--json']).stdout);
      expect(failures, args.join(' ')).toMatchObject([{ command: 'kill -TERM $$', status: 'failed', exitCode: null }]);
    }
  });

  test('an extra or a missing key fails', () => {
    const root = project({ ...flow2Files('open', { spec: SPEC_TRUE }) });
    approveIntentAs(root, 'open');
    for (const [command, args] of [
      ['gate', ['gate', 'open', 'intent', '--json']],
      ['loop', ['loop', 'open', '--json']],
    ] as const) {
      const value = JSON.parse(cli(root, [...args]).stdout) as Record<string, unknown>;
      const check = validator(`json/${command}`);
      expect(check(value), command).toBeNull();
      expect(check({ ...value, extra: 1 }), command).not.toBeNull();
      const required = (readSchema(`json/${command}`) as { required?: string[]; oneOf?: Array<{ required?: string[] }> });
      const keys = required.required ?? required.oneOf?.flatMap((s) => s.required ?? []) ?? [];
      const key = keys.find((k) => k in value)!;
      expect(key, command).toBeDefined();
      const { [key]: _gone, ...without } = value;
      expect(check(without), `${command} without ${key}`).not.toBeNull();
    }
  });
});

/** A project whose ledger has a line that breaks the chain. */
function brokenLedger(): string {
  const root = project({ ...flow2Files('x', { spec: SPEC_TRUE }) });
  approveIntentAs(root, 'x');
  expect(cli(root, ['archive', 'x']).exitCode).toBe(0);
  const file = join(root, 'ivk', 'ledger.jsonl');
  const line = JSON.parse(readFileSync(file, 'utf8').trim()) as Record<string, unknown>;
  writeFileSync(file, `${JSON.stringify({ ...line, prev: 'f'.repeat(64) })}\n`);
  return root;
}

/* ------------------------------------------------------------------ documentation */

test('documentation names the public interface', () => {
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8').replace(/\s+/g, ' ');
  for (const name of FUNCTIONS) expect(readme, name).toContain(name);
  expect(readme).toContain('schemas/');
  expect(readme).toMatch(new RegExp(`from '${PACKAGE.name}'`));
  expect(readme).toMatch(/may change in any release/i);
  const page = readFileSync(join(REPO, 'docs', 'library.md'), 'utf8');
  for (const name of [...FUNCTIONS, ...TYPES]) expect(page, name).toContain(name);
  for (const name of FORMATS) expect(page, name).toContain(`schemas/${name}.schema.json`);
  for (const name of JSON_COMMANDS) expect(page, name).toContain(`schemas/json/${name}.schema.json`);
  expect(readFileSync(join(REPO, 'docs', 'README.md'), 'utf8')).toContain('(library.md)');
});
