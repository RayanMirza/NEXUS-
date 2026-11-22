# NEXUS

**Reliable Multi-Agent Workflow and Event Processing Platform**

NEXUS is a planned backend and agentic workflow platform designed to make multi-agent workflows reliable under duplicate delivery, concurrency, and failure. AI plans and investigates; deterministic backend logic protects correctness; humans authorize sensitive actions.

> **Status: planned / not yet verified.** Do not describe a feature as implemented or tested until the code exists and the relevant tests have actually passed.

## Documentation

- [`AGENTS.md`](./AGENTS.md) — coding-agent rules and working agreement.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — architecture, invariants, data flow, stack, and phases.
- [`docs/PLAYBOOK.md`](./docs/PLAYBOOK.md) — release gates, dates, demos, drills, and interview mode.
- [`docs/decisions.md`](./docs/decisions.md) — approved decisions and trade-offs.
- [`docs/learning.md`](./docs/learning.md) — concepts learned and interview revision notes.

## Fixed stack

### v1

TypeScript (strict mode), Node.js, Express, PostgreSQL, Redis Streams, Docker Compose, and Vitest.

### v2/v3

OpenAI and LangGraph.js, subject to the architecture evaluation and user approval described in `AGENTS.md` and `docs/ARCHITECTURE.md`.

## Core correctness rules

- PostgreSQL is the source of truth; Redis only transports work.
- `XACK` only after the database commit.
- Task claims use an atomic database update.
- No database locks or transactions during LLM or network calls.
- Promise at-least-once delivery and test idempotent processing. Never claim exactly-once execution.
- AI output and tool calls are untrusted; backend code enforces authorization and invariants.

## Releases

- Phase 1: Foundation — November 28, 2026.
- Phase 2: Events and idempotency — December 12, 2026.
- Phase 3: Workers, retries, and DLQ — December 24, 2026 (internal target).
- v1 hard date — January 9, 2027.
- v2 — January 21, 2027.
- v3 — January 31, 2027.

All v1–v3 scope is mandatory. See `docs/PLAYBOOK.md` for exit criteria and demo proof. Dates are targets, not permission to skip tests or reduce scope.

## Local development

Run and test commands will be added after the project is initialized and the exact scripts have been verified. Do not copy assumed commands into this README or claim infrastructure is running without checking it.

Expected local infrastructure command after a valid Compose configuration exists:

```bash
docker compose up -d
```

## Current status

- Release: v1
- Phase: Phase 1 — Foundation
- Run command: pending implementation and verification
- Test command: pending implementation and verification
- Infrastructure: not yet verified
- Modules: none recorded yet

## License

Not yet specified.
