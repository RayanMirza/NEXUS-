# NEXUS Playbook

Read this file when the user mentions a release, demo, `drill`, or `interview`. Nothing is considered implemented until code exists and a passing test proves it.

## 1. Mandatory releases — no scope cuts

All v1, v2, and v3 features below are mandatory. No frontend is included in these releases.

| Release | Mandatory scope                                                                                                            | Target           | Exit condition                                        |
| ------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------- |
| v1      | Phases 1–3: foundation, event ingestion/idempotency, Redis Streams workers, retries, DLQ, and replay                       | January 9, 2027  | All v1 tests pass; Demo 1 and Demo 2 print real proof |
| v2      | LangGraph.js + OpenAI, Planner and Research agents, deterministic Analysis task, task graph, checkpoints, restart recovery | January 21, 2027 | Demo 3 passes                                         |
| v3      | Failure Analysis agent, approval with expiry on one simulated action, and audit log                                        | January 31, 2027 | Demos 4 and 5 pass                                    |

### Phase targets and checkpoints

| Milestone                        | Target                              |
| -------------------------------- | ----------------------------------- |
| Phase 1 — Foundation             | November 28, 2026                   |
| Phase 2 — Events and idempotency | December 12, 2026                   |
| Phase 2 pace check               | December 19, 2026                   |
| Phase 3 — Workers, retries, DLQ  | December 24, 2026 (internal target) |
| v1 hard date                     | January 9, 2027                     |
| v2                               | January 21, 2027                    |
| v3                               | January 31, 2027                    |

At the start of every work session, compare verified repository progress with these dates. If more than a few days behind the required pace, report it immediately with the cause and rough remaining work/time. Offer: move the date, raise weekly hours only if sustainable, or improve efficiency. The user decides. Never quietly reduce scope, testing, understanding, debugging, or documentation.

At the December 19 pace check, Phase 2 must be complete (event ingestion, idempotency, payload-conflict handling, tests, and Demo 1), and Phase 3 must have started. If not, report the gap and discuss schedule/hours/efficiency. Scope stays mandatory.

## 2. Working rules

- Every feature in v1–v3 is mandatory. Do not cut DLQ replay, LangGraph.js, Failure Analysis, approval expiry, or required tests.
- Never skip understanding, testing, debugging, or documentation to save time.
- A feature is complete only when acceptance criteria and relevant tests pass.
- No work on release n+1 while release n has a failing or missing required test.
- Automated tests use a stubbed LLM.
- Do not invent demo output. Each demo must be one command, deterministic, and print actual proof (counts, attempt history, final state).
- No MCP, cost tracking, workflow versioning, Writer agent, Reviewer agent, extra agents, React, AWS, or frontend in v1–v3 unless the user explicitly approves a scope change.
- The v3 workflow is deliberately narrow: Research + Analysis produce a report; a human approves or rejects a simulated email. Do not add Writer or Reviewer agents.

## 3. Demos and required proof

### Demo 1 — Duplicate event core (v1; split across Phases 2 and 3)

- **Phase 2 proof:** submit the same simulated INR 50,000 payment event 100 times concurrently. Exactly one `business_effects` row exists.
- **Phase 3 proof:** kill a worker after the database commit but before `XACK`. Redelivery observes the completed durable state and is acknowledged without a second business effect.

### Demo 2 — Retries and DLQ (v1)

Run an always-failing handler. Prove bounded retries with exponential backoff, dead-letter state with diagnostic context, and successful controlled replay. Show real attempt history and final state.

### Demo 3 — Restart mid-workflow (v2)

Research completes and persists. Analysis fails on a simulated timeout. Stop/restart the server. Prove only the incomplete Analysis task reruns and the Research result is reused, without repeating a side effect.

### Demo 4 — Human approval (v3)

The Research + Analysis workflow produces a report and pauses before a simulated report email. Prove rejection sends nothing; approval sends exactly one simulated email. Duplicate, stale, and expired approvals are rejected. Show the audit trail.

### Demo 5 — AI failure analysis and human authorization (v3)

A known failure occurs. The Failure Analysis agent reads only approved read-only diagnostic information and proposes recovery with evidence and risk. A human approves or rejects. The backend independently validates and executes an approved action. Prove the audit trail records the proposal, decision, and outcome.

## 4. Feature completion and evidence

For each feature, record:

- Acceptance criteria.
- Tests added and the failure condition each test proves.
- Exact command(s) run.
- Actual test output/result.
- Status: **proposed**, **implemented**, or **tested**.
- Documentation/code mismatches, if any.
- Three interviewer-style questions; the user answers first, then receives a grade and explanation.
- A decision-log entry in `docs/decisions.md` and learning notes in `docs/learning.md`.

Never claim “idempotent”, “fault-tolerant”, or “safe” without a passing test proving the specific property.

## 5. Drill mode — only when the user says “drill”

1. Choose one realistic bug in already passing code and create a branch named `drill/<name>`.
2. Inject exactly one bug, such as early acknowledgement, missing duplicate check, worker race, retry without backoff, swallowed exception, or wrong transaction boundary.
3. Tell the user only the symptom. Record the bug/answer in `drills/answers.md` without revealing it first.
4. Give hints as questions about the layer or data flow, never the fix.
5. The user writes the regression test, fixes the bug, and explains the root cause.
6. Verify the regression test and relevant suite. Do not silently repair the drill.

## 6. Interview mode — only when the user says “interview”

- Act as a backend interviewer on the module the user names.
- Ask one question at a time.
- Follow up on weak answers and increase difficulty appropriately.
- Never reveal the answer before the user attempts it.
- End with concepts answered incorrectly or incompletely and update `docs/learning.md` after the user's participation.

## 7. Decision log format

Every important decision in `docs/decisions.md` uses:

- **Decision:**
- **Why (user writes):**
- **Alternatives rejected:**
- **Trade-off:**
- **Failure behavior:**
- **Proving test:**

The assistant/agent must not invent the user's rationale. Leave the `Why` field for the user to write.
