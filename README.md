# Relay

```{=html}
<p align="center">
```
`<strong>`{=html}Turn promises buried in conversations into accountable
commitments.`</strong>`{=html}
```{=html}
</p>
```
```{=html}
<p align="center">
```
Relay is a commitment-tracking backend that detects promises in everyday
messages, assigns ownership and deadlines, and follows them through to
completion---with human review, reminders, and an auditable history.
```{=html}
</p>
```
```{=html}
<p align="center">
```
`<a href="https://github.com/OWNER/REPO">`{=html}`<img src="https://img.shields.io/badge/status-in%20development-orange" alt="Project status">`{=html}`</a>`{=html}
`<a href="https://github.com/OWNER/REPO/blob/main/LICENSE">`{=html}`<img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License">`{=html}`</a>`{=html}
`<img src="https://img.shields.io/badge/Node.js-20-green?logo=node.js" alt="Node.js 20">`{=html}
`<img src="https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript" alt="TypeScript strict mode">`{=html}
`<img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql" alt="PostgreSQL 16">`{=html}
`<img src="https://img.shields.io/badge/Redis-queue-red?logo=redis" alt="Redis">`{=html}
`<img src="https://img.shields.io/badge/Tests-Vitest-6E9F18?logo=vitest" alt="Vitest">`{=html}
```{=html}
</p>
```

------------------------------------------------------------------------

## The problem

Teams make commitments constantly---in email threads, chats, calls, and
quick messages.

> "I'll send the signed contract by Thursday."
>
> "The technician will come Friday."
>
> "We'll process your refund next week."

These promises are easy to miss. Most task tools track work someone
intentionally created, but commitments often happen casually inside
conversations and never become tasks.

Relay bridges that gap. It turns conversational promises into
structured, reviewable commitments so teams can see **who promised what,
to whom, by when, and whether it was fulfilled.**

## How Relay works

``` mermaid
flowchart TD
    A[Incoming message] --> B[Candidate detection]
    B --> C[LLM extraction]
    C --> D{Confidence >= 0.85?}
    D -- Yes --> E[Create commitment]
    D -- No --> F[Human review queue]
    F --> G{Approve?}
    G -- Yes --> E
    G -- No --> H[Dismiss candidate]
    E --> I[Append event to ledger]
    I --> J[Schedule reminders]
    J --> K[Deadline & verification]
    K --> L[Fulfilled / Overdue / Escalated]
```

1.  **Ingest** --- Receive messages through manual ingestion or a
    connector.
2.  **Detect & extract** --- A lightweight prefilter identifies likely
    promise-containing messages. The LLM extracts structured commitment
    data.
3.  **Review** --- Low-confidence candidates are sent to a human review
    queue rather than silently tracked.
4.  **Record** --- Approved commitments enter the ledger, with changes
    represented by immutable events.
5.  **Remind** --- Background jobs send reminders before and at
    deadlines, and escalate overdue commitments.
6.  **Verify** --- Explicit confirmation is preferred. Message-based
    fulfillment detection is treated as a heuristic.

## Features

-   **Commitment extraction:** identify the promisor, promisee, action,
    deadline, source quote, and confidence.
-   **Confidence-based review:** candidates below the `0.85` threshold
    require review.
-   **Auditable history:** append-only commitment events provide a
    timeline of state changes.
-   **Controlled state transitions:** all status changes pass through a
    single transition function.
-   **Reminder scheduling:** reminders, deadline checks, overdue sweeps,
    and escalation jobs run through BullMQ.
-   **Fulfillment verification:** explicit confirmation and cautious
    message-based heuristics.
-   **Multi-tenancy & RBAC:** organization-scoped access and role-based
    permissions.
-   **Idempotent ingestion:** duplicate message delivery is guarded by a
    unique message key.
-   **LLM provider abstraction:** the extraction layer is not tied to
    one model provider.
-   **Analytics:** overview endpoints expose commitment metrics.
-   **Structured logs:** JSON logs support operational visibility.

## Architecture

Relay is a **modular monolith**: one backend application, a PostgreSQL
database, and Redis-backed workers. Modules have defined boundaries
without the operational overhead of microservices.

``` mermaid
flowchart LR
    Client[API Client] --> API[Express API]
    API --> Auth[Auth & Tenant Context]
    API --> Ingest[Ingestion]
    Ingest --> Extract[Extraction Pipeline]
    Extract --> Review[Review Queue]
    Review --> Domain[Commitment Domain]
    Domain --> Audit[Append-only Event Log]
    Domain --> Scheduler[Reminder Scheduler]
    Scheduler --> Redis[(Redis / BullMQ)]
    Redis --> Worker[Background Worker]
    Worker --> Notify[Notification Channels]
    API --> DB[(PostgreSQL / Prisma)]
    Domain --> DB
    Audit --> DB
```

### Technology stack

  Layer           Technology             Purpose
  --------------- ---------------------- -----------------------------------------
  Runtime         Node.js 20             Backend runtime
  Language        TypeScript (strict)    Type-safe application code
  API             Express                HTTP API
  Database        PostgreSQL 16          Persistent storage
  ORM             Prisma                 Schema, migrations, and database access
  Queue           BullMQ                 Reminder and background jobs
  Queue backend   Redis                  Job storage and processing
  LLM             OpenAI `gpt-4o-mini`   Structured commitment extraction
  Validation      Zod                    Validate model output
  Testing         Vitest                 Unit and workflow tests

## Project structure

``` text
src/
├── auth/          # Authentication, tenancy, and access control
├── ingest/        # Message ingestion and connector registry
├── extraction/    # Candidate filtering and LLM extraction
├── domain/        # Commitment rules and state machine
├── audit/         # Append-only event history
├── review/        # Human review workflows
├── verification/  # Fulfillment detection
├── reminders/     # Reminder scheduling
├── workers/       # BullMQ background workers
├── notify/        # Notification channel abstractions
├── analytics/     # Metrics and overview endpoints
├── resolution/    # Entity resolution
├── llm/          # LLM provider abstraction
├── core/         # Shared infrastructure and logging
├── routes/        # API routes
└── server.ts      # Application entry point

prisma/
└── schema.prisma  # Data model
```

## Getting started

### Prerequisites

Install the following before running Relay locally:

-   Node.js 20
-   npm
-   Docker and Docker Compose
-   An OpenAI API key

### 1. Start infrastructure

Start PostgreSQL and Redis using Docker Compose:

``` bash
docker compose up -d
```

### 2. Install dependencies

``` bash
npm install
```

### 3. Configure environment variables

Create your local environment file from the example:

``` bash
cp .env.example .env
```

Add the required values to `.env`:

``` env
OPENAI_API_KEY=your_openai_api_key
JWT_SECRET=replace_with_a_long_random_secret
```

Keep your real credentials out of version control. Never commit `.env`.

### 4. Prepare the database

Generate the Prisma client, run migrations, and seed development data:

``` bash
npx prisma generate
npm run migrate
npm run seed
```

### 5. Start the application

Run the API and background worker in separate terminals:

``` bash
npm run dev
```

``` bash
npm run worker
```

The API is expected to be available at `http://localhost:4000`.

> Check your package scripts and `.env.example` for any additional
> environment variables required by your local configuration.

## Try the commitment workflow

The following example shows the intended manual-ingestion workflow.
Replace `<token>` and `<id>` with valid values for your environment.

### 1. Ingest a message

``` bash
curl -X POST http://localhost:4000/api/ingest/manual \
  -H "Authorization: Bearer <token>" \
  -H "x-org-id: org_demo" \
  -H "Content-Type: application/json" \
  -d '{"body":"I will send the signed documents by Thursday."}'
```

### 2. View candidates awaiting review

``` bash
curl http://localhost:4000/api/review \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

### 3. Approve a candidate

``` bash
curl -X POST http://localhost:4000/api/review/<id>/approve \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

### 4. Inspect its timeline

``` bash
curl http://localhost:4000/api/commitments/<id>/timeline \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

### 5. View analytics

``` bash
curl http://localhost:4000/api/analytics/overview \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

> Development seed credentials are described in the seed configuration.
> Use only local, disposable credentials---never expose seeded accounts
> in a deployed environment.

## Core design principles

### Human review is a trust mechanism

Automatic extraction is useful, but false positives can quickly make a
commitment tracker noisy. Relay routes candidates below `0.85`
confidence to a review queue, showing the source quote and proposed
fields so a person can approve or dismiss them.

### Events are append-only

Commitment history is represented by events rather than overwritten
records. The current state can be derived from the event sequence,
preserving an audit trail of what happened and when.

### One transition path

Commitment status changes go through a centralized transition function.
It validates permitted transitions, records the event, and emits domain
events---avoiding scattered status updates.

### The LLM is replaceable

The extraction pipeline depends on an `LLMProvider` interface, not
directly on one vendor. Model output is schema-validated before being
used by the application.

### Resolve relative dates from the message

Dates such as "tomorrow" are interpreted relative to the message's sent
timestamp, not the time Relay happens to ingest it. This prevents
delayed imports from shifting deadlines.

### Design for retries

Message ingestion uses unique external message identifiers, and reminder
jobs use deterministic IDs to avoid duplicate processing when requests
or jobs are retried.

## Extraction quality & evaluation

Commitment extraction is a precision-sensitive problem. Phrases such as
"we should catch up sometime" should not become tracked commitments.

Relay's extraction pipeline uses:

-   A regex-based prefilter to reduce unnecessary LLM calls.
-   Structured output with schema validation.
-   A required source quote to keep extracted commitments grounded.
-   Confidence gating and a human review queue.
-   A labeled evaluation set to track extraction precision and recall
    across model changes.

The project describes an evaluation set of 200 hand-annotated messages.
Metrics should be re-run when prompts, models, or extraction logic
change.

## Reminder and verification behavior

Reminder jobs are designed to account for worker failures and changing
commitment status:

-   Reminders are scheduled before and at the deadline, with escalation
    for overdue items.
-   Workers check current status before sending notifications.
-   Fulfilled or cancelled commitments should not receive stale
    reminders.
-   Failed jobs retry with exponential backoff, up to the configured
    limit, before being moved to a dead-letter state.
-   Explicit user confirmation is preferred over automatic fulfillment
    inference.

Message-based fulfillment detection is heuristic. It should not be
treated as proof unless confirmed by an authorized user.

## Modules & implementation status

  ------------------------------------------------------------------------------------
  Module                  Location                             Status
  ----------------------- ------------------------------------ -----------------------
  Authentication &        `src/auth`                           Implemented
  multi-tenancy                                                

  Manual ingestion        `src/ingest`                         Implemented

  Gmail / Slack           `src/ingest`                         Stubbed
  connectors                                                   

  Extraction pipeline     `src/extraction`                     Implemented

  Commitment ledger       `src/domain`                         Implemented with tests

  Audit / event log       `src/audit`                          Append-only

  Review queue            `src/review`                         Implemented

  Verification            `src/verification`                   Heuristic

  Reminders & escalation  `src/reminders`, `src/workers`       BullMQ jobs

  Notifications           `src/notify`                         Channel stubs

  Analytics               `src/analytics`                      Implemented

  Entity resolution       `src/resolution`                     Implemented

  LLM abstraction         `src/llm`                            Provider interface

  Observability           `src/core`                           Structured logs

  API                     `src/routes`, `src/server.ts`        Implemented

  Integrations / OAuth    `src/ingest/connector.registry.ts`   Registry; OAuth TODO
  ------------------------------------------------------------------------------------

## What's implemented and what's not

### Working foundation

The backend workflow is implemented end-to-end for manual ingestion:
authentication and tenant context, extraction, confidence-based review,
commitment creation, event history, reminders, overdue sweeps, and
analytics. It runs with the required infrastructure and an OpenAI API
key.

### Planned integration work

The connector interfaces are defined, but Gmail, Outlook, Slack, and
WhatsApp integrations are not fully wired. Production connectors still
require OAuth/token management, incremental synchronization, cursor
persistence, and rate-limit handling.

Notification channel implementations for email and Slack are also stubs.
The frontend is not included in this repository; Relay is currently
backend-first.

## API overview

  ---------------------------------------------------------------------------------
  Endpoint                          Method                  Purpose
  --------------------------------- ----------------------- -----------------------
  `/api/ingest/manual`              `POST`                  Submit a message for
                                                            extraction

  `/api/review`                     `GET`                   List candidates for
                                                            review

  `/api/review/:id/approve`         `POST`                  Approve a candidate

  `/api/commitments/:id/timeline`   `GET`                   Retrieve commitment
                                                            event history

  `/api/analytics/overview`         `GET`                   View summary analytics
  ---------------------------------------------------------------------------------

All endpoint examples assume the appropriate authentication token and
organization context. Consult the route implementation for request
validation and exact response schemas.

## Repository reading guide

Want to understand the code quickly? Start here:

1.  `prisma/schema.prisma` --- data model and relationships.
2.  `src/domain/state-machine.ts` --- commitment states and allowed
    transitions.
3.  `src/audit/audit.service.ts` --- event recording and audit trail.
4.  `src/extraction/extractor.ts` --- extraction pipeline.
5.  `src/verification/verifier.ts` --- fulfillment detection heuristics.
6.  `src/reminders/scheduler.ts` --- reminder scheduling logic.

These files contain the core decisions. The remaining modules connect
the workflow together.

## Roadmap

-   [ ] Complete Gmail integration and incremental sync.
-   [ ] Add extraction evaluation to CI with quality thresholds.
-   [ ] Build a dispute-resolution interface for the `DISPUTED` state.
-   [ ] Add an on-prem/local LLM provider (for example, an Ollama-backed
    implementation).
-   [ ] Implement email and Slack notification delivery.
-   [ ] Build a frontend for reviewing, tracking, and resolving
    commitments.

## Contributing

Contributions, bug reports, and ideas are welcome.

1.  Fork the repository.
2.  Create a branch for your change.
3.  Make your changes and add or update tests.
4.  Run the project's checks locally.
5.  Open a pull request with a clear description of the change.

For significant changes, open an issue first to discuss the approach.

## Security

-   Do not commit `.env` files, credentials, API keys, access tokens, or
    real message data.
-   Use synthetic or anonymized messages for development and tests.
-   Keep organization boundaries enforced in every request and
    background job.
-   Treat extracted model output as untrusted until validated and
    approved.

If you discover a security issue, please avoid posting sensitive exploit
details publicly. Contact the repository maintainers privately.

## License

Relay is released under the **MIT License**. See [`LICENSE`](LICENSE)
for details.

------------------------------------------------------------------------

```{=html}
<p align="center">
```
`<em>`{=html}Built because the most expensive thing in a service
business is a promise nobody tracked.`</em>`{=html}
```{=html}
</p>
```
