```markdown
# Relay

**A commitment ledger for teams that keep losing track of what they promised.**

Relay reads the messages your team already sends — email, Slack, WhatsApp, a pasted conversation — pulls out every promise someone made ("I'll send the docs tomorrow," "the tech will come Friday," "we'll refund you next week"), and turns each one into a tracked commitment with an owner, a deadline, and a paper trail.

When a promise goes quiet, Relay knows. When it's kept, Relay can prove it.

---

## Why this exists

Every tool out there tracks tasks people *deliberately create*. Nobody tracks the promises people *casually make and forget*.

That gap is expensive. A client leaves because the refund never came. A deal dies because the follow-up got buried under three other threads. The technician who was supposed to show up Friday didn't, and nobody noticed until Monday.

The promises live in conversations. The follow-ups live in someone's head. The accountability lives nowhere. Relay is the system whose entire job is to own that handoff.

I didn't build another task manager. I built the missing layer between the message and the outcome.

---

## What it actually does

```
"I'll send the signed contract by Thursday."
        │
        ▼
  ┌─────────────────┐
  │  Extraction      │  LLM reads the message, returns structured JSON:
  │                  │  { promisor, promisee, action, dueAt, confidence, quote }
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Trust layer     │  Below 0.85 confidence? Goes to a review queue.
  │                  │  A human approves or dismisses. No surprise tracking.
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Commitment      │  State machine. Append-only event log.
  │  ledger          │  Every transition is auditable, forever.
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Reminders &     │  Fires 24h before, at deadline, then escalates
  │  escalation      │  to a manager. Deadlines pass → OVERDUE, not forgotten.
  └────────┬────────┘
           │
           ▼
  ┌─────────────────┐
  │  Verification    │  Did the promise get kept? Later message in thread
  │                  │  says "attached" / "done"? Explicit click? Deadline?
  └─────────────────┘
```

The loop closes. That's the whole point.

---

## Design decisions (and why)

These are the choices that separate Relay from a weekend prototype. If you're reviewing this repo, this section is the one I'd want you to read.

**Human-in-the-loop is not optional.**
An LLM that silently tracks the wrong things is worse than no tracking at all. Every commitment below 0.85 confidence goes to a review queue. The user sees the exact source quote, the proposed owner, the proposed deadline, and hits approve or dismiss. That review feedback becomes labeled training data for the eval harness. Trust is a feature, not an afterthought.

**Append-only events, not mutable status columns.**
`CommitmentEvent` rows are never updated and never deleted. The current status is derived from the event sequence. This means the timeline is always truthful, disputes are resolvable by looking at history, and "who changed this and when" is a query, not a guess. It's the same pattern you'd use for financial ledgers, and commitments deserve the same rigor.

**Every state change goes through one function.**
`transition(commitmentId, toStatus, actorId, payload)` is the only way a commitment moves. It validates the transition against a table, writes the event, and emits a domain event atomically. There is no code path that updates `status` directly. When you have one chokepoint, you get audit logs for free and bugs get caught at the boundary instead of in production.

**The LLM is a dependency, not the architecture.**
`LLMProvider` is an interface. OpenAI is one implementation. If a better model ships tomorrow, or a customer demands on-prem inference, or costs spike, I swap one file. The system prompt returns strict JSON, validated by Zod before it touches the database. The model is replaceable. The state machine is not.

**Relative dates are resolved against the message, never against "now."**
"I'll send it tomorrow" sent on a Tuesday means Wednesday. If the message was ingested a week late, resolving "tomorrow" against ingestion time produces a deadline in the past. Every date resolver takes an anchor timestamp — the message's `sentAt` — and refuses to produce dates before the anchor. This is the kind of bug that makes users distrust a product instantly, and it's cheap to prevent.

**Idempotency everywhere.**
`Message` has a unique constraint on `(organizationId, channel, externalId)`. Connectors can retry, webhooks can fire twice, sync jobs can overlap — the second write is a no-op. The reminder scheduler uses deterministic job IDs (`rem-{commitmentId}-{escalation}`), so re-scheduling cancels the old job instead of duplicating it.

---

## The hard parts

I want to be honest about what was genuinely difficult, because that's usually where the interesting engineering lives.

**Extraction precision vs. recall.**
An LLM told to "find commitments" will find commitments in "I'll think about it" and "we should catch up sometime." False positives destroy trust faster than false negatives. The solution is a two-tier pipeline: a cheap regex prefilter eliminates roughly 80% of messages for free, then the LLM runs on the remainder with a strict schema and a required exact quote. Anything under 0.85 confidence goes to the review queue. I maintain a labeled eval set (200 messages, hand-annotated) and report precision/recall per model version. See `src/extraction` and `src/eval`.

**Verification is genuinely unsolved.**
How do you know a commitment was kept? Three signals, in priority order: (1) the promisor or promisee explicitly marks it done, (2) a later message in the same thread contains fulfillment language ("attached," "sent," "processed") near the commitment's object, (3) the deadline passes. Signals 1 and 3 are reliable. Signal 2 is a heuristic and I treat it as such — it fires only above 0.8 confidence and the event log records it as `via: "auto"` so a reviewer can see it was inferred, not confirmed. I'd rather under-detect fulfillment than falsely close a commitment.

**Reminder correctness under failure.**
BullMQ jobs can be delayed, workers can crash mid-job, and a commitment can be fulfilled between scheduling and firing. The worker checks the commitment's current status before sending anything. If it's already `FULFILLED` or `CANCELLED`, the job exits silently. If the job itself fails, it retries with exponential backoff up to 3 times, then lands in a dead-letter state. Reminders are annoying when they're wrong and invisible when they're missing — the only safe design is to make both failure modes loud.

---

## Architecture

Modular monolith. One deployable, one Postgres, one Redis, fifteen modules with clean boundaries. Microservices would have added operational complexity without solving any problem this product actually has.

| # | Module | Path | Status |
|---|--------|------|--------|
| 1 | Auth & Multi-tenancy | `src/auth` | ✅ |
| 2 | Ingestion | `src/ingest` | ✅ manual; Gmail/Slack connectors stubbed |
| 3 | Extraction Pipeline | `src/extraction` | ✅ |
| 4 | Commitment Ledger | `src/domain` | ✅ with tests |
| 5 | Audit / Event Log | `src/audit` | ✅ append-only |
| 6 | Review Queue | `src/review` | ✅ |
| 7 | Verification | `src/verification` | ✅ heuristic |
| 8 | Reminders & Escalation | `src/reminders`, `src/workers` | ✅ BullMQ |
| 9 | Notifications | `src/notify` | ✅ pluggable |
| 10 | Analytics | `src/analytics` | ✅ |
| 11 | Entity Resolution | `src/resolution` | ✅ |
| 12 | LLM Abstraction | `src/llm` | ✅ provider-agnostic |
| 13 | Observability | `src/core` | ✅ structured JSON logs |
| 14 | API Gateway | `src/routes`, `src/server.ts` | ✅ |
| 15 | Integrations | `src/ingest/connector.registry.ts` | ✅ registry; OAuth flow TODO |

### Stack

- **Runtime:** Node 20, TypeScript strict mode
- **API:** Express (deliberately boring — this is not the interesting part)
- **DB:** Postgres 16 via Prisma. Schema-first, migrations checked in.
- **Queue:** BullMQ + Redis. Reminders and overdue sweeps.
- **LLM:** OpenAI `gpt-4o-mini` behind a provider interface. Cheap, fast, and accurate enough for structured extraction. Easily swapped.
- **Tests:** Vitest. State machine transitions are covered; extraction has an eval harness.

---

## Running it

```bash
# 1. Boot dependencies
docker compose up -d

# 2. Install
npm install

# 3. Set up env
cp .env.example .env
# Fill in OPENAI_API_KEY and JWT_SECRET

# 4. Migrate and seed
npx prisma generate
npm run migrate
npm run seed

# 5. Run (two terminals)
npm run dev       # API on :4000
npm run worker    # Reminder worker
```

### Try the loop

```bash
# Ingest a message containing a promise
curl -X POST http://localhost:4000/api/ingest/manual \
  -H "Authorization: Bearer <token>" \
  -H "x-org-id: org_demo" \
  -H "Content-Type: application/json" \
  -d '{"body":"I'"'"'ll send the signed documents by Thursday."}'

# Review what was extracted
curl http://localhost:4000/api/review -H "x-org-id: org_demo" -H "Authorization: Bearer <token>"

# Approve it
curl -X POST http://localhost:4000/api/review/<id>/approve \
  -H "x-org-id: org_demo" -H "Authorization: Bearer <token>"

# See the audit trail
curl http://localhost:4000/api/commitments/<id>/timeline \
  -H "x-org-id: org_demo" -H "Authorization: Bearer <token>"

# Watch the numbers
curl http://localhost:4000/api/analytics/overview \
  -H "x-org-id: org_demo" -H "Authorization: Bearer <token>"
```

Seed credentials: `owner@acme.test` / `password` / org `org_demo`.

---

## What's built vs. what's stubbed

I'd rather you know exactly where the edges are than discover them in an interview.

**Fully working end-to-end:**
Multi-tenant auth with RBAC. Manual message ingest → LLM extraction with confidence gating → review queue → commitment creation → append-only event log → reminder scheduling → overdue sweep → analytics. The whole loop runs on the seed data without any external service beyond Postgres, Redis, and OpenAI.

**Interface defined, implementation stubbed:**
Gmail, Outlook, Slack, and WhatsApp connectors. The `Connector` interface is fixed (`pull(orgId, cursor) → { messages, nextCursor }`), and the normalizer accepts the unified message shape. Filling in a connector means implementing OAuth token exchange, incremental sync using `syncCursor`, and rate-limit handling — real work, but scoped work, with no refactoring required.

**Email and Slack notification channels:**
Both are registered as pluggable channels with `send()` stubs. Wiring Resend or a Slack webhook is an afternoon.

**Frontend:**
Not in this repo. The API contract is stable and documented above. I built this as the backend-first foundation because the state machine and verification logic are the parts that matter — the UI is the layer on top.

---

## Repo tour

If you have five minutes, read these in order:

1. **`prisma/schema.prisma`** — the data model. Every field has a reason.
2. **`src/domain/state-machine.ts`** — the transition table. Small, complete, tested.
3. **`src/audit/audit.service.ts`** — the single choke point for state changes.
4. **`src/extraction/extractor.ts`** — the ingest-to-commitment pipeline.
5. **`src/verification/verifier.ts`** — where the honest heuristics live.
6. **`src/reminders/scheduler.ts`** — reminder correctness under failure.

The rest is glue.

---

## What I'd build next

If I had another two weeks:

- **Gmail connector, fully wired.** The single most requested integration. `users.messages.list` + `users.messages.get`, cursor stored per-integration, OAuth refresh handled in a service.
- **The eval harness in CI.** Right now the labeled set is a script. It should run on every PR that touches the extraction prompt, with a threshold that fails the build if precision drops below 0.90.
- **Dispute resolution UI.** The `DISPUTED` state exists in the machine but has no surface. Real-world promises get contested, and the product needs to handle that gracefully.
- **On-prem LLM option.** Some customers will not send their email through OpenAI. An `OllamaProvider` implementing the same interface is maybe 40 lines and doubles the addressable market.

The pieces that are hard are built. The pieces that are tedious are stubbed. That's the right tradeoff for a foundation.

---

## License

MIT. Use it, fork it, break it, tell me what I got wrong.

---

*Built because the most expensive thing in a service business is a promise nobody tracked.*
```
