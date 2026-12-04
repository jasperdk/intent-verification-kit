# Slide text: "Goodbye Slop; Welcome Determinism" (David Khourshid, React Day Berlin 2026)

Source: https://slides.com/davidkpiano/react-day-berlin-determinism (read 2026-12-04 from the page's DOM; published the same day). Text is condensed per slide; image alt texts in brackets. Slides 1, 3, 13 (partly) and 18 hold no text.

0. Title. David Khourshid, @davidkpiano, stately.ai.
2. `transition(state, event) => (state, effects)`; `(same input) => same output`.
4. Definitions of "slop": Simon Willison 2024; Andrej Karpathy 2025; "No AI Slop Manifesto (Dex Horthy et al.), 2026"; Vaibhav Gupta 2026 ("Slop is code you dont read. And better models means more slop.").
5. "Slop is software whose behavior nobody can predict." (Khourshid)
6. "We went from writing code to understanding it": Faros AI 2026 report, 22,000 developers: tasks per developer +34%, median time in PR review +441%, PRs merged with no review +31%.
7. 4 booleans = 16 states, most of them impossible (isIdle, isLoading, isSuccess, isError).
8. Agent pull requests each adding a feature flag: 4 features 16 states, 10 features 1,024, 20 features 1,048,576.
9. "It works, who cares?" ladder: works on my machine; on the happy path; for the cases I tested; for every case; optimally for all use cases.
10. "Put agents in a workflow": state machines, Mastra, guardrails, LangGraph. "+28% success at 1/3 the cost" [StateFlow paper, arXiv 2403.11322].
11. Sutton, The Bitter Lesson (2019).
12. "Let them cook": "87.5 -> 58.9: an agent given an expert-drawn graph got worse" [Procedural Graphs, Google, arXiv 2609.09153]; "11 / 11: beat Codex, Claude Code, and Gemini CLI at half the cost" [Freehand, arXiv 2612.02442].
13. [Left: fixed workflow graph, predictable but frozen. Right: just prompt it, high ceiling, shaky floor.]
14. "Let the agent rewrite its own workflow": Procedural Graphs 58.9 -> 92.9, same agent, same graph, rewritten from what it saw; beats no graph (87.5). @statelyai/agent: "Rules: fixed in code, proven. Workflow: a statechart it rewrites. Each rewrite: checked first. Ships if: better on unseen cases. Experimental!!"
15. "The Bitter Lesson eats the procedure. It doesn't eat the model."
16. Compilers: source code -> IR -> machine code. Agents: prompt -> code is fragile; prompt -> IR -> code.
17. The IR is "readable by you, readable by the agent, checkable by a machine, diffable". Behavior: statechart. Data: schema, types. API: contract (OpenAPI, GraphQL). UI: design system, tokens.
19. "Put a model in the middle: prompt -> structure -> output beats prompt -> output." 40.7 -> 21.0% test error with a typed skeleton (Skeleton Coding, 2026); +28% state machine vs ReAct at 1/3 the cost (StateFlow, 2024); 15 -> 90% formal model + planner on Blocksworld (LLM+P, 2023); 56 -> 77% search over plans, not code (PlanSearch, ICLR 2025); 2x fewer compile errors with type rules at decode time (PLDI 2025); 27 -> 66% verified programs with verifier in the loop (AlphaVerus, ICML 2025).
20. Every agent task is the same problem: fix a bug, add a feature, build an app, clone an app.
21. Cloning an app: one-shot blew past the context window; loose prompt looked perfect with every write stubbed; "Strict spec -> most runs died at the gates".
22. "The spec is not the source of truth. But it is still really really useful."
23. "Find the implicit machines. Then model and verify them." [Steve Ruiz tweet, Oct 31 2026: "good prompt, find all of the implicit state machines in my app"; poteto (Lauren Tan) reply: try /create-formal-verification-skill to model these state machines].
24. "Formal verification: a program checks a rule against every reachable state." Lean, TLA+, Rocq, Z3, Dafny, Alloy. "the specs come from what people want, not math" (Lauren Tan).
25. "Static diagram: an approximation of reality" [Mermaid diagram vs the same flow simulated in Stately].
26. "A test checks the cases you thought of" (struck through: "you" -> "your agent") [one path highlighted: a test; every path highlighted: a proof].
27. "Formal verification proves the model is right. Model-based testing proves the app follows the model." [statechart checked against "never charge twice"; paths through the model become real tests].
28. "AI-written tests turn today's bug into tomorrow's expectation. Test the code you got against the model of what you meant." Example: an agent commit "fix: update test to match current behavior" that replaces an assertion that changing dates clears the old quote with one that expects the quote shown.
29. "Stop writing determinism in prose." AGENTS.md says "NEVER use `any` type" while oxlint config has 'no-explicit-any': 'off'. "32 of 35 popular repos' agent files say must, always, or never. 2 of 3 popular agent skills ship no code at all." (n8n example; survey of 621 public SKILL.md files and 43 repos, Dec 2026).
30. [Lauren Tan tweet: most unstructured text in a codebase is a liability; run evals, it can hurt model performance; better to make it obvious in code.]
31. "Don't hand everything to the agent." Quote: "If you keep adding emphasis to a CLAUDE.md line and Claude still misses it, that's a sign the line belongs in a hook." Word cloud: lint rule, type, pre-commit hook, schema, CI check, state machine, test, formatter, codemod, Zod, hook, contract, assertion, model checker, guard, script, invariant, compiler, property test, CODEOWNERS, discriminated union, branch protection, Makefile.
32. Stately Skills: /stately: find implicit state machines, model flows as statecharts, check invariants, edit visually, apply to code. stately.ai/skills.
33. Stately /model-based-testing skill.
34. "Pick tech where slop doesn't compile": state machines (impossible states); discriminated unions; schemas at the boundary (Zod); Effect (swallowed errors); actor model (races); durable execution (half-finished work after a crash); React Compiler; formal methods (design bugs in interleavings nobody tested).
35. "Can you explain it? Can you prove it? Does it help anyone?"
37. Summary: "Let the agent own the procedure. You own the model. Make it verifiable (types, schemas, tests from a model, proofs). Put a model in the middle (statecharts, schemas, contracts, a 'map'). Keep deterministic things deterministic (code, hooks, lint rules)."
38. Thanks; stately.ai, state.new.

Related deck by the same author on slides.com: "Graph Engineering: Making State-Machine Powered Agents".
