# NEXUS Architecture

**Project:** NEXUS — Reliable Multi-Agent Workflow and Event Processing Platform  
**Status:** Planned. Nothing is implemented until code exists and the relevant tests pass.

## 1. Purpose and north star

NEXUS combines two layers:

1. **Reliability and distributed execution:** event ingestion, idempotency, PostgreSQL transactions, Redis Streams, multiple workers, concurrency control, retries, dead-letter handling, and recovery.
2. **Agentic workflow execution:** a planner, specialized agents, tool calling, task dependencies, and human approval for sensitive actions.

**North star:** make multi-agent workflows reliable under duplicate delivery, concurrency, and failure. AI plans and investigates; deterministic backend logic protects correctness; humans authorize sensitive actions.

## 2. Guarantees and non-guarantees

### Promised

- At-least-once delivery.
- Idempotent processing, demonstrated by tests.
- Effectively-once business effects only where the operation and external provider support idempotency or reliable reconciliation.
- PostgreSQL is the source of truth. Redis transports work; it is not the durable business source of truth.
- Redis Stream `XACK` occurs only after the relevant database commit.
- Task claims use an atomic database update.
- Database transactions and locks remain short; never hold them during LLM or network calls.
- Agent output is untrusted input. Deterministic backend code enforces authorization, idempotency, transactions, and invariants.

### Not promised

- Exactly-once agent execution. A task may execute more than once. Duplicate business effects must be prevented or reconciled.
- Guaranteed exactly-once effects against an external provider that offers neither idempotency nor a reliable reconciliation mechanism.

## 3. Fixed technology stack

| Layer                | Technology                 | Responsibility                                                    |
| -------------------- | -------------------------- | ----------------------------------------------------------------- |
| Language             | TypeScript, strict mode    | API, workers, shared types, and agents                            |
| API                  | Node.js + Express          | Event, workflow, status, and approval APIs                        |
| Database             | PostgreSQL                 | Durable state, unique constraints, idempotency, audit             |
| Work transport       | Redis Streams              | Consumer groups, pending entries, delivery, and acknowledgement   |
| Workers              | Multiple Node.js processes | Concurrent task execution                                         |
| Tests                | Vitest                     | Unit, integration, concurrency, and failure-injection tests       |
| Local infrastructure | Docker Compose             | Local PostgreSQL and Redis services                               |
| Agent layer (v2/v3)  | LangGraph.js + OpenAI      | Planning, research, failure analysis, and controlled tool calling |
| Validation           | Zod                        | Runtime validation of external input and structured agent output  |
| Logging              | Pino                       | Structured application and worker logs                            |

LangGraph.js is mandatory for v2/v3, subject to the agreed architecture evaluation and the user's approval. If a genuine technical blocker appears, explain alternatives and trade-offs and wait for approval before changing the plan.

## 4. Explicit exclusions

Without explicit user approval, do not introduce Kafka, RabbitMQ, BullMQ, microservices, a frontend, MCP, React, AWS, cost tracking, workflow versioning, or extra agents. No new dependency, service, queue, or abstraction without a demonstrated need and its cost.

## 5. High-level request and execution flow

The intended end-to-end flow is:

1. A client submits an event or workflow request to the Express API.
2. The API validates external input and persists durable state in PostgreSQL.
3. The deterministic orchestrator validates the plan and identifies eligible tasks.
4. Work is published to Redis Streams.
5. A worker receives a message and atomically claims the task in PostgreSQL.
6. The worker executes the task handler or approved agent operation.
7. The result and task state are persisted in PostgreSQL.
8. Only after the database commit does the worker acknowledge the Redis message with `XACK`.
9. Sensitive actions pause for human approval; backend code validates the approval and executes the permitted action.
10. Execution history and audit records make the outcome inspectable.

Redis is a transport, not the authority for task state. PostgreSQL remains authoritative after restarts and redelivery.

## 6. Important identifiers

| Identifier             | Meaning                                                                |
| ---------------------- | ---------------------------------------------------------------------- |
| `workflow_id`          | One user-requested workflow instance                                   |
| `task_id` / `task_key` | One planned unit of work; task key is unique within a workflow         |
| `event_id`             | One persisted/transported event record                                 |
| `idempotency_key`      | One logical operation across retries and duplicate requests            |
| `attempt_id`           | One execution attempt, used for observability and recovery             |
| `operation_key`        | One external side effect inside a task, such as sending a report email |

## 7. Proposed persistence model

These are proposed logical tables. Exact columns, indexes, constraints, and migration design are decided during implementation through the explain-first gate.

| Table                 | Purpose                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `workflows`           | Objective, owner, status, and plan metadata                                                   |
| `workflow_tasks`      | Task identity, status, dependencies, input hash, and result; unique `(workflow_id, task_key)` |
| `task_attempts`       | Per-attempt worker, timing, error, and lease metadata                                         |
| `events`              | Persisted event payload and processing state                                                  |
| `idempotency_records` | Idempotency keys, request hashes, and operation status                                        |
| `approvals`           | Proposed action, evidence, risk, approver, decision, and expiry                               |
| `audit_logs`          | Who did what, when, and with what outcome                                                     |
| `tool_execution_logs` | Approved tool invocation metadata and results                                                 |
| `business_effects`    | Recorded business effect for the simulated payment demonstration                              |

## 8. Database safeguards and concurrency boundaries

- Unique constraints are the final defense against concurrent duplicate inserts.
- Store a payload hash with each idempotency key. Same key + same payload reuses the existing logical result; same key + different payload is a conflict.
- Atomic conditional database updates implement task claims. The user writes this core claim logic.
- Keep transactions short. Never hold a transaction or row lock while waiting for an LLM or external network call.
- External systems are outside the PostgreSQL transaction. Use provider idempotency keys or reconciliation; do not blindly retry an uncertain external side effect.
- A crash after DB commit but before `XACK` causes redelivery. The redelivered message must observe durable completed state and must not create a second business effect.

## 9. Phase and release architecture

### Phase 1 — Foundation

TypeScript + Express skeleton, PostgreSQL, Redis, Docker Compose, migrations, structured logging, health checks, and baseline tests. Deliverable: running infrastructure and schema baseline.

### Phase 2 — Event ingestion and idempotency

Ingestion API, idempotency keys, stable payload hashing, unique constraints, transactions, duplicate behavior, same-key/different-payload conflict handling, and business-effect records. Deliverable: duplicate-safe event core.

**Demo 1 split:** Phase 2 proves the duplicate half: 100 concurrent duplicate requests for the same simulated INR 50,000 payment event result in exactly one `business_effects` row. Phase 3 proves the crash/redelivery half.

### Phase 3 — Distributed workers

Redis Streams consumer groups, multiple worker processes, atomic database claims, post-commit `XACK`, pending-entry recovery, bounded retries, exponential backoff, dead-letter handling, controlled replay, and failure tests. Deliverable: reliable concurrent execution.

### Phase 4 — Agentic engine (v2)

OpenAI integration, LangGraph.js evaluation and adoption, Planner agent, deterministic orchestrator, task graph, Research agent, and deterministic Analysis task. Deliverable: multi-agent workflow execution on the v1 engine.

### Phase 5 — Reliable agent execution (v2)

Task-level idempotency, checkpoint persistence, leases, heartbeats, dependency checks, workflow state transitions, restart recovery, and result reuse. Deliverable: workflow resumes after failure.

### Phase 6 — Failure analysis and human-in-the-loop (v3)

Failure Analysis agent with approved read-only diagnostic tools, structured recovery proposals, approval APIs with expiry, pause/resume, simulated email provider, provider idempotency simulation, and audit trail. Deliverable: AI-assisted recovery with human authorization.

### Phase 7 — Optional expansion (v4 only after v1–v3)

Frontend, deployment, dashboard, WebSockets, AWS, CI/CD, cost tracking, and other expansion are outside mandatory v1–v3 scope and require explicit approval before being added.

## 10. Mandatory release gates

- **v1:** Phases 1–3, Demo 1 and Demo 2. All v1 tests pass and both demo scripts print real proof.
- **v2:** LangGraph.js + OpenAI, Planner and Research, deterministic Analysis, task graph, checkpoints, and restart recovery. Demo 3 passes.
- **v3:** Failure Analysis, approval with expiry on one simulated report-email action, and audit log. Demos 4 and 5 pass.
- No work on release n+1 while release n has a failing or missing required test.

## 11. Required failure scenarios

| Scenario                                | Expected behavior                                                  |
| --------------------------------------- | ------------------------------------------------------------------ |
| Duplicate event delivery                | One logical operation; duplicates return/reuse existing state      |
| Same idempotency key, different payload | Reject as conflict                                                 |
| Concurrent duplicate requests           | Unique constraints/transaction behavior produce one logical effect |
| Two workers claim one task              | Atomic claim permits only one active owner                         |
| Crash after DB commit, before `XACK`    | Redelivery observes completed state and does not repeat the effect |
| Worker crash mid-task                   | Pending-entry/lease recovery safely reassigns eligible work        |
| External API timeout                    | Do not blindly retry; reconcile with provider or escalate          |
| Retry exhaustion                        | Dead-letter with diagnostic context; controlled replay             |
| Malformed agent output                  | Reject through schema validation; bounded retry or escalation      |
| Server restart                          | Reload durable state and resume only incomplete work               |
| Unauthorized/duplicate/expired approval | Reject or apply once; record decision/outcome in audit log         |

## 12. Agent and security boundaries

- Agent output is untrusted and must be validated (Zod) before use.
- Agents do not receive raw database access.
- Agents cannot grant themselves permissions or authorize actions.
- The backend independently validates authorization, approval status/expiry, task state, and business invariants.
- LLM/network calls happen outside database transactions and locks.
- Automated tests use a stubbed LLM so they are deterministic and do not require paid model calls.

## 13. Open decisions — require user approval

Do not silently decide:

- Lease duration, heartbeat interval, owner token, and stale-claim takeover rules.
- Redis stream names/topology, consumer groups, message schema, retention, and DLQ mechanics.
- LangGraph checkpoint persistence and mapping to workflow records.
- Approval rules, expiry behavior, and escalation.
- Auth/tenant model, data retention, and operational budgets.

## 14. Interview topics this architecture should teach

PostgreSQL transactions and unique constraints; row locking and race conditions; idempotency keys and payload hashing; Redis Streams consumer groups, pending entries, and `XACK`; at-least-once delivery versus effectively-once business effects; atomic claims, leases, heartbeats, retries, backoff, and DLQ; workflow DAGs, state machines, checkpointing, human-in-the-loop approval, and tool permission boundaries.
