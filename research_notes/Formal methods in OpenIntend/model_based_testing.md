# Model-based testing (MBT) and property-based testing (PBT), as practised in late 2026, with emphasis on JavaScript/TypeScript

Notes compiled 2026-12-04. Sourcing convention: a finding with a link was read or returned by a search in this session. Where a point rests on the researcher's background knowledge and was not re-checked against a source in this session, it is listed under "Gaps" and labelled *recalled, not verified*. Several search answers were summaries of pages, not the pages themselves; those are marked "(search summary)".

## 1. Definitions and taxonomy: classic MBT, stateful PBT, tests derived from formal specs

### Takeaway
All three families share one shape: an abstract model of behaviour, a way to pick action sequences from it, and a comparison of the implementation with the model after each step. They differ in where the sequences come from (graph traversal to a coverage criterion, random generation with shrinking, or a model checker/simulator emitting traces) and in how strong the resulting claim is; none of the three is a proof about the implementation.

### Cited Findings
- The reference taxonomy is Utting, Pretschner and Legeard, "A taxonomy of model-based testing approaches", Software Testing, Verification and Reliability 22(5), pp. 297-312, 2012, DOI 10.1002/stvr.456. The 2012 version has six dimensions; a 2006 working paper by the same authors had seven. Its stated purpose is to classify the approach a given MBT tool uses. "Test selection criteria" is a step in its process figure (requirements -> model -> test selection criteria -> test cases -> test scripts). (search summary) — [Waikato Research Commons](https://researchcommons.waikato.ac.nz/handle/10289/6393); [dblp](https://dblp.org/rec/journals/stvr/UttingPL12)
- fast-check's own definition of its model-based mode: the system is stressed with random command sequences and checked against a simplified model; the model is optional; the docs warn against a model that mimics the system so closely that the test compares code with itself. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- In fast-check a command has three methods: `check(model)` (is this action allowed in the current model state, i.e. the precondition), `run(model, real)` (apply to model and real system and assert, i.e. the postcondition/oracle), `toString()` (how the step is printed in a counterexample). — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Hypothesis (Python) calls the same idea stateful testing: a `RuleBasedStateMachine` with functions marked `@rule`, `@precondition` on rules, and invariants checked between steps. — [Hypothesis: Stateful tests](https://hypothesis.readthedocs.io/en/latest/stateful.html)
- XState's graph utilities are classic graph-based MBT: `getShortestPaths` gives one shortest path to each reachable state (Dijkstra), `getSimplePaths` gives all non-cyclic paths to each reachable state (depth-first search), `getPathsFromEvents` replays one given event sequence as a path. The docs describe shortest paths as minimal state coverage and simple paths as complete transition coverage. — [Stately: xstate/graph](https://stately.ai/docs/xstate-graph)
- The legacy `@xstate/test` API had an explicit coverage check: `testModel.testCoverage()` verifies that every state node (optionally filtered) was traversed by the executed tests. — [Stately: @xstate/test (legacy)](https://stately.ai/docs/xstate-test)
- Quint's docs describe two directions of spec-to-code checking. Model-based testing: the simulator generates traces from the spec, and a test driver replays each trace against the implementation. Trace validation: logs from the running implementation are checked against the spec. — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- TLA+ trace validation (Cirstea, Kuppe, Loillier, Merz, arXiv 2404.16075, 2024): the implementation is instrumented to log events; checking that the log is a behaviour of the spec is reduced to a constrained model-checking problem solved with TLC. The framework ships a Java instrumentation API and TLA+ operators for relating traces to specs. Applied to several distributed programs, it found discrepancies between spec and implementation in every case. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)
- "Smart casual verification" of Microsoft's Confidential Consortium Framework (Howard, Kuppe, Ashton, Chamayou, Crooks, arXiv 2406.17455, 2024): TLA+ specs bound to the C++ implementation by trace validation, run in CI; the authors document six bugs prevented. — [arXiv 2406.17455](https://arxiv.org/pdf/2406.17455)
- The S3 ShardStore authors call their approach "lightweight formal methods" and state its limit directly: it gives fewer guarantees than full formal verification and can still miss bugs. — [ShardStore SOSP 2021 poster](https://www.cs.utexas.edu/%7Ebornholt/papers/shardstore-sosp21.poster.pdf)

### Inferences
- A workable three-way split for the report:
  1. Classic MBT: an explicit finite graph (FSM, statechart, labelled transition system); tests are selected by a structural coverage criterion over that graph; generation is usually offline (paths computed first, executed later). XState `xstate/graph` and GraphWalker belong here.
  2. Stateful ("model-based") PBT: the model is ordinary code holding abstract state; commands carry preconditions and postconditions; sequences are random and generated online against the evolving model state; a failing sequence is shrunk. QuickCheck state machines, Hypothesis stateful, fast-check `fc.commands` belong here. Coverage is statistical, not structural, unless the tool is asked to report it.
  3. Tests from formal specs: the model is a specification in a language with its own checker (TLA+, Quint, P, Lean). Either the checker/simulator emits traces that drive the implementation (Quint `--mbt`), or implementation logs are checked to be behaviours of the spec (trace validation), or random inputs are fed to both an executable spec and the implementation (differential testing, Cedar). The extra value over family 2 is that the same model can also be model-checked or proved, so "the model is wrong" has an independent check.
- Relation to formal verification: model checking and proof establish properties of the model (for all behaviours within bounds, or for all behaviours). MBT/PBT establish only that the sampled behaviours of the implementation agreed with the model. The honest wording for a check result is "N sequences conformed", never "conforms".
- The oracle in all three is the model: the expected result is whatever the model computes. This is why MBT sidesteps the usual oracle problem for sequences, and also why a wrong model yields confident wrong verdicts.

### Gaps
- The six dimension names of the 2012 taxonomy were not retrieved in this session. *Recalled, not verified*: model scope (input-only vs input-output), model characteristics (timed/untimed, deterministic/non-deterministic, discrete/continuous/hybrid), modelling paradigm (state-based/pre-post, transition-based, history-based, functional, operational, stochastic, data-flow), test selection criteria (structural model coverage, data coverage, requirements-based, ad-hoc test case specifications, random and stochastic, fault-based), test generation technology (random, graph search, model checking, symbolic execution, theorem proving, constraint solving), and test execution (online vs offline). Verify against DOI 10.1002/stvr.456 before quoting.
- *Recalled, not verified*: the standard FSM coverage criteria (all-states, all-transitions, all-transition-pairs, all-paths) and their subsumption order come from Utting and Legeard's book "Practical Model-Based Testing" (2007); "all-pairs" is also the name of a combinatorial input-coverage criterion (pairwise), which is what Tcases implements. The two uses of the word should be kept apart in the report.
- Not researched in this session: Modelator (Informal Systems, TLA+/Apalache traces to Rust tests; its role has since been taken over by Quint tooling), P's PObserve (checking production logs against P specs at AWS), Kani and Proptest (bounded model checking and PBT for Rust; Kani is verification of code, not MBT), Stateright (Rust model checker whose actor models can run as the real system), Spec Explorer (Microsoft, discontinued), TorXakis (ioco-based online MBT, academic), Tcases. No sources fetched; treat as pointers only.

## 2. Tools: JS/TS in detail, other ecosystems briefly; maintenance status and versions

### Takeaway
For a vitest project the maintained, zero-friction option is fast-check (4.11.0 stable, 5.0.0 in beta) with `@fast-check/vitest` (0.6.1, released 2026-12-01, supports vitest 4.1 and 5). XState's path generation now lives in `xstate/graph` and is maintained; GraphWalker's repository was archived on 2026-10-17; Quint has a third-party TypeScript trace-replay library.

### Cited Findings
fast-check
- npm `latest` is 4.11.0; `next` is 5.0.0-beta. Release dates were not retrieved. — [npm registry: fast-check](https://registry.npmjs.org/fast-check)
- The documentation site serves a 5.x preview alongside stable 4.x docs and a 3.x-to-4.x migration guide. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Model-based API: `fc.commands([...arbitraries of commands], { size, replayPath })` generates a scenario and shrinks failing scenarios better than a plain `fc.array` would; `fc.modelRun` runs synchronous commands, `fc.asyncModelRun` asynchronous ones, `fc.scheduledModelRun` runs asynchronous commands under fast-check's scheduler to expose race conditions. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Replaying a model-based failure needs three values, all printed in the failure log: `seed` and `path` (passed to `fc.assert`) and `replayPath` (passed to `fc.commands`). `replayPath` records which commands actually executed, so the shrinker skips generated commands whose `check` returned false. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Commands may store values observed during `run` so that `toString()` prints the concrete value used, which makes the counterexample readable. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)

@fast-check/vitest
- Latest is 0.6.1, released 2026-12-01. Peer dependency `vitest: ^4.1.0 || ^5.0.0`; depends on `fast-check ^4.10.3` or 5.x. — [npm registry: @fast-check/vitest](https://registry.npmjs.org/@fast-check/vitest)
- Two modes. `test.prop([...arbitraries] | {named arbitraries}, fc.Parameters?)` is full PBT (many runs, shrinking, sync or async predicates). A "one-time random" mode gives the test body a `g` helper to draw values (for example `g(fc.string)`); it is reproducible but runs once and does not shrink. — [npm registry: @fast-check/vitest](https://registry.npmjs.org/@fast-check/vitest)
- Seed control: globally with `fc.configureGlobal({ seed })` or per test with `test.prop(..., { seed: 4242 })`. Vitest `beforeEach`/`afterEach` run around every predicate execution. `.only`, `.skip`, `.todo`, `.concurrent` are supported. — [npm registry: @fast-check/vitest](https://registry.npmjs.org/@fast-check/vitest)
- Context: Vitest 4.1 was announced 2026-03-12 and Vitest 5.0 on 2026-09-03. (search summary) — [Vitest 4.1 blog](https://main.vitest.dev/blog/vitest-4-1); [Vitest releases](https://cn.vitest.dev/releases)

XState
- In XState v5 the graph and test-model utilities are part of the main package: import from `xstate/graph`. The standalone `@xstate/graph` package is deprecated. — [Stately: xstate/graph](https://stately.ai/docs/xstate-graph)
- `createTestModel(machine)` returns a model with `getShortestPaths`, `getSimplePaths` and `getPaths(pathGenerator)` (custom generators); each returned path has a `test(...)` method that drives the system under test. Traversal options: `events` (payloads, static or per state), `toState`, `fromState`, `stopWhen`, `limit` (cap on unique states), `serializeState`/`serializeEvent`. — [Stately: xstate/graph](https://stately.ai/docs/xstate-graph)
- The `@xstate/test` docs page is marked as documenting the legacy `createModel` API (`xstate@4`, `@xstate/test@0.5`: `getShortestPathPlans`, `getSimplePathPlans`, `getPlanFromEvents`, `testCoverage`). It directs v5 users to `xstate/graph` and XState v6 beta users to `@xstate/test@beta`. — [Stately: @xstate/test (legacy)](https://stately.ai/docs/xstate-test)
- XState v6 is in beta; its testing page says `xstate/graph` only generates paths, and running paths against an implementation with a per-step comparison is done by `testPaths(machine, { paths, sut })` from `@xstate/test`. (search summary; beta guidance) — [Stately: XState v6 testing](https://stately.ai/docs/xstate/v6/testing)
- A published `xstate@5.32.5` contains `src/graph/TestModel.d.ts`, confirming the test model ships inside `xstate` 5.x. (search result listing) — [unpkg: xstate 5.32.5](https://app.unpkg.com/xstate@5.32.5/files/dist/declarations/src/graph/TestModel.d.ts)

Quint
- The documentation domain now redirects from quint-lang.org to quint.sh. — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- Trace generation: `quint run bank.qnt --mbt --n-traces=10000 --out-itf=traces/out.itf.json`. `--mbt` adds two fields to every state of the ITF (Informal Trace Format, JSON) trace: `mbt::actionTaken` (name of the action that produced the state) and `mbt::nondetPicks` (the value of each nondeterministic choice). `--n-traces` sets how many traces are kept: the longest when no invariant is violated, the shortest when one is. `--max-samples` defaults to 10k. — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- The driver pattern: handle `init`, then dispatch on `mbt::actionTaken` with parameters from `mbt::nondetPicks`, and compare errors and optionally state with the trace. The worked example is in Rust (a toy bank whose double-sell bug the test finds); the hand-written Rust instructions are marked deprecated in favour of the Quint Connect library. The page says the approach has also been used in Go, C++ and Java, and cites no formal case study. — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- A third-party npm package, `@firfi/quint-connect` (2.1.0 seen), spawns `quint run --mbt`, parses the ITF traces, replays them through a user-written driver and can compare spec state with implementation state after every step. It needs Node.js 21+, ESM and the Quint CLI (`npx @informalsystems/quint`). It returns the seed, and `traceDir` keeps the ITF files after the run; a `generation` option can use a named Quint test instead of random simulation. It is built on the Effect library. (search summary) — [unpkg: @firfi/quint-connect README](https://app.unpkg.com/@firfi/quint-connect@2.1.0/files/README.md)
- Sibling libraries exist for Rust (`quint-connect` crate with `#[quint_run]` and `#[quint_test]` macros) and Elixir (`quint_connect`). (search summary) — [docs.rs: quint-connect](https://docs.rs/quint-connect)

GraphWalker
- Latest release is 4.3.3 (release notes reference merges from September 2024). The repository page states it "was archived by the owner on Oct 17, 2026" and is read-only. — [GraphWalker releases](https://github.com/GraphWalker/graphwalker-project/releases)

Other ecosystems
- Hypothesis keeps stateful testing as a documented core feature (`RuleBasedStateMachine`, `@rule`, `@precondition`, invariants). — [Hypothesis: Stateful tests](https://hypothesis.readthedocs.io/en/latest/stateful.html)
- A Rust crate `hegeltest` (0.4.5 seen) offers Hypothesis-backed PBT with a `state_machine` attribute macro. Maturity not assessed. (search result listing) — [docs.rs: hegeltest](https://docs.rs/crate/hegeltest/0.4.5/source/src/stateful.rs)
- TLA+: trace validation tooling around TLC with a Java instrumentation API. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)

### Inferences
- For a Node.js/TypeScript CLI tested with vitest, fast-check is the only option here that adds no new runtime, no JVM and no separate spec language; it would be a dev dependency (the project rule limiting runtime dependencies to `commander` and `yaml` is about runtime, so the reader must decide whether a dev dependency is acceptable).
- XState is a reasonable fit only if the workflow is already, or is willingly, described as a statechart; adding `xstate` purely for path generation brings a large dependency for what is, for a small graph, a few dozen lines of breadth-first search.
- Quint is the route when the same model should also be model-checked (`quint verify`) and simulated. In the TypeScript ecosystem the replay glue is a single third-party package with a heavy dependency (Effect); the ITF format is plain JSON, so a hand-written replay driver is small.
- GraphWalker should no longer be recommended for new work: archived, JVM-based.
- Playwright-based MBT in practice means XState paths (or fast-check commands) whose step implementations call Playwright; it is not relevant to a CLI without a UI.

### Gaps
- Exact release dates of fast-check 4.11.0 and the 5.0.0 beta were not retrieved (registry response truncated).
- Not verified in this session: current versions and status of QuickCheck (Haskell; `quickcheck-state-machine`, `quickcheck-dynamic`), PropEr and Quviq QuickCheck (Erlang; Quviq's is commercial), Stateright, proptest-state-machine, Spec Explorer, Tcases, TorXakis, jqwik (Java, has stateful "action chains"), Antithesis Bombadil (property-based browser testing). Searches returned nothing usable for these.
- Whether `@xstate/test@beta` for v6 restores a coverage report comparable to the legacy `testCoverage()` was not checked.
- No source found for a maintained, widely used Playwright-specific MBT package.

## 3. How Gherkin/BDD scenarios relate to models and properties

### Takeaway
A scenario is one trace: a start state (Given), an action sequence (When), and expected observations (Then). A model defines the set of all allowed traces. There is published work in both directions (deriving a model from scenarios, and generating further scenarios from a model), and replaying a fixed event sequence against a model is a built-in operation in XState and Quint.

### Cited Findings
- Colombo, Micallef and Scerri, "Verifying Web Applications: From Business Level Specifications to Automated Model-Based Testing" (MBT workshop 2014, arXiv 1403.7258): system models are generated automatically from existing Gherkin scenarios so that an MBT tool (QuickCheck) can generate further tests, including interactions between scenarios that no single scenario covers. — [arXiv 1403.7258](https://arxiv.org/abs/1403.7258v1)
- A secondhand summary of that paper states the automated approach reproduced 74% of manual tests; this figure was not confirmed against the paper. (search summary) — [arXiv 1403.7258](https://arxiv.org/pdf/1403.7258)
- PICKLES (arXiv 2604.26572, April 2026): extends Gherkin-style scenarios into a richer notation; each scenario is translated to a symbolic transition system; these are composed into one master model; test cases are derived from the master model and translated back into scenario form. The authors claim significantly higher coverage than plain BDD from the same scenarios. (search summary; preprint) — [arXiv 2604.26572](https://arxiv.org/html/2604.26572v1)
- "Behaviour Driven Formal Model Development" (ICFEM 2018, University of Southampton; Event-B and iUML-B): scenarios are used as acceptance tests of the formal model itself; the model is then mutated to generate further scenarios, which domain experts accept or reject. — [ePrints Soton](https://eprints.soton.ac.uk/422289/2/ICFEM2018.pdf)
- XState: `getPathsFromEvents(logic, events)` traces one given event sequence through the machine and returns the resulting path; the legacy `getPlanFromEvents(events, { target })` throws when the last state reached does not match the stated target. — [Stately: xstate/graph](https://stately.ai/docs/xstate-graph); [Stately: @xstate/test (legacy)](https://stately.ai/docs/xstate-test)
- Quint: a trace can come from a named Quint test instead of random simulation (the `generation` option of `@firfi/quint-connect`; `#[quint_test]` in the Rust crate), i.e. a scripted scenario written in the spec language is replayed against the implementation. (search summary) — [unpkg: @firfi/quint-connect README](https://app.unpkg.com/@firfi/quint-connect@2.1.0/files/README.md); [docs.rs: quint-connect](https://docs.rs/quint-connect)
- fast-check: the `examples` option runs user-supplied inputs before generated ones; each example replaces one generated run (5 examples means 5 fewer generated values); failing examples are shrunk. — [fast-check: User definable values](https://fast-check.dev/docs/configuration/user-definable-values/)
- Research on generalising example tests to properties exists for Java: Teralizer turns conventional JUnit tests into jqwik property-based tests by semantic analysis (arXiv 2512.14475 and a tool paper, arXiv 2611.19242). (search result listing; not read) — [arXiv 2512.14475](https://arxiv.org/pdf/2512.14475)

### Inferences
- Three checkable relations between a scenario set S and a model M, in increasing strength:
  1. Each scenario is a trace of M (the model accepts every approved example). Cheap, deterministic, no implementation needed. It checks the model against the human-approved examples, which addresses "the model itself is wrong".
  2. The implementation conforms to M on each scenario (ordinary scenario execution with the model as oracle).
  3. The implementation conforms to M on generated traces beyond S (MBT/PBT proper).
- Scenario coverage of the model is measurable: which model states/transitions do the approved scenarios exercise? Uncovered transitions are either missing scenarios or behaviour nobody approved. For an approval-gated tool this is the most directly useful by-product: it turns "are the scenarios complete?" into a list.
- The Event-B work suggests the reverse flow fits a human gate well: generated traces that reach behaviour not covered by any approved scenario are shown to the person as candidate scenarios to accept or reject, instead of being silently treated as specification.
- Mapping to PBT vocabulary: Given = generator constraint or precondition (`check`), When = command, Then = postcondition/invariant. A scenario with its concrete values removed is a property; the scenario's concrete values are one `examples` entry for that property.
- Criteria written as universally quantified statements ("a closed gate never permits archive") are invariants; scenarios are witnesses. A spec that holds both already has the two halves MBT needs, minus the transition structure.

### Gaps
- No source found for a maintained Cucumber/Gherkin tool that checks scenarios against a state model or integrates PBT; the literature found is research prototypes.
- No primary source retrieved on the "specification by example vs properties" debate itself (for instance Adzic's "Specification by Example" or practitioner essays contrasting the two).
- The PICKLES coverage claim is from a 2026 preprint summary; numbers not retrieved.
- Deriving models or properties from scenarios with LLMs is out of scope here (covered by another researcher).

## 4. Documented effectiveness

### Takeaway
The industrial evidence is a set of strong case studies in which a model plus generated sequences found defects that example tests had missed (over 200 issues for AUTOSAR at Volvo, 16 for S3 ShardStore, 21 for Cedar, 6 for CCF). Controlled evidence is thinner: one mutation study of Python projects (OOPSLA 2025) and one interview study at Jane Street (ICSE 2024).

### Cited Findings
- AUTOSAR at Volvo Cars (Arts, Hughes, Norell, Svensson, "Testing AUTOSAR software with QuickCheck", 2015): over 3000 pages of textual specification were turned into QuickCheck models; many vendor implementations were tested with large volumes of generated tests; over 200 issues were raised with Volvo and the vendors. (search summary) — [Chalmers Research](https://research.chalmers.se/en/publication/?id=219899)
- John Hughes, "Experiences with QuickCheck: Testing the Hard Stuff and Staying Sane" (2016 book chapter) is the retrospective covering about 15 years of QuickCheck use, and describes the AUTOSAR project as the largest QuickCheck project to that date. — [Chalmers Research](https://research.chalmers.se/en/publication/232550)
- Amazon S3 ShardStore (Bornholt et al., SOSP 2021, DOI 10.1145/3477132.3483540): executable reference models, written in the implementation language (Rust), are checked against the implementation by generating random operation sequences, applying them to both, and comparing the key-value mapping after each step ("property-based testing for refinement"). The work kept 16 issues from reaching production, including crash-consistency and concurrency bugs. The team built and open-sourced the Shuttle model checker for concurrent Rust code. — [ShardStore paper (PDF)](https://www.cs.utexas.edu/%7Ebornholt/papers/shardstore-sosp21.pdf); [poster](https://www.cs.utexas.edu/%7Ebornholt/papers/shardstore-sosp21.poster.pdf)
- Cedar ("How We Built Cedar: A Verification-Guided Approach", FSE Companion 2024, arXiv 2407.01688): an executable model in Lean with mechanised proofs; differential random testing with cargo-fuzz sends millions of generated requests, entities and policies to both the Lean model and the Rust implementation, and any disagreement is a bug. Proofs found 4 bugs in the policy validator; differential and property-based testing found 21 more. — [arXiv 2407.01688](https://arxiv.org/html/2407.01688v1)
- AWS reports running millions of such differential test cases nightly for Cedar. (search summary) — [AWS Open Source Blog](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development)
- CCF: trace validation against TLA+ specs in CI; six bugs prevented. — [arXiv 2406.17455](https://arxiv.org/pdf/2406.17455)
- TLA+ trace validation found spec/implementation discrepancies in every program it was applied to. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)
- "An Empirical Evaluation of Property-Based Testing in Python" (OOPSLA 2025, DOI 10.1145/3764068): 426 Python programs using Hypothesis; 12 categories of property-based test; mutation testing on the suites of 40 projects. On average each property-based test detects about 50 times as many mutations as the average unit test, and 76% of the mutations found were found within the first 20 inputs. The 50x figure is per test, not a suite-level mutation score. (search summary) — [SPLASH 2025 programme](https://2025.splashcon.org/details/OOPSLA/102); [Crossref record](https://api.crossref.org/works/10.1145%2F3764068)
- "Property-Based Testing in Practice" (Goldstein, Cutler, Dickstein, Pierce, Head; ICSE 2024, DOI 10.1145/3597503.3639581): 30 in-depth interviews with experienced PBT users at Jane Street. PBT is used mainly in "high-leverage" settings where properties are easy to identify (the paper highlights differential testing against another implementation or model among these); its main value is testing complex code and raising confidence beyond conventional tests. Open problems named: generator performance, better random data generation, test-case reduction, and ways to evaluate how effective a property-based test was. — [ICSE 2024 page](https://conf.researchr.org/details/icse-2024/icse-2024-research-track/90/Property-Based-Testing-in-Practice); [author copy](https://cis.upenn.edu/~bcpierce/papers/icse24-pbt-in-practice)
- A follow-up paper cites that study as showing many practitioners run property-based tests very frequently and with a very short time budget. — [arXiv 2503.19797](https://arxiv.org/html/2503.19797v1)
- A separate group (Oliveira, Corgozinho, Rocha, Valente; UFMG) classified 367 real property-based tests from 244 Python projects; it is a usage study without mutation scores, and its listed publication dates (2026/2027) could not be confirmed. (search summary) — [UFMG preprint](https://homepages.dcc.ufmg.br/~mtov/pub/2027-esem-pbt-python.pdf)

### Inferences
- The recurring success pattern is the one closest to the reader's situation: a small executable reference model in the same language as the implementation, random operation sequences applied to both, state compared after every step (ShardStore). It needs no new language or tool beyond a PBT library.
- "76% of mutations found within the first 20 inputs" supports small run counts for per-commit checks; stateful tests need more because depth of sequence matters, but the same diminishing-returns shape should be expected and can be measured locally with a parameter sweep.
- All the industrial numbers are self-reported counts of bugs found, without a comparison arm; they show the technique finds real defects, not how much more it finds per unit of effort than example tests. The OOPSLA 2025 mutation study is the only comparative number found.

### Gaps
- Not retrieved in this session (*recalled, not verified*): Hughes, Pierce, Arts, Norell, "Mysteries of Dropbox: Property-Based Testing of a Distributed Synchronization Service" (ICST 2016), which modelled file synchronisation and tested Dropbox, Google Drive and ownCloud, finding surprising behaviours including data loss; the Quviq/Basho LevelDB work, where QuickCheck found a 17-step counterexample and, after a fix, a 31-step one (reported in Hughes's talks); Ericsson and Klarna (dets race conditions) cases from Hughes's "QuickCheck Testing for Fun and Profit" (2007). The searches returned only the citation of the Dropbox paper and nothing on LevelDB.
- Jepsen: not researched. Jepsen generates random operation histories under fault injection and checks them against consistency models (linearizability checker Knossos, Elle); it is MBT with the model being a consistency specification, but no source was fetched.
- No study found comparing stateful/model-based PBT with example tests by mutation score in JavaScript/TypeScript.
- Venue of the CCF paper (believed NSDI 2025) was not confirmed by the sources found.

## 5. Costs and failure modes

### Takeaway
The documented costs are: the model drifting into a second implementation, the model being wrong, the time budget, generator quality, and reproducibility. Primary sources state several of these directly; others are well-known practice that this session could not source.

### Cited Findings
- Model as second implementation: fast-check's docs warn that the model must stay a simplification, otherwise the test compares code with itself. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Guarantees are partial: the ShardStore authors state that their approach gives fewer guarantees than full verification and can miss bugs. — [ShardStore poster](https://www.cs.utexas.edu/%7Ebornholt/papers/shardstore-sosp21.poster.pdf)
- Quint's MBT explores some paths, not all; a practitioner primer makes the same point with `quint run --mbt --max-steps 5 --n-traces 20 --out-itf traces.json`. (search summary) — [see-quick blog](https://see-quick.github.io/posts/model-based-testing-with-formal-verification)
- Resource cost: generating 10,000 Quint traces writes 10,000 ITF files, and the docs give a Node heap workaround (`NODE_OPTIONS="--max-old-space-size=8192"`). — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- Time budget: Jane Street practitioners run property tests very often with very short budgets, which makes generator speed a practical limit. — [arXiv 2503.19797](https://arxiv.org/html/2503.19797v1)
- Open problems named by practitioners: generating good random data, test-case reduction, and knowing how effective a test run was. — [ICSE 2024 page](https://conf.researchr.org/details/icse-2024/icse-2024-research-track/90/Property-Based-Testing-in-Practice)
- Shrinking has limits: in fast-check, user-supplied examples cannot be shrunk through `.chain`, and `.map` needs an `unmapper`. — [fast-check: User definable values](https://fast-check.dev/docs/configuration/user-definable-values/)
- Shrinking of command sequences depends on knowing which commands really ran (`replayPath`), because generated commands whose precondition failed are skipped. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Test hooks multiply: with `@fast-check/vitest`, `beforeEach`/`afterEach` run for every predicate execution, so expensive setup (temporary project directories, building a binary) is paid once per generated case. — [npm registry: @fast-check/vitest](https://registry.npmjs.org/@fast-check/vitest)
- Spec/implementation mismatch is common once checked: trace validation found discrepancies in every case studied, and these can be errors in the spec as well as in the code. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)
- Maintenance risk of tooling: GraphWalker archived 2026-10-17; `@xstate/test` and `@xstate/graph` deprecated and folded into `xstate`, with the API changing again in the v6 beta. — [GraphWalker releases](https://github.com/GraphWalker/graphwalker-project/releases); [Stately: @xstate/test (legacy)](https://stately.ai/docs/xstate-test)

### Inferences
- Flakiness: a randomly seeded property that fails one run in fifty looks like a flaky test to CI. The two standard policies are (a) a fixed seed in the gating run, which makes the check deterministic but explores nothing new, and (b) a random seed that is always recorded, with the failing seed/path committed as a regression example. A tool that issues verdicts needs to say which policy a given check used, because "passed with fixed seed 42" and "passed 1000 fresh runs" are different evidence.
- For a CLI whose tests execute the built binary in temporary projects, each model step costs a process spawn (tens of milliseconds or more). A sequence of 20 commands times 100 runs is 2000 spawns, before shrinking. Stateful tests should therefore target the in-process command functions (`run<Name>(opts): CommandResult`) and keep binary-level runs few.
- Wrong-model risk has three mitigations found in the sources: keep the model much smaller than the code (ShardStore, fast-check), check the model independently (model checking in Quint/TLA+, proofs in Cedar), and check approved examples against the model (section 3). Only the third needs no formal tool.
- Preconditions that reject most generated commands silently reduce effective test depth; without statistics on executed commands a "100 runs passed" line can hide near-empty sequences.
- Nondeterminism in the system under test (timestamps, hashes of file contents, ordering of directory listings) must be controlled or abstracted in the model, or failures will not replay from the seed.

### Gaps
- No primary source fetched for general flakiness rates of PBT in CI, or for Hypothesis's example database and `derandomize` settings (*recalled, not verified*: Hypothesis stores failing examples in a local database and replays them first; CI profiles commonly set `derandomize=True`).
- No quantitative data found on the effort of writing and maintaining models relative to example tests, apart from the AUTOSAR figure (3000 pages of spec into models), which gives no person-hours.
- fast-check's time-limit parameters (`interruptAfterTimeLimit`, `skipAllAfterTimeLimit`, `timeout`) and the default `numRuns` (*recalled, not verified*: 100) could not be confirmed; the documentation URL tried returned 404.

## 6. Reproducibility and reporting: what a tool would record as evidence

### Takeaway
Each tool family already emits a small, replayable evidence record: fast-check a seed, a path and (for command sequences) a replay path plus the shrunk counterexample; Quint a seed and ITF trace files; XState the list of paths and, in the legacy API, state coverage. A check runner can store these verbatim.

### Cited Findings
- fast-check failure report, as documented: `Error: Property failed after 1 tests`, then `{ seed: -1819918769, path: "0:...:3", endOnFailure: true }`, then `Counterexample: [[2,1000000000]]`, `Shrunk 66 time(s)`, and `Got error: AssertionError: ...`. — [fast-check: Read test reports](https://fast-check.dev/docs/tutorials/quick-start/read-test-reports/)
- Replay: pass `{ seed, path, endOnFailure: true }` to `fc.assert`; the failing case then runs directly without regenerating earlier values. Dropping `path` restarts from the seed; dropping `endOnFailure` lets shrinking continue. `verbose` defaults to 0; level 2 adds stack traces and an execution summary of the shrinking steps. — [fast-check: Read test reports](https://fast-check.dev/docs/tutorials/quick-start/read-test-reports/)
- Model-based runs add `replayPath` on `fc.commands`; the failure log shows seed, path and replayPath together, and each command's `toString()` is the printed step. — [fast-check: Model-based testing](https://fast-check.dev/docs/advanced/model-based-testing/)
- Known counterexamples can be pinned with `examples`, which run before generated values. — [fast-check: User definable values](https://fast-check.dev/docs/configuration/user-definable-values/)
- Quint: traces are ITF JSON files (`out0.itf.json` ...); every state carries `mbt::actionTaken` and `mbt::nondetPicks`, so a trace is a complete, tool-independent record of what was executed; an ITF Trace Viewer extension exists for VS Code. — [Quint: Model-based testing](https://quint.sh/docs/model-based-testing)
- `@firfi/quint-connect` returns the number of traces replayed and the seed, and passing the same seed regenerates the same traces; `traceDir` keeps the trace files. (search summary) — [unpkg: @firfi/quint-connect README](https://app.unpkg.com/@firfi/quint-connect@2.1.0/files/README.md)
- XState: generated paths are data (sequences of state and event), and the generator used determines the coverage claim: shortest paths give state coverage, simple paths give transition coverage; the legacy API's `testCoverage()` asserted that all (filtered) state nodes were visited. — [Stately: xstate/graph](https://stately.ai/docs/xstate-graph); [Stately: @xstate/test (legacy)](https://stately.ai/docs/xstate-test)
- TLA+ trace validation's evidence is the recorded implementation log plus TLC's verdict that the log is (or is not) a behaviour of the spec. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)
- Practitioners themselves lack good measures of how effective a property-based run was; this is listed as an open problem. — [ICSE 2024 page](https://conf.researchr.org/details/icse-2024/icse-2024-research-track/90/Property-Based-Testing-in-Practice)

### Inferences
- A minimal evidence record for an MBT/PBT check, derivable from what the tools emit:
  - identity: digest of the model file and of the test/driver file; tool name and version (results depend on the generator implementation, so a seed is only replayable against the same library version);
  - configuration: seed (and whether fixed or fresh), number of runs requested, maximum sequence length/size, time limit;
  - outcome on pass: runs executed, runs skipped by preconditions, total commands executed, distribution of command kinds, and model coverage (states and transitions visited out of total; for XState the generator name);
  - outcome on fail: seed, path, replayPath, shrunk counterexample as a readable command list, number of shrinks, the assertion message; for trace-based tools the path of the failing ITF file and the step index.
- The pass-side statistics matter as much as the failure data: they are what distinguishes a meaningful pass from a vacuous one, and they are exactly what practitioners say is missing.
- A check defined as a command (exit code plus output) can carry all of this if the test prints one machine-readable line (JSON) that the runner stores; fast-check's `reporter` hook exposes run details programmatically (*recalled, not verified*: `RunDetails` has `failed`, `numRuns`, `numSkips`, `numShrinks`, `seed`, `counterexample`, `counterexamplePath`, `failures`, `executionSummary`).
- For an append-only ledger, the natural entry is the seed plus the digests and counts, not the traces; counterexamples belong in the repository as pinned examples or scenarios, where a person can approve them.
- Transition coverage for fast-check models is not built in; it must be collected by the commands themselves (each `run` increments a counter keyed by model state before/after) and emitted at the end.

### Gaps
- fast-check's `RunDetails` field list, `fc.statistics`, `reporter`/`asyncReporter` and default `numRuns` were not confirmed from the docs in this session.
- Whether `quint run` prints the seed by default and the exact `--seed`/`--max-steps` semantics were not on the page read.
- No source found describing a standard, cross-tool report format for PBT/MBT results (ITF covers traces only; nothing comparable to JUnit XML for seeds and coverage was found).
- Whether `@fast-check/vitest` surfaces seed and path in vitest's reporter output (as opposed to the thrown error message) is not stated in its README.
