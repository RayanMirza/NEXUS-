# NEXUS Decision Log

Record approved technical and architecture decisions here. Do not treat a proposal as an approved decision. Do not silently change a decision after implementation; add a new entry that supersedes the old one and explain the migration impact.

## Decision entry template

### DEC-001 — [Short decision title]

- **Status:** Proposed / Approved / Superseded
- **Date:** YYYY-MM-DD
- **Area:** Architecture / Database / API / Workers / Reliability / Agentic / Security / Testing
- **Decision:** [What was decided?]
- **Why (user writes):** [Leave for the user to complete in their own words.]
- **Alternatives rejected:** [Alternative and reason it was not selected.]
- **Trade-off:** [What is gained and what is sacrificed?]
- **Failure behavior:** [What happens on crash, duplicate, concurrency, timeout, or partial failure, as applicable?]
- **Proving test:** [Exact test or demo that proves the decision behaves as intended.]
- **Related files:** [Paths]

---

## Initial project constraints (recorded, not new decisions)

These are constraints already approved by the project owner. They are listed here for visibility and are not a substitute for feature-specific decision records.

- PostgreSQL is the source of truth; Redis Streams only transports work.
- Redis Stream `XACK` happens only after the database commit.
- Task claims use an atomic database update.
- No database transaction or lock is held during LLM or network calls.
- Delivery guarantee: at-least-once. Processing is designed to be idempotent and must be demonstrated by tests. Never claim exactly-once execution.
- AI output and tool calls never authorize actions; backend code enforces permissions and invariants.
- v1 stack: TypeScript, Node.js, Express, PostgreSQL, Redis Streams, Docker Compose, Vitest.
- v2/v3: OpenAI and LangGraph.js are mandatory, subject to the agreed evaluation and user approval. A real blocker requires a proposal and explicit approval before substitution.
- All v1–v3 scope is mandatory. No scope cuts without the user's explicit change to this rule.
- Lease/heartbeat values, stream topology, and approval rules remain open until explained and approved.

## Decisions

### DEC-001 — Use a shared PostgreSQL connection pool

- **Status:** Approved
- **Date:** 2026-11-22
- **Area:** Database
- **Decision:** NEXUS uses one exported `pg` connection pool configured from the validated `DATABASE_URL`.
- **Why (user writes):** A shared pool reuses a small set of open database connections across requests instead of opening a new one for every query.
- **Alternatives rejected:** Opening a new PostgreSQL connection for each operation; it adds connection overhead and makes connection lifecycle management harder. An ORM was not introduced because this foundation needs direct PostgreSQL behavior to remain visible.
- **Trade-off:** A shared pool reuses connections, but callers and tests must close the pool during shutdown to avoid open handles.
- **Failure behavior:** Invalid or missing connection configuration stops startup before a pool is created. A failed query rejects to its caller; retry and transaction policy are not implemented at this foundation stage.
- **Proving test:** `test/postgres.integration.test.ts` runs `SELECT 1 AS ready` against the configured PostgreSQL instance and closes the pool. Verified by `npm test` on 2026-11-22: 3 test files and 4 tests passed.
- **Related files:** `src/config/env.ts`, `src/db/postgres.ts`, `test/postgres.integration.test.ts`, `.env.example`

### DEC-002 - Use one shared Redis client

- **Status:** Approved
- **Date:** 2026-11-27
- **Area:** Reliability
- **Decision:** NEXUS uses one exported Redis client configured from the validated `REDIS_URL`.
- **Why (user writes):** We use one shared Redis client so all future modules use the same validated configuration and connection behavior.
- **Alternatives rejected:** Creating a Redis client in each API route or future worker; that would create redundant connections and make error handling and shutdown inconsistent.
- **Trade-off:** A shared client centralizes configuration and logging, but the application lifecycle must connect and close it deliberately. Stream topology and retry policy remain undecided.
- **Failure behavior:** When Redis cannot be reached, the client emits an error that Pino logs. This foundation does not yet define worker retry, Streams, or acknowledgement behavior.
- **Proving test:** `test/redis.integration.test.ts` connects to Redis, expects `PING` to return `PONG`, then closes the client. Verified by `npm test -- test/redis.integration.test.ts` on 2026-11-27: 1 test file and 1 test passed.
- **Related files:** `src/config/env.ts`, `src/redis/client.ts`, `test/redis.integration.test.ts`, `.env.example`

