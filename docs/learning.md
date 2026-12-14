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

### 2026-11-22 — Environment validation and PostgreSQL connectivity

- **Concepts learned:** Environment variables are strings; Zod validates and coerces configuration; dotenv loads local `.env` values; PostgreSQL pools reuse connections; integration tests must release open handles.
- **How it works:** dotenv loads local configuration into `process.env`; Zod validates it and exports typed `env`; the `pg` pool uses `env.DATABASE_URL`; a read-only `SELECT 1` verifies the API process can reach PostgreSQL.
- **Why NEXUS needs it:** NEXUS must fail before serving requests when required configuration is missing, and it needs a reusable PostgreSQL connection for durable state.
- **Failure modes and limitations:** Missing `DATABASE_URL` or `REDIS_URL` prevents module startup. The connection test proves only basic reachability; it does not prove migrations, transaction behavior, retries, or idempotency. An unclosed pool can keep the test process alive.
- **What I implemented:** Zod-based environment validation, local `.env` loading, a shared `pg` pool, and a PostgreSQL readiness integration test.
- **What I tested and what the test proves:** `npm run typecheck` passed. `npm test` passed with 3 test files and 4 tests. The PostgreSQL test proves a configured connection can execute `SELECT 1` and the test can close the pool cleanly.
- **Interview questions:** Why configuration is validated before a query; why `SELECT 1` is a safe first integration test; why `postgres.end()` is required.
- **My answers / gaps to revise:** Correctly identified that missing PostgreSQL and Redis configuration caused early validation failure. Revise why `SELECT 1` is read-only and why unclosed pools keep test processes alive.
- **Revision date:** 2026-11-29

### 2026-11-27 - Redis connectivity

- **Concepts learned:** Redis is a fast work transport, not NEXUS's business source of truth; one client can be shared; `PING`/`PONG` verifies basic Redis connectivity; tests must close network handles.
- **How it works:** `createClient` prepares a client with `REDIS_URL`; `connect()` opens its network connection; `ping()` sends Redis's basic readiness command; `quit()` closes the connection cleanly.
- **Why NEXUS needs it:** Future API and worker modules need one consistent, validated path to Redis before Redis Streams are introduced.
- **Failure modes and limitations:** When Docker Desktop or the Redis container is stopped, the connection is refused. A passing `PING` does not prove Streams, consumer groups, task delivery, retries, or acknowledgements.
- **What I implemented:** A shared Redis client with Pino error logging and a Redis integration test.
- **What I tested and what the test proves:** `npm test -- test/redis.integration.test.ts` passed with 1 test. It proves the Node.js client can connect to the configured local Redis instance, receive `PONG`, and close cleanly.
- **Interview questions:** Why Redis was unavailable before Docker Desktop started; why `redis.quit()` matters; what a `PONG` result proves and does not prove.
- **My answers / gaps to revise:** Correctly identified that Docker's engine was not running. Correctly identified that `PONG` shows Redis is listening; revise that it also proves the configured client can execute a Redis command, but not Streams or worker behavior. Revise that `redis.quit()` primarily releases the open network connection so Vitest can finish.
- **Revision date:** 2026-11-29

### 2026-12-15 - Migrations and the events table test

- **Concepts learned:** A migration is a file that changes the database structure; `up` applies the change and `down` undoes it. `RETURNING` gives back values PostgreSQL created. `$1` keeps a value separate from the SQL. `finally` runs whether a test passes or fails.
- **How it works:** `npm run migrate:up` runs only the migrations not yet listed in the `pgmigrations` table. `npm run migrate:down` undoes the latest one and removes it from that list. The test adds a row to `events`, checks its values, then deletes it.
- **Why NEXUS needs it:** Events must be saved in PostgreSQL so they survive a crash. Migrations let any machine build the same tables with one command, instead of someone typing SQL by hand.
- **Failure modes and limitations:** Editing a migration that has already run changes nothing in that database, because it is skipped. Use a new migration instead. `down` on this migration deletes the table and all its rows. If cleanup were not in `finally`, a failed check would leave the test row behind.
- **What I implemented:** The `events` table with `id` and `created_at`, and `test/events.integration.test.ts`, written with guidance.
- **What I tested and what the test proves:** Ran the migration down and up again, then `npm test`: 6 test files and 7 tests passed. The new test proves the table exists and PostgreSQL fills in a UUID `id` and a `created_at` date. It does not prove event ingestion, idempotency, or transactions, which are not built yet.
- **Interview questions:** Why use migrations instead of creating tables by hand; whether passing tests prove the `events` table is correct; whether to edit an old migration or create a new one.
- **My answers / gaps to revise:** Correctly said that `migrate:up` skips a migration that has already run, and that the original 6 tests would still pass without the `events` table. Revise: explain in my own words why we use migrations and why cleanup goes in `finally`; a waiting request needs only one free pool connection, not all 10; an unfinished transaction must be rolled back before its connection is released.
- **Revision date:** 2026-12-17
