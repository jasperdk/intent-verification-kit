# OpenIntend Seed and `validate` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put OpenIntend's own intent into the repository in its own format (change 0), then build the intent parser and the `openintend validate` command as the first change run through the OpenIntend workflow (change 1).

**Architecture:** A TypeScript CLI. A pure parser turns an intent Markdown file into an `IntentDoc`; a pure validator turns an `IntentDoc` plus a risk class into a list of `Issue`s; a thin command layer finds files, prints results and sets the exit code. Workflow steps that have no command yet (approve, gate, fidelity, archive) are done by hand in files whose shapes this plan fixes, so later changes can read them.

**Tech Stack:** Node 20+, TypeScript (ESM), `commander`, `yaml`, `vitest`.

**Spec:** `docs/superpowers/specs/2026-11-21-openintend-design.md`

**Scope:** Changes 0 and 1 of the table in the spec's "Building it with itself". Changes 2–6 are each planned in their own `openintend/changes/<change>/tasks.md` when they start.

## Global Constraints

- No dependency on OpenSpec of any kind. Do not run `openspec`, copy its files, or add it to `package.json`.
- Spelling is `OpenIntend` / `openintend` everywhere.
- npm package name `openintend`, binary `openintend`, `"type": "module"`, `"engines": {"node": ">=20"}`.
- Runtime dependencies are exactly `commander` and `yaml`. Dev dependencies: `typescript`, `vitest`, `@types/node`.
- No network calls, no telemetry, no state outside the `openintend/` folder.
- Every read command supports `--json` with deterministic output.
- Exit codes: `0` success, `1` validation errors found, `2` usage error or project/file not found.
- All dials are Red. A step marked **HUMAN GATE** stops until the repository owner has done it. An agent must never write an approval entry itself.
- The six element headings, exactly: `Intent`, `Domain Context`, `Success Criteria`, `Validation`, `Constraints`, `Ethical Considerations`.

## Review Focus

1. A `## Constraints` or `### Criterion:` line inside a fenced code block (intent files about OpenIntend contain examples of themselves) must not be parsed as structure. → Task 4.
2. Files with CRLF line endings, or headings with trailing spaces or different case (`## intent `), must parse the same as the canonical form. → Task 4.
3. A scenario written with three hashes (`### Scenario:`) must be reported as an error, not silently dropped. → Task 5.
4. An element that contains only whitespace or an HTML comment (an unfilled template) counts as empty. → Task 5.
5. Running `validate` outside an OpenIntend project, or on a path that does not exist, must print one clear line to stderr and exit `2`, with no stack trace. → Task 6.

## File Structure

```
package.json, tsconfig.json, vitest.config.ts, .gitignore
bin/openintend.js              shebang, imports dist/cli.js
src/cli.ts                     commander program; registers commands
src/project.ts                 locating the openintend/ folder
src/intent/types.ts            IntentDoc, Risk, Issue
src/intent/parse.ts            Markdown → IntentDoc
src/intent/validate.ts         IntentDoc + Risk → Issue[]
src/commands/validate.ts       file discovery, output, exit code
tests/intent/parse.test.ts
tests/intent/validate.test.ts
tests/commands/validate.test.ts
tests/fixtures/*.md
openintend/                    seed and change folders (Tasks 1, 2, 7)
```

---

### Task 1: Seed (change 0)

**Files:**
- Create: `openintend/config.yaml`, `openintend/dials.yaml`, `openintend/ledger.jsonl` (empty), `openintend/intents/openintend/intent.md`, `openintend/changes/archive/.gitkeep`

**Interfaces:**
- Produces: the file shapes below. Later changes parse them; do not rename keys.

- [ ] **Step 1: Write `openintend/config.yaml`**

```yaml
version: 1
project: openintend
default_risk: standard
force_high:
  - "src/gates/**"
  - "src/ledger/**"
  - "openintend/dials.yaml"
```

- [ ] **Step 2: Write `openintend/dials.yaml`**

```yaml
version: 1
steps:
  intent:   { low: red, standard: red, high: red, permanent: [low, standard, high] }
  design:   { low: red, standard: red, high: red }
  tasks:    { low: red, standard: red, high: red }
  fidelity: { low: red, standard: red, high: red }
  archive:  { low: red, standard: red, high: red, permanent: [high] }
history: []
```

- [ ] **Step 3: Write `openintend/intents/openintend/intent.md`**

The project-level intent, with all six elements, taken from the spec. Required content:

- `# OpenIntend`
- `## Intent`: the spec's "Intent and why", condensed to two paragraphs.
- `## Domain Context`: one-line definitions of Intent Specification, element, criterion, scenario, constraint, change, delta, risk class, dial, gate, approval, fidelity, ledger, archive.
- `## Success Criteria`: one `### Criterion:` per spec goal (seven), each a SHALL sentence with one `#### Scenario:` in GIVEN/WHEN/THEN form.
- `## Validation`: the four anti-goals restated as things to test for, plus "OpenIntend's own repository passes `openintend validate`".
- `## Constraints`: one `### Constraint:` per line of the spec's Constraints section, plus `### Constraint: No OpenSpec dependency`.
- `## Ethical Considerations`: the spec's "Ethical considerations for OpenIntend itself", plus the stated limit that `approve` raises the bar but cannot prove a human acted.

- [ ] **Step 4: HUMAN GATE — intent (permanent Red)**

Stop. Ask the owner to read `openintend/intents/openintend/intent.md` and either request edits or say it is approved. Do not continue without that.

- [ ] **Step 5: Commit**

```bash
git add openintend docs
git commit -m "seed: OpenIntend's own intent, dials and ledger"
```

---

### Task 2: Open change 1 by hand

**Files:**
- Create: `openintend/changes/intent-format-and-validate/change.yaml`, `.../intents/intent-format/intent.md`, `.../design.md`, `.../tasks.md`

**Interfaces:**
- Produces: the `change.yaml` shape; the criteria names below, which Task 5's tests and Task 7's fidelity report refer to by name.

- [ ] **Step 1: Write `change.yaml`**

```yaml
name: intent-format-and-validate
risk: standard
implementer: agent:claude
created: 2026-11-21
approvals: []
# an approval, written by the owner only:
# - { step: intent, by: <name>, at: <ISO date>, artefact_sha256: <hash of the approved file> }
```

- [ ] **Step 2: Write the capability intent `intents/intent-format/intent.md`**

A complete intent file (new capability). Its Success Criteria are exactly these, each with at least one scenario:

| Criterion | Statement |
|---|---|
| Six elements recognised | The parser SHALL recognise the six element headings regardless of case, trailing whitespace or line endings. |
| Itemised criteria and constraints | The parser SHALL return each `### Criterion:` with its `#### Scenario:` children and each `### Constraint:` as separate named items. |
| Code blocks ignored | Headings inside fenced code blocks SHALL NOT be treated as structure. |
| Requirements scale with risk | `validate` SHALL require Intent and Constraints at `low`; additionally Domain Context, Success Criteria and Validation at `standard`; all six at `high`. |
| Criteria are testable | At `standard` and above, every criterion SHALL have at least one scenario containing WHEN and THEN. |
| Structural mistakes reported | Duplicate elements, duplicate item names, a missing title and mis-levelled `Criterion`/`Scenario`/`Constraint` headings SHALL be reported as errors. |
| Machine-readable results | `validate --json` SHALL print a stable JSON document and exit `0`, `1` or `2` as defined in the project constraints. |
| Self-validation | `openintend validate` run in the OpenIntend repository SHALL exit `0`. |

Constraints: parser and validator are pure functions with no file access; no Markdown library is added.
Ethical Considerations: none specific; state that explicitly and why (the capability reads local files only and makes no decisions about people).

- [ ] **Step 3: Write `design.md`** — the Architecture paragraph and File Structure from this plan.

- [ ] **Step 4: Write `tasks.md`** — one checkbox per Task 3–7 of this plan, with a link to this file.

- [ ] **Step 5: HUMAN GATE — intent, design, tasks**

Stop. The owner reviews the three files and adds one entry per step to `approvals` in `change.yaml` (hash from `shasum -a 256 <file>`). Continue only when all three entries exist.

- [ ] **Step 6: Commit**

```bash
git add openintend/changes/intent-format-and-validate
git commit -m "change: open intent-format-and-validate"
```

---

### Task 3: Project scaffold and CLI entry

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `bin/openintend.js`, `src/cli.ts`
- Test: `tests/cli.test.ts`

**Interfaces:**
- Produces: `buildProgram(): Command` exported from `src/cli.ts` (commander `Command`, name `openintend`, version read from `package.json`). Later tasks register subcommands on it. npm scripts `build` (`tsc`) and `test` (`vitest run`).

- [ ] **Step 1: Write the failing test**

```ts
import { buildProgram } from '../src/cli.js';
test('program is named openintend and has a version', () => {
  const p = buildProgram();
  expect(p.name()).toBe('openintend');
  expect(p.version()).toMatch(/^\d+\.\d+\.\d+/);
});
```

- [ ] **Step 2: Run** `npm test` — expected: FAIL, cannot resolve `../src/cli.js`.
- [ ] **Step 3: Create the config files** per Global Constraints (`tsconfig`: `module`/`moduleResolution` `NodeNext`, `outDir` `dist`, `strict` true; `.gitignore`: `node_modules`, `dist`), run `npm install`, and implement `buildProgram()`. `bin/openintend.js` imports `../dist/cli.js` and calls `buildProgram().parseAsync()`.
- [ ] **Step 4: Run** `npm test` — expected: PASS. Run `npm run build && node bin/openintend.js --version` — expected: `0.1.0`.
- [ ] **Step 5: Commit** — `git commit -m "feat: project scaffold and CLI entry"`

---

### Task 4: Intent parser

**Files:**
- Create: `src/intent/types.ts`, `src/intent/parse.ts`, `tests/fixtures/complete.md`
- Test: `tests/intent/parse.test.ts`

**Interfaces:**
- Produces, in `src/intent/types.ts`:

```ts
export const ELEMENTS = ['Intent', 'Domain Context', 'Success Criteria',
  'Validation', 'Constraints', 'Ethical Considerations'] as const;
export type ElementName = (typeof ELEMENTS)[number];
export type Risk = 'low' | 'standard' | 'high';
export interface Scenario { name: string; body: string; line: number }
export interface Criterion { name: string; body: string; scenarios: Scenario[]; line: number }
export interface Constraint { name: string; body: string; line: number }
export interface Heading { level: number; text: string; line: number }
export interface IntentDoc {
  title: string | null;
  elements: Partial<Record<ElementName, { body: string; line: number }>>;
  criteria: Criterion[];
  constraints: Constraint[];
  duplicateElements: ElementName[];
  otherHeadings: Heading[];   // every heading that is not title, element, or a correctly placed item
}
export interface Issue { level: 'error' | 'warning'; code: string; message: string; line?: number }
```

- Produces, in `src/intent/parse.ts`: `parseIntent(markdown: string): IntentDoc`. Never throws. An element's `body` is its text with item sub-sections included, trimmed. `line` values are 1-based.

- [ ] **Step 1: Write the fixture** `tests/fixtures/complete.md`: a valid file with all six elements, two criteria (the first with two scenarios), two constraints, and a fenced code block inside `## Validation` that contains the lines `## Constraints` and `### Criterion: fake`.

- [ ] **Step 2: Write the failing tests**

```ts
const doc = parseIntent(read('complete.md'));
test('title and six elements', () => {
  expect(doc.title).toBe('Sample');
  expect(Object.keys(doc.elements)).toEqual([...ELEMENTS]);
});
test('criteria carry their scenarios', () => {
  expect(doc.criteria.map(c => c.name)).toEqual(['First', 'Second']);
  expect(doc.criteria[0].scenarios.map(s => s.name)).toEqual(['Happy path', 'Failure']);
});
test('constraints are itemised', () => {
  expect(doc.constraints.map(c => c.name)).toEqual(['Node 20', 'No network']);
});
test('headings in code fences are ignored', () => {
  expect(doc.criteria.some(c => c.name === 'fake')).toBe(false);
  expect(doc.duplicateElements).toEqual([]);
});
test('CRLF, case and trailing space are tolerated', () => {
  const d = parseIntent('# T\r\n\r\n## intent \r\nwhy\r\n## CONSTRAINTS\r\n### Constraint: A\r\nx\r\n');
  expect(d.elements.Intent?.body).toBe('why');
  expect(d.constraints[0].name).toBe('A');
});
test('duplicate element is recorded', () => {
  expect(parseIntent('# T\n## Intent\na\n## Intent\nb\n').duplicateElements).toEqual(['Intent']);
});
test('mis-levelled scenario lands in otherHeadings', () => {
  const d = parseIntent('# T\n## Success Criteria\n### Criterion: A\nSHALL\n### Scenario: B\n- WHEN x THEN y\n');
  expect(d.criteria[0].scenarios).toEqual([]);
  expect(d.otherHeadings).toContainEqual({ level: 3, text: 'Scenario: B', line: 5 });
});
test('empty input', () => {
  expect(parseIntent('')).toMatchObject({ title: null, criteria: [], constraints: [] });
});
```

- [ ] **Step 3: Run** `npx vitest run tests/intent/parse.test.ts` — expected: FAIL, module not found.
- [ ] **Step 4: Implement `parseIntent`.** A single line-by-line pass tracking fence state (``` and ~~~), current element and current criterion. `Criterion:` items are valid only at level 3 under Success Criteria, `Scenario:` only at level 4 under a criterion, `Constraint:` only at level 3 under Constraints; anything else goes to `otherHeadings`.
- [ ] **Step 5: Run** the same command — expected: PASS (8 tests).
- [ ] **Step 6: Commit** — `git commit -m "feat: intent parser"`

---

### Task 5: Validator

**Files:**
- Create: `src/intent/validate.ts`
- Test: `tests/intent/validate.test.ts`

**Interfaces:**
- Consumes: `parseIntent`, `IntentDoc`, `Risk`, `Issue`, `ELEMENTS` from Task 4.
- Produces: `validateIntent(doc: IntentDoc, risk: Risk): Issue[]`, sorted by `line` then `code`. `requiredElements(risk: Risk): ElementName[]`.

Issue codes (all `error` unless marked):

| Code | When |
|---|---|
| `missing-title` | `title` is null |
| `missing-element` | an element required at this risk is absent |
| `empty-element` | a required element's body is empty after removing whitespace and `<!-- -->` comments |
| `duplicate-element` | one per entry in `duplicateElements` |
| `duplicate-item` | two criteria, or two constraints, share a name (case-insensitive) |
| `no-constraint-items` | Constraints is required and present but has no `### Constraint:` |
| `no-criterion-items` | Success Criteria is required and present but has no `### Criterion:` |
| `criterion-without-scenario` | risk ≥ standard and a criterion has no scenarios |
| `scenario-not-testable` | risk ≥ standard and a scenario body lacks `WHEN` or `THEN` (whole word, case-insensitive) |
| `mislevelled-heading` | an `otherHeadings` entry whose text starts with `Criterion:`, `Scenario:` or `Constraint:` |
| `criterion-not-normative` (warning) | a criterion body contains neither `SHALL` nor `MUST` |
| `unknown-heading` (warning) | a level-2 `otherHeadings` entry |

- [ ] **Step 1: Write the failing tests** — one per row of the table, each building a minimal document inline and asserting on `issues.map(i => i.code)`, plus:

```ts
test('required elements by risk', () => {
  expect(requiredElements('low')).toEqual(['Intent', 'Constraints']);
  expect(requiredElements('standard')).toEqual(
    ['Intent', 'Domain Context', 'Success Criteria', 'Validation', 'Constraints']);
  expect(requiredElements('high')).toEqual([...ELEMENTS]);
});
test('complete fixture is clean at high', () => {
  expect(validateIntent(parseIntent(read('complete.md')), 'high')).toEqual([]);
});
test('low risk needs only Intent and Constraints', () => {
  const d = parseIntent('# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n');
  expect(validateIntent(d, 'low')).toEqual([]);
  expect(validateIntent(d, 'standard').map(i => i.code)).toContain('missing-element');
});
test('comment-only element is empty', () => {
  const d = parseIntent('# T\n## Intent\n<!-- fill in -->\n## Constraints\n### Constraint: A\nx\n');
  expect(validateIntent(d, 'low').map(i => i.code)).toEqual(['empty-element']);
});
test('three-hash scenario is an error, not silence', () => {
  const d = parseIntent('# T\n## Success Criteria\n### Criterion: A\nSHALL\n### Scenario: B\n- WHEN x THEN y\n');
  expect(validateIntent(d, 'low').map(i => i.code)).toContain('mislevelled-heading');
});
```

- [ ] **Step 2: Run** `npx vitest run tests/intent/validate.test.ts` — expected: FAIL, module not found.
- [ ] **Step 3: Implement `requiredElements` and `validateIntent`.**
- [ ] **Step 4: Run** the same command — expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: intent validator with risk-scaled requirements"`

---

### Task 6: `validate` command

**Files:**
- Create: `src/project.ts`, `src/commands/validate.ts`
- Modify: `src/cli.ts` (register the command)
- Test: `tests/commands/validate.test.ts`

**Interfaces:**
- Consumes: `parseIntent`, `validateIntent`, `buildProgram`.
- Produces:
  - `findProjectRoot(cwd: string): string | null` — nearest ancestor containing `openintend/config.yaml`.
  - `runValidate(opts: { cwd: string; path?: string; risk?: Risk; json?: boolean }): { exitCode: 0 | 1 | 2; stdout: string; stderr: string }` — pure with respect to the process (no `process.exit`, no direct printing); the commander action prints and exits.
  - CLI: `openintend validate [path] [--risk <low|standard|high>] [--json]`.

Behaviour:
- No `path`: validate every `intent.md` under `openintend/intents/` and under `openintend/changes/*/intents/` (not `changes/archive/`).
- Risk for a file: `--risk` if given; else the `risk` in the enclosing change's `change.yaml`; else `default_risk` from `config.yaml`.
- Warnings never affect the exit code.
- Human output: one line per issue, `<relative path>:<line> <level> <code> <message>`, then `N file(s), E error(s), W warning(s)`.
- JSON output: `{ "files": [{ "path", "risk", "issues": [...] }], "errors": n, "warnings": n }`, files sorted by path.

- [ ] **Step 1: Write the failing tests** using temp directories (`fs.mkdtempSync`):

```ts
test('clean project exits 0', ...);            // config.yaml + one valid intent → exitCode 0
test('errors exit 1 and name the file', ...);  // intent without Constraints → 1, stdout contains 'missing-element'
test('warnings alone exit 0', ...);            // criterion without SHALL at risk low → 0
test('risk comes from change.yaml', ...);      // change with risk: low, intent has only Intent+Constraints → 0
test('--risk overrides', ...);                 // same file, risk: 'high' → 1
test('archive folder is skipped', ...);        // invalid file under changes/archive → 0
test('json shape is stable', ...);             // JSON.parse(stdout) has keys files, errors, warnings; files sorted
test('outside a project exits 2', ...);        // exitCode 2, stderr 'No OpenIntend project found (looked for openintend/config.yaml)', stdout ''
test('missing path exits 2', ...);             // path: 'nope.md' → 2, stderr contains 'nope.md'
test('invalid --risk exits 2', ...);
```

- [ ] **Step 2: Run** `npx vitest run tests/commands/validate.test.ts` — expected: FAIL.
- [ ] **Step 3: Implement** `findProjectRoot`, `runValidate`, and register the command in `buildProgram()`.
- [ ] **Step 4: Run** `npm test` — expected: all PASS.
- [ ] **Step 5: Self-check.** Run `npm run build && node bin/openintend.js validate` in the repository root. Expected: exit `0`, two files checked (`intents/openintend`, `changes/intent-format-and-validate/intents/intent-format`). If it reports errors in the seed files, fix the files, not the validator, unless a test shows the validator is wrong.
- [ ] **Step 6: Commit** — `git commit -m "feat: validate command"`

---

### Task 7: Measure and archive change 1 by hand

**Files:**
- Create: `openintend/changes/intent-format-and-validate/fidelity.md`
- Modify: `openintend/ledger.jsonl`, `openintend/changes/intent-format-and-validate/change.yaml`
- Move: the change folder to `openintend/changes/archive/2026-11-21-intent-format-and-validate/` (use the actual archive date); copy its `intents/intent-format/intent.md` to `openintend/intents/intent-format/intent.md`

**Interfaces:**
- Produces: the `fidelity.md` and ledger shapes that change 4 will generate and read.

- [ ] **Step 1: Write `fidelity.md`**

```markdown
# Fidelity: intent-format-and-validate

| Item | Kind | Status | Evidence |
|---|---|---|---|
| Six elements recognised | criterion | met | tests/intent/parse.test.ts "title and six elements" |
| ...one row per criterion, scenario, constraint and ethical consideration... |

## Scores
- Completeness: <rows met or partial / rows> %
- Correctness: <scenarios with a passing test / scenarios> %
- Consistency: __ — note:
- Alignment: __ — note:
- Overall (lowest of the four): __

## Deviations
- approve, gate, fidelity and archive were done by hand: the commands do not exist yet.
```

Fill the table and the two computed scores from the real test run. Leave Consistency and Alignment blank.

- [ ] **Step 2: HUMAN GATE — fidelity.** Stop. The owner enters Consistency and Alignment with notes and adds the `fidelity` approval to `change.yaml`. The agent does not propose numbers for Alignment.
- [ ] **Step 3: Append the ledger line** (one JSON object per line, keys in this order):

```json
{"date":"2026-11-21","change":"intent-format-and-validate","risk":"standard","implementer":"agent:claude","completeness":0,"correctness":0,"consistency":0,"alignment":0,"overall":0}
```

with the real values.

- [ ] **Step 4: HUMAN GATE — archive.** Stop. The owner adds the `archive` approval.
- [ ] **Step 5: Archive by hand** — move the folder and copy the intent file as listed under Files. Run `node bin/openintend.js validate` — expected: exit `0`, two files (`intents/openintend`, `intents/intent-format`).
- [ ] **Step 6: Commit** — `git commit -m "archive: intent-format-and-validate"`

---

## What comes next

Change 2 (`new`, `status`, `instructions`, deltas, `archive`) starts by writing `openintend/changes/change-workflow/` with its intent, design and tasks, validated by the command built here. From that point the spec's rule applies: once a command exists the next change must use it, and any step done by hand is recorded as a deviation.
