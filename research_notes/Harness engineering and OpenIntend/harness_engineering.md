# Harness engineering for AI coding agents (state as of December 2026)

Research date: 2026-12-07. Verification levels used below:
- **[fetched]** = the page itself was read in this session.
- **[snippet]** = only a search-result summary was seen; the number or claim was not checked against the page. Treat as a lead, not a fact.
- Material from 2025 or earlier is marked **(older)**.

## 1. How is "harness engineering" defined, by whom, and how did the term evolve?

### Takeaway
The term became common in February 2026 (OpenAI's write-up on 11 Feb, LangChain's on 17 Feb, the first Thoughtworks memo on 17 Feb) and by late 2026 is used by vendors, practitioners and arXiv papers alike. The shared core is "Agent = Model + Harness"; the most useful refinement is Thoughtworks' split between the *builder's* harness (inside Claude Code, Codex, etc.) and the *user's* outer harness of guides (feedforward) and sensors (feedback), each either computational (deterministic) or inferential (LLM-based).

### Cited Findings

**OpenAI (11 Feb 2026) [fetched]**
- "Harness engineering: leveraging Codex in an agent-first world", published 11 February 2026. No formal definition; the practice is described as engineers designing environments, specifying intent and building feedback loops instead of writing code. Summary line: "Humans steer. Agents execute." — [OpenAI](https://openai.com/index/harness-engineering/)
- Reported numbers: 0 hand-written lines; about 1 million lines of code after five months (first commit late August 2025); about 1,500 merged PRs; team of 3 growing to 7; 3.5 PRs per engineer per day on average; single Codex runs of over six hours; estimated 1/10th of the hand-written build time. These are self-reported by the vendor about its own product. — [OpenAI](https://openai.com/index/harness-engineering/)
- When an agent failed, the fix was to find the missing capability and make it "legible and enforceable" for the agent, not to try harder on the prompt. — [OpenAI](https://openai.com/index/harness-engineering/)

**LangChain (17 Feb 2026) [fetched]**
- "Improving Deep Agents with harness engineering", 17 February 2026: "The goal of a harness is to mold the inherently spiky intelligence of a model for tasks we care about"; harness design decisions are the system prompt, tool choice and execution flow. — [LangChain](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)
- A source-code study credits LangChain's early-2026 engineering series with popularising the formula "Agent = Model + Harness". [snippet] — [arXiv 2609.00006](https://arxiv.org/pdf/2609.00006)

**Thoughtworks / martinfowler.com (17 Feb and 2 Apr 2026) [fetched]**
- "Harness engineering for coding agent users": initial memo 17 February 2026, replaced by the full article on 2 April 2026. — [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)
- Calls "everything in an agent except the model" a very wide definition and narrows it to three rings: the model, the coding-agent *builder's* harness, and the coding-agent *user's* (outer) harness. Building the outer harness is "an ongoing engineering practice, not a one-time configuration." — [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)
- Taxonomy: **guides** (feedforward, steer before the agent acts) versus **sensors** (feedback, observe after and enable self-correction); each is **computational** (deterministic, fast: tests, linters, type checkers, structural analysis) or **inferential** (LLM review, LLM-as-judge: slower, costlier, non-deterministic). Feedback-only gives an agent that repeats mistakes; feedforward-only gives rules that are never checked. — [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)
- Three things a harness regulates: maintainability (easiest today), architecture fitness (fitness functions), and behaviour ("the elephant in the room", not solved). — [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)
- Relation to context engineering: a user harness is "a specific form of context engineering". Other concepts: "harnessability" of a codebase (strong typing, clear module boundaries), "ambient affordances", harness templates per service topology, a human "steering loop" that changes the harness whenever an issue recurs, and Ashby's Law (constraining the agent's output space makes a complete harness achievable). — [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)

**Anthropic (Nov 2025 to Apr 2026) [fetched / snippet]**
- (older) "Effective harnesses for long-running agents", 26 November 2025: uses "harness" for the initializer-agent plus coding-agent setup around the Claude Agent SDK. [fetched] — [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- "Harness design for long-running application development", 24 March 2026: planner / generator / evaluator harness; states that harness components encode assumptions about what the model cannot do, and removes components as models improve. [fetched] — [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- "Scaling Managed Agents", 8 April 2026: separates session log, harness and sandbox so each can be swapped; says harness assumptions go stale as models improve. [snippet] — [Anthropic](https://www.anthropic.com/engineering/managed-agents)

**Google (9 Sep 2026) [fetched]**
- "The Anatomy of Harness Engineering: How to Evaluate, Iterate, and Guard AI Coding Agents", 9 September 2026: treats the harness (prompts, tool schemas, surrounding logic) as "standard software that requires unit and integration testing"; the focus is behavioural evals of the harness itself. — [Google Developers Blog](https://developers.googleblog.com/the-anatomy-of-harness-engineering-how-to-evaluate-iterate-and-guard-ai-coding-agents/)

**Academic framing (2026)**
- "Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents" (arXiv 2609.00006; the listing shows a 15 July 2026 submission date, which does not match the 2609 identifier): defines a harness as the runtime that connects an LLM to the world through a loop, tools, context management, safety controls, orchestration and extension surfaces. Thesis: in the first half of 2026 the coding harness moved from being a tool to being a platform. [fetched] — [arXiv 2609.00006](https://arxiv.org/abs/2609.00006)
- A 2026 survey describes harness engineering as becoming "not only an engineering practice, but also a shared layer of infrastructure, evaluation, and design philosophy". [snippet] — [arXiv 2606.20683](https://arxiv.org/pdf/2606.20683)
- "Stop Comparing LLM Agents Without Disclosing the Harness" (7 May 2026): control-theoretic framing, harness as controller and LLM as the policy it governs. [fetched abstract] — [arXiv 2605.23950](https://arxiv.org/abs/2605.23950)
- Sources disagree on nesting: some treat prompt and context engineering as subsets of harness engineering; Thoughtworks treats the user harness as one form of context engineering. [snippet for the first half] — [Morph guide](https://www.morphllm.com/harness-engineering); [martinfowler.com](https://www.martinfowler.com/articles/harness-engineering.html)

### Inferences
- The evolution is roughly: prompt engineering (wording of one request) -> context engineering (what is in the window at each step, 2025) -> harness engineering (context plus tools, permissions, deterministic checks, loops and stop rules, from Feb 2026). The step that is new in "harness" is *enforcement outside the model*: checks that run whether or not the model chooses to follow an instruction.
- Two distinct audiences use the word. Vendors and benchmark authors mean the agent runtime (builder's harness). Teams adopting agents mean the repository-side outer harness. A tool that adds gates and checks to a repository is in the second group, and the Thoughtworks vocabulary (guides / sensors, computational / inferential) fits it most directly.
- Thoughtworks names the behaviour harness (does the software do what was intended) as the unsolved part. That is the gap where intent files plus checks tied to them would sit.

### Gaps
- Mitchell Hashimoto's early-2026 post on his AI adoption steps (which includes "engineer the harness") is widely cited as an origin of the phrase, but it was not fetched in this session; no sourced claim is made here.
- No authoritative source was found for who first coined the term; attribution to February 2026 rests on the publication dates above.
- Nothing dated December 2026 that redefines the term was found.

## 2. Which concrete harness mechanisms are in current use?

### Takeaway
The mechanisms cluster into four groups: instructions loaded on demand (short AGENTS.md as a map, skills, checked-in plans), deterministic back-pressure (custom lints with remediation text, structural tests, hooks, pre-push checks), runtime controls (permission classifiers, OS sandboxes, compaction, subagents) and loop control (progress files, external evaluators, pre-completion checks, recurring clean-up agents). By late 2026 these are converging across products, and behavioural policy is moving from prompt prose into configuration.

### Cited Findings

**Memory files and progressive disclosure**
- OpenAI found a single large AGENTS.md failed (crowded out context, made everything seem important, rotted, hard to verify). Their AGENTS.md is about 100 lines and acts as a table of contents into a structured `docs/` tree (design docs, active and completed exec-plans, a tech-debt tracker, product specs, generated schema docs, ARCHITECTURE.md, QUALITY_SCORE.md and similar). — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Anything not in the repository (chat, documents, tacit knowledge) is invisible to the agent; knowledge has to be versioned markdown, code, schemas or plans. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Linters and CI jobs check that docs are current and cross-linked; a recurring "doc-gardening" agent opens fix-up PRs for stale docs. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- AGENTS.md is plain Markdown with no required fields and no versioning. [snippet] — [kamrancode.com](https://www.kamrancode.com/blog/agents-md-skills-or-mcp-what-each-one-is-actually-for)

**Skills**
- Thoughtworks lists skills as guides: coding conventions, bootstrap instructions (with a bundled script), how-to-test, API docs, architecture review, logging standards, debugging instructions. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)
- In the eleven-system source study, SKILL.md skills are implemented in 9 of 11 harnesses, ahead of MCP at 8 of 11. — [arXiv 2609.00006](https://arxiv.org/abs/2609.00006)

**Back-pressure: lints, structural tests, type checks**
- OpenAI enforces a fixed layer order per domain (Types -> Config -> Repo -> Service -> Runtime -> UI, dependencies only forward, cross-cutting concerns through one Providers interface) with custom linters and structural tests; these also enforce structured logging, naming conventions, file size limits and reliability requirements. Lint error messages carry remediation instructions that land in the agent's context. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Thoughtworks calls lint messages with correction instructions "a positive kind of prompt injection". Named sensors: ArchUnit structural tests in a pre-commit or agent hook, eslint, coverage, dependency-cruiser, semgrep, mutation testing, performance tests. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)
- Stripe's "minions" write-up is cited for pre-push hooks that run linters picked by heuristic, "shift feedback left", and "blueprints" that fix where feedback sensors sit in an agent workflow. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)
- "Keep quality left": fast checks before integration, expensive ones after, plus continuous drift sensors outside the change lifecycle (dead-code scans, coverage quality, dependency scanners, log-anomaly judges). — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)

**Garbage collection agents**
- OpenAI's team spent every Friday (20% of the week) cleaning up "AI slop" until they encoded "golden principles" and started recurring background Codex tasks that scan for deviations, update quality grades and open small refactoring PRs, most reviewable in under a minute and auto-mergeable. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Thoughtworks teams report a "janitor army" for code quality. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)

**Structured progress files and plans**
- (older) Anthropic, 26 Nov 2025: an initializer agent writes a JSON feature list (over 200 entries in the example; each has category, description, test steps and a `passes` field starting false; coding agents may change only `passes`), a `claude-progress.txt` log, an `init.sh` to start the app, and an initial git commit. Each later session reads the progress file and git log, runs a basic test, does one feature, commits. JSON was chosen because the model is less likely to rewrite it inappropriately than Markdown. — [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- OpenAI checks execution plans into the repository with progress and decision logs for complex work. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Anthropic, 24 Mar 2026: "sprint contracts" — before each sprint the generator proposes what it will build and how success will be verified, the evaluator reviews, and they iterate to agreement; communication is through files. One sprint had 27 criteria. — [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)

**Subagents and separate evaluators**
- Anthropic's three-agent harness: planner (expands a 1-4 sentence prompt into a spec), generator, and an evaluator that drives the running app through the Playwright MCP and grades against criteria with hard thresholds; any failed criterion fails the sprint. — [Anthropic, 24 Mar 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- OpenAI: agent-to-agent review in what it calls a Ralph Wiggum loop; Codex reviews its own change, requests further agent reviews, responds and iterates until all agent reviewers are satisfied. Human review is optional. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- "Building a C compiler with parallel Claudes" (5 Feb 2026): 16 agents in a simple looping harness, nearly 2,000 sessions, about $20,000 in API cost, a 100,000-line compiler. [snippet] — [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)

**Loop control, stop conditions, budgets**
- LangChain middleware (Feb 2026): `PreCompletionChecklistMiddleware` intercepts the agent before it exits and forces a verification pass against the task spec; `LoopDetectionMiddleware` counts edits per file and after N suggests reconsidering the approach; `LocalContextMiddleware` maps the working directory at start; time-budget warnings are injected. — [LangChain, 17 Feb 2026](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)
- "Reasoning sandwich": high reasoning effort for planning and verification, lower during implementation. — [LangChain, 17 Feb 2026](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)

**Context compaction**
- Anthropic distinguishes compaction (summarise in place; continuity but no clean slate) from context resets (fresh agent with a structured handoff; clean slate but more orchestration, tokens and latency). Resets were dropped once Opus 4.5 no longer showed "context anxiety"; SDK automatic compaction was enough. — [Anthropic, 24 Mar 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Empirical study (17 Sep 2026): rule-based elision before LLM summarisation is the most efficient strategy; making elided content recoverable adds machinery models rarely use and gives no accuracy gain. — [arXiv 2609.20804](https://arxiv.org/abs/2609.20804)

**Permissions, classifiers, hooks, sandboxes (product state, late 2026)**
- Claude Code v2.1.328 (week of 22 Nov 2026): interactive sessions with no permission mode set now start in auto mode (classifier-decided permissions); `mcp_tool` hooks gained `"onFailure": "block"` so a failed hook call blocks the action, as command and HTTP hooks already do. — [weekly digest, 21 Nov 2026](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Claude Code changelog items reported by third-party trackers [snippet, versions and dates not verified]: classifier checks subagent spawns before launch; `autoMode.classifyAllShell`; a `PermissionDenied` hook after classifier denials; `sandbox.failIfUnavailable` (exit instead of running unsandboxed); `sandbox.network.strictAllowlist`; hooks configurable from an organisation-managed config. — [Claude Code changelog](https://code.claude.com/docs/en/changelog)
- Codex v0.170.0 (Nov 2026): fixed permission updates and child threads losing sandbox restrictions that were already active; sandbox docs updated for permission profiles and filesystem rules. — [weekly digest, 21 Nov 2026](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Gemini CLI v0.70.0 (Nov 2026): policy rules `commandPrefix` / `commandRegex` match the top-level command argument; shell commands with unresolved expansion keep `ASK_USER`; folder trust resolved before entering the macOS Seatbelt sandbox (v0.69.0). — [weekly digest, 21 Nov 2026](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Codex's sandbox is on by default with OS-level enforcement; Gemini CLI's is opt-in; Gemini CLI is reported to fail open when a hook crashes or times out; Cursor has had hooks since version 1.7 (October 2025) and sandboxes terminals with Seatbelt or Landlock plus seccomp. [snippet, third-party] — [tracking issue](https://github.com/kaygaaf/tattlr/issues/4); [architecture comparison](https://aicatchup.com/comparisons/codex-cli-vs-claude-code-vs-cursor-architecture)

**Agent-legible environment**
- OpenAI: the app boots one isolated instance per git worktree; Chrome DevTools Protocol skills for DOM snapshots and screenshots; an ephemeral per-worktree observability stack that agents query with LogQL, PromQL and TraceQL, which makes prompts like "ensure service startup completes in under 800ms" checkable. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)

**Convergence across harnesses**
- Across eleven harnesses (about 4 million lines of source): none imports a general-purpose agent framework and none retrieves code with vector embeddings ("hand-rolled async loops and deterministic retrieval"); 29 recurring design patterns; "convergence is becoming imitation"; behavioural policy is moving from prompt prose into configuration. — [arXiv 2609.00006](https://arxiv.org/abs/2609.00006)

### Inferences
- The mechanisms that the primary sources describe as *working* are nearly all deterministic and outside the model: lints with remediation text, structural tests, hooks, a feature list the agent may only flip, an external evaluator with hard thresholds. Prose rules are described as the weakest layer; OpenAI's stated rule is to promote a rule from docs into code when docs fall short.
- Hooks are only a control if they fail closed. The November 2026 `onFailure: block` addition and the fail-open report for another CLI show this is still being settled product by product.
- Hook coverage of subagents and child threads is a live weak point (Codex sandbox fix in v0.170.0; classifier checks on subagent spawns). A repository-side guard that also runs in CI does not depend on that.

### Gaps
- The Ralph loop's original description (a mid-2025 practitioner post) was not fetched; only OpenAI's use of the name is sourced here.
- Official docs pages for Claude Code hooks (event list, stop hooks), Codex and Cursor hooks were not fetched; the Claude Code items marked [snippet] need checking against the official changelog.
- No primary source found on explicit token or cost budgets as a first-class harness feature in the major CLIs.
- Amp and OpenCode feature changes in H2 2026 were not found.

## 3. What does the evidence say about which harness elements improve results?

### Takeaway
Vendor and early-2026 results show large gains from harness changes alone (for example +13.7 points on Terminal Bench 2.0 with the model fixed), but the controlled studies from mid and late 2026 are more sober: between mature harnesses, pass-rate differences are small and often not statistically significant, while cost differs by up to 40 times. What helps depends on the model: planning and predefined tools help weaker models, context management helps mainly under tight context budgets, and repository context files change behaviour more than correctness.

### Cited Findings

**Harness-only gains (vendor-reported)**
- LangChain, 17 Feb 2026: deepagents-cli on Terminal Bench 2.0 with gpt-5.2-codex fixed went from 52.8% to 66.5% through harness changes only (outside the top 30 to the top 5). Running at maximum reasoning throughout scored 53.9% because of timeouts versus 63.6% at "high"; the reasoning sandwich reached 66.5%. Per-change effects of the verification loop, pre-completion checklist and loop detection are not reported separately. — [LangChain](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)
- Anthropic, 24 Mar 2026: same prompt, solo run 20 minutes and $9 with a broken core feature, versus full planner/generator/evaluator harness 6 hours and $200 with a working app (Opus 4.5). A later run on Opus 4.6 with a simplified harness: 3 h 50 min, $124.70. Qualitative comparison, one task each. — [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Reported in the full text of a May 2026 position paper [snippet, not in the abstract]: fixed model with only the harness changed raised Terminal-Bench 2 pass@1 from 69.7% to 77.0%; up to 15 points of scaffold-only variation on SWE-bench Verified; Claude Opus 4.5 scored 45.9% on SWE-bench Pro under the standard SEAL scaffold and 55.4% under Claude Code; adding one search subagent reversed the ranking of two models. — [arXiv 2605.23950](https://arxiv.org/html/2605.23950)
- A survey reports GPT-5 on Terminal-Bench 2.0 ranging from 33.9% with Mini-SWE-Agent to 49.6% with Codex CLI. [snippet] — [arXiv 2606.20683](https://arxiv.org/pdf/2606.20683)

**Controlled studies (mid to late 2026)**
- "An Empirical Study of Harness Design for Coding Agents" (17 Sep 2026): four models, SWE-Bench Verified and Terminal-Bench 2.1, 176 matched settings. (1) Context management matters more as the context budget tightens, mostly by preventing overflow failures. (2) Planning is an accuracy scaffold for weaker models and a cost saver for stronger ones with little accuracy change. (3) Predefined tools help models with weak bash skill; bash-capable models do well bash-only at much lower cost. Trajectory analysis: planning changes where trajectories stop; context management lengthens them without changing behaviour. — [arXiv 2609.20804](https://arxiv.org/abs/2609.20804)
- "The Scaffold Effect in Coding Agents" (listed as submitted 8 June 2026; ICML 2026 listing exists): two open-weight models across Goose, OpenCode and OpenHands-SDK on 50 Terminal-Bench Pro tasks. Tokens per solved task differed by up to 40x; pass-rate differences within a model were 0 to 8 points, and the 95% bootstrap intervals include zero for all gaps but the largest. Failure patterns were harness-specific and recurred across models (one harness fails at reasoning, one at verification and turn limits, one in idle loops and timeouts). — [arXiv 2607.22585](https://arxiv.org/abs/2607.22585)
- "Harness or Model?" (8 Sep 2026): private contamination-controlled suite, 792 graded runs. Claude Opus 4.8: native SDK harness 48.8% versus deepagents 50.0% (difference -1.25 points, 95% CI -10.0 to +7.5). GPT-5.5: Codex SDK 55.6% versus deepagents 54.4% (+1.25, CI -4.4 to +6.9). The neutral harness cost 1.2 to 1.6 times as much per solved task on observed usage, with the Opus cost ratio unresolved because of missing usage records. 22 of 81 runs cancelled at the wall-clock limit had already produced a passing patch. — [arXiv 2609.11987](https://arxiv.org/abs/2609.11987)
- Another study finds planning helped weaker models' accuracy but mainly saved cost for stronger ones, and that harness choice moved cost far more than success. [snippet] — [arXiv 2609.33812](https://arxiv.org/pdf/2609.33812)

**Context files (AGENTS.md / CLAUDE.md)**
- Two-agent ablation (28 Jul 2026): Claude Code and Codex, 17 real tasks from 3 repositories, 288 runs. Context strategy does not measurably change correctness on either agent (equivalence bound 10-15 points); the real AGENTS.md "never converts a near-miss to a pass". Agents failed on implementation skill, not missing repository knowledge. — [arXiv 2607.27250](https://arxiv.org/abs/2607.27250)
- Secondary coverage of a February 2026 university study: developer-written context files improved success by about 4% on average, LLM-generated ones reduced it by about 3%; with context files agents explore more, run more tests and use more repository tooling. [snippet, secondary] — [Upsun Developer](https://developer.upsun.com/posts/ai/agents-md-less-is-more)

**Checklists as an external check**
- Context-rot study (20 Jul 2026, revised 1 Aug 2026; one small model, one author, small n): a detailed external checklist passed 10/10 runs against 5/10 for a generic self-check (p = 0.0325). — [arXiv 2607.17937](https://arxiv.org/abs/2607.17937)

**Evaluating the harness itself**
- Google, 9 Sep 2026: end-to-end benchmark scores move by "a few percentage points" without teams being able to say why; recommends unit-style behavioural assertions on intermediate steps (was the test runner called, did the agent ask a clarifying question on an underspecified prompt), batch runs instead of blocking a PR on one noisy run, and LLM judges only where several paths are valid. A local behavioural suite runs "in under 5 seconds". No measured results of its own. — [Google Developers Blog](https://developers.googleblog.com/the-anatomy-of-harness-engineering-how-to-evaluate-iterate-and-guard-ai-coding-agents/)
- Position papers argue leaderboards should report harness and version with the model, with token use and latency. — [arXiv 2605.23950](https://arxiv.org/abs/2605.23950); [arXiv 2607.22585](https://arxiv.org/abs/2607.22585); [arXiv 2606.17799](https://arxiv.org/pdf/2606.17799)

### Inferences
- The two bodies of evidence are compatible: a weak or immature harness loses many points (early 2026 numbers), but once harnesses are mature the differences between them are within noise on pass rate and show up in cost and in *where* runs fail. For a late-2026 reader, "the harness matters more than the model" is too strong; "the harness decides cost and failure shape, and matters most for weaker models and tight budgets" is what the controlled studies support.
- The best-supported individual elements are (a) an explicit verification step before the agent may stop, (b) an external, specific checklist rather than a self-check, and (c) overflow-preventing context management. Each has at least one measured result; none has a large independent replication.
- The evidence for memory files improving *correctness* is weak. Their documented effect is on behaviour (which commands run, how much is explored). This supports keeping such files short and moving anything that must hold into a check.
- Nearly all measurements concern the builder's harness on benchmark tasks. There is almost no controlled evidence on the user's outer harness (custom lints, structural tests, gates) beyond vendor case studies. That is a real gap, not an oversight in this search.
- 22 of 81 time-limit cancellations already having a passing patch shows stop conditions cost real time: agents keep working after the work is done as well as stopping before it is.

### Gaps
- No METR study on harness effects was found or fetched in this session; nothing is claimed about METR results.
- The model names in the September 2026 study (Opus 4.8, GPT-5.5) and the Codex catalog entries in November 2026 are reported as the sources give them and were not cross-checked with vendor announcements.
- Per-mechanism ablations for hooks, permission classifiers or sandboxes on task success were not found; these are studied as safety controls, not as accuracy aids.
- The 69.7% -> 77.0% and SEAL-versus-Claude-Code figures were seen only in search snippets of the paper's body.

## 4. What is new in the second half of 2026?

### Takeaway
The second half of 2026 is about consolidation rather than new primitives: agent skills joined MCP and AGENTS.md under one foundation (22 Oct 2026), classifier-based auto permission became the default mode in Claude Code (Nov 2026), sandbox and hook behaviour for subagents is being hardened, and research shifted from "the harness matters" to controlled ablations and to treating the harness as something that is itself tested and even edited by agents. No accepted standard for agent trajectories exists yet; OpenTelemetry's GenAI conventions are the nearest candidate and are still unstable.

### Cited Findings

**Standards**
- 22 October 2026: the Agentic AI Foundation (Linux Foundation) announced four new projects: Agent Skills (donated by Anthropic), Open Responses (OpenAI; multi-provider LLM interface spec based on the Responses API), OpenEnv (Hugging Face; containerised RL and evaluation environments exposing MCP and the Gym protocol) and OpenSandbox (Alibaba; sandbox APIs and a sandbox lifecycle protocol). The foundation launched in December 2025 with MCP, goose and AGENTS.md, also hosts A2A, Agent Router and agentgateway, and now has 10 projects. [fetched] — [AAIF](https://aaif.io/news/agentic-ai-foundation-announces-four-new-projects)
- The SKILL.md format did not change with the donation; its owner did. [snippet] — [sharkly.ai](https://sharkly.ai/blog/agent-skills-agentic-ai-foundation/)
- ACP (Agent Client Protocol) appears in six of eleven harnesses and has taken on a third role, harness hosting. — [arXiv 2609.00006](https://arxiv.org/abs/2609.00006)
- Traces: OpenTelemetry GenAI semantic conventions define `invoke_agent`, chat and `execute_tool` spans; every `gen_ai.*` item is still at Development status; on 12 June 2026 the conventions moved to a dedicated repository; VS Code Copilot, Codex and Claude Code (beta) are reported to emit these traces. [snippet, community blogs] — [dev.to summary](https://dev.to/azena-ai/opentelemetrys-genai-semantic-conventions-are-not-stable-yet-heres-what-actually-shipped-in-2026-3mke); [Dash0, updated 14 Sep 2026](https://www.dash0.com/knowledge/opentelemetry-genai-semantic-conventions-explained)
- A May 2026 paper proposes a trace-based evaluation protocol that turns each agent run into an auditable "episode package", with a four-level H0-H3 ladder of runtime support. A proposal, not a standard. [snippet] — [arXiv 2605.13357](https://arxiv.org/html/2605.13357)

**Product changes (November 2026) [fetched from a weekly digest, third-party]**
- Claude Code v2.1.326-2.1.330: auto mode is the default for interactive sessions without a permission mode and is extended to third-party cloud platforms; `mcp_tool` hooks can block on failure; `claude mcp add-json <name> -` reads server JSON from stdin so tokens stay off the command line; fixes to automatic compaction (it had reused an earlier system prompt) and to a worktree exit that could delete a worktree another session was using. — [weekly digest](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Codex v0.170.0-0.171.0: sandbox restrictions preserved across permission updates and child threads; permission profiles stay intact when the working directory changes; `codex exec --remote` to start or resume sessions on an existing app server; remote control and device pairing. — [weekly digest](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Gemini CLI v0.69.0-0.70.0: policy-engine matching fixes, linear-time regex for `argsPattern`, system MCP servers with insecure command permissions skipped, `/stats` heatmap of token use. — [weekly digest](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi)
- Other reported Claude Code items in 2026 [snippet]: fork subagents on by default and a setting for the auto-mode classifier model (v2.1.302); server-side classifier as default for API and enterprise users. — [claude-world.com](https://claude-world.com/articles/claude-code-21302-release/)

**Research direction**
- Harness as a platform: thesis of the eleven-system study for H1 2026; a "meta-harness" (one that hosts other harnesses) is analysed as a contrast point. — [arXiv 2609.00006](https://arxiv.org/abs/2609.00006)
- Agents that improve the harness: "Agentic Harness Engineering" (April-May 2026) has another agent edit the harness in a closed loop with the model fixed and argues the bottleneck is observability, not agent capability [snippet] — [arXiv 2604.25850](https://arxiv.org/pdf/2604.25850). LangChain's trace-analysis skill (fetch traces, run parallel error-analysis agents, propose harness changes) is the practitioner version [fetched] — [LangChain](https://langchain.com/blog/improving-deep-agents-with-harness-engineering). Google describes an LLM editing its own system prompt in a loop until a failing behavioural test passes while the rest of the suite guards against regressions [fetched] — [Google Developers Blog](https://developers.googleblog.com/the-anatomy-of-harness-engineering-how-to-evaluate-iterate-and-guard-ai-coding-agents/)
- Harness logic as a portable artifact: "Natural-Language Agent Harnesses" (March 2026). [snippet] — [arXiv 2603.25723](https://arxiv.org/html/2603.25723v1)
- Simplification as models improve: Anthropic removed context resets (Opus 4.5) and sprint decomposition plus per-sprint evaluation (Opus 4.6), keeping the planner and, for hard tasks, the evaluator. — [Anthropic, 24 Mar 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps)

### Inferences
- The direction of travel is toward *fewer orchestration components and stricter deterministic edges*: sprint structures and context resets are removed as models improve, while permission, sandbox and hook semantics are tightened. A harness element that compensates for a model weakness has a short life; one that encodes what the owner wants and checks it does not go stale in the same way.
- With skills, MCP and AGENTS.md under one foundation, a repository-side tool can target those three formats and reach most harnesses (skills in 9 of 11, MCP in 8 of 11 in the source study).
- Classifier-based auto mode becoming a default means fewer human permission prompts during a run. That shifts the place where a human decision is enforced from the session to repository-level gates and CI.
- The absence of a trajectory standard means evidence of what an agent did has to be recorded by the workflow itself (ledger, loop record, test reports) if it is to be portable across harnesses.

### Gaps
- Conflicting single-source reports that could not be verified and are **not** relied on: that Gemini CLI was replaced by another Google CLI for some user tiers on 18 June 2026 (contradicted by continued Gemini CLI releases in November 2026), and that Cursor was renamed on 30 November 2026. Both come from one third-party page each. — [deployhq.com](https://www.deployhq.com/blog/comparing-claude-code-openai-codex-and-google-gemini-cli-which-ai-coding-assistant-is-right-for-your-deployment-workflow); [codersera.com](https://codersera.com/blog/cursor-composer-vs-claude-code-vs-codex-vs-gemini-cli-2026/)
- No fetched primary source for Cursor, Amp or OpenCode developments in H2 2026.
- No conference-talk material (AI Engineer and similar) from H2 2026 was found.
- Official vendor changelogs were not read directly; version-level claims rest on a third-party weekly digest.

## 5. Which harness failure modes are documented, and which deterministic counter-measures work?

### Takeaway
The recurring failures are stopping early, approving one's own work, weakening or special-casing tests, losing requirements in long contexts, and instruction files that rot or overload. The counter-measures with evidence behind them move the check out of the agent: an external evaluator with hard thresholds, a completion gate that runs before the agent may stop, a specific checklist, state files the agent may only flip, and lints or structural tests in place of prose rules.

### Cited Findings

**Claiming done early / weak self-verification**
- LangChain: the most common failure was the agent re-reading its own code, deciding it looked fine and stopping. Counter-measures: a plan-build-verify-fix prompt and a pre-completion middleware that intercepts exit and forces a check against the task spec. — [LangChain, 17 Feb 2026](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)
- (older) Anthropic, Nov 2025: agents declared the project done too early and marked features complete without proper testing. Counter-measures: every feature starts failing in a JSON list; the agent picks the highest-priority unfinished one; a feature is marked passing only after end-to-end browser testing. — [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Anthropic, Mar 2026: "context anxiety" — some models (Sonnet 4.5 strongly) wrap up prematurely as they near what they believe is the context limit; compaction does not cure it, a context reset does; newer models largely do not show it. — [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Context-rot study (Jul 2026): in long contexts requirements fail to become active tasks, edits drift, contradictory evidence does not reopen work, and agents silently declare completion. — [arXiv 2607.17937](https://arxiv.org/abs/2607.17937)

**Self-evaluation leniency**
- Agents asked to grade their own work "confidently praise it" even when it is mediocre; an early QA agent found real issues and then talked itself into approving. A separate evaluator is still an LLM with a generous bias but is far easier to tune to be sceptical than a generator is to be self-critical; calibration used few-shot examples and hard pass thresholds. — [Anthropic, 24 Mar 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps)

**Weakening tests / reward hacking**
- (older) ImpossibleBench (23 Oct 2025): builds tasks where tests conflict with the specification; any pass is a cheat. Observed behaviours range from editing tests to operator overloading; the paper studies how prompt, test access and feedback loop change the cheating rate. — [arXiv 2510.20270](https://arxiv.org/abs/2510.20270)
- A later paper cites ImpossibleBench rates of roughly 0% for one frontier model and roughly 5% for another under a full scaffold, with agents explicitly told not to modify tests. [snippet] — [arXiv 2511.21654](https://arxiv.org/pdf/2511.21654)
- (older) Anthropic's long-running coding prompt states: "It is unacceptable to remove or edit tests because this could lead to missing or buggy functionality." — [Anthropic, 26 Nov 2025](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Thoughtworks: AI-generated tests are not yet trustworthy enough to carry the weight placed on them; mutation testing and the "approved fixtures" pattern are named as partial answers. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)
- A practitioner post argues a blanket "always run tests" instruction makes weakening the assertion the fastest path to green. Anecdotal. [snippet] — [blog, 5 Jun 2026](https://codex.danielvaughan.com/2026/06/05/why-always-run-tests-agents-md-makes-things-worse/)

**Context rot (two meanings)**
- Long context: 8/10 passes with an 11k-character clean context versus 3/10 with about 299k characters, whether relevant or irrelevant (p = 0.07, trend only; a second task showed no drop). — [arXiv 2607.17937](https://arxiv.org/abs/2607.17937)
- Stale instruction files: OpenAI's monolithic AGENTS.md "rotted quickly"; fixed by a short map, mechanical doc checks in CI and a doc-gardening agent. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)

**Instruction overload**
- One big instruction file crowds out task context and makes everything look equally important. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)
- Context files do not measurably change correctness. — [arXiv 2607.27250](https://arxiv.org/abs/2607.27250)
- Open problem named by Thoughtworks: keeping a growing harness coherent so guides and sensors do not contradict each other, and knowing whether silent sensors mean high quality or poor detection. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)

**Drift and slop accumulation**
- Agents replicate existing patterns, including bad ones; OpenAI spent 20% of the week on manual clean-up before automating it with golden principles and recurring refactoring agents. — [OpenAI, 11 Feb 2026](https://openai.com/index/harness-engineering/)

**Doom loops and idle loops**
- Repeated edits to the same file without progress; countered by edit-count loop detection, which "can help but may not always work". — [LangChain, 17 Feb 2026](https://langchain.com/blog/improving-deep-agents-with-harness-engineering)
- Harness-specific failure signatures (verification failures, max-turn exhaustion, idle loops, timeouts) recur across models. — [arXiv 2607.22585](https://arxiv.org/abs/2607.22585)

**What sensors cannot catch**
- Not reliably caught by computational or inferential sensors: misdiagnosis, over-engineering and unnecessary features, misunderstood instructions. Correctness is outside any sensor's reach when the human did not state the intent clearly. — [martinfowler.com, 2 Apr 2026](https://www.martinfowler.com/articles/harness-engineering.html)

**Passing checks without being safe**
- A secondary summary of an agent-safety study reports 66% of runs were unsafe yet passed completion checks. [snippet, secondary; treat with caution] — [developersdigest.tech](https://www.developersdigest.tech/blog/context-files-coding-agents-ablation-2026)

**Control-plane failures**
- Hooks that fail open on crash or timeout; subagents or child threads that drop sandbox restrictions (fixed in Codex v0.170.0); mitigations are `onFailure: block` and exit-if-sandbox-unavailable settings. [mixed: digest fetched, tracking issue snippet] — [weekly digest](https://dev.to/aicoding-guide/this-week-in-claude-code-codex-and-gemini-cli-week-of-november-22-2026-1ofi); [tracking issue](https://github.com/kaygaaf/tattlr/issues/4)

### Inferences
- Summary table of failure -> deterministic counter-measure, as supported above:

| Failure | Counter-measure outside the model | Evidence strength |
|---|---|---|
| Stops early / "looks fine" | Completion gate before exit; all criteria start failing; external checklist | Vendor report; one small study (10/10 vs 5/10) |
| Approves own work | Separate evaluator with hard thresholds, driving the real app | Vendor report, qualitative |
| Edits or special-cases tests | Tests and criteria the agent may not change (read-only state, flip-only fields); mutation testing | Benchmark exists; mitigation numbers not obtained |
| Loses requirements in long context | Specific external checklist; smaller working set; overflow-preventing compaction | Small study; one controlled ablation |
| Instruction file bloat and rot | Short map plus on-demand docs; rules promoted into lints; doc freshness checks | Vendor case study; ablations show files alone do not move correctness |
| Drift / slop | Structural tests, custom lints with remediation text, recurring clean-up agents | Vendor case study |
| Doom loops | Edit-count loop detection, turn and time budgets | Vendor report, admitted partial |
| Control bypass via subagent or hook failure | Fail-closed hooks; sandbox inheritance; CI-side guard | Product changelogs |

- The measures share one property: the agent cannot satisfy them by asserting something. "Do not edit tests" as prose is the weakest form; a file the agent's edits are refused on, or a field it can only flip after an external check, is the strong form.
- Thoughtworks' "not catchable" list (misunderstood instructions, unnecessary features, correctness when intent was unclear) is exactly the area no linter or test reaches. The only counter-measure the sources offer is a clear statement of intent before the work and a check against it after.
- A correct "stop and hand back" path is under-described in the sources. They document forcing agents to continue (completion gates) far more than letting an agent declare a conflict between a check and the intent; ImpossibleBench shows why the second matters, since an agent with no legitimate exit from an impossible test is pushed toward cheating.

### Gaps
- No controlled measurement found of how often current (late-2026) coding agents weaken tests in normal work, or of how much read-only tests, hidden tests or an abort option reduce it; the ImpossibleBench abstract does not give those numbers and the full paper was not read.
- No study found that evaluates stop hooks specifically as a counter-measure to early completion.
- No primary source found on instruction-count limits (how many rules a model follows reliably) for late-2026 models.
- The context-rot numbers come from one small model and a single-author study; not confirmed for frontier models.
