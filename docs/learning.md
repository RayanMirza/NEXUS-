# NEXUS Learning Log

Use this file to preserve concepts the user has learned while implementing NEXUS. Keep notes concise but technically accurate. Distinguish explanations from things the user has demonstrated independently.

## Entry template

### [YYYY-MM-DD] — [Feature / concept]

- **Concepts learned:**
- **How it works:**
- **Why NEXUS needs it:**
- **Failure modes and limitations:**
- **What I implemented:**
- **What I tested and what the test proves:**
- **Interview questions:**
- **My answers / gaps to revise:**
- **Revision date:**

---

## Learning roadmap

### Phase 1 — Foundation

- Node.js runtime and TypeScript compilation.
- TypeScript strict mode and safe handling of `unknown`.
- Express request lifecycle, middleware, and error propagation.
- Environment configuration and secret handling.
- PostgreSQL connection pooling, schema, and migrations.
- Redis connection and Redis Streams fundamentals.
- Docker Compose, containers, networks, and persistent volumes.
- Structured logging, health checks, and baseline tests.

### Phase 2 — Event ingestion and idempotency

- HTTP event ingestion and runtime validation with Zod.
- Idempotency keys and stable payload hashing.
- Unique constraints and transaction boundaries.
- Concurrent duplicate requests and same-key/different-payload conflicts.
- Business effects and evidence from database assertions.

### Phase 3 — Distributed workers

- Redis Streams producers, consumer groups, pending entries, and `XACK`.
- Multiple worker processes and atomic database claims.
- Commit-before-ack ordering and redelivery.
- Retry classification, exponential backoff, retry exhaustion, and DLQ replay.
- Crash recovery, graceful shutdown, and failure injection.

### v2 — Agentic and resumable workflows

- OpenAI integration, structured outputs, and Zod validation.
- LangChain.js/LangGraph.js concepts and the approved orchestration design.
- Planner output, task graphs, dependencies, and deterministic orchestration.
- Checkpoints, leases, heartbeats, and restart recovery.
- Stubbed LLM testing.

### v3 — Failure analysis and human approval

- Read-only diagnostic tools and evidence-backed failure analysis.
- Approval lifecycle, expiry, duplicate/stale approval rejection.
- Backend authorization boundaries and audit logging.
- External side-effect idempotency and reconciliation.

## Entries

_No feature learning entries yet. Add an entry after a feature is implemented, tested, and discussed._
