# Formal verification of software in 2026: lightweight and practical methods for a small developer tool

Research date: 2026-12-04. Dates of older results are given inline. Facts I could not confirm from a page I read in this session are listed under "Gaps", not under "Cited Findings", even where they are widely repeated.

## 1. What are the main families of technique, and what does each guarantee and not guarantee?

### Takeaway
Two questions separate the families: is the thing being checked a *design/model* or the *code*, and is the answer *exhaustive* (proof, or all states within a bound) or *sampled* (simulation, testing). Design-level model checking is cheap and finds design bugs but says nothing about the code; deductive code verification says something about the code but costs person-years; everything in between (bounded checking, property-based testing against a reference model, runtime trace checking) trades completeness for automation.

### Cited Findings

**The basic split**
- Hillel Wayne (Jan 2019) divides the field into "code verification (CV) and design verification (DV)": CV checks an implementation against a spec, DV checks a higher-level design. — [Wayne, Why Don't People Use Formal Methods?](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- Same source: model checking avoids writing proofs by exhaustively exploring reachable states, lowers the skill barrier and produces counterexamples; its drawbacks are unbounded models and state-space explosion. — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- Same source: partial verification (proving only some properties such as no out-of-bounds writes) is practical; "You can still get a lot of benefit out of this." — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)

**Model checking of designs (TLA+/PlusCal, Quint, P, Alloy 6, FizzBee)**
- TLA+ at AWS (2015): used since 2011 for "difficult design problems"; on DynamoDB the model checker found a bug whose shortest error trace was "35 high-level steps". Asked whether the code implements the verified design: "The answer is we do not know." — [Newcombe et al., CACM April 2015, abridged by Lamport](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)
- TLC is an explicit-state checker that "cannot handle infinite domains"; Apalache is a symbolic checker doing bounded model checking (Quint's `verify` defaults to `--max-steps` 10 with Apalache). — [Quint CLI manual](https://quint.sh/docs/quint)
- Apalache also supports checking an inductive invariant (`--inductive-invariant`, Apalache only), which is the route to an unbounded result for safety properties. — [Quint CLI manual](https://quint.sh/docs/quint)
- P is "a state-machine-based language for modeling and analysis of distributed systems"; designs are modelled as communicating state machines. Used at AWS since 2019. — [P case studies](https://p-org.github.io/P/casestudies/); [Brooker and Desai, CACM June 2025](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)
- Alloy 6.2.0 (Jan 2025): the Electrod backend "now handles all of Alloy (incl. integers)"; temporal properties are checked through NuSMV/nuXmv. — [Alloy releases](https://github.com/AlloyTools/org.alloytools.alloy/releases)
- FizzBee's specification language is Starlark, a subset of Python. — [FizzBee getting started](https://fizzbee.io/tutorials/getting-started)

**Random simulation of a model (weaker than model checking)**
- `quint run` is random simulation "to find violating traces" (defaults: 20 steps, 10,000 samples). A pass means no violation was found in the sampled traces, not that none exists. — [Quint CLI manual](https://quint.sh/docs/quint)

**Deductive program verification (Dafny, Lean 4, Rocq, Isabelle, F*, Why3, Verus)**
- Dafny's verifier is powered by Boogie and Z3; Dafny compiles to .NET (via C#), Java, JavaScript, Go and C++ (a Python backend section also exists in the reference manual). — [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- The Dafny manual has dedicated sections on "Debugging brittle verification" and "Measuring proof brittleness", i.e. the vendor treats SMT proof instability as a normal operating concern. — [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- Cost data points: IronFleet "5,000 lines of verified Dafny code in only 3.7 person-years"; seL4 developers managed "the equivalent of two lines of C a day". — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- What a proof does not cover: in CompCert, Csmith (PLDI 2011) found wrong-code bugs "in unproved parts of CompCert" (the then-unverified front end) while finding none in the verified parts. — [Yang et al., PLDI 2011 preprint](https://www-old.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf); [Ringer et al., QED at Large](https://arxiv.org/pdf/2003.06458)

**SMT-based bounded checking of code (Kani, CBMC)**
- Kani (Rust) uses CBMC as its engine. Loops are unwound to a configurable bound; verification results are sound only if all unwinding assertions pass. — [Kani documentation](https://model-checking.github.io/kani/print.html)
- A 2026 paper describes Kani's function contracts, loop contracts, quantifiers and stubbing, which allow unbounded reasoning; guarantees then depend on the harness covering the inputs and on the user-written contracts being right. — [Kani: A Model Checker for Rust, arXiv 2607.01504](https://arxiv.org/abs/2607.01504)

**Executable reference models plus testing ("semi-formal")**
- S3 ShardStore (SOSP 2021): correctness is decomposed into independent properties, each checked with a suitable tool, with "executable reference models as specifications against which the implementation is checked". The authors explicitly do not aim for full formal verification. — [Bornholt et al., Amazon Science](https://www.amazon.science/publications/using-lightweight-formal-methods-to-validate-a-key-value-storage-node-in-amazon-s3)
- Cedar (FSE Companion 2024): an executable model with machine-checked proofs; differential random testing checks that production code matches the model; property-based testing covers code that has no model. — [Disselkoen et al., arXiv 2407.01688](https://arxiv.org/abs/2407.01688)

**Runtime verification**
- PObserve (built 2023 by the P team at AWS) takes structured logs from executions of a distributed system and validates post hoc that they match behaviours allowed by the P specification, in testing and in production. — [Brooker and Desai, CACM June 2025](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services); [P case studies](https://p-org.github.io/P/casestudies/)

### Inferences
- A compact way to state guarantees for the report writer:

| Family | What a "pass" means | What it does not mean |
|---|---|---|
| Explicit-state model checking (TLC, P checker, FizzBee) | No violation in *all* reachable states of the model *at the configured sizes* (e.g. 3 nodes, 2 values) | Nothing about larger sizes; nothing about the code |
| Bounded symbolic model checking (Apalache, Alloy) | No violation in any execution up to k steps / within scope | Nothing beyond the bound unless an inductive invariant is proved |
| Random simulation (`quint run`, TLC `-simulate`) | No violation in N sampled traces | Not exhaustive; comparable to a property-based test of the model |
| Deductive verification (Dafny, Lean, Rocq, Verus, F*) | The code (or model) satisfies the stated spec for all inputs, assuming the toolchain and the spec are right | The spec may be wrong or incomplete; unverified parts and the environment are outside the proof |
| Bounded code checking (Kani, CBMC) | No assertion failure/UB for all inputs within the unwinding bound, for that harness | Paths beyond the bound; behaviours the harness does not reach |
| Reference model + differential/property-based testing | Model and code agreed on the generated inputs | Not a proof; coverage depends on the generator |
| Runtime/trace verification | The observed executions are allowed by the spec | Unobserved executions |

- Refinement types and dependent types (LiquidHaskell, F*, Lean) belong to the deductive family in terms of guarantee: the type checker discharges a proof obligation. I found no source in this session that changes the cost picture for them.
- For a tool whose checks are "run a command, read the exit code", every family above can be expressed as a check; what differs is the *claim* the check supports. A check type should therefore record which kind of pass it is (exhaustive-in-bounds, sampled, proved), otherwise a `quint run` pass and a Lean proof look identical in a ledger.

### Gaps
- Not verified in this session (stated from background knowledge only, treat as unconfirmed): details of Verus (Rust, SMT-based, used at Microsoft/AWS), F* (Project Everest/HACL*), Why3, Rocq renaming of Coq, LiquidHaskell, CBMC's use at AWS for C code. No page was fetched for these.
- No authoritative, current comparison of TLC vs Apalache performance was fetched.
- Exact semantics of FizzBee's checker (explicit-state, plus probabilistic/performance modelling) were not confirmed from primary docs.

## 2. What is "lightweight formal methods", and what are the best documented industrial cases, with effort and outcomes?

### Takeaway
"Lightweight" means partial, automated and incremental: specify only the risky part, check it with a push-button tool, and accept less than full proof. The strongest industrial evidence is from AWS (TLA+ since 2011, P since 2019, ShardStore 2021, Cedar 2024), MongoDB (one failure and one success in 2020) and Microsoft CCF (2025); effort is typically weeks for a design model and months for model-to-code conformance, against 10+ person-years for full proofs like seL4.

### Cited Findings

**AWS, TLA+ (2011 onwards; paper 2014/2015)**
- Engineers "from entry level to principal have been able to learn TLA+ from scratch and get useful results in two to three weeks." — [Newcombe et al. 2015, abridged](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)
- TLA+ was used on "10 large complex real-world systems" (14 by the time of print, per Lamport's note); "Amazon now has seven teams using TLA+." — [same](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)
- One engineer "wrote a detailed specification of these components in a couple of weeks"; the checker then found the 35-step DynamoDB bug and "later found two bugs in other algorithms, both serious and subtle." — [same](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)
- The S3 fault-tolerant low-level network algorithm row of the paper's table records 2 bugs found. — [CACM 2015 full text](https://cacm.acm.org/magazines/2015/4/184701-how-amazon-web-services-uses-formal-methods/fulltext)
- Model/code link in 2015: none. "The answer is we do not know." Claimed benefits were a correct design, better understanding and better assertions. — [abridged paper](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)

**AWS, "Systems Correctness Practices at Amazon Web Services" (Brooker and Desai, CACM vol. 68 no. 6, June 2025, pp. 38-42)**
- Subtitle "Leveraging Formal and Semi-formal Methods". Starting point: 15 years earlier, AWS testing "relied primarily on build-time unit testing, often against mocks, and limited deployment-time integration testing." — [CACM](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)
- P has been used at AWS since 2019; teams building storage, database and compute products use it to check designs. — [CACM](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)
- Services listed as using P: S3, EBS, DynamoDB, MemoryDB, Aurora, EC2, IoT. S3's strong read-after-write consistency (launched December 2020) was modelled in P. — [P case studies](https://p-org.github.io/P/casestudies/)
- PObserve (2023) checks structured logs against the P spec in testing and production. — [CACM](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)
- The article also covers fault injection (AWS Fault Injection Service) and deterministic simulation; build-time work on thread ordering and failures was open-sourced as `shuttle` and `turmoil`. — [CACM](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)
- The article's stated position: formal methods have become valuable "not only for ensuring correctness but also for performance improvements", because they let teams verify low- and high-level optimisations. — [CACM](https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services)

**AWS S3 ShardStore (Bornholt et al., SOSP 2021)**
- ShardStore is "a new key-value storage node implementation for the Amazon S3 cloud object storage service". The work "prevented 16 issues from reaching production", including subtle crash-consistency and concurrency bugs. — [Amazon Science](https://www.amazon.science/publications/using-lightweight-formal-methods-to-validate-a-key-value-storage-node-in-amazon-s3)
- The approach prioritises automation, usability and keeping correctness intact as software and specification change; it has been extended by engineers who are not formal-methods experts. — [same](https://www.amazon.science/publications/using-lightweight-formal-methods-to-validate-a-key-value-storage-node-in-amazon-s3)

**Cedar (Disselkoen et al., FSE Companion 2024): verification-guided development**
- Readable Lean models of Cedar's components with proved properties; production code is Rust; differential random testing generates millions of inputs (policies, data, requests) and checks model and Rust agree. — [arXiv 2407.01688](https://arxiv.org/abs/2407.01688); [AWS Open Source Blog](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development)
- Outcomes: 4 bugs in the policy validator found while proving; 21 more found by DRT and PBT. — [arXiv 2407.01688](https://arxiv.org/abs/2407.01688)
- Lean evaluates a differential-testing input in about 5 microseconds on average, vs 7 for Rust. — [AWS Open Source Blog](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development)

**MongoDB (Davis, Hirschhorn, Schvimer, "eXtreme Modelling in Practice", PVLDB 13(9), 2020; retrospective blog June 2025)**
- Trace-checking the server against `RaftMongo.tla`: about 300 handwritten JavaScript integration tests plus a rollback fuzzer; "It took us a month to figure out how to instrument MongoDB to get a consistent snapshot"; "10 weeks of effort without successfully trace-checking one spec"; "this whole experiment failed. Our traces never matched our specification." — [MongoDB engineering blog, 2025](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Reasons given: snapshotting a multithreaded program is hard; the spec was written long after the code and was too abstract (it treated leader hand-over as one instant: "This is a lie."); the work did not transfer to other specs. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Test-case generation for the mobile sync Operational Transformation code: 21 array merge rules (about 1,000 lines of C++) translated to TLA+ in two weeks; the model had 30,184 states and 4,913 behaviours; one C++ unit test generated per behaviour. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- "These 4913 tests immediately achieved 100% branch coverage of the implementation, which we hadn't accomplished with our handwritten tests (21%) or millions of executions with the AFL fuzzer (92%)." Writing the spec also exposed a real infinite-recursion bug. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- The product concerned was later sunset. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)

**Microsoft CCF (Howard, Kuppe et al., NSDI 2025): "smart casual verification"**
- TLA+ specs of the consensus protocol and client consistency model, tied to the C++ production implementation by trace validation, run in CI; found six subtle bugs in design and implementation before production. CCF underpins Azure Confidential Ledger. — [arXiv 2406.17455](https://arxiv.org/abs/2406.17455); [USENIX NSDI '25](https://www.usenix.org/conference/nsdi25/presentation/howard)
- MongoDB's retrospective characterises that effort: they "toiled for months, brought their specs and code into line, found some bugs". — [MongoDB blog 2025](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)

**Full proofs for comparison: seL4 (2009) and CompCert**
- seL4: about 200,000 lines of Isabelle proof script for an 8,700-line C kernel; design, documentation, implementation and verification about 25 person-years in total; the team estimated under 10 person-years to redo it. — [Trustworthy Systems, l4.verified numbers](https://trustworthy.systems/projects/OLD/l4.verified/numbers)
- CompCert: Csmith found 79 bugs in GCC and 202 in LLVM but none in CompCert's verified parts; it did find wrong-code bugs in the unverified parts. A later analysis of CompCert's trusted computing base found problems only in trusted-but-unverified components and specifications. — [QED at Large](https://arxiv.org/pdf/2003.06458); [Csmith PLDI 2011](https://www-old.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf); [Monniaux and Boulmé, arXiv 2201.10280](https://arxiv.org/abs/2201.10280)

### Inferences
- Orders of magnitude, from the cases above: design model in TLA+/P, 2-3 weeks to learn and a couple of weeks per spec; model-based test generation for a 1,000-line algorithm, about two weeks plus tooling; trace validation of an existing codebase, 10 weeks (failed) to "months" (succeeded); full functional-correctness proof, 3.7 person-years for 5,000 lines (IronFleet) to 11-25 person-years (seL4).
- The pattern that recurs in the successful lightweight cases (ShardStore, Cedar, MongoDB OT) is an *executable* specification compared to the code by automated testing. This is the family closest to what OpenIntend's "checks run as commands" already does.
- Both the MongoDB failure and its own recommendations say the spec should be written before or with the implementation and kept close to it. That matches an intent-first workflow where the spec precedes the code.

### Gaps
- The full text of the 2025 CACM article returned HTTP 403 on both cacm.acm.org and queue.acm.org. Details widely attributed to it (the Aurora commit-protocol optimisation numbers, the percentage of teams using P, statements about Dafny/Kani/Lean/HOL Light/Firecracker proofs, any remarks on AI) could not be confirmed and are not reported here.
- ShardStore details beyond the abstract (code size, that reference models are written in Rust, property-based testing and stateless model checking with a custom checker, staffing) are in the paper body, which was not fetched.
- Cedar: no effort figures (person-months, proof size) were found. The Dafny-to-Lean migration of the Cedar models is covered by the AWS blog title "Lean Into Verified Software Development" but the details were not read.
- Daniel Jackson's original definition of "lightweight formal methods" (Jackson and Wing, 1996; Jackson 2001: partiality in language, modelling, analysis and composition) was not fetched; the definition in the Takeaway is derived from the ShardStore abstract and Wayne.
- The full table of systems/bugs/spec sizes in the 2015 AWS paper could not be extracted (PDF not readable in this environment).

## 3. Which tools run headless with a pass/fail exit code, and what is the install footprint?

### Takeaway
All the mainstream tools run headless, but only Quint installs with `npm`; its exhaustive mode (`quint verify`) still needs a JDK because it calls Apalache or TLC, while `quint run`, `quint test` and `quint typecheck` run on Node alone. TLC has the best-defined exit codes; for several other tools the exit code on a property violation is not documented and must be tested before relying on it.

### Cited Findings

**Quint (Informal Systems; `quint.sh`, formerly `quint-lang.org`)**
- Install: `npm i @informalsystems/quint -g`. — [Quint CLI manual](https://quint.sh/docs/quint)
- Subcommands: `repl`, `parse`, `typecheck`, `compile` (targets `json` or `tlaplus`), `run` (random simulation), `test` (runs definitions ending in `Test`, or `--match`), `verify` (model checking), `docs`. — [Quint CLI manual](https://quint.sh/docs/quint)
- `run` options include `--invariant`, `--invariants`, `--max-steps` (default 20), `--max-samples` (default 10000), `--n-traces`, `--seed`, `--out-itf`, `--mbt` (experimental), `--backend` (`typescript` default, or `rust`). — [same](https://quint.sh/docs/quint)
- `verify` uses Apalache by default or TLC with `--backend tlc`; "Both backends require a compatible installation of OpenJDK". Options: `--invariant`, `--inductive-invariant` (Apalache only), `--temporal`, `--max-steps` (default 10, Apalache only), `--out-itf`, `--apalache-config`, `--tlc-config`. — [same](https://quint.sh/docs/quint)
- Apalache is downloaded automatically and invoked on the first `quint verify`. — [Quint model checkers](https://quint-lang.org/docs/model-checkers); [ADR008](https://quint-lang.org/docs/architecture-decision-records/adr008-managing-apalache)
- Exit codes: the manual documents exit code 1 for an unreached `--observation`, and non-zero when `--match` matches no test; with `--out`, failures are reported as JSON with `stage` and `errors`. The manual does not state the exit code for an ordinary invariant violation. — [Quint CLI manual](https://quint.sh/docs/quint)
- Counterexamples can be written in ITF (Informal Trace Format, JSON) with `--out-itf`. — [same](https://quint.sh/docs/quint)

**TLA+ / TLC**
- `tla2tools.jar` bundles the tools; run with `java -cp tla2tools.jar tlc2.TLC`. — [tlaplus/tlaplus](https://github.com/tlaplus/tlaplus)
- Exit statuses defined in source: 0 success; 10 assumption violation; 11 deadlock; 12 safety violation; 13 liveness violation; 14 assertion violation; 75-77 evaluation failures; 150 spec parse error; 151 config parse error; 152 state space too large; 153 system error; 255 other error. — [EC.java in tlaplus/tlaplus](https://raw.githubusercontent.com/tlaplus/tlaplus/master/tlatools/org.lamport.tlatools/src/tlc2/output/EC.java)

**Alloy 6**
- Alloy 6.2.0 (January 2025, latest release listed) added "a command-line interface (documentation with `java -jar alloy.jar help`)" and embeds an LSP server. — [Alloy releases](https://github.com/AlloyTools/org.alloytools.alloy/releases)
- Requires "a recent JVM (Java 17 or later)". — [Alloy README](https://github.com/AlloyTools/org.alloytools.alloy)

**Dafny**
- Install: `dotnet tool install --global dafny` (NuGet package, version 4.11.0 seen), or binary releases. — [Dafny installation](https://dafny.org/dafny/Installation); [NuGet](https://www.nuget.org/packages/dafny)
- CLI commands include `dafny verify`, `dafny build`, `dafny run`, `dafny translate`; the reference manual has a "dafny exit codes" section (13.6.3). — [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- Sources conflict on Z3: the user guide says a compatible Z3 is included in the release; the installation page tells some users to install Z3 4.12.1 and put it on PATH. — [Dafny installation](https://dafny.org/dafny/Installation)

**P**
- Install: `dotnet tool install --global P`; also requires Java 11 or higher. Commands `p compile` and `p check`. — [P install guide](https://p-org.github.io/P/getstarted/install)

**Kani**
- Install: `cargo install --locked kani-verifier` then `cargo kani setup`; run with `cargo kani`. Rust only. — [Kani documentation](https://model-checking.github.io/kani/print.html)

**FizzBee**
- Sources conflict: the README says no prebuilt binaries (browser playground or build from source); newer getting-started docs describe a Homebrew tap and GitHub release binaries. — [FizzBee getting started](https://fizzbee.io/tutorials/getting-started)

### Inferences
- Footprint summary for a Node.js CLI that may have "no new runtime dependency":

| Tool | Runtime needed | npm? | Headless | Exit code on violation |
|---|---|---|---|---|
| `quint typecheck` / `test` / `run` | Node | yes | yes | not fully documented; test before relying on it |
| `quint verify` | Node + JDK (Apalache auto-downloaded) | yes (wrapper) | yes | not documented for invariant violations |
| TLC | JDK, one jar | no | yes | 12 safety, 13 liveness, 11 deadlock |
| Apalache standalone | JDK | no | yes | not checked |
| Alloy 6.2 | JDK 17+, one jar | no | yes (since 6.2) | not checked |
| Dafny | .NET + Z3 | no | yes | documented section exists, values not read |
| P | .NET + JDK 11+ | no | yes | not checked |
| Kani | Rust toolchain + CBMC | no | yes | not checked |
| Lean 4 (`lake build`) | native toolchain (elan) | no | yes | build fails on a failed proof (not verified here) |

- OpenIntend's rule "runtime dependencies are `commander` and `yaml`; do not add another" does not block any of this: a check is a command the project author supplies, so the formal tool is a dependency of the *checked project*, not of OpenIntend. The only integration question is how OpenIntend interprets the exit code and stores the counterexample.
- Because exit-code conventions differ (TLC uses 10-14 for violations and 150+ for tool errors; Quint uses 1), a check runner that only distinguishes zero/non-zero cannot tell "property violated" from "tool crashed / spec did not parse". That distinction matters for a ledger: the first is evidence against the intent, the second is no evidence.
- A sampled check (`quint run`) should record its `--seed`, `--max-samples` and `--max-steps`, otherwise the result is not reproducible.

### Gaps
- The exit code of `quint run` and `quint verify` when an invariant is violated is not in the manual; needs a one-minute local test (`npm i -g @informalsystems/quint`, run a spec with a known violation, read `$LASTEXITCODE`).
- Dafny exit code values (0-4) were not retrieved; the section exists but the page was too long to reach it.
- Apalache standalone CLI exit codes, Alloy CLI subcommand names and output formats, and FizzBee CLI usage were not confirmed.
- Quint's current version and minimum Node/JDK versions: the manual states neither. A third-party page mentions Quint 0.32.0 with Apalache 0.56.1 (August 2026) and "Java 17+"; this is unconfirmed. — [third-party MCP server listing](https://glama.ai/mcp/servers/dpdanpittman/mcp-server-quint/tools/quint_verify)
- Repository ownership appears to have moved (search results show `github.com/informalsystems/quint`, `quint-co/quint` and `cosmos/quint`, and the docs domain moved to `quint.sh`). Who maintains Quint in late 2026 was not confirmed.

## 4. What options exist specifically for TypeScript/JavaScript?

### Takeaway
There is no mature verifier for TypeScript code itself. The realistic options are (a) model the design in Quint, whose tooling is TypeScript-native and npm-installed, (b) property-based and model-based testing in TS against a reference model, (c) write the critical kernel in Dafny and compile it to JavaScript, and (d) an early-stage 2026 project, LemmaScript, that translates annotated TypeScript to Dafny or Lean.

### Cited Findings
- Quint installs from npm, has a TypeScript simulator backend by default (a Rust backend is optional), and has `--mbt` (experimental) and `--out-itf` for emitting traces to drive tests. — [Quint CLI manual](https://quint.sh/docs/quint)
- A community npm package `@firfi/quint-connect` exists for connecting Quint traces to implementations (model-based testing); there are equivalents for Elixir and Clojure. — [unpkg: @firfi/quint-connect](https://app.unpkg.com/@firfi/quint-connect@2.1.0/files/README.md); [hex: quint_connect](https://readme.hex.pm/quint_connect/0.3.0)
- Dafny lists JavaScript as a compilation target. — [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- LemmaScript (npm `lemmascript`, "Tech Preview"; repository created March 2026): ordinary TypeScript with specification annotations, translated to code checked in Dafny or Lean 4. Case studies are self-reported (an expense-splitting app with a conservation theorem; proofs over Hono security middleware) and mostly Dafny-only. — [LemmaScript README](https://cdn.jsdelivr.net/npm/lemmascript@0.6.1/README.md); [LemmaScript SPEC](https://raw.githubusercontent.com/midspiral/LemmaScript/HEAD/SPEC.md)
- Hillel Wayne's practical recommendation, as summarised by The Pragmatic Engineer: most engineers should adopt property-based testing and stop there. — [Pragmatic Engineer, Formal methods with Hillel Wayne](https://newsletter.pragmaticengineer.com/p/formal-methods-with-hillel-wayne)

### Inferences
- For a Node/TS CLI whose own logic is small state machines (gate open/closed, approval by hash, change flow steps), the cheapest formal artefact is a Quint model of the gate/approval state machine with invariants such as "an archived change always had an approved intent at the archived hash", checked with `quint run` in CI (Node only) and `quint verify` where a JDK is available.
- Quint ITF traces are JSON, so a vitest test can replay each trace against the real `src/change/` functions. That is the Cedar/MongoDB "generate tests from the model" pattern at very low cost, and it needs no new runtime dependency (dev-only).
- TypeScript's own type system (discriminated unions, branded types, exhaustive `never` checks) gives a weak, always-on form of "make illegal states unrepresentable"; it proves nothing about behaviour over time.

### Gaps
- No sources were retrieved in this session for: `fast-check` and its model-based testing commands, XState's `@xstate/test`/graph utilities, runtime contract libraries (Zod, io-ts, `ts-code-contracts`), or any maintained TLA+-to-TypeScript bridge. These exist in my background knowledge but are unconfirmed here.
- The maturity, version and maintenance state of `@firfi/quint-connect` were not checked; it is a third-party package.
- LemmaScript's soundness (how faithfully TS semantics are modelled) has no independent evaluation that I found.

## 5. What is the gap between a verified model and the implementation, and what closes it?

### Takeaway
A checked model says nothing about the code unless something ties them together; in 2015 AWS said outright that it did not know whether its code matched its specs. Four techniques now have published industrial results: generating tests from the model, validating recorded traces against the model, differential testing against an executable model, and checking production logs against the spec. All of them cost more than the model, and all work much better when the spec is written with, and close to, the code.

### Cited Findings
- 2015, AWS: on whether the implementation matches the verified design, "The answer is we do not know." — [Newcombe et al., abridged](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)
- Model-based test-case generation (MongoDB 2020): 4,913 generated tests gave 100% branch coverage vs 21% for handwritten tests and 92% for AFL. — [MongoDB blog 2025](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Model-based trace checking (MongoDB 2020) failed after 10 weeks: spec too abstract, instrumentation too invasive, cost per additional spec too high. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Trace validation as constrained model checking (Cirstea, Kuppe, Loillier, Merz, 2024): a Java instrumentation library emits JSON traces; TLC checks whether the trace is a behaviour of the spec; traces may be partial (only some variables logged, TLC infers the rest). Applied to several programs, it found spec/implementation mismatches in every case. — [arXiv 2404.16075](https://arxiv.org/abs/2404.16075v2)
- CCF (NSDI 2025): trace validation against TLA+ in CI on a C++ codebase; six bugs found. — [arXiv 2406.17455](https://arxiv.org/abs/2406.17455)
- Other post-2020 work listed by MongoDB's retrospective: Mocket (tests generated from TLA+, Java instrumented "with a fair amount of human labor"); Multi-Grained Specifications for ZooKeeper (new specs at several abstraction levels); SandTable (language-agnostic, intercepts system calls to control nondeterminism); Schultz and Demirbas, VLDB 2025 (test generation from a TLA+ spec of the WiredTiger storage layer). — [MongoDB blog 2025](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Recommendations from that retrospective: "ensure the spec and implementation conform at the start" and fix discrepancies immediately; "model easily observed events like network messages" rather than internal state; write the spec just before the implementation; authors of successful projects "wisely developed new TLA+ specs that closely matched the implementations". — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Tooling status (2025): "I hope these research prototypes lead to standard tools"; TLC developers were discussing a better way to export a state graph for test generation. — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Differential random testing against an executable model (Cedar 2024): millions of generated inputs, model and Rust must agree; 21 bugs found by DRT/PBT. — [arXiv 2407.01688](https://arxiv.org/abs/2407.01688)
- Production/runtime conformance: PObserve validates structured logs against P specs, bridging "the gap between design-time verification and production". — [P case studies](https://p-org.github.io/P/casestudies/)
- Quint's route: `quint run --mbt` (experimental) and `--out-itf` produce traces with action metadata for driving implementation tests. — [Quint CLI manual](https://quint.sh/docs/quint)

### Inferences
- The conformance techniques are all "run something, compare with the model, exit non-zero on mismatch", so each fits a command-style check. The cheapest for a single-process CLI is trace replay: the implementation is deterministic and sequential, which removes the snapshot/concurrency problem that sank MongoDB's attempt.
- Refinement proofs (model refines a higher-level model; code refines the model, as in seL4) close the gap completely but belong to the person-years family; none of the lightweight cases used them for code.
- A tool that records "intent approved by hash" can also record "model checked at hash X, conformance tests generated from model at hash X"; a stale model is the conformance gap in miniature and is detectable by hash comparison alone.

### Gaps
- No quantitative data on the ongoing maintenance cost of trace validation in CI (CCF says it runs in CI; hours per month are not given in the abstract).
- I did not read the full CCF or trace-validation papers, only abstracts and secondary summaries; the individual bug descriptions and effort figures are unverified.
- No source found for conformance tooling aimed at TypeScript beyond the community `quint-connect` package.

## 6. What are the honest limitations and failure cases?

### Takeaway
The recurring failures are: the specification is wrong or says less than people think; the proof covers less of the system than the headline suggests; full proofs cost person-years and need specialists; and models drift from code unless conformance is engineered in from the start. The mainstream expert position is that design-level specification and property-based testing are worth it for many teams, and full code verification remains a specialist activity.

### Cited Findings
- Specification is the hard part: "we often don't know what we want the spec to be." — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- Proof cost: "Proofs are hard. Obnoxiously hard."; full code verification "will probably remain a specialist thing for the foreseeable future." — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- Sufficiency of lighter methods: "You do not need full code verification to write good software or even to write near-perfect software." Design specification is "much easier, but has cultural barriers to adoption"; "people just don't see the point." — [Wayne 2019](https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/)
- Verified does not mean bug-free outside the proof boundary: CompCert had wrong-code bugs in unproved parts (2011), and later issues in trusted-but-unverified components and in the specification itself. — [Csmith PLDI 2011](https://www-old.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf); [Monniaux and Boulmé 2022](https://arxiv.org/abs/2201.10280)
- A model can be confidently wrong about the system: MongoDB's spec modelled leader hand-over as atomic ("This is a lie."), so traces from the real system never matched. — [MongoDB blog 2025](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Conformance work may not amortise: "the marginal cost of implementing trace-checking for more specs wasn't worth the marginal value, so we stopped the project." — [same](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)
- Bounded results are conditional: Kani's results are sound only if all unwinding assertions pass; with contracts, they depend on harness coverage and contract correctness. — [Kani documentation](https://model-checking.github.io/kani/print.html); [arXiv 2607.01504](https://arxiv.org/abs/2607.01504)
- SMT-based proofs are unstable enough that Dafny documents "Debugging brittle verification" and "Measuring proof brittleness" as standard topics. — [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- Scale of full proof: about 200,000 lines of Isabelle for 8,700 lines of C (seL4), roughly 23 lines of proof per line of code. — [Trustworthy Systems](https://trustworthy.systems/projects/OLD/l4.verified/numbers)
- Even AWS in 2015 called standard verification techniques "necessary but not sufficient", and did not connect specs to code. — [Newcombe et al., abridged](https://lamport.azurewebsites.net/tla/amazon-excerpt.html)

### Inferences
- Formal tools move the trust question from "is the code right?" to "is the spec the thing we meant?". No tool answers the second; in practice a person reads the spec. This is the point where OpenIntend's human approval gates and a formal check are complementary, not alternatives: the gate approves that the formal statement expresses the intent, the checker establishes that the model (or code) satisfies it.
- A formal check in a ledger can overstate assurance. Honest recording needs: what was checked (model or code), at which bounds/samples, with which tool version, and whether model-to-code conformance was checked at all.
- Models fit best where the intent is about state over time (ordering, "never X after Y", approvals, concurrency). For intents about data shape or one-shot input/output behaviour, property-based tests state the same thing at lower cost.
- Vacuity is a practical risk the sources above do not quantify: an invariant that holds because the model cannot take any interesting step also "passes". Quint's `--observation` flag (exit 1 if a wanted state is never reached) is a built-in guard against that and is worth pairing with every invariant. — basis: [Quint CLI manual](https://quint.sh/docs/quint)

### Gaps
- No recent (2025-2026) survey with adoption numbers for formal methods in industry was retrieved.
- Marc Brooker's 2024 blog post on the economics of formal methods (`brooker.co.za/blog/2024/04/17/formal/`) redirected and was not read; his cost/benefit argument is therefore not cited.
- Proof-maintenance cost over time (e.g. seL4 proof-engineering productivity studies, Dafny proof breakage on solver upgrades) was not researched with primary sources.
- The LLM/AI-agent angle (proof generation, autoformalisation, agents writing specs) is deliberately out of scope here; another researcher covers it. One pointer only: LemmaScript (2026) and the 2026 Kani paper are both from the period where this is being actively pushed, and the Cedar/AWS line of work is the usual starting reference.
