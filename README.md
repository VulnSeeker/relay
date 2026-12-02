
<div align="center">

# 🔗 Relay

**Turn promises buried in conversations into accountable commitments.**

[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com)

*Relay is a commitment-tracking backend that detects promises in everyday messages, assigns ownership and deadlines, and follows them through to completion—with human review, reminders, and an auditable history.*

</div>

---

## 📖 Table of Contents
- [The Problem](#-the-problem)
- [How Relay Works](#-how-relay-works)
- [Features](#-features)
- [Architecture](#-architecture)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Try the Workflow](#-try-the-commitment-workflow)
- [Core Design Principles](#-core-design-principles)
- [Modules & Status](#-modules--implementation-status)
- [API Overview](#-api-overview)
- [Roadmap](#-roadmap)
- [Contributing & Security](#-contributing)

---

## 🚨 The Problem

Teams make commitments constantly—in email threads, chats, calls, and quick messages.

> *"I'll send the signed contract by Thursday."*
> 
> *"The technician will come Friday."*
> 
> *"We'll process your refund next week."*

These promises are easy to miss. Most task tools track work someone intentionally created, but commitments often happen casually inside conversations and never become tasks.

**Relay bridges that gap.** It turns conversational promises into structured, reviewable commitments so teams can see **who promised what, to whom, by when, and whether it was fulfilled.**

---

## ⚙️ How Relay Works

```mermaid
flowchart TD
    A["Incoming message"] --> B["Candidate detection"]
    B --> C["LLM extraction"]
    C --> D{"Confidence >= 0.85?"}
    D -- Yes --> E["Create commitment"]
    D -- No --> F["Human review queue"]
    F --> G{"Approve?"}
    G -- Yes --> E
    G -- No --> H["Dismiss candidate"]
    E --> I["Append event to ledger"]
    I --> J["Schedule reminders"]
    J --> K["Deadline & verification"]
    K --> L["Fulfilled / Overdue / Escalated"]

    style A fill:#f9f9f9,stroke:#333,stroke-width:2px
    style D fill:#ffebee,stroke:#c62828,stroke-width:2px
    style G fill:#ffebee,stroke:#c62828,stroke-width:2px
    style L fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
```

1. **Ingest** — Receive messages through manual ingestion or a connector.
2. **Detect & Extract** — A lightweight prefilter identifies likely promise-containing messages. The LLM extracts structured commitment data.
3. **Review** — Low-confidence candidates are sent to a human review queue rather than silently tracked.
4. **Record** — Approved commitments enter the ledger, with changes represented by immutable events.
5. **Remind** — Background jobs send reminders before and at deadlines, and escalate overdue commitments.
6. **Verify** — Explicit confirmation is preferred. Message-based fulfillment detection is treated as a heuristic.

---

## ✨ Features

- **Commitment extraction:** Identify the promisor, promisee, action, deadline, source quote, and confidence.
- **Confidence-based review:** Candidates below the `0.85` threshold require human review.
- **Auditable history:** Append-only commitment events provide a timeline of state changes.
- **Controlled state transitions:** All status changes pass through a single transition function.
- **Reminder scheduling:** Reminders, deadline checks, overdue sweeps, and escalation jobs run through BullMQ.
- **Fulfillment verification:** Explicit confirmation and cautious message-based heuristics.
- **Multi-tenancy & RBAC:** Organization-scoped access and role-based permissions.
- **Idempotent ingestion:** Duplicate message delivery is guarded by a unique message key.
- **LLM provider abstraction:** The extraction layer is not tied to one model provider.
- **Analytics:** Overview endpoints expose commitment metrics.
- **Structured logs:** JSON logs support operational visibility.

---

## 🏗 Architecture

Relay is a **modular monolith**: one backend application, a PostgreSQL database, and Redis-backed workers. Modules have defined boundaries without the operational overhead of microservices.

```mermaid
flowchart LR
    Client["API Client"] --> API["Express API"]
    
    API --> Auth["Auth & Tenant Context"]
    API --> Ingest["Ingestion"]
    Ingest --> Extract["Extraction Pipeline"]
    Extract --> Review["Review Queue"]
    Review --> Domain["Commitment Domain"]
    
    Domain --> Audit["Append-only Event Log"]
    Domain --> Scheduler["Reminder Scheduler"]
    
    Scheduler --> Redis[("Redis / BullMQ")]
    Redis --> Worker["Background Worker"]
    Worker --> Notify["Notification Channels"]
    
    API --> DB[("PostgreSQL / Prisma")]
    Domain --> DB
    Audit --> DB

    style Client fill:#4F46E5,color:#fff
    style API fill:#0f172a,color:#fff
    style DB fill:#316192,color:#fff
    style Redis fill:#DC382D,color:#fff
```

---

## 🛠 Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | Node.js 20 | Backend runtime |
| **Language** | TypeScript (strict) | Type-safe application code |
| **API** | Express | HTTP API |
| **Database** | PostgreSQL 16 | Persistent storage |
| **ORM** | Prisma | Schema, migrations, and database access |
| **Queue** | BullMQ | Reminder and background jobs |
| **Queue Backend**| Redis | Job storage and processing |
| **LLM** | OpenAI `gpt-4o-mini` | Structured commitment extraction |
| **Validation** | Zod | Validate model output |
| **Testing** | Vitest | Unit and workflow tests |

---

## 📂 Project Structure

```text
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
├── llm/           # LLM provider abstraction
├── core/          # Shared infrastructure and logging
├── routes/        # API routes
└── server.ts      # Application entry point

prisma/
└── schema.prisma  # Data model
```

---

## 🚀 Getting Started

### Prerequisites
Install the following before running Relay locally:
- Node.js 20
- npm
- Docker and Docker Compose
- An OpenAI API key

### 1. Start infrastructure
Start PostgreSQL and Redis using Docker Compose:
```bash
docker compose up -d
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create your local environment file from the example:
```bash
cp .env.example .env
```
Add the required values to `.env`:
```env
OPENAI_API_KEY=your_openai_api_key
JWT_SECRET=replace_with_a_long_random_secret
```
*Keep your real credentials out of version control. Never commit `.env`.*

### 4. Prepare the database
Generate the Prisma client, run migrations, and seed development data:
```bash
npx prisma generate
npm run migrate
npm run seed
```

### 5. Start the application
Run the API and background worker in separate terminals:
```bash
npm run dev
```
```bash
npm run worker
```
The API is expected to be available at `http://localhost:4000`.

---

## 🧪 Try the Commitment Workflow

### 1. Ingest a message
```bash
curl -X POST http://localhost:4000/api/ingest/manual \
  -H "Authorization: Bearer <token>" \
  -H "x-org-id: org_demo" \
  -H "Content-Type: application/json" \
  -d '{"body":"I will send the signed documents by Thursday."}'
```

### 2. View candidates awaiting review
```bash
curl http://localhost:4000/api/review \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

### 3. Approve a candidate
```bash
curl -X POST http://localhost:4000/api/review/<id>/approve \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

### 4. Inspect its timeline
```bash
curl http://localhost:4000/api/commitments/<id>/timeline \
  -H "x-org-id: org_demo" \
  -H "Authorization: Bearer <token>"
```

---

## 🧠 Core Design Principles

*   **Human review is a trust mechanism:** Automatic extraction is useful, but false positives can quickly make a commitment tracker noisy. Relay routes candidates below `0.85` confidence to a review queue, showing the source quote and proposed fields so a person can approve or dismiss them.
*   **Events are append-only:** Commitment history is represented by events rather than overwritten records. The current state can be derived from the event sequence, preserving an audit trail of what happened and when.
*   **One transition path:** Commitment status changes go through a centralized transition function. It validates permitted transitions, records the event, and emits domain events—avoiding scattered status updates.
*   **The LLM is replaceable:** The extraction pipeline depends on an `LLMProvider` interface, not directly on one vendor. Model output is schema-validated before being used by the application.
*   **Resolve relative dates from the message:** Dates such as "tomorrow" are interpreted relative to the message's sent timestamp, not the time Relay happens to ingest it. This prevents delayed imports from shifting deadlines.
*   **Design for retries:** Message ingestion uses unique external message identifiers, and reminder jobs use deterministic IDs to avoid duplicate processing when requests or jobs are retried.

---

## 📊 Modules & Implementation Status

| Module | Location | Status |
| :--- | :--- | :--- |
| **Authentication & multi-tenancy** | `src/auth` | ✅ Implemented |
| **Manual ingestion** | `src/ingest` | ✅ Implemented |
| **Gmail / Slack connectors** | `src/ingest` | 🚧 Stubbed |
| **Extraction pipeline** | `src/extraction` | ✅ Implemented |
| **Commitment ledger** | `src/domain` | ✅ Implemented with tests |
| **Audit / event log** | `src/audit` | ✅ Append-only |
| **Review queue** | `src/review` | ✅ Implemented |
| **Verification** | `src/verification` | ⚠️ Heuristic |
| **Reminders & escalation** | `src/reminders`, `src/workers` | ✅ BullMQ jobs |
| **Notifications** | `src/notify` | 🚧 Channel stubs |
| **Analytics** | `src/analytics` | ✅ Implemented |
| **Entity resolution** | `src/resolution` | ✅ Implemented |
| **LLM abstraction** | `src/llm` | ✅ Provider interface |
| **Observability** | `src/core` | ✅ Structured logs |
| **API** | `src/routes`, `src/server.ts` | ✅ Implemented |
| **Integrations / OAuth** | `src/ingest/connector.registry.ts` | ⚠️ Registry; OAuth TODO |

---

## 📡 API Overview

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/ingest/manual` | `POST` | Submit a message for extraction |
| `/api/review` | `GET` | List candidates for review |
| `/api/review/:id/approve` | `POST` | Approve a candidate |
| `/api/commitments/:id/timeline` | `GET` | Retrieve commitment event history |
| `/api/analytics/overview` | `GET` | View summary analytics |

*All endpoint examples assume the appropriate authentication token and organization context.*

---

## 📚 Repository Reading Guide
Want to understand the code quickly? Start here:
1. `prisma/schema.prisma` — Data model and relationships.
2. `src/domain/state-machine.ts` — Commitment states and allowed transitions.
3. `src/audit/audit.service.ts` — Event recording and audit trail.
4. `src/extraction/extractor.ts` — Extraction pipeline.
5. `src/verification/verifier.ts` — Fulfillment detection heuristics.
6. `src/reminders/scheduler.ts` — Reminder scheduling logic.

---

## 🗺 Roadmap

- [ ] Complete Gmail integration and incremental sync.
- [ ] Add extraction evaluation to CI with quality thresholds.
- [ ] Build a dispute-resolution interface for the `DISPUTED` state.
- [ ] Add an on-prem/local LLM provider (for example, an Ollama-backed implementation).
- [ ] Implement email and Slack notification delivery.
- [ ] Build a frontend for reviewing, tracking, and resolving commitments.

---

## 🤝 Contributing & Security

Contributions, bug reports, and ideas are welcome. Please read our `CONTRIBUTING.md` for details on our code of conduct and the process for submitting pull requests.

**Security Note:**
- Do not commit `.env` files, credentials, API keys, access tokens, or real message data.
- Use synthetic or anonymized messages for development and tests.
- Keep organization boundaries enforced in every request and background job.
- Treat extracted model output as untrusted until validated and approved.

---

## 📄 License

Relay is released under the **MIT License**. See the [LICENSE](LICENSE) file for details.

<div align="center">
  <i>Built because the most expensive thing in a service business is a promise nobody tracked.</i>
</div>
```
