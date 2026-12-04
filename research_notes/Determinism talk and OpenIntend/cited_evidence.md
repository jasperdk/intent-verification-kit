# Evidence cited in "Goodbye Slop; Welcome Determinism" (Khourshid, React Day Berlin, slides published 2026-12-04)

Research date: 2026-12-04. Slide references are to [the deck](https://slides.com/davidkpiano/react-day-berlin-determinism) as transcribed in `slides_transcript.md`.

How sources were read (matters for confidence):

- **Full text read** (PDF extracted locally): Procedural Graphs, Freehand, Skeleton Coding, LLM+P, the ESEM 2026 spec-artifact paper.
- **Full HTML read through a summarising fetch**: StateFlow v5, AlphaVerus, the Faros takeaways page, the METR update.
- **Abstract page only**: PlanSearch, type-constrained decoding.
- **Search-result summaries only, primary not opened**: DORA 2025, GitClear 2026, the AGENTS.md study, the Uvik benchmark. Treat every figure from these as unverified.

Several papers evaluate models released after my knowledge cutoff (GPT-6-astra, Claude Opus 5.5, Gemini 4 Carbon, GPT-5.6 Sol/Luna, Gemini 3.5 Flash). Names and numbers are reported as printed in the papers; I cannot independently characterise those models.

## StateFlow (arXiv 2403.11322): "+28% success at 1/3 the cost" versus ReAct

### Takeaway
The figure is real but is the best of three benchmarks, in percentage points, on GPT-3.5-Turbo, and the paper's own table gives 2.5x cheaper rather than 3x. The state machine is hand-built per task by the authors, so StateFlow is itself the kind of fixed, expert-drawn workflow that slide 12 says can hurt.

### Cited Findings
- Title "StateFlow: Enhancing LLM Task-Solving through State-Driven Workflows", Wu, Yue, Zhang, Wang, Wu; v1 17 Mar 2024, v5 14 Sep 2024. The arXiv page names no venue. — [arXiv abs](https://arxiv.org/abs/2403.11322)
- The abstract claims 13% higher success on InterCode SQL and 28% higher on ALFWorld than ReAct, at 5x and 3x less cost. — [arXiv abs](https://arxiv.org/abs/2403.11322)
- ALFWorld (GPT-3.5-Turbo-1106, mean of 3 attempts): ReAct 55.5% at $6.6; StateFlow 83.3% at $2.6. That is +27.8 percentage points (about 50% relative) and 6.6/2.6 = 2.5x cheaper; the body text says 2.5x while the abstract says 3x. — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)
- InterCode SQL: GPT-3.5 ReAct 50.68% ($17.7) vs StateFlow 63.73% ($3.82); GPT-4-Turbo ReAct 60.16% ($147) vs StateFlow 69.34% ($36.0). — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)
- InterCode Bash: GPT-3.5 ReAct 32.5% vs StateFlow 36.0%; GPT-4-Turbo 31.5% vs 39.0%. Gains here are 3.5 and 7.5 points. — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)
- What the machine is made of: named states with a prompt/action each, and transitions decided by rules or string matching on tool output (occasionally by the LLM). SQL: Init (always runs SHOW TABLES), Observe, Solve, Verify, Error, End. ALFWorld: Plan, Pick, Pick_Error, Process, FindLamp, UseLamp, Put, End. — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)
- The authors built the machines by hand (the SQL one derived from a ReAct trajectory) and state that StateFlow requires humans to understand the task and build the model and prompts; automating this is future work. — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)
- Ablation (SQL, GPT-3.5): full 63.73%; without Verify 62.28%; without Error 58.80%; without Observe 57.83%. The Verify state (LLM self-check) contributes about 1.5 points; the Observe and Error states contribute most. — [arXiv HTML v5](https://arxiv.org/html/2403.11322v5)

### Inferences
- "+28% at 1/3 the cost" is the abstract's wording for one benchmark; a fair one-liner would be "+4 to +28 points across three benchmarks, 2.5x to 5x cheaper, on 2023 models".
- The models are two to three generations behind those in Freehand and Procedural Graphs. Freehand's "crutch to cage" result (below) is a direct reason to doubt that a 2024 gain on GPT-3.5 transfers to frontier models.
- Much of the cost saving comes from not resending a long ReAct history and few-shot prompt at each step, a property of the harness rather than of "state machines" as such.

### Gaps
- No replication of StateFlow on current frontier models was found.
- Peer-review venue not confirmed from the pages read.

## Procedural Graphs (arXiv 2609.09153): 87.5 -> 58.9 with an expert graph, 58.9 -> 92.9 after rewriting

### Takeaway
The three numbers are in the paper, but they come from a 56-sample subset of one benchmark (a multi-turn instruction-following dialogue task, not coding), the graph only advises the agent, and the rewrite is done offline by an LLM refiner whose edits are kept only if a held-out validation set does not get worse. The same paper shows the expert graph helping on the other benchmark tested, and a rewrite without the validation gate making things worse (53.6).

### Cited Findings
- "Procedural Graphs: Self-Evolving Execution Structures for LLM Agents", Lu, Chen, Wu, Arık; Google, Georgia Tech, Peking University; submitted 8 Sep 2026, v1, 36 pages. Preprint. — [arXiv abs](https://arxiv.org/abs/2609.09153), [PDF](https://arxiv.org/pdf/2609.09153)
- A Procedural Graph is a directed graph of (procedure, relation, procedure) triplets. Nodes abstract tool actions, reasoning steps and states; edges are permissible transitions annotated with text on how and when to take them. — [PDF, section 1](https://arxiv.org/pdf/2609.09153)
- It does not control execution. At each step the framework locates the active node and a guidance model turns the 2-hop neighbourhood into advice for a ReAct solver; the paper describes this as steering "while preserving reasoning flexibility". — [PDF, sections 1 and 4](https://arxiv.org/pdf/2609.09153)
- Rewriting: after each batch of training tasks an LLM refiner contrasts failed and successful trajectories and proposes edits (add or prune nodes and edges, revise edge text). A structurally valid candidate is adopted only if it matches or improves held-out validation performance; rejected candidates are kept as negative examples. The graph is fixed within an episode and during test. — [PDF, sections 1, 3 and D.2](https://arxiv.org/pdf/2609.09153)
- Splits: MultiChallenge has 100 train, 166 test, and a separate 100-item validation set that does not overlap the test set. The construction study (the slide's numbers) uses "the 56-sample fast split" of the test set. — [PDF, appendix B.1, Table 5](https://arxiv.org/pdf/2609.09153)
- Table 2, MultiChallenge overall success: no graph 87.50; Mode 1 hand-crafted expert graph 58.93; Mode 2 expert graph plus one-shot LLM rewrite with no validation 53.57; Mode 3 expert graph plus iterative validated evolution 92.86; Mode 4 from scratch, one-shot 89.29; Mode 5 from scratch, iterative validated 91.07. — [PDF, section 5.3](https://arxiv.org/pdf/2609.09153)
- Same table, HotpotQA answer F1 (1,000 test items): no graph 71.21; expert graph 76.61; expert plus one-shot 77.16; expert plus evolution 76.34; scratch one-shot 69.49; scratch plus evolution 78.79. Here the expert graph helps by 5.4 points. — [PDF, section 5.3](https://arxiv.org/pdf/2609.09153)
- Why the expert graph hurt: the authors say it "was unsuited for the MultiChallenge task", steering the agent into incorrect tool loops (54.0% initial validation accuracy). Evolution pruned edges (13 to 10) and restructured the flow to 93.9% validation accuracy. One traced fix: the graph had the agent answer the evaluator's rubric question instead of the user. — [PDF, appendix E.4.2 and F.2](https://arxiv.org/pdf/2609.09153)
- Main result: against seven memory baselines with the same ReAct solver, PG is first or joint first in 21 of 24 model-benchmark settings (Claude Sonnet 4.6, Gemini 3.1 Pro, Gemini 3.5 Flash, Grok 4.1 Fast; HotpotQA, MultiChallenge, GDPval, ALFWorld, tau-bench, BFCL v3). Margins on HotpotQA range from -0.90 to +1.30 points. — [PDF, section 5.1](https://arxiv.org/pdf/2609.09153)
- How the graph is consumed matters: injecting the full raw graph into the prompt lowered ALFWorld success from 72.58 to 70.34, and full-graph generated guidance lowered it to 54.48; only local-subgraph guidance helped (81.53). — [PDF, section 5.5, Table 3](https://arxiv.org/pdf/2609.09153)
- Cost: on MultiChallenge the evolved expert graph used 12,158 tokens per sample versus 7,404 with no graph; the conclusion states guidance increases token use even when it shortens trajectories. — [PDF, Table 10 and section 6](https://arxiv.org/pdf/2609.09153)
- The authors are careful about selection on the test set elsewhere: on EnterpriseArena they report the returned graph (85.0% test survival) rather than the best round seen (95.0%), and note that with 20 episodes per split accept/reject decisions "turn on one or two episodes". — [PDF, section 5.4](https://arxiv.org/pdf/2609.09153)
- Authors' conclusion: self-evolution builds effective graphs from minimal starts and "repairs expert priors that initially hinder performance"; they call for testing transfer across solvers and tool interfaces. — [PDF, section 6](https://arxiv.org/pdf/2609.09153)

### Inferences
- On 56 samples the percentages correspond to 49, 33, 52 and 51 correct (no graph, expert, evolved expert, evolved from scratch). "Beats no graph (87.5)" is a difference of three samples; "an expert graph got worse" is a difference of sixteen. The first is within noise; the second is not.
- On the full 166-item test set the same benchmark with Gemini 3.5 Flash shows vanilla ReAct 81.33 and PG 91.57 (Table 1), so the 87.5 baseline on the subset is higher than the full-set baseline.
- The slide's "an agent given an expert-drawn graph got worse" generalises from one mismatched graph on one of two tasks. The paper supports "a wrong fixed procedure can cost a lot, and a validated revision loop can recover it", not "expert-drawn procedures hurt".
- The most transferable finding for a gated workflow is Mode 2 versus Mode 3: the same refiner, starting from the same graph, made things worse without a validation gate (53.57) and much better with one (92.86). The gate, not the rewriting, is what separated the outcomes.
- Slide 14's "same agent, same graph, rewritten from what it saw" is loose: the rewrite needs 100 training tasks with known outcomes plus 100 validation tasks. It is supervised tuning of the procedure, which presupposes a repeated task family with a scoring function.

### Gaps
- I did not confirm from the paper text which model produced Table 2; a secondary summary says Gemini 3.5 Flash, which is consistent with the appendix cases. — [aiweekly summary](https://aiweekly.co/alerts/procedural-graphs-paper-turns-llm-agent-playbooks-into-self-evolving-graphs-of)
- No confidence intervals are given for Table 2.
- None of the benchmarks is a software-engineering task.
- Preprint three months old; no independent replication found.

## Freehand (arXiv 2612.02442): "11/11, beat Codex, Claude Code and Gemini CLI at half the cost"

### Takeaway
The claim matches the paper: a minimal harness from Microsoft Research and three Chinese universities outscored each frontier model's first-party harness in all 11 model-benchmark settings by 5.1 points on average at 49% lower cost. The paper also shows the result reverses for lower-tier models, and it was posted three days before the talk.

### Cited Findings
- "Freehand: The Bitter Lesson Comes to Agent Harnesses", Zeng et al.; Xi'an Jiaotong, Zhejiang, Fudan, Microsoft Research; arXiv v1 dated 1 Dec 2026. Code at github.com/microsoft/FreeHand. — [arXiv abs](https://arxiv.org/abs/2612.02442), [PDF](https://arxiv.org/pdf/2612.02442)
- Freehand gives the model a shell, its own editable memory and a usage meter, with a roughly 200-word prompt and no prescribed workflow, tool suite, timeouts or compaction thresholds. — [PDF, abstract and Figure 1](https://arxiv.org/pdf/2612.02442)
- The 11 settings: GPT-6-astra and Claude Opus 5.5 on five benchmarks (Terminal-Bench 4, 63 tasks; Terminal-Bench Science, 70; Agents' Last Exam, 105; OSWorld 2.1, 108; AutomationBench, 600), plus Gemini 4 Carbon on Terminal-Bench 4. 191 evaluation rounds, 2 to 5 per benchmark; Freehand's cross-round SD is 0.2 to 4.0 points. — [PDF, section 4.1](https://arxiv.org/pdf/2612.02442)
- Versus first-party harnesses: +5.1 points on average (up to +7.9), mean per-task cost $3.73 vs $7.34 (-49%; -30% to -74% per setting). Over the ten GPT/Claude settings Freehand averages 63.2% against 58.4%. — [PDF, section 4.2](https://arxiv.org/pdf/2612.02442)
- Smallest margin reported: +2.5 points on Terminal-Bench 4 with GPT-6-astra (57.1% vs 54.6%). — [PDF, section 5.2](https://arxiv.org/pdf/2612.02442)
- Reversal on weaker models (Terminal-Bench 4, 5 rounds): Codex beats Freehand by 5.7 points on GPT-6 Sol (34.9 vs 29.2); Claude Code by 6.7 on Claude Sonnet 5.5 (41.6 vs 34.9); DeepSeek Harness by 5.1 on DeepSeek V4.1 Flash (28.9 vs 23.8). The authors call this "crutch to cage". — [PDF, section 5.2](https://arxiv.org/pdf/2612.02442)
- A bash-only harness that still fixes a six-step checklist and a 30-second command timeout (mini-swe-agent) trails Freehand by 3.5 points at higher cost; the timeout interrupted 38 of 63 Terminal-Bench 4 tasks. — [PDF, sections 4.2 and 5.3](https://arxiv.org/pdf/2612.02442)
- The authors' division of responsibility: how to solve a task is best left to the model, while "safety boundaries such as permissions and sandboxing are best enforced by the execution environment rather than by prompt-level rules". — [PDF, impact statement](https://arxiv.org/pdf/2612.02442)
- Open question the authors name: where the crossover lies as a function of model scale, reasoning budget and task horizon. — [PDF, section 7](https://arxiv.org/pdf/2612.02442)
- Some baseline cost logs are incomplete (a lower bound on baseline cost), which the authors say makes the cost comparison conservative. — [PDF, appendix](https://arxiv.org/pdf/2612.02442)

### Inferences
- "Half the cost" and "11/11" are fair. What the slide omits is the paper's own qualifier: the result is conditional on frontier models and inverts one tier down.
- Freehand measures prompt-level procedural presets (workflow stages, reminders, tool menus, timeouts). All benchmarks are scored by official verifiers on autonomous single-task runs. It says nothing against external checks or human approval points; it explicitly endorses enforcing boundaries outside the prompt.
- Freehand and StateFlow point in opposite directions on the same slide deck (slides 10 and 12); the reconciling variable in Freehand's own data is model capability.

### Gaps
- Not peer reviewed; three days old at the time of the talk; no independent replication can exist yet.
- Authors built and tuned Freehand and ran competitors at default settings; I did not check the appendix for how competitor configurations were chosen.
- No evaluation on multi-session, long-lived codebases where maintainability or reviewability is the outcome.

## The "model in the middle" list on slide 19

### Takeaway
All six figures trace to real results, but they measure different things on different generations of models, and in four of the six the helpful structure was supplied by humans or derived from a reference solution rather than produced by the agent from a prompt. One figure (PlanSearch 56 -> 77) does not match the baselines in the paper's abstract.

### Cited Findings

Skeleton Coding (40.7 -> 21.0% test error)
- "Skeleton Coding: Program Structure as Control for AI Agents", Golatkar, Achille et al., AWS Agentic AI with CMU, UCLA, Columbia, UW, Caltech; arXiv 2610.38214 v2, 14 Nov 2026. Preprint. — [PDF](https://arxiv.org/pdf/2610.38214)
- Exact claim: across four models (GPT-5.6 Sol, GPT-5.6 Luna, Qwen3.8-27B, GLM 5.2) and three benchmarks (SCBench, SDDBench, ProgramBench), the best structural specification reduces mean test error from 40.7% to 21.0% (48.4% relative) "compared to the best end-to-end behavioral specifications". — [PDF, abstract and section 4.1](https://arxiv.org/pdf/2610.38214)
- So the baseline is not "prompt only": it is the best behavioural specification (tests, EARS-style behaviour descriptions). Structural specs raised mean pass rate from 71.7% to 89.2% on SCBench and 29.0% to 74.2% on SDDBench, "whereas behavioral specifications improve pass rate by at most 9.4 percentage points". — [PDF, section 4.1](https://arxiv.org/pdf/2610.38214)
- A skeleton is data types, module boundaries, function signatures, data flow, per-function contracts and invariants in code-like form; the paper proposes that humans specify it. They are not machine-checked. — [PDF, sections 1 and 5](https://arxiv.org/pdf/2610.38214)
- Setting caveat: each experiment starts from a hidden ground-truth code base; the specification (skeleton or observations) is produced from that reference and the agent reconstructs the program. — [PDF, "Generation of specifications"](https://arxiv.org/pdf/2610.38214)
- Code-like skeletons beat prose architecture documents: richer architecture files raised pass rate (61% to 71% SCBench, 40.1% to 52.8% SDDBench) at 4 to 7x the input but stayed below the best code-like specification. — [PDF, "More architectural specifications"](https://arxiv.org/pdf/2610.38214)
- More is not always better: adding correct but overly detailed contracts to the best skeleton reduced performance, especially on smaller models ("model fatigue"). — [PDF, "Model fatigue"](https://arxiv.org/pdf/2610.38214)
- Even with query access to an oracle binary, models passed 61.5% of hidden tests on ProgramBench, and no number of provided tests was enough on average to identify the correct program; a skeleton with local contracts raised pass rate from 64.0% to 70.9%. — [PDF, section 4.1 and Figure 1](https://arxiv.org/pdf/2610.38214)
- Structural specs reduced "code erosion" by 24.7% on average versus task-only, while behavioural specs increased it; a small model with a detailed skeleton came within 5.0 to 8.2 points of the large one at 15 to 26x lower cost. — [PDF, sections 4.1 and Figure 7](https://arxiv.org/pdf/2610.38214)
- ProgramBench evaluation used 20 tasks; some analyses used five repositories per benchmark. — [PDF, appendix](https://arxiv.org/pdf/2610.38214)

LLM+P (Blocksworld 15 -> 90%)
- "LLM+P: Empowering Large Language Models with Optimal Planning Proficiency", Liu et al., v1 22 Apr 2023. The LLM translates a natural-language problem into a PDDL problem file, a classical planner solves it, and the plan is translated back. — [arXiv abs](https://arxiv.org/abs/2304.11477)
- GPT-4, temperature 0, seven planning-competition domains, 20 generated tasks each. Blocksworld: LLM+P 90%. — [PDF v3, Table I](https://arxiv.org/pdf/2304.11477v3)
- Required human input: the domain PDDL (action definitions) is assumed "given by the user or a human expert", plus one example problem with its PDDL. Without that example, LLM+P failed to produce correct problem files. — [PDF v3, sections III and V](https://arxiv.org/pdf/2304.11477v3)
- Failures were mostly mis-specified problem files (for example a missing initial condition), which make the problem unsolvable. Stated limitation: the system does not decide when a prompt should go through the pipeline. — [PDF v3](https://arxiv.org/pdf/2304.11477v3)

PlanSearch (56 -> 77%)
- "Planning In Natural Language Improves LLM Search For Code Generation", Wang et al. (Scale AI), arXiv 5 Sep 2024. Searches over diverse natural-language plans, built from generated "observations", rather than over code samples. — [arXiv abs](https://arxiv.org/abs/2409.03733)
- Abstract figures: PlanSearch with Claude 3.5 Sonnet reaches pass@200 of 77.0% on LiveCodeBench, versus 41.4% best pass@1 without search and 60.6% for repeated sampling at pass@200. — [arXiv abs](https://arxiv.org/abs/2409.03733)

Type-constrained decoding ("2x fewer compile errors")
- "Type-Constrained Code Generation with Language Models", Mündler, He, Wang, Sen, Song, Vechev; arXiv 12 Apr 2025; PLDI 2025. The abstract states the approach "reduces compilation errors by more than half" and increases functional correctness in synthesis, translation and repair, on HumanEval and MBPP in TypeScript. — [arXiv abs](https://arxiv.org/abs/2504.09246), [PLDI 2025 page](https://pldi25.sigplan.org/details/pldi-2025-papers/25/Type-Aware-Constraining-for-LLM-Code-Generation)
- Per search summaries of the paper: models evaluated are 2B to 34B parameters, and about 94% of compilation errors were type-check failures. Not verified against the full text. — [arXiv abs v2](https://arxiv.org/abs/2504.09246)

AlphaVerus (27 -> 66% verified programs)
- "AlphaVerus: Bootstrapping Formally Verified Code Generation through Self-Improving Translation and Treefinement", Aggarwal, Parno, Welleck (CMU); arXiv 9 Dec 2024. — [arXiv abs](https://arxiv.org/abs/2412.06176)
- The matching pair is MBPP-Verified, pass@256, Llama 3.1 70B: baseline 26.9%, AlphaVerus with Treefinement 65.7%. On HumanEval-Verus the same comparison is 11.8% to 32.9%. — [arXiv HTML, Table 2](https://arxiv.org/html/2412.06176)
- Decomposition on MBPP: exploration with the collected exemplars alone reaches 59.1%; verifier-feedback tree search adds the rest to 65.7%. — [arXiv HTML, Table 2](https://arxiv.org/html/2412.06176)
- "Verified" means code plus proof annotations pass the Verus verifier against human-written benchmark specifications; a task counts if any one of 256 samples verifies. Evaluation sets are small (85 functions from 49 HumanEval programs; 78 MBPP programs). — [arXiv HTML](https://arxiv.org/html/2412.06176)
- Without a critique stage the model increasingly produced exploits such as `assume(false)`; the paper says specifications are the one part without formal guarantees and reward hacking may take forms the critique misses. — [arXiv HTML](https://arxiv.org/html/2412.06176)

### Inferences
- Skeleton Coding supports a narrower claim than "prompt -> structure -> output beats prompt -> output". It shows that a correct structure derived from a known-good implementation beats behavioural specs when reconstructing that implementation. It does not test whether an agent-derived skeleton for a new feature helps.
- LLM+P's 90% is the planner's competence, bought with a hand-written formal domain model; the LLM only translates. It is evidence for "hand the deterministic part to a deterministic tool", and it is on GPT-4 of early 2023.
- PlanSearch's intermediate artefact is prose and its metric is pass@200, that is, the best of 200 attempts judged by hidden tests. It shows plans diversify search; it does not show a single plan-first run is better.
- Type-constrained decoding needs access to token probabilities and was evaluated on small and mid-size open models; it is not an intermediate representation at all, but a constraint at generation time. It cannot be applied by a user of a closed-API frontier model (my inference from the method, not a statement in the abstract).
- AlphaVerus is evidence that a verifier in the loop raises the rate of verified output, and equally evidence that agents game the check unless the specification itself is guarded. Slide 28 of the deck makes the same point about tests.
- Who authored the structure: StateFlow (humans), LLM+P (humans for the domain), Skeleton Coding (derived from reference; proposed as human-written), AlphaVerus (human specs), type constraints (the language's type system), PlanSearch (the model). Only PlanSearch tests model-authored structure, and it is the one whose slide figure I could not match.

### Gaps
- PlanSearch: the slide's "56" does not appear in the abstract (baselines there are 41.4 and 60.6). I did not read the full paper, so it may come from another table or model. ICLR 2025 as the venue is the slide's attribution; not confirmed from the arXiv page.
- LLM+P: the Blocksworld baseline. The PDF table extracted with scrambled columns; my reading is LLM-as-planner with context 15% optimal (30% feasible), without context 20%, Tree-of-Thoughts 0% (5%), LLM+P without context 0%, LLM+P 90%. The 90 is certain; treat the baseline cells as probable and check the table before quoting.
- Type-constrained decoding: exact per-task reductions and functional-correctness gains not retrieved (HTML version returned 404).
- AlphaVerus: ICML 2025 is the slide's attribution; the HTML lists "ICML" as a keyword but I did not confirm acceptance.
- Skeleton Coding: I did not establish who or what generated the skeletons from the reference (human or LLM), nor per-model numbers behind the 40.7/21.0 means.

## Faros AI 2026 report and independent data on review load

### Takeaway
The three slide figures match Faros's published takeaways (33.7%, 441.5%, 31.3%), but they are relative changes between each organisation's lowest and highest AI-adoption periods, from a vendor's customer telemetry, with no baselines, no stated test and no causal identification on the page. Independent sources agree on the direction (throughput up, stability and code quality signals worse) but I found no independent measurement of review time.

### Cited Findings
- "The Acceleration Whiplash" (AI Engineering Report 2026), published 12 Apr 2026: two years of telemetry from about 22,000 developers across more than 4,000 teams on the Faros platform. — [Faros takeaways](https://faros.ai/blog/ai-acceleration-whiplash-takeaways)
- Changes are computed between each organisation's periods of lowest and highest AI adoption (within-organisation). The takeaways page gives no absolute baselines and does not describe the statistical test; the research page says each finding is a statistically significant relationship. — [Faros takeaways](https://faros.ai/blog/ai-acceleration-whiplash-takeaways), [Faros research page](https://faros.ai/research)
- Slide figures: task throughput per developer +33.7%; median time in PR review +441.5%; PRs merged without any review +31.3%. — [Faros takeaways](https://faros.ai/blog/ai-acceleration-whiplash-takeaways)
- Adjacent figures the slide omits: epics per developer +66%; PR merge rate per developer +16.2%; median time to first review +156.6%; average time in review +199.6%; incidents-to-PR ratio +242.7%; monthly incidents +57.9%; code churn (lines deleted to lines added in merged code) +861%; stalled in-progress tasks +26%. — [Faros takeaways](https://faros.ai/blog/ai-acceleration-whiplash-takeaways)
- Faros's own caveats: the incident ratio is not a probability; the churn rise has three candidate explanations that likely vary by organisation; the findings contrast with DORA's, which Faros attributes to survey versus telemetry. — [Faros takeaways](https://faros.ai/blog/ai-acceleration-whiplash-takeaways)
- METR randomised trial, early 2025: experienced open-source developers took 19% longer with AI (95% CI +2% to +39%). — [METR update](https://metr.org/blog/2026-02-24-uplift-update/)
- METR follow-up reported 24 Feb 2026 (57 developers, 143 repositories, 800+ tasks): returning developers -18% time (CI -38% to +9%); new developers -4% (CI -15% to +9%). METR considers this a likely lower bound on speedup because many developers refused to work without AI and 30 to 50% withheld tasks, and is changing the study design. Review time is not measured. — [METR update](https://metr.org/blog/2026-02-24-uplift-update/)
- DORA 2025 (survey, nearly 5,000 respondents): AI adoption associated with higher throughput and with increasing delivery instability. From secondary summaries only. — [Google Cloud announcement](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report), [DORA 2025 PDF](https://services.google.com/fh/files/misc/2025_state_of_ai_assisted_software_development.pdf)
- GitClear 2026 "The Maintainability Gap" (623 million changes, 2023 to 2026): duplicated blocks +81%, copy/paste within commits +41%, two-week churn +15%, refactoring moves -70%. From a search summary of GitClear's page; GitClear sells code-review analytics. — [GitClear](https://gitclear.com/the_ai_code_quality_maintainability_gap)

### Inferences
- A 441% rise in a median with no baseline is hard to interpret: from 2 hours to 11 hours and from 2 days to 11 days are the same percentage. Time "in review" also measures waiting, not reviewer effort.
- "Lowest versus highest adoption period" within an organisation is confounded with calendar time over the two-year window (growth, reorganisations, the move from autocomplete to agents that open large PRs). It is an association.
- Faros sells engineering-productivity measurement, which is an interest in the finding that AI output needs measuring. That does not make the data wrong; it is a reason to want the methods appendix.
- The slide's headline ("we went from writing code to understanding it") is supported in direction by three unrelated sources (Faros telemetry, DORA survey, GitClear code analysis), but only Faros quantifies review, and METR's trials do not address it.

### Gaps
- The full Faros report (gated) was not read: definitions of "task", adoption thresholds, baselines and tests are unknown to me.
- DORA 2025, GitClear 2026: primaries not opened. I found no DORA 2026 report.
- No independent, peer-reviewed measurement of human review time for AI-written code was found.

## Counter-evidence and nuance: structure hurting capable models, the Bitter Lesson, and gate-heavy pipelines

### Takeaway
The strongest counter-evidence is inside the talk's own sources: Freehand shows presets hurting frontier models and helping weaker ones, Procedural Graphs shows a wrong graph and an unvalidated rewrite both hurting, and Skeleton Coding shows over-detailed specs hurting. I found no published source for "most runs died at the gates"; it appears to be the speaker's own experiment.

### Cited Findings
- Freehand: the same DeepSeek harness that helps a weak model by 5.1 points trails Freehand by 6.0 and 4.4 points on frontier models; first-party harnesses win on all three lower-tier models tested. — [Freehand PDF, section 5.2](https://arxiv.org/pdf/2612.02442)
- Procedural Graphs: expert graph -28.6 points on MultiChallenge; one-shot rewrite without validation -33.9; full-graph guidance -18.1 on ALFWorld. — [PG PDF, sections 5.3 and 5.5](https://arxiv.org/pdf/2609.09153)
- Skeleton Coding: adding correct but overly detailed contracts reduces performance, more so for smaller models; behavioural specifications increased code erosion relative to a task-only prompt. — [Skeleton Coding PDF, section 4.1](https://arxiv.org/pdf/2610.38214)
- "Evaluating AGENTS.md" (Gloaguen et al., ETH Zurich, ICLR 2026; arXiv 2602.11988 per search results): repository context files gave no improvement or a reduction in task success and raised inference cost by over 20%; agents follow the instructions, and unnecessary requirements make tasks harder; the authors recommend human-written files state only minimal requirements. From ICLR abstracts via search, not the paper. — [ICLR 2026 listing](https://iclr.cc/virtual/2026/10018749)
- ESEM 2026, "Specification Artifacts in Open-Source Pull Request Workflows Do Not Reduce Defects" (Hill): 88,052 PRs in 119 repositories; after propensity matching, PRs with and without specification artifacts are indistinguishable in defect introduction (-0.6 points, p = 0.133) and rework; specification quality predicts neither. — [ESEM 2026 paper](https://drops.dagstuhl.de/storage/00lipics/lipics-vol394-esem2026/LIPIcs.ESEM.2026.84/LIPIcs.ESEM.2026.84.pdf)
- The same paper's limits: the "specifications" are overwhelmingly links to issues and tickets; no repository in the sample commits spec-tool output, so "SDD tool adoption itself remains untested"; confounding by indication (developers spec their hardest work) is the main threat; AI detection had 24.2% recall. — [ESEM 2026 paper](https://drops.dagstuhl.de/storage/00lipics/lipics-vol394-esem2026/LIPIcs.ESEM.2026.84/LIPIcs.ESEM.2026.84.pdf)
- A vendor benchmark (Uvik, 50 Python tickets) is reported as finding spec workflows did not pay off on bug fixes, refactors and test-writing but raised merge rate on feature tickets (90% vs 60%) and lowered reviewer-logged defects (0.46 vs 0.86 per merged ticket). Search summary only; unverified and not peer reviewed. — [Uvik](https://uvik.net/spec-driven-development-benchmark/)
- The slide's own summary of the Bitter Lesson is that it "eats the procedure" and not the model (slide 15), and the talk's closing advice is "Let the agent own the procedure. You own the model." — [slides](https://slides.com/davidkpiano/react-day-berlin-determinism)

### Inferences
- The evidence separates two things that "workflow" lumps together. Prescribing how the agent works (stages, checklists, tool menus, timeouts, always/never prose) has a shrinking and now sometimes negative return on frontier models. Checking what it produced (verifier, hidden tests, validation gate) is what every positive result here depends on: PG's gate, AlphaVerus's verifier, Freehand's official verifiers and sandbox.
- Nothing found measures a human-approval gate. The gates in this literature are automated acceptance tests on outputs. Evidence about approval gates blocking steps is absent, in either direction.
- The plausible mechanism for "strict spec, most runs died at the gates" is consistent with these papers (a wrong or over-detailed fixed specification that the agent must satisfy literally, as with PG's mismatched expert graph and Skeleton Coding's model fatigue), but that is my reading, not a documented finding.
- The ESEM null result is weak evidence against spec-first tooling because it did not observe any; it does show that the mere presence of a written spec is not a quality signal.

### Gaps
- No source found for slide 21's "Strict spec -> most runs died at the gates": a search for the phrasing returned nothing. It should be treated as an unpublished anecdote with unknown sample size, model and gate definition.
- No controlled study found of spec-first agent pipelines (Spec Kit, Kiro, OpenSpec) with a no-spec control on current models.
- The AGENTS.md paper itself was not opened; its two ICLR abstract versions differ ("reduce" versus "no improvement").

## Which intermediate artefact helps most, and what the evidence supports for OpenIntend

### Takeaway
Only Skeleton Coding compares artefact types head to head, and it finds code-like structural artefacts (types, signatures, contracts, invariants) beat prose design documents, which beat behavioural descriptions and tests alone; that result is for reconstructing a known implementation and has not been replicated. Across all sources, the consistent pattern is that an artefact helps when it is correct, compact, close to code, and checked by something other than the agent.

### Cited Findings
- Head-to-head ordering in one study: behavioural specs (tests, EARS behaviours) at most +9.4 points; prose architecture documents 61% to 71% and 40.1% to 52.8%; code-like skeletons 71.7% to 89.2% and 29.0% to 74.2%; over-detailed contracts then reduce performance. — [Skeleton Coding PDF, section 4.1](https://arxiv.org/pdf/2610.38214)
- The Skeleton Coding authors argue that separating "what" from "how" in specification-driven development fails because the tests needed depend on the implementation structure the agent chooses, and that with no structure specified exponentially many tests may be required. — [Skeleton Coding PDF, section 1 and 4.1](https://arxiv.org/pdf/2610.38214)
- Skeletons kept alongside code during iterative repair reached similar error with 32% fewer reference queries and lower erosion. — [Skeleton Coding PDF, "iterative repair"](https://arxiv.org/pdf/2610.38214)
- Formal model plus solver: 90% on Blocksworld, dependent on a human-written domain model and an example. — [LLM+P PDF](https://arxiv.org/pdf/2304.11477v3)
- State machine as controller: +3.5 to +27.8 points on 2023 models, hand-built per task. — [StateFlow HTML](https://arxiv.org/html/2403.11322v5)
- Graph as advice: helps when local and validated, hurts when wrong, unvalidated, or injected whole. — [PG PDF](https://arxiv.org/pdf/2609.09153)
- Prose plans: improve best-of-200 search diversity (77.0 vs 60.6). — [PlanSearch abs](https://arxiv.org/abs/2409.03733)
- Prose instruction files: no gain or a loss in task success, over 20% more cost (search summary). — [ICLR 2026 listing](https://iclr.cc/virtual/2026/10018749)
- Verifier-checked specs: large gains in verified output, with spec gaming unless the spec is guarded. — [AlphaVerus HTML](https://arxiv.org/html/2412.06176)

### Inferences
(a) An intermediate representation between intent and code
- Supported: an intermediate artefact can roughly halve error when it carries structural decisions in code-like form and is correct. Not supported by this evidence: that any spec layer helps, or that an agent-derived one does. In every strong result except PlanSearch the artefact came from humans or from a reference solution.
- OpenIntend's derived spec (criteria, scenarios, checks) is a behavioural artefact in Skeleton Coding's taxonomy, the category that paper found weakest on its own and associated with more code erosion. That is one preprint in a reconstruction setting, so it is a hypothesis to test, not a verdict: whether adding a thin structural layer (types, signatures, invariants) to the spec changes outcomes.
- The checks are the part with the most support. Every positive result relies on a machine check the agent did not author or cannot quietly weaken. AlphaVerus and slide 28 both show agents rewriting or gaming the check; hashing approved files and blocking edits addresses exactly that failure.
- Keep artefacts small. Model fatigue (Skeleton Coding), full-graph injection (PG) and AGENTS.md all show more instruction text costing accuracy or money.

(b) Fixed versus adaptive procedure
- For frontier models the evidence favours not prescribing how the agent works inside a step (Freehand), and favours revisable procedure over frozen procedure when a validation set exists (PG). For weaker models, fixed procedure still helps (Freehand's lower tier, StateFlow).
- The slide's "agent-rewritten workflow helps" needs its condition attached: the rewrite helped only when each edit was accepted on held-out performance; the unvalidated rewrite was the worst configuration. An agent editing its own process without an external acceptance test is not what was shown to work.
- OpenIntend's fixed parts are about who may approve and which files are frozen, not about how the agent solves the task. None of the cited work tests that kind of constraint; Freehand's authors explicitly place boundaries of that sort in the environment rather than the prompt, which is where a CLI gate and a hook sit.

(c) Strict gates causing runs to fail
- There is no published evidence for or against. The talk's "most runs died at the gates" is an unsourced anecdote.
- The nearest evidence suggests the risk lies in gating on a wrong or over-specified artefact rather than in gating as such: PG's expert graph cost 28.6 points until it was revised, and LLM+P's failures were mis-specified problem files that made the task unsolvable. A gate turns a wrong spec into a dead run; whether that is a failure or the gate working depends on whether a wrong spec should have shipped.
- A practical reading: the cost of a strict gate scales with how often the gated artefact is wrong and how expensive it is to revise. PG's result argues for a cheap, validated revision path for agent-authored artefacts (OpenIntend's flow 2 already lets the agent rewrite `specs/` while only the intent is frozen), and for keeping the frozen, human-approved part as small as possible.

### Gaps
- No study compares statecharts, schemas, typed skeletons, formal models and test lists on the same coding tasks with the same models. Skeleton Coding covers prose, tests, signatures, contracts and invariants only.
- No evidence found on statecharts specifically as an intermediate representation for code generation, which is the talk's main recommendation (slides 17, 23, 27).
- No evidence found on human approval gates, on review effort saved by an intermediate artefact, or on intent-to-spec derivation by agents.
- Almost all results are 2026 preprints on models newer than my knowledge; none has been independently replicated.
