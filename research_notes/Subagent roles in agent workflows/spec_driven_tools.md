# Role agents and subagents in spec-driven / intent-driven development tools (state: December 2026)

Research date: 2026-12-07. Sources are primary where possible (repos, release notes, official docs). Where a page was read through a summarising fetch, quotes are short and were returned as verbatim; items I could not confirm on a primary page are listed under Gaps, not as findings.

Summary table (details and sources in the sections below):

| Tool | Ships named roles? | True subagent (own context) or persona? | Defined as | Trend |
|---|---|---|---|---|
| GitHub Spec Kit (1.0) | No | n/a; one agent runs fixed phases | Slash commands/skills + templates, 41 agent integrations | Stayed role-free; added `converge`, extensions, presets |
| OpenSpec (Fission-AI) | No | n/a | Skills/commands per tool (30+ tools) + `openspec/` folder | Stayed role-free; verify is an optional skill |
| AWS Kiro | Built-in agents (Default, Spec, Quick Spec, Bug Fix, Plan) plus internal sub-agents (Context gathering, General purpose, Validation, Introspect); custom agents | Sub-agents are true isolated contexts; Spec/Plan are modes of the main agent | Product built-ins; custom agents in `.kiro/agents/` | Adding subagents (custom subagents, validation sub-agent in 2026) |
| BMAD-METHOD (v7.2.1) | Yes: Mary/Analyst, John/PM, Sofia/PO, Sally/UX, Winston/Architect, Amelia/Dev (+ BMad router, optional module agents) | Personas loaded by a skill in the conversation; subagents only in party mode and parallel code review | Agent Skills | v7 retired SM, QA, quick-flow solo dev, tech writer agents |
| Agent OS (v3.0) | No (v2 did) | v2: Claude Code subagents; v3: none | v3: commands for standards + product planning | Removed subagents and orchestration in v3 |
| Tessl | No role agents found | n/a | Skills/"tiles" from a registry, plugs into existing agents | Moved from SDD framework to skills registry/"agent enablement" |
| cc-sdd (v3) | Function roles inside `/kiro-impl`: implementer, independent reviewer, auto-debug | True subagents where the platform has them; inline otherwise | 17 Agent Skills; legacy `--claude-agent` target deprecated | Moved from a fixed subagent set to skills that dispatch native subagents |
| GSD (get-shit-done / gsd-core) | Yes, about 36 `gsd-*` agents | True subagents, fresh context each | `agents/*.md` installed per runtime | Role count grew |
| Conductor (Google) | No roles found | n/a | Commands (setup, newTrack, implement, review ...) + Markdown tracks | Added automated review as a command; became a plugin for several harnesses |
| spec-workflow MCP | No roles upstream | n/a (a fork adds fresh-context adversarial reviewers) | MCP server + dashboard approvals | — |

## Which tools ship role agents, and which stay role-free and harness-neutral? Exact roles per tool

### Takeaway
The field splits three ways: role-free command/file kits (Spec Kit, OpenSpec, Conductor, Agent OS v3, Tessl, spec-workflow MCP), persona kits (BMAD), and orchestrator-plus-subagent kits (GSD, cc-sdd's implement step, Kiro's sub-agents). The tools with the widest harness support (Spec Kit 41 integrations, OpenSpec 30+) are the role-free ones.

### Cited Findings

GitHub Spec Kit
- The README lists commands, not roles: `/speckit-constitution`, `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-converge` ("Repeat implement and converge until it reports `Converged`"), plus bundled extensions for bug fixing (`/speckit-bug-assess`, `-fix`, `-test`) and idea assessment (`/speckit-assess-intake`, `-research`, `-define`, `-shape`, `-decide`). No agent roles, personas or subagents are mentioned. — [github/spec-kit README](https://github.com/github/spec-kit)
- The docs site states "43 integration options — 41 coding-agent integrations", "Use any coding agent", and offers a `none` integration described as "agent-neutral scaffolding"; last updated November 4, 2026. A docs link is described as "package a role-based setup" (roles are something a user can package through presets/extensions, not something shipped). — [Spec Kit docs](https://github.github.com/spec-kit/)
- Extension = "Add a command, quality gate, or complete process"; preset = "Adapt templates, commands, terminology, or methodology". Community catalog entries "are not audits or endorsements". — [github/spec-kit README](https://github.com/github/spec-kit)
- An independent benchmark characterises the design as "Spec Kit runs one agent through fixed phases". — [Uvik benchmark](https://uvik.net/blog/spec-driven-development-benchmark/)

OpenSpec (Fission-AI)
- Default profile: `/openspec-explore`, `/openspec-propose <change-name>`, plus `/openspec-apply-change`, `/openspec-archive-change`. Expanded profile (via `openspec config profile`): `openspec-new-change`, `openspec-continue-change`, `openspec-ff-change`, `openspec-verify-change`, `openspec-bulk-archive-change`, `openspec-onboard`. Version 1.x used `/opsx:*` names. No roles, personas or subagents are defined; explore is described as "a no-stakes thinking partner". Works with "30+" AI assistants. — [Fission-AI/OpenSpec README](https://github.com/Fission-AI/OpenSpec)

AWS Kiro
- Built-in agents: Default (general-purpose), Spec (requirements, design, tasks "with approval gates between phases"), Quick Spec (all three phases, no gates), Bug Fix (root cause analysis, fix design, implementation tasks), Plan (read-only; hands off to the default agent after approval), and CLI-only Guide/Help. Page updated November 13, 2026. — [Kiro built-in agents](https://kiro.dev/docs/custom-agents/built-in/)
- Internal sub-agents the main agent uses automatically: Context gathering, General purpose, Validation (rolling out gradually), Introspect (CLI V3 only). Any custom agent can be invoked as a sub-agent, chosen by its `description` field or by name. Page updated November 30, 2026. — [Kiro sub-agents](https://kiro.dev/docs/custom-agents/subagents/)
- Custom agents are Markdown files in `~/.kiro/agents` (global) or `<workspace>/.kiro/agents`; custom subagents arrived with IDE 0.9 together with Agent Skills and new hook triggers. — [Kiro changelog IDE 0.9](https://kiro.dev/changelog/ide/0-9/)
- Kiro ships no analyst/architect/tester persona set; its "roles" are workflow agents (Spec, Bug Fix, Plan) and utility sub-agents. — [Kiro built-in agents](https://kiro.dev/docs/custom-agents/built-in/)

BMAD-METHOD
- Current agents (v7): BMad (`bmad`, router/adviser, all installs); Mary, Business Analyst (`bmad-agent-analyst`); John, Product Manager (`bmad-agent-pm`); Sofia, Product Owner (`bmad-agent-po`); Sally, UX Designer (`bmad-agent-ux-designer`); Winston, System Architect (`bmad-agent-architect`); Amelia, Developer (`bmad-agent-dev`, "Builds changes, reviews code, walks through diffs, adds end-to-end tests ... and wraps up epics"). Optional modules: Nadia, Founder Advisor; Clio, Creative Director; Smithy, Toolsmith. — [BMAD skills and agents reference](https://docs.bmad-method.org/reference/skills-and-agents/)
- Historical (v4, 2025): teams bundled analyst, pm, architect, ux-expert, po, sm (Scrum Master), dev and qa agents plus an orchestrator, shipped as bundled text files for web UIs and IDE agent files. — [bmad-method 4.35.0 team bundle](https://app.unpkg.com/bmad-method@4.35.0/files/dist/teams/team-no-ui.txt)
- Historical (v6): the lineup included Quinn as QA Engineer with a `qa.agent.yaml`; the deeper Test Architect lived in a separate TEA module. — [Mintlify mirror of BMAD agent overview](https://www.mintlify.com/bmad-code-org/BMAD-METHOD/reference/agents/overview)

Agent OS (Builder Methods)
- v3.0.0 (January 20, 2026, latest release): "While Agent OS no longer installs subagents, you can create your own." What remains: standards, product planning, profiles, and `/inject-standards`. — [Agent OS v3 announcement, discussion #310](https://github.com/buildermethods/agent-os/discussions/310)
- Historical v2.0–2.1 (October 2025 by release order; the page shows day and month only): named subagents included spec-verifier, spec-shaper (renamed from spec-researcher), backend-verifier and frontend-verifier, plus a "roles" system listing implementers and verifiers. — [Agent OS releases](https://github.com/buildermethods/agent-os/releases)

Tessl
- Tessl launched a Spec Registry (open beta) and the Tessl Framework (closed beta); it plugs into existing coding agents. — [Tessl launch post](https://tessl.io/blog/tessl-launches-spec-driven-framework-and-registry/)
- Skills are installed as tiles, e.g. `tessl install tessl-labs/spec-driven-development`; Tessl's own spec-kit tile is archived with the note "Superseded by tessl-labs/intent-integrity-kit". — [Tessl registry, tessl-labs/spec-kit 0.6.4](https://tessl.io/registry/tessl-labs/spec-kit/0.6.4)
- A June 2026 third-party analysis describes Tessl as plugging into Claude Code, Cursor, Copilot and Gemini, with a public registry of 3,000+ skills. — [rywalker.com research note on Tessl](https://rywalker.com/research/tessl)

cc-sdd (gotalab)
- v3 ships 17 Agent Skills per install (`kiro-discovery`, `kiro-spec-init`, `kiro-spec-requirements`, `kiro-spec-design`, `kiro-spec-tasks`, `kiro-impl`, `kiro-spec-batch`, `kiro-steering`, `kiro-validate-gap`, ...). Roles appear only inside `/kiro-impl`: "each task gets a fresh implementer running TDD (RED → GREEN) behind a feature flag", an "independent reviewer", and an "auto-debug pass" "when blocked or after repeated review rejection". Stable on Claude Code and Codex; beta on Cursor, Copilot, Devin, OpenCode, Gemini CLI, Antigravity. — [cc-sdd README](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md)
- Historical: a `--claude-agent` install target ("Claude Code subagents (use --claude-skills)") with a spec-quick subagent flow is now deprecated. — [cc-sdd README](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md)

GSD (get-shit-done / gsd-core)
- The `agents/` directory of open-gsd/gsd-core (branch `next`) holds 65 files for about 36 agents: gsd-advisor-researcher, ai-researcher, assumptions-analyzer, behavior-verifier, code-fixer, code-reviewer, codebase-mapper, debug-session-manager, debugger, doc-classifier, doc-synthesizer, doc-verifier, doc-writer, dom-verifier, domain-researcher, eval-auditor, eval-planner, executor, framework-selector, integration-checker, intel-updater, mempalace-curator, nyquist-auditor, pattern-mapper, phase-researcher, plan-checker, planner, project-researcher, research-synthesizer, roadmapper, security-auditor, ui-auditor, ui-checker, ui-researcher, user-profiler, verifier. 29 of them also have a `.compact.md` variant. — [open-gsd/gsd-core agents directory](https://github.com/open-gsd/gsd-core/tree/next/agents)
- Supported runtimes: Claude Code, OpenCode, Antigravity CLI, Kimi CLI, Kilo, Codex, Copilot, Cursor, Windsurf "and more"; agents must be installed with the installer ("do not copy files from `agents/` or `commands/` directly"). — [gsd-core README](https://raw.githubusercontent.com/open-gsd/gsd-core/next/README.md)

Conductor (Google)
- Launched December 2025 as a Gemini CLI extension for "context-driven development": context, specs and plans live as Markdown in the repo; work is organised in tracks with commands such as setup, newTrack and implement. — [Google Developers Blog, Conductor launch](https://developers.googleblog.com/conductor-introducing-context-driven-development-for-gemini-cli/)
- Automated reviews were added later as a Conductor feature. — [Google Developers Blog, Conductor automated reviews](https://developers.googleblog.com/en/conductor-update-introducing-automated-reviews/)
- In 2026 Conductor became a plugin that also runs in Antigravity and Claude Code. — [Google Developers Blog, Conductor supports Antigravity](https://developers.googleblog.com/en/evolving-spec-driven-development-conductor-now-supports-antigravity/)

spec-workflow MCP (Pimzino)
- An MCP server "for structured spec-driven development with real-time dashboard and VSCode extension"; approvals are requested by the agent and given by a person in the dashboard. No roles upstream. — [spec-workflow-mcp README](https://cdn.jsdelivr.net/gh/pimzino/spec-workflow-mcp@main/README.md)
- The madmatt112 fork adds fresh-context CLI subagents that generate adversarial prompts against spec content, and states that chat approval does not count; status must be read from the dashboard. — [madmatt112 fork user guide](https://raw.githubusercontent.com/madmatt112/spec-workflow-mcp/HEAD/docs/USER-GUIDE.md)

### Inferences
- Harness breadth and role-freedom go together: a kit that must run on 30–40 agents cannot assume a subagent primitive, so it ships commands and files. Tools that ship true subagents either own the harness (Kiro) or degrade gracefully (cc-sdd: "implementation and review run inline" without native subagents; Agent OS v2.1 generated prompt files outside Claude Code).
- Where roles exist in late 2026 they are mostly functional (implementer, reviewer, verifier, researcher), not job titles. BMAD is the one large tool still using job-title personas, and it cut four of them in v7.
- No tool surveyed ships a role literally named "scout"; the equivalents are Kiro's "Context gathering" sub-agent and GSD's codebase-mapper, pattern-mapper and researchers.

### Gaps
- Task Master (claude-task-master): my search returned nothing usable on its current design, so I record no claims about it.
- Tessl: I could not reach docs.tessl.io pages that describe agent roles; the absence of role agents is based on launch material, the registry and a third-party note, not on a maintainer statement.
- Spec Kit: the README I read did not list `/speckit-clarify`, `/speckit-analyze` or `/speckit-checklist` as commands (it mentions clarification, checklists and consistency analysis only as walkthrough topics). They were core commands in 2025 releases; whether they still exist under those names in 1.0 is unconfirmed.
- GSD: sources use both gsd-build/get-shit-done and open-gsd/gsd-core; the relation between the two repositories was not confirmed (the old Mintlify docs for gsd-build returned HTTP 410).

## Is the role a separate context window (true subagent) or a persona prompt in the same conversation?

### Takeaway
BMAD roles are personas a skill loads into the conversation; GSD, cc-sdd's implementer/reviewer, Agent OS v2 and Kiro's sub-agents are true isolated contexts. Hand-off is by files on disk in every tool; only the subagent tools add a returned summary on top.

### Cited Findings
- BMAD: a skill "loads an agent persona", and a loaded agent "stays in character and guides the matching document or workflow"; "Load an agent when you want role-specific coaching or want to move across related tasks in one persona", "Use a direct skill when you already know which workflow you want." Subagents show up only as party-mode execution modes (`session`, `subagent`, `agent-team`) and as "independent parallel reviewers" in code review. — [BMAD skills and agents reference](https://docs.bmad-method.org/reference/skills-and-agents/)
- BMAD v7.0.0 changed party mode to "data-weighted panels and session mode by default" (session, not subagent, is the default). — [BMAD-METHOD releases](https://github.com/bmad-code-org/BMAD-METHOD/releases)
- Kiro: sub-agents "share the workspace environment but run with isolated conversation context"; they share steering files, MCP servers, file access and permissions, and keep their own conversation history, context window, spec state and hook triggers. Results return to the main agent, which aggregates them; sub-agents run in parallel and can form dependency graphs; task graphs are planned up front; review loops are capped at 1–10 iterations. — [Kiro sub-agents](https://kiro.dev/docs/custom-agents/subagents/)
- Kiro's Validation sub-agent "runs in its own context, separate from the default agent's conversation", runs automatically only for substantial unverified changes (e.g. three or more files), reports pass or fail with a reason per unmet requirement, and on a fail the default agent makes one correction pass without a re-check. The Plan, Spec, Quick Spec and Bug Fix agents do not use it. — [Kiro built-in agents](https://kiro.dev/docs/custom-agents/built-in/)
- GSD: "running all heavy research, planning, and execution work in fresh-context subagents"; "each executor starts with a clean 200k-token context"; `STATE.md` and `CONTEXT.md` are artifacts that "survive session boundaries". — [gsd-core README](https://raw.githubusercontent.com/open-gsd/gsd-core/next/README.md)
- cc-sdd: hand-off is `brief.md`/`roadmap.md` from discovery, then `requirements.md`, `design.md` (with a File Structure Plan) and `tasks.md`; tasks carry `_Boundary:_` and `_Depends:_` annotations; learnings pass forward through `## Implementation Notes` in `tasks.md`. — [cc-sdd README](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md)
- Agent OS v2.1 (historical): multi-agent orchestration (`orchestrate-tasks`) delegated to Claude Code subagents or, outside Claude Code, generated prompt files; single-agent use mapped to `implement-tasks`. — [Agent OS releases](https://github.com/buildermethods/agent-os/releases)
- OpenSpec: hand-off between steps is the change folder `openspec/changes/<change-name>/` with `proposal.md`, `specs/`, `design.md`, `tasks.md`; archive moves it to `openspec/changes/archive/<date>-<change-name>/` and updates the specs. — [Fission-AI/OpenSpec README](https://github.com/Fission-AI/OpenSpec)

### Inferences
- "Role" covers two different mechanisms. A persona changes tone and focus but shares the context, so it gives no independence for review. A subagent gives context isolation and an unanchored second read, at a token cost.
- Every tool, role-free or not, uses the same hand-off medium: Markdown files in the repository. Roles are layered on top of the file contract, never a replacement for it. A harness-neutral tool that defines the files well leaves the choice of subagents to the harness.

### Gaps
- BMAD docs do not state outright whether a loaded agent persona shares the main context; "same conversation" is the reading of the quoted text.
- Kiro's docs pages read here do not say whether spec tasks are executed in sub-agents.

## How do role-free tools get the equivalent of analysis, testing and review?

### Takeaway
They use named steps the same agent runs: a verify/converge command, validation commands, checklists and quality gates, plus human approval between phases. The step is a command and an artifact, not an actor.

### Cited Findings
- Spec Kit 1.0: `/speckit-converge` checks progress and is repeated with implement "until it reports `Converged`"; extensions can add "a command, quality gate, or complete process"; the bug extension has assess, fix and test commands. — [github/spec-kit README](https://github.com/github/spec-kit)
- OpenSpec: the verify skill checks completeness, correctness and coherence and reports issues as CRITICAL, WARNING or SUGGESTION, verifying that implementation matches change artifacts before archiving. It is in the expanded profile, not the default one. — [OpenSpec verify-change template](https://app.unpkg.com/@fission-ai/openspec@1.2.0/files/dist/core/templates/workflows/verify-change.js); [Fission-AI/OpenSpec README](https://github.com/Fission-AI/OpenSpec)
- OpenSpec's repo itself uses a fresh-context subagent in one internal docs-checking skill (`verify-openspec-docs`), separate from the user-facing change verify. — [Tessl registry listing of OpenSpec skills](https://tessl.io/registry/skills/github/Fission-AI/OpenSpec/verify-openspec-docs)
- Kiro: Spec agent has approval gates between requirements, design and tasks; Quick Spec drops them. — [Kiro built-in agents](https://kiro.dev/docs/custom-agents/built-in/)
- cc-sdd: optional `/kiro:validate-gap` and `/kiro:validate-design` compare specs against existing code; requirements use EARS format with acceptance criteria. — [cc-sdd README](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md)
- BMAD v7.2.0 added machine checks beside its personas: EARS-based specs, `spec_lint.py` and `tickets.py trace`, with "lighter facilitation". — [BMAD-METHOD releases](https://github.com/bmad-code-org/BMAD-METHOD/releases)
- Conductor added automated review as a feature of the command workflow. — [Google Developers Blog, Conductor automated reviews](https://developers.googleblog.com/en/conductor-update-introducing-automated-reviews/)
- spec-workflow MCP: review is a human approval in a dashboard, requested by the agent. — [spec-workflow-mcp README](https://cdn.jsdelivr.net/gh/pimzino/spec-workflow-mcp@main/README.md)
- Agent OS v3 hands analysis and planning to the harness: spec writing goes to "Plan Mode in Claude Code", and "Claude Code and other tools automatically create and track todo lists." — [Agent OS discussion #310](https://github.com/buildermethods/agent-os/discussions/310)

### Inferences
- The role-free pattern is: analysis = clarify/explore/validate-gap step; testing = checks tied to acceptance criteria; review = verify/converge step plus a human gate. An iterate-until-converged command (Spec Kit `converge`) is the same shape as a "may I stop?" loop command.
- Even the persona tool (BMAD) is adding scripted lint and trace checks, which suggests that machine-run checks, not personas, are where verification is going.
- Independent review is the one function where several tools reach for a separate context (Kiro Validation, cc-sdd independent reviewer, BMAD parallel reviewers, the spec-workflow fork, OpenSpec's internal docs check). Analysis and coding are usually left to the main agent.

### Gaps
- No primary source found that measures whether a same-context verify step catches fewer defects than a fresh-context reviewer.

## Did any tool move away from subagents/personas, and what reasons did maintainers give?

### Takeaway
Agent OS is the clear case: it made subagents optional in v2.1 and removed them, with orchestration, in v3, saying harnesses now do that work. BMAD v7 cut four personas while rebuilding on Agent Skills. Movement in the other direction exists too: Kiro, cc-sdd and GSD added subagents for implementation and review.

### Cited Findings
- Agent OS v2.1.0 (21 Oct; 2025 by release order): "introduces an config option to enable or disable delegating tasks to Claude Code subagents"; subagents "bring many benefits like context efficiency" but cost "higher token usage, less transparency, slower to finish tasks". The roles system was "Too complex, and better handled with standard tooling" and "added no real benefit over simply using available tooling"; removed items were "bloat" that "quickly proved unnecessary and inefficient"; backend-verifier and frontend-verifier were removed, spec-verifier kept; single-agent/multi-agent modes "proved suboptimal and inflexible". — [Agent OS v2.1.0 release notes](https://github.com/buildermethods/agent-os/releases/tag/v2.1.0)
- Agent OS v3.0 (January 20, 2026): the release "refocuses the framework on what it does best—establishing and injecting standards"; "The implementation and orchestration phases from v2 have been retired"; "While Agent OS no longer installs subagents, you can create your own", using `/inject-standards` to "bake your standards into subagents, Claude Skills, custom commands, or any prompt." The stated reason is that Claude Code's plan mode and newer models cover the scaffolding. — [Agent OS discussion #310](https://github.com/buildermethods/agent-os/discussions/310)
- The Agent OS migration guide tells v2 users to remove the old agents folder. — [Agent OS migration guide](https://buildermethods.com/agent-os/migration)
- BMAD v7.0.0 (29 Nov 2026): "BMad v7 is a ground-up rebuild on the open Agent Skills format"; "retired Method agents (`bmad-agent-sm`, `bmad-agent-qa`, `bmad-agent-quick-flow-solo-dev`, `bmad-agent-tech-writer`)"; "Amelia (`bmad-agent-dev`) is rebuilt as a rendered developer agent" coordinating build, review, QA and retrospective skills; `bmad-ticket` became `bmad-agent-po` (Sofia); standalone PRD, UX and architecture skills were absorbed into the Mary, John, Sally and Winston agents. No reason beyond the rebuild is given. Latest release v7.2.1 (07 Dec). — [BMAD-METHOD releases](https://github.com/bmad-code-org/BMAD-METHOD/releases)
- cc-sdd v3 is "a rework around Agent Skills and long-running autonomous implementation"; the fixed Claude subagent install target is deprecated in favour of skills that dispatch whatever subagent primitive the platform has. — [cc-sdd README](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md)
- Kiro moved toward subagents: custom subagents in IDE 0.9, a Validation sub-agent rolling out in late 2026. — [Kiro changelog IDE 0.9](https://kiro.dev/changelog/ide/0-9/); [Kiro built-in agents](https://kiro.dev/docs/custom-agents/built-in/)
- GSD's stated reason for subagents is context rot, "the quality degradation that accumulates as an AI fills its context window"; fresh-context subagents keep the main session lean. — [gsd-core README](https://raw.githubusercontent.com/open-gsd/gsd-core/next/README.md)

### Inferences
- The two retreats share a reason: framework-defined roles duplicate what the harness now provides (plan mode, todo lists, native subagents, skills). The maintainers kept the durable content (standards, document templates) and dropped the actors.
- The two advances share a different reason: context isolation for long implementation runs and an independent check. So the direction is not "fewer subagents" but "subagents belong to the harness; the framework supplies files, checks and standards they can read."
- BMAD's QA and Scrum Master roles folded into Dev and PO: testing and story slicing became skills of a role, not roles.

### Gaps
- BMAD maintainers' reasoning for retiring the four agents was not found in the release notes; I did not locate a v7 announcement post.
- Whether the Agent OS v3 removal was driven by the v2.1 trade-offs (tokens, transparency, speed) or only by harness progress is not stated.

## What do users and reviewers report about cost, speed and quality of role-heavy versus lean tools?

### Takeaway
The one structured benchmark found puts the role-passing tool (BMAD) highest in cost and time with no merge-rate gain over lean kits; differences among the spec tools are within its noise band. Other evidence is anecdotal and points the same way.

### Cited Findings
- Uvik benchmark (run October 15, 2026; 50 brownfield Python tickets, claude-sonnet-5 in all arms, blind senior reviewer, noise band about ±10 points): 

  | Arm | Merge rate | Cost per merged ticket | Median time to merge | Spec-phase tokens (median) | Spec share |
  |---|---|---|---|---|---|
  | OpenSpec | 84% | $2.71 | 36 min | 104,924 | 28.3% |
  | Kiro | 82% | $2.35 | 41 min | 130,986 | 32.1% |
  | Spec Kit 1.0 | 80% | $3.33 | 44 min | 147,206 | 34.0% |
  | BMAD 6.x | 82% | $4.23 | 55 min | 227,212 | 43.9% |
  | No spec (control) | 72% | $2.43 | 29 min | 0 | 0% |

  BMAD's median spec was 188 lines against 93 for OpenSpec; engineers rated BMAD 2 of 5 on spec review effort against 4 for the others. The control matched the best spec arm on bug fixes and refactors and trailed by about 30 points on features and data pipelines. Limits: one company's five engineers, one language, one model, 45-minute time boxes, Kiro in its own harness, BMAD 6.x not v7; the publisher sells related services. — [Uvik spec-driven development benchmark](https://uvik.net/blog/spec-driven-development-benchmark/)
- The same page: "BMAD passes the work between agent roles, and Spec Kit runs one agent through fixed phases." — [Uvik benchmark](https://uvik.net/blog/spec-driven-development-benchmark/)
- A June 2026 arXiv taxonomy paper compares these frameworks; the benchmark cites it as rating BMAD the framework with the deepest process and OpenSpec the leanest. — [arXiv 2606.04967](https://arxiv.org/pdf/2606.04967) (cited via the Uvik page; not read directly)
- Anecdotal single build (not controlled, by the author's own statement): a CRM dashboard took 12 minutes with OpenSpec, 90 with Spec Kit, 5.5 hours with BMAD. — [Reenbit comparison](https://reenbit.com/bmad-vs-spec-kit-vs-openspec-choosing-your-spec-driven-ai-framework/)
- Agent OS maintainer, from running both modes: subagents mean "higher token usage, less transparency, slower to finish tasks", against better context efficiency. — [Agent OS v2.1.0 release notes](https://github.com/buildermethods/agent-os/releases/tag/v2.1.0)
- Birgitta Böckeler (martinfowler.com, 15 October 2025; historical versions of Kiro, spec-kit, Tessl): for a small bug the Kiro workflow "was like using a sledgehammer to crack a nut"; "spec-kit created a LOT of markdown files for me to review"; "I frequently saw the agent ultimately not follow all the instructions"; a good tool "would at the very least have to provide flexibility for a few different core workflows"; tutorials assume the developer does the analyst's work. — [Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Thoughtworks Radar (November 2025) warns that some tools generate lengthy spec files that are hard to review. — [Thoughtworks Radar, spec-driven development](https://www.thoughtworks.com/radar/techniques/spec-driven-development)
- OpenSpec's maintainers position against heavier tools: Spec Kit is thorough but heavyweight with rigid phase gates and a lot of Markdown; Kiro is tied to its IDE; OpenSpec is "fluid not rigid", "iterative not waterfall", "easy not complex". — [Fission-AI/OpenSpec README](https://github.com/Fission-AI/OpenSpec)

### Inferences
- The measured cost of role-passing is in the planning phase (more tokens, longer specs, harder human review), not in the build phase, where token use was similar across arms. Roles that produce documents add review burden for the person.
- Specs pay off on features and multi-file work and add little on small fixes; a tool should let small changes skip the ceremony. This matches Böckeler's "sledgehammer" remark and Kiro's Quick Spec.
- For a small harness-neutral CLI the evidence favours: keep the file and check contract role-free; do not ship job-title personas; at most describe an optional independent verification pass that a harness may run in a fresh context, since that is the only role function several tools converge on.

### Gaps
- No benchmark found for GSD or cc-sdd (the tools with true implementation subagents), so there is no measured cost/quality data for orchestrator-plus-subagent designs; claims that GSD is cheap come only from secondary commentary.
- No measured data on BMAD v7 (the benchmark used 6.x).
- I did not find GitHub issue threads with concrete user token figures for BMAD or GSD; replies in the Agent OS v3 thread do not discuss cost, speed or quality.
- Vendor-blog cost estimates for BMAD ($800–$2,000+ per developer per month) are self-reported and unverified; not used as findings.
