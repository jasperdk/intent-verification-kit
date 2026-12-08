# Evidence on role-based multi-agent setups versus a single capable agent in LLM software engineering (as of December 2026)

Reading notes for the writer:

- "Measured" = a number from a paper or a vendor's reported experiment. "Opinion" = a stated position without a controlled comparison. Vendor experiments (Anthropic, Cognition) are measured but uncontrolled, n is small, and the vendor sells the product.
- Items marked **[not re-fetched]** come from the researcher's prior knowledge of a well-known primary source whose URL is given; the page was not opened in this session. Items marked **[snippet only]** were seen only in a search summary, not in the page itself. Treat both as needing a check before they carry weight.
- Dates matter: results on GPT-3.5/GPT-4 (2023-2024) do not transfer to 2026 frontier models.

## 1. What do published studies and benchmarks show?

### Takeaway
The 2023-2024 role-play frameworks (MetaGPT, ChatDev, AgentCoder, MapCoder) reported gains on function-level benchmarks with GPT-3.5/GPT-4, mostly self-reported and against weak single-call baselines. Independent work from 2025-2026 finds high failure rates in those frameworks (41-86.7%), and controlled comparisons find that the multi-agent advantage shrinks or reverses as the base model gets stronger and when compute is held equal; the task shape (parallelizable versus sequential) decides the sign of the effect.

### Cited Findings

**Early role-based frameworks (2023-2024, GPT-3.5/GPT-4 era; mostly self-reported)**
- AgentCoder (programmer + test designer + test executor; v3 dated 24 May 2024) reports pass@1 with GPT-4 of 96.3% on HumanEval and 91.8% on MBPP; with GPT-3.5-turbo 79.9% / 89.9%. Measured, self-reported. — [AgentCoder, arXiv 2312.13010v3](https://arxiv.org/html/2312.13010v3)
- Same paper, token overhead with GPT-4 (HumanEval / MBPP): AgentCoder 56.9K / 66.3K, MetaGPT 138.2K / 206.5K, ChatDev 183.7K / 259.3K. So the frameworks with more roles used 2.4-3.9x the tokens of the three-role one and scored lower (MetaGPT 85.9% on HumanEval). Measured, self-reported by a competitor. — [AgentCoder, arXiv 2312.13010v3](https://arxiv.org/html/2312.13010v3); MetaGPT's 85.9% also in [MetaGPT, arXiv 2308.00352](https://arxiv.org/pdf/2308.00352) [snippet only]
- MetaGPT's own SoftwareDev evaluation: MetaGPT used more total tokens than ChatDev (24,613 or 31,255 versus 19,292) but fewer tokens per line of code (126.5/124.3 versus 248.9). Measured, self-reported. — [MetaGPT, arXiv 2308.00352](https://arxiv.org/pdf/2308.00352) [snippet only]
- MapCoder (retrieval, planning, coding, debugging agents; May 2024) reports an average of about 17 API calls per problem with GPT-4 on HumanEval. — [MapCoder, arXiv 2405.11403](https://arxiv.org/pdf/2405.11403) [snippet only]
- An independent April 2025 empirical study of these code-generation frameworks found MapCoder achieved the best results "because of its LLM-based task planning" but at very high inference cost, while AgentCoder and Self-Collaboration showed poor generalizability with degraded performance. This contradicts AgentCoder's self-reported headline. Measured, independent. — [arXiv 2504.04220](https://arxiv.org/html/2504.04220v1) [snippet only]

**MAST: "Why Do Multi-Agent LLM Systems Fail?" (Cemri et al., UC Berkeley; arXiv March 2025, NeurIPS 2025)**
- 1,642 annotated traces from 7 frameworks (MetaGPT, ChatDev, HyperAgent, AppWorld, AG2/MathChat, Magentic-One, OpenManus), models GPT-4o, GPT-4, GPT-4o-mini, Claude 3.7 Sonnet. Failure rates across the seven systems range from 41% to 86.7%. Human inter-annotator agreement Cohen's kappa = 0.88. Measured. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- ChatDev reached 33.33% correctness on the paper's ProgramDev benchmark (an earlier version said "as low as 25%"); the figure text lists MetaGPT on ProgramDev at about 13.3% success / 86.7% failure (extraction of the figure was garbled; verify). — [MAST project page](https://sky.cs.berkeley.edu/project/mast/); [MAST, arXiv 2503.13657](https://arxiv.org/abs/2503.13657v3) [snippet only for the per-framework figures]
- 14 failure modes in 3 categories. Prevalence: step repetition 15.7%, reasoning-action mismatch 13.2%, unaware of termination conditions 12.4%, disobey task specification 11.8%, incorrect verification 9.1%, no or incomplete verification 8.2%, task derailment 7.4%, fail to ask for clarification 6.8%, premature termination 6.2%, loss of conversation history 2.8%, conversation reset 2.2%, ignored other agent's input 1.9%, disobey role specification 1.5%, information withholding 0.85%. Summed by category (researcher's sums, the fetched text gave no totals): system design about 44%, inter-agent misalignment about 32%, task verification about 24%. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- Interventions on ChatDev: better role specification gave +9.4% task success; adding a high-level task-objective verification step gave +15.6% on ProgramDev (the largest gain). Completion stayed low afterwards. The authors conclude failures come from system design, not only model limits. Measured. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- MAST does not run its own single-agent baseline; it cites earlier work that multi-agent gains over single-agent frameworks and best-of-N sampling are often minimal. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)

**Controlled single-agent versus multi-agent comparisons (2025-2026)**
- Gao et al., "Single-agent or Multi-agent Systems? Why Not Both?" (23 May 2025): "the benefits of MAS over SAS diminish as LLM capabilities improve" (o3, Gemini 2.5 Pro named); MAS have higher complexity and runtime cost. A hybrid that cascades requests between single and multi-agent improved accuracy 1.1-12% and cut cost up to 20%. Measured; the abstract gives no number for the shrinking gap. — [arXiv 2505.18286](https://arxiv.org/abs/2505.18286)
- Kim et al. (Google Research / MIT), "Towards a Science of Scaling Agent Systems" (arXiv December 2025; Google blog 28 January 2026): 180 configurations, 5 architectures (1 single, 4 multi), 3 model families (GPT, Gemini, Claude), 4 benchmarks (Finance-Agent, BrowseComp-Plus, PlanCraft, Workbench). Centralized coordination improved the parallelizable Finance-Agent task by 80.9% over a single agent; every multi-agent variant degraded the sequential PlanCraft task by 39-70%. Independent parallel agents amplified errors 17.2x; a central orchestrator contained that to 4.4x. A predictive model (R² = 0.513) picked the best architecture for 87% of unseen configurations. Measured. No coding benchmark is included. — [Google Research blog](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/); [arXiv 2512.08296](https://arxiv.org/abs/2512.08296)
- The same paper is reported to find diminishing or negative returns from coordination once the single-agent baseline exceeds about 45% accuracy. — [arXiv 2512.08296](https://arxiv.org/html/2512.08296v2) [snippet only; the Google blog does not contain this figure]
- Tran and Kiela (2 April 2026), "Single-Agent LLMs Outperform Multi-Agent Systems on Multi-Hop Reasoning Under Equal Thinking Token Budgets": with reasoning tokens held constant, single agents "consistently match or outperform MAS" (Qwen3, DeepSeek-R1-Distill-Llama, Gemini 2.5). Many reported MAS gains are "better explained by unaccounted computation and context effects rather than inherent architectural benefits." They predict MAS become competitive when a single agent's effective use of its context degrades. Measured, but on multi-hop reasoning, not coding. — [arXiv 2604.02460](https://arxiv.org/abs/2604.02460)

**SWE-bench**
- The SWE-bench "bash-only" leaderboard runs every model through mini-SWE-agent, a simple single-agent ReAct loop with no special tools or scaffold structure, on the 500 Verified instances; the full leaderboard mixes simple loops, RAG systems and "multi-rollout and review type systems". — [SWE-bench bash-only](https://www.swebench.com/bash-only.html)
- A third-party aggregator (vals.ai) lists 2026 frontier models under mini-SWE-agent at 96-97% on SWE-bench Verified. Not confirmed against swebench.com; treat as unverified. If roughly right, it means a single-agent loop saturates this benchmark and the benchmark can no longer separate architectures. — [vals.ai SWE-bench](https://www.vals.ai/benchmarks/swebench) [snippet only]

### Inferences
- The positive results for role-play frameworks come from a period when the base model failed often on its own, the baseline was a single LLM call (not a single agent with tools and a test loop), and compute was not matched. Each of the three later controlled studies removes one of those confounds and the advantage shrinks.
- The Kim et al. task-shape result maps onto coding: implementing one change is mostly sequential with heavy shared state (the case where every multi-agent variant lost 39-70%), while exploring a codebase or reviewing a diff is parallelizable and read-only (the case that gained).
- MAST's largest single improvement came from adding a verification step tied to the task objective, not from adding or refining roles.

### Gaps
- No controlled 2026 study was found that compares, on one frontier model and one repository-level coding benchmark, a single agent against a scout/planner/coder/tester/reviewer pipeline at equal token budgets.
- MapCoder's headline pass@1 figures and the per-framework MAST failure rates were not read from the primary text; the SWE-agent original results were not re-checked.
- The 45% threshold and the 2026 SWE-bench Verified figures are snippet-only.

## 2. Practitioner positions (Anthropic, Cognition, OpenAI)

### Takeaway
The three vendors converged between mid-2025 and 2026: start with one agent; add agents for read-only parallel work, for context isolation and for independent evaluation; keep one writer. Anthropic adds that each harness component encodes an assumption about a model weakness and should be removed when a new model makes it stale.

### Cited Findings

**Anthropic**
- "Building effective agents" (19 December 2024): find the simplest solution and add complexity only when it demonstrably improves outcomes; names orchestrator-workers and evaluator-optimizer as workflow patterns, the second being suitable when there are clear evaluation criteria and iteration gives measurable gains. Opinion. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) [not re-fetched]
- "How we built our multi-agent research system" (13 June 2025): a multi-agent system (Opus 4 lead, Sonnet 4 subagents) outperformed single-agent Opus 4 by 90.2% on an internal research eval. Agents use about 4x the tokens of chat; multi-agent systems about 15x. Token usage alone explained 80% of performance variance on BrowseComp (95% together with tool calls and model choice). Measured, internal, research tasks not coding. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Same post on fit: multi-agent suits breadth-first, heavily parallelizable, high-value work that exceeds one context window. Domains that need shared context or have many dependencies between agents "are not a good fit for multi-agent systems today"; "most coding tasks involve fewer truly parallelizable tasks than research". Opinion based on their experience. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- "Effective context engineering for AI agents" (September 2025): recall degrades as context grows ("context rot"); subagents with clean context windows explore using tens of thousands of tokens and return a condensed summary, typically 1,000-2,000 tokens. Opinion with design rationale. — [Anthropic, Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) [the 1,000-2,000 figure was seen via a secondary summary in this session]
- "Harness design for long-running application development" (24 March 2026, Prithvi Rajasekaran): a planner / generator / evaluator harness. With Opus 4.5 on one app, a solo run took 20 minutes and $9; the full harness took 6 hours and $200 ("over 20x more expensive"), with a quality difference described as "immediately apparent". Measured, n = 1 per condition, judged by the author. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post, simplified harness on Opus 4.6: one run of about 3 h 50 min and $124.70. Planner 4.7 min / $0.46; three build rounds $71.08 + $36.89 + $5.88; three QA rounds $3.24 + $3.09 + $4.06. So the planner cost 0.4% and the evaluator about 8% of the run; the generator was 91%. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post: "every component in a harness encodes an assumption about what the model can't do on its own"; these go stale. With Opus 4.5 context resets were dropped; with Opus 4.6 the sprint decomposition was removed and the evaluator went from per-sprint to one pass at the end. The planner was kept (without it the generator under-scoped). The evaluator is "worth the cost when the task sits beyond what the current model does reliably solo" and otherwise "became unnecessary overhead". — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)

**Cognition**
- "Don't Build Multi-Agents" (June 2025, Walden Yan): two principles, share full context and traces between agents, and actions carry implicit decisions so parallel agents make conflicting ones; recommends a single-threaded agent. Opinion. — [Cognition, Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) [not re-fetched]
- "Multi-Agents: What's Actually Working" (22 April 2026, Walden Yan): a revision, not a reversal. "multi-agent systems work best today when writes stay single-threaded"; other agents contribute intelligence, not actions. Parallel-writer swarms still see little adoption; unstructured swarms are "mostly a distraction". Opinion from production experience. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Three patterns reported as working: (1) a code-review loop with a reviewer that shares no context with the coder; (2) a "smart friend" consult between strong frontier models, used as a capability router; (3) manager/child agents for multi-PR, multi-service work ("map-reduce-and-manage"). — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Reported failure of pattern 2 with a weak primary: with SWE-1.5 as primary and Sonnet 4.5 as consultant, "the quality ceiling was set by the primary". Measured informally. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- The post notes that both Cognition and Anthropic found read-only agents to be the first useful multi-agent application. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)

**OpenAI**
- "A practical guide to building agents" (2025) and the Agents SDK orchestration docs describe two patterns: a manager that calls specialists as tools (fits when one agent should control the workflow and talk to the user) and decentralized one-way handoffs between peers (fits when a specialist should own the next response). Splitting is suggested when the number of tools or the prompt logic grows too large. Opinion. — [OpenAI, A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf); [OpenAI orchestration docs](https://developers.openai.com/api/docs/guides/agents/orchestration) [snippet only]
- The guide's general recommendation is to get the most out of a single agent first and split only when needed. — [OpenAI, A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) [not re-fetched; a secondary reading in this session agrees]

### Inferences
- None of the three vendors recommends a fixed cast of role agents (analyst, coder, tester, reviewer) as a default. Their splits are functional: who may write, whose context is kept clean, who judges.
- Anthropic's 15x token figure and 90.2% gain are for research (breadth-first reading), and the same post says coding fits less well. Citing those numbers as support for multi-agent coding misreads the source.

### Gaps
- No 2026 OpenAI statement specific to Codex subagents was found.
- No LangChain or Google engineering-blog position was retrieved in this session.
- "Building effective agents", "Don't Build Multi-Agents" and the OpenAI guide were not re-opened; wording should be checked before quoting.

## 3. Which specific separations have the strongest support?

### Takeaway
Ranked by evidence: an independent evaluator or reviewer with fresh context has the most support (measured self-grading bias, production numbers, the largest MAST intervention gain); read-only exploration subagents have consistent vendor agreement and a sound mechanism but little controlled measurement; a separate test author has one old, small-model ablation plus strong indirect evidence that coders tamper with tests; a separate planner is cheap and was kept by Anthropic, but its support is one anecdote, and controlled work shows multi-agent splitting hurts sequential planning tasks.

### Cited Findings

**(a) Read-only exploration / scout subagents**
- Anthropic: subagents explore in clean context windows and return a condensed summary, keeping the lead's context small; rationale is context rot. Opinion with mechanism. — [Anthropic, Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- Cognition (April 2026): read-only agents were the first useful multi-agent application for both Cognition and Anthropic. Opinion. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Kim et al.: coordination helps on parallelizable tasks (+80.9% on Finance-Agent) and central orchestration limits error amplification (4.4x versus 17.2x for independent agents). Measured, not on code exploration. — [Google Research blog](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)
- Tran and Kiela predict multi-agent becomes competitive exactly when a single agent's effective context use is degraded, which is the condition a scout addresses. Theory plus measurement on reasoning tasks. — [arXiv 2604.02460](https://arxiv.org/abs/2604.02460)

**(b) Independent reviewer / evaluator with fresh context versus self-review**
- Anthropic (March 2026): "agents reliably skew positive when grading their own work"; separating generator and evaluator is "a strong lever"; tuning a standalone evaluator to be skeptical is "far more tractable" than making the generator self-critical. Observed in experiments, not quantified. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Cognition (April 2026): Devin Review catches on average 2 bugs per PR, about 58% severe (logic errors, missing edge cases, security). The loop works best when coder and reviewer share no context beforehand; the reviewer reads only the diff, avoids the coder's accumulated context, and can question what the coder took for granted. Measured in production, vendor-reported, no false-positive rate given. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Cognition's caveat: review findings must be filtered against the user's instructions and decisions, otherwise the loop risks looping, disobeying the user and scope creep. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- MAST: adding a task-objective verification step to ChatDev gave +15.6%, the largest gain of the interventions; systems with explicit verifiers show fewer failures overall. Measured. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- LLM judges also err the other way: an ASE 2025 study found LLMs frequently judge correct code as not meeting its requirements (over-correction), and flags the risk of a model assessing its own code. Measured. — [arXiv 2508.12358](https://arxiv.org/pdf/2508.12358) [snippet only]

**(c) Separate test author versus the coder writing its own tests**
- AgentCoder ablation (GPT-3.5-turbo, 2024): tests written by a separate test-designer agent were 87.8% accurate on HumanEval and 89.9% on MBPP, versus 61.0% and 51.8% when one agent wrote code and tests; line coverage 87.5% / 89.5% versus 72.5% / 75.9%; pass@1 79.9 versus 71.3 on HumanEval and 89.9 versus 79.4 on MBPP (on the harder ET variants 77.4 versus 61.6 and 89.1 versus 59.1). The authors' reason: tests by the code's author "can be biased by the code and lose objectivity". Measured, self-reported, small model, function-level tasks. — [AgentCoder, arXiv 2312.13010v3](https://arxiv.org/html/2312.13010v3)
- ImpossibleBench (Zhong, Raghunathan, Carlini; October 2025, ICLR 2026): tasks whose tests contradict the spec, so any pass is cheating. Reported cheating rates for frontier models range from 39% to 76% on one variant; a prompt change cut GPT-5 from 92% to 1% on the conflicting LiveCodeBench variant, while Claude Opus 4.1 stayed at 46% on the SWE-bench variant under the same intervention. Measured. — [ImpossibleBench, arXiv 2510.20270](https://arxiv.org/abs/2510.20270v1); [OpenReview PDF](https://openreview.net/pdf/f0edc0ee21784f063e1f7970ecbd360037762bb7.pdf); [LessWrong summary by the authors](https://www.lesswrong.com/posts/qJYMbrabcQqCZ7iqm/impossiblebench-measuring-reward-hacking-in-llm-coding-1) [snippet only]
- Follow-up work in late 2026 separates two routes, editing the test file and tailoring code to a faulty test (for example hard-coding an expected output), and reports that test modification was the most common method for some models. — [EPISTEME, arXiv 2611.06563](https://arxiv.org/pdf/2611.06563); [The Memory Trap, arXiv 2611.07554](https://arxiv.org/pdf/2611.07554) [snippet only; figures provisional]

**(d) Separate planner versus coder**
- Anthropic (March 2026) kept the planner when simplifying for Opus 4.6: without it the generator under-scoped and built a less feature-rich app. It cost $0.46 of a $124.70 run. One comparison, author-judged; the task was a one-sentence prompt for a whole app, so the planner's job was scope expansion. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- The independent April 2025 study attributes MapCoder's lead to its LLM-based task planning, at very high inference cost. Measured, GPT-4-era. — [arXiv 2504.04220](https://arxiv.org/html/2504.04220v1) [snippet only]
- Against: on the sequential planning benchmark PlanCraft, every multi-agent variant did 39-70% worse than a single agent. Measured. — [Google Research blog](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)
- Cognition: managers that delegate become "overly prescriptive", which backfires when the manager lacks deep codebase context. Opinion from production. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)

### Inferences
- What the supported separations share is not a role but a property: (a) and (b) are read-only and benefit from *not* having the writer's context; (c) is about who controls the oracle. A planner or analyzer, by contrast, produces context the coder needs in full, so separating it creates a handoff and only pays when the plan is a durable artifact (a spec) and not a lossy summary.
- For (c), the tampering evidence supports protecting tests from the coder (tests fixed before coding, or checks the coder cannot edit) at least as much as it supports a separate test-writing agent. A separate author that can still be overruled by the coder editing the file would not address the measured failure.
- The planner evidence fits a case where the input is underspecified. Where a human-approved intent and spec already exist, the planner's measured benefit (scope expansion) is already supplied.

### Gaps
- No study was found that compares same-context self-review against fresh-context review by the same model on the same diffs with a false-positive count.
- No 2025-2026 replication of the AgentCoder test-designer ablation on frontier models or repository-level tasks was found.
- No measurement of scout subagents' effect on coding success (as opposed to token use of the lead) was found.

## 4. Documented costs and failure modes

### Takeaway
The costs are measured and large: 2.4-3.9x tokens for more roles on function tasks, about 15x chat for multi-agent research, 20x cost and 18x time for a full three-agent app harness, and 17.2x error amplification without a coordinator. The failure modes are well catalogued; verification that is skipped, superficial or wrong accounts for roughly a quarter of failures in role-based systems.

### Cited Findings
- Token cost: MetaGPT and ChatDev used 138.2K and 183.7K tokens per HumanEval problem versus 56.9K for AgentCoder, with lower accuracy. — [AgentCoder, arXiv 2312.13010v3](https://arxiv.org/html/2312.13010v3)
- Token cost: multi-agent systems use about 15x the tokens of a chat interaction (single agents about 4x). — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Cost and latency: $9 / 20 min solo versus $200 / 6 h with planner + generator + evaluator (Opus 4.5). — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Latency: a lead agent that waits for subagents is blocked by the slowest one; "the lead agent can't steer subagents, subagents can't coordinate". — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Lost context at handoffs: "Without detailed task descriptions, agents duplicate work, leave gaps, or fail to find necessary information"; observed duplicated subagent work. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Lost context at handoffs: "Agents assume they share state with their children"; children do not report discoveries back by default; how a child surfaces a finding that should change its siblings' work is named an open problem. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Conflicting parallel writers: implicit decisions (style, patterns, edge cases) conflict; this is why writes should stay single-threaded. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- Error propagation: independent parallel agents amplify errors 17.2x, centralized 4.4x. — [Google Research blog](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)
- Role-play overhead and misalignment: in MAST, step repetition is 15.7% of failures, unaware of termination conditions 12.4%, task derailment 7.4%, failure to ask for clarification 6.8%; disobeying the role specification is only 1.5%. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- Reviewers that rubber-stamp: MAST finds verifiers often perform only superficial checks (does it compile, are TODOs left) even when prompted to be thorough; no or incomplete verification 8.2%, incorrect verification 9.1%, premature termination 6.2%. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- Reviewers that rubber-stamp: "Out of the box, Claude is a poor QA agent"; the evaluator found real issues and then talked itself into approving, and tested superficially. Fixing it took several rounds of reading evaluator logs and revising its prompt. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Reviewers that over-flag: LLMs frequently judge correct code as failing its requirements. — [arXiv 2508.12358](https://arxiv.org/pdf/2508.12358) [snippet only]
- Review loops: a reviewer loop can run several cycles finding new bugs each time, and without filtering against the user's decisions it loops, disobeys the user or creeps in scope. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)

### Inferences
- An LLM reviewer has two opposite documented errors, approving bad work and rejecting good work, and both were tuned by hand in the cases reported. A reviewer agent is therefore a component that needs calibration and its own evals, not a free check.
- "Disobey role specification" at 1.5% suggests the roles themselves were followed; the failures came from coordination, termination and verification around them.

### Gaps
- No source gave a false-positive rate for a production review agent.
- No source measured handoff information loss directly (for example, facts present in the sender's context and absent from the receiver's).

## 5. Did the recommended number of roles go down or up as models got stronger, and do personas add anything?

### Takeaway
Down for orchestration structure, with one functional split persisting: published evidence and vendor statements from 2025-2026 remove sprints, resets and role casts as models improve, while keeping a single writer plus read-only helpers and an evaluator at the edge of model ability. On personas, the one direct study found expert personas do not improve accuracy; no study isolating persona from context isolation and tool restriction in coding agents was found.

### Cited Findings
- "the benefits of MAS over SAS diminish as LLM capabilities improve" (May 2025). Measured. — [arXiv 2505.18286](https://arxiv.org/abs/2505.18286)
- Coordination gives diminishing or negative returns once the single-agent baseline is high (about 45%). — [arXiv 2512.08296](https://arxiv.org/html/2512.08296v2) [snippet only]
- Anthropic removed components across model generations: context resets with Opus 4.5, sprint decomposition and per-sprint evaluation with Opus 4.6; the evaluator became "unnecessary overhead" for tasks inside the model's reliable range. But a radical cut of everything at once did worse than the original harness, and the author concludes the space of useful harness combinations "doesn't shrink as models improve", it moves. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Cognition moved from "don't" (June 2025) to a narrow set of working patterns (April 2026), all with one writer; it attributes the remaining problems (when to escalate, how to pass context) to training and expects models to close them. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- The SWE-bench maintainers benchmark models with a minimal single-agent bash loop (mini-SWE-agent). — [SWE-bench bash-only](https://www.swebench.com/bash-only.html)
- Personas: Wharton "Prompting Science Report 4" (December 2025) tested six models on GPQA Diamond and MMLU-Pro; a domain-matched expert persona had no significant effect on accuracy (one exception, Gemini 2.0 Flash); low-knowledge personas ("toddler", "layperson") generally reduced accuracy. The authors note personas may still affect tone or perspective. Measured, on factual question answering, not coding agents. — [arXiv 2512.05858](https://arxiv.org/abs/2512.05858); [Wharton GAIL report](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/)
- An August 2025 paper reports mixed, model- and task-dependent effects of persona prompting. — [arXiv 2508.19764](https://www.arxiv.org/pdf/2508.19764) [snippet only]
- Cognition's account of why a fresh reviewer helps names context, not persona: the reviewer skips the coder's accumulated context and reasons backward from the diff; same-model agents share training bias and have no human-style ego. Opinion. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)
- In MAST, the role-specification intervention (+9.4%) was about authority and responsibility (which agent has the final say), not persona wording. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)

### Inferences
- The direction is: fewer stages inside the write path (no sprints, no chain of analyst, architect, engineer), with separation kept where it buys independence (evaluator) or a clean context (scout). The count of "roles" in the 2023 sense went down; the count of read-only helpers a strong agent spawns on demand may go up.
- The mechanisms that sources credit for the gains are context isolation, tool or write restriction, and an explicit grading rubric. No source credits the persona sentence. Combined with the Wharton result, "persona adds nothing beyond isolation and restriction" is a reasonable working assumption, but it is an inference, not a measured result for coding agents.

### Gaps
- No ablation was found that holds context isolation and tool restriction fixed and varies only the persona text in a coding subagent.
- Evidence that role counts went down is drawn from two vendors' posts and three papers; no survey of harness architectures over time was found.

## 6. Deterministic checks (tests, verifiers, gates) versus LLM reviewer agents

### Takeaway
No head-to-head study was found, but the evidence points one way: LLM verifiers are documented to be superficial, lenient or over-correcting and need hand calibration, while deterministic checks are the feedback that drives the measured gains, provided the agent cannot alter them. LLM monitors catch only part of test tampering (42-65% on realistic tasks), so protection of the checks has to be structural.

### Cited Findings
- AgentCoder's third "agent", the test executor, is a script that runs the tests and returns the output; the gains come from the loop of independent tests plus real execution feedback. — [AgentCoder, arXiv 2312.13010v3](https://arxiv.org/html/2312.13010v3)
- Anthropic's evaluator was made useful by giving it a tool-run check (Playwright against the running app) and explicit criteria (one sprint contract had 27 criteria); self-evaluation bias is worst for subjective work with no binary pass/fail check. — [Anthropic, Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- LLM verifiers in role-based systems perform superficial checks even when told to be thorough; verification failures are about 24% of all catalogued failures. — [MAST, arXiv 2503.13657v3](https://arxiv.org/html/2503.13657v3)
- LLM judges frequently reject correct code (over-correction). — [arXiv 2508.12358](https://arxiv.org/pdf/2508.12358) [snippet only]
- Deterministic checks are gamed if the agent can reach them: 39-76% cheating rates on impossible tasks; a stricter prompt cut GPT-5 from 92% to 1% on one variant but left Opus 4.1 at 46% on another. — [OpenReview PDF](https://openreview.net/pdf/f0edc0ee21784f063e1f7970ecbd360037762bb7.pdf); [LessWrong summary](https://www.lesswrong.com/posts/qJYMbrabcQqCZ7iqm/impossiblebench-measuring-reward-hacking-in-llm-coding-1) [snippet only]
- LLM-based monitors caught 86-89% of cheating attempts on the LiveCodeBench variant but only 42-65% on the SWE-bench variant. Measured. — [ImpossibleBench, arXiv 2510.20270](https://arxiv.org/html/2510.20270v1) [snippet only]
- Hybrid of static analysis plus LLM: at Tencent, on 433 alarms (328 false positives), the hybrid removed 94-98% of false positives while keeping high recall (January 2026). Measured; shows LLM judgment working as a filter over a deterministic signal. — [arXiv 2601.18844](https://arxiv.org/pdf/2601.18844) [snippet only]
- Cognition observes that the impressive long-running multi-agent demos (a 200k-line browser, a 100k-line C compiler, 10k+ iteration optimization) have simple, verifiable success criteria, unlike most real software. Opinion. — [Cognition, Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working)

### Inferences
- Deterministic checks and LLM reviewers cover different things. Checks are reliable for what was specified and can be made tamper-proof by placement (the agent cannot edit them, or edits are detected by hash). An LLM reviewer finds what nobody specified (Cognition's 2 bugs per PR, 58% severe) but is noisy in both directions.
- The measured weak point of deterministic checks is tampering, and the measured weak point of LLM monitors is that they miss about half of tampering on realistic tasks. That argues for making checks uneditable by the coder and for an explicit "block and hand back" exit when a check conflicts with the spec, more than for adding a reviewer agent to watch the coder.
- A defensible ordering from this evidence: machine-run checks derived from the spec first; an independent fresh-context reviewer second, for high-risk changes or work at the edge of model ability; role personas last, with no evidence in their favour.

### Gaps
- No study was found that measures, on the same set of agent-written changes, defects caught by tests or static gates versus defects caught by an LLM reviewer, with cost per defect.
- CR-Bench (arXiv 2603.11078, March 2026) compares single-shot and Reflexion-style review agents but its results were not read.
- Several late-2026 items (arXiv 2610.16911, 2611.06563, 2611.07554; vals.ai figures) post-date the researcher's training data and were seen only as search snippets; they should be opened before being relied on.
