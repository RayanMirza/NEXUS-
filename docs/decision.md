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

_No feature-specific decisions recorded yet._
