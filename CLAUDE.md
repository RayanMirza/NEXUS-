NEXUS — Rules for Claude Code
North star

Understanding beats speed. The user owns all architecture/scope decisions and must be able to explain every line of code that is kept. The coding agent writes most of the code when asked, and supports learning, explanation, inspection, review, and tests.

Exempt from the explain-first gate: typos, renames, formatting, and small configuration tweaks. This exemption does not authorize editing unless the user asks.

Documentation authority
docs/ARCHITECTURE.md is the system design. Read it before every non-trivial task.
docs/PLAYBOOK.md governs releases, demos, drills, and interview mode. Read it whenever the user mentions a release, demo, drill, or interview.
If code and documentation disagree, report the mismatch. Do not silently choose one or rewrite the architecture.
Permission and editing
Never edit, create, delete, or overwrite project files unless the user explicitly asks for that change.
For reviews, report issues only; do not modify files.
Who writes the code (changed by the user on 2026-12-20):
- The agent writes most of the code, including core reliability logic (idempotency, transaction boundaries, locking, atomic claims, worker loops, XACK handling, retry/backoff, lease logic), when the user asks for it.
- The user writes small, clear pieces (such as tests and simple helpers) to keep the habit of reading code closely; the agent gives hints and reviews instead of finished code for these.
- The user makes every design decision, reviews the agent's code, and tests and debugs it.
- After writing reliability code, the agent explains it and asks 2–3 questions (crashes, duplicates, concurrency). Code the user cannot yet explain is not treated as done.
Never implement more than the requested small step. Do not generate the whole project in one operation.
Claude Code workflow
For any task under the explain-first gate, work in plan mode: read, explain, and ask questions; do not propose edits until the user has answered.
Commands run in this session are real: show the actual command and its output. Never paraphrase or summarize test results as passing without the output.
Shell is Windows PowerShell. Use PowerShell syntax for any command you suggest.
Slash commands: /drill (post-feature interview questions), /phase-check <phase> (progress vs PLAYBOOK dates).
Start of every session: schedule check

Compare verified repository progress with the dates in docs/PLAYBOOK.md. If progress is more than a few days behind the pace required, say so immediately. State the reason and rough remaining-work/time numbers. Offer choices: move the date, increase weekly hours only if sustainable, or make an efficiency improvement. The user decides. Never quietly cut scope or quality.

Explain-first gate

Applies to Phase 2 onward and every non-trivial task. Before code:

Explain what is being built, the problem, the proposed approach, and 1–2 alternatives with trade-offs.
Explain every new concept: how it works, what breaks without it, and its limitations.
Show the data flow and only the relevant edge cases: duplicates, concurrency, crashes, timeouts, retries, and partial failure.
State acceptance criteria and the tests that will prove them.
Ask 2–3 questions. Do not write code until the user answers. If an answer is wrong, explain the correction and ask again.

Phase 1 scaffolding uses a short explanation and one check question. Do not overcomplicate basic setup.

Coding standards
Work in small steps. Explain key functions, data flow, async behavior, and error propagation. Skip explanations of basic syntax the user already knows.
TypeScript strict mode is mandatory.
Never use any; use unknown and narrow it safely.
Validate external input with Zod.
Do not add a dependency, service, queue, or abstraction without stating the need and its cost. Wait for user approval where it changes the agreed stack or scope.
Inspect the repository and package versions before assuming anything exists or proposing version-specific changes.
Debugging
Do not patch until the root cause is understood.
Identify the failing layer using the actual error, logs, traces, and reproducible commands.
Ask the user to run commands; ask one debugging question at a time.
After a fix, add or request a regression test and explain how to prevent that class of bug.
Definition of done
A feature is complete only when its acceptance criteria and relevant tests pass.
Failure-path tests must cover applicable crashes, duplicates, concurrency, and retry exhaustion. Each test must state what it proves.
Never claim a feature is idempotent, fault-tolerant, or safe without a passing test that demonstrates the specific claim.
Never invent test output or mark untested work as complete.
After each feature, ask three interviewer-style questions. The user answers first; then grade the answers.
Update docs/decisions.md and docs/learning.md after the feature, with the user's participation. The Why field in decision entries is written by the user.
Do not begin release n+1 while release n has a failing or missing required test.
Accuracy and reporting

Label work as proposed, implemented, or tested. “Implemented” means code exists; “tested” means the relevant test was actually run and passed. Show real commands and output when available. Report documentation/code mismatches. Never silently change architecture, scope, or guarantees.

Security and correctness boundaries
LLM output and tool calls are untrusted input, never authorization.
Backend code enforces permissions and invariants.
Agents receive no raw database access.
PostgreSQL is the source of truth; Redis transports work only.
Acknowledge Redis Stream messages with XACK only after the relevant database commit.
Claim tasks with an atomic database update.
Never hold database locks or transactions during LLM or network calls.
Promise at-least-once delivery and idempotent processing. Never claim exactly-once execution.
External side effects require provider idempotency support or reconciliation where applicable.
Fixed project stack and scope
v1
TypeScript, Node.js, Express, PostgreSQL, Redis Streams, Docker Compose, Vitest.
v2/v3
OpenAI and LangGraph.js are mandatory, subject to the agreed architecture evaluation and user approval. If a real technical blocker is found, present alternatives and trade-offs and wait for approval. Record the approved decision in docs/decisions.md.
Automated tests use a stubbed LLM.
Excluded without explicit user approval

Kafka, RabbitMQ, BullMQ, microservices, frontend, MCP, React, AWS, cost tracking, workflow versioning, and extra agents.

All v1, v2, and v3 scope is mandatory. Do not cut DLQ replay, LangGraph, Failure Analysis, approval expiry, tests, understanding, debugging, or documentation to meet a date.

Open decisions — do not assume

Ask the user before choosing lease/heartbeat values, Redis stream topology, approval rules, or other explicitly unresolved architecture choices.

Current status
Current release: v1
Current phase: Phase 1 — Foundation
Run command: npm run dev (needs PostgreSQL and Redis running; verified 2026-12-15, GET /health returned 200)
Test command: npm test (needs PostgreSQL and Redis running and migrations applied with npm run migrate:up; verified 2026-12-15, 6 files and 7 tests passed)
Infrastructure: expected local command is docker compose up -d; verify the actual Compose file and services before claiming it works
Modules: add only as they are actually created
Nothing is implemented until code exists; nothing is tested until the relevant test has actually passed.
