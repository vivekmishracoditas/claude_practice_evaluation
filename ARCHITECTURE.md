# IncidentHub Architecture

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Status** | v1: demo built; production target proposed |
| **Inputs** | [analysis.md](analysis.md), [PRD.md](PRD.md) (decisions in Section 15) |
| **Code** | [incidenthub/](incidenthub/) (demo) |

This document describes two things:
- **Demo (as built):** the runnable MVP in `incidenthub/`, with simulated integrations.
- **Production target:** what we build next, on AWS, for the internal rollout, ready to become multi-tenant SaaS.

Each section says which is which.

---

## 1. Architecture Principles

1. **Up when production is down.** IncidentHub runs on infrastructure independent of the systems it tracks.
2. **Documentation is a by-product.** Every state change writes an append-only timeline event; postmortems are built from it.
3. **Slack-first, web-complete.** Everything works in the web app; Slack is the fast path. Losing Slack never blocks a response.
4. **Integrate, don't rebuild.** Paging, chat, email and identity come from existing tools behind adapters.
5. **Modular monolith.** One codebase, clear domain modules, separate processes only where needed (web, API, worker). Small team, fast change.
6. **Tenant-ready from day one.** Every row has `workspace_id`; every query is scoped by it.
7. **Fail visibly, retry safely.** External calls are queued, retried with backoff, idempotent, and failures shown to the IC.

---

## 2. System Context

```
                    ┌──────────────────────────────────────────────┐
  Engineers,        │                 IncidentHub                  │
  ICs, managers ───►│  Web app (Next.js)   API + Slack app   Worker  │
  (browser/phone)   │           │               │             │      │
                    │           └──────► PostgreSQL ◄─────────┘      │
                    └──────┬──────────┬──────────┬──────────┬────────┘
                           │          │          │          │
                     ┌─────▼──┐ ┌─────▼─────┐ ┌──▼───┐ ┌────▼─────┐
                     │ Slack  │ │ PagerDuty │ │ SES  │ │ SSO IdP  │
                     │        │ │ /Opsgenie │ │email │ │(OIDC/SAML)│
                     └────────┘ └───────────┘ └──────┘ └──────────┘
```

| Actor / system | Interaction |
|----------------|-------------|
| Responders, IC, Comms Lead | Web app and Slack commands |
| Managers, support, executives | Web app (read), Slack announcements, email updates |
| Slack | Slash commands, interactivity, events in; channels, messages, DMs out |
| PagerDuty / Opsgenie | Pages out; acknowledge/escalate webhooks in; on-call lookup |
| Email (Amazon SES) | Stakeholder updates, postmortem reminders, fallback notifications |
| SSO identity provider | User sign-in (OIDC/SAML), provisioning |

---

## 3. Demo vs Production at a Glance

| Concern | Demo (as built) | Production target |
|---------|-----------------|-------------------|
| Runtime | One Next.js 16 app, local | Next.js web + NestJS API + worker on AWS ECS Fargate |
| Mutations | Next.js Server Actions | REST API (`/api/v1`), called by web, Slack handlers, and webhooks |
| Storage | `data/db.json` file | Amazon RDS PostgreSQL (Multi-AZ) |
| Real-time | Client polls every 5 s (`router.refresh`) | Server-Sent Events backed by Postgres `LISTEN/NOTIFY` |
| Auth | User picker (cookie `uid`) | SSO via OIDC/SAML, session cookies, RBAC |
| Slack | Simulated timeline events | Slack app (Bolt for JS), HTTP mode |
| Paging | Simulated timeline events | PagerDuty / Opsgenie adapters |
| Email | Simulated | Amazon SES |
| Reminders | Countdown shown on page | Scheduled jobs send Slack DMs, escalate to IC |
| Audit | Timeline only | Append-only `audit_log` table |

---

## 4. Frontend

### 4.1 Stack
- **Next.js 16 (App Router) + React 19 + TypeScript.**
- **Server Components** render pages with data; **Client Components** only where interactive (user picker, update composer, live refresh).
- **Plain CSS** with CSS variables (demo). Production: same tokens, moved to CSS Modules or a small component library.

### 4.2 Routes

| Route | Purpose | Main components |
|-------|---------|-----------------|
| `/` | Incident list: open first, then resolved/closed; private incidents hidden unless invited | `Table` |
| `/incidents/new` | Declare form (title required; severity, services, private) | Server form |
| `/incidents/[id]` | Incident workspace: header, summary, updates, timeline, status, people, services, tasks | `UpdateComposer`, `AutoRefresh` |
| `/incidents/[id]/postmortem` | Postmortem editor: draft → in review → published | Server form |
| *(production)* `/admin/*` | Services, severities, templates, integrations, users | — |
| *(production)* `/reports` | KPI report (MTTR, time to first update, adoption) | — |

### 4.3 Data flow
- **Reads:** Server Components read data on the server (demo: `readDB()`; production: API client with the user's session).
- **Writes:** `<form action={serverAction}>`. Forms work without JavaScript; after a write, `revalidatePath` re-renders the page.
- **Live updates:** demo polls every 5 s and pauses while the user is typing. Production subscribes to `GET /api/v1/incidents/:id/stream` (SSE) and refreshes on events.
- **Client state:** minimal; only form drafts (e.g. update text). The server is the source of truth.

### 4.4 Code layout (demo)
```
incidenthub/src/
  app/
    layout.tsx              header + user picker
    page.tsx                incident list
    actions.ts              all server actions (mutations)
    incidents/new/page.tsx
    incidents/[id]/page.tsx
    incidents/[id]/postmortem/page.tsx
  components/               client components (UserPicker, UpdateComposer, AutoRefresh)
  lib/
    types.ts                domain types
    config.ts               users, services, severity rules
    db.ts                   JSON storage + seed
    logic.ts                permissions, templates, countdown, postmortem builder
```

---

## 5. Backend

### 5.1 Production service layout (monorepo)

```
apps/
  web/        Next.js: UI, server-rendered pages, calls API
  api/        NestJS: REST API, Slack app endpoints, integration webhooks, SSE
  worker/     Node: job processor (paging, Slack/email delivery, reminders)
packages/
  domain/     entities, severity rules, permissions, state machine (pure TS, shared)
  db/         Prisma schema, migrations, repositories
  integrations/ Slack, PagerDuty, Opsgenie, SES adapters behind interfaces
  ui/         shared UI components and tokens
```

- `domain` has **no I/O**: it is the demo's `logic.ts` + `config.ts`, grown up. Unit-tested in isolation.
- `api` and `worker` share `domain`, `db`, `integrations`; deployed as separate containers from one image with different entrypoints.

### 5.2 Domain modules

| Module | Responsibility |
|--------|----------------|
| **Incidents** | Declare, status state machine, severity, privacy, summary, linking |
| **People** | Incident roles (IC, Comms, Scribe, Responder), participants, handoffs |
| **Paging** | Map services to paging targets; trigger pages; track ack/escalation |
| **Timeline** | Append-only events from every module; manual notes; Slack pins |
| **Comms** | Update templates, publishing to destinations, reminder schedule, subscriptions |
| **Actions** | Mitigation and follow-up tasks |
| **Postmortems** | Draft generation, ownership, review workflow, due dates |
| **Catalog** | Services, teams, ownership, runbooks |
| **Admin** | Severity rules, templates, integrations config, users and roles |
| **Reporting** | KPI calculations from lifecycle timestamps |

Modules talk through **domain events** (in-process), e.g. `IncidentDeclared`, `SeverityChanged`, `StatusChanged`, `UpdatePublished`, `IncidentResolved`. The Timeline and Comms modules subscribe; side effects with external calls become **jobs**.

### 5.3 Incident state machine

```
investigating ⇄ identified ⇄ monitoring ──► resolved ──► closed
      ▲                                        │
      └──────────── reopen (≤ 72 h) ───────────┘
```
- `resolved`: sets `resolved_at`; SEV1/SEV2 create a postmortem draft; SEV3/SEV4 move straight to `closed`.
- `closed`: postmortem published (or not required).
- Only the IC (or Admin) changes status, severity, and roles.

### 5.4 API (production)

REST, JSON, versioned under `/api/v1`. All endpoints require a session and are scoped to the caller's workspace.

| Method & path | Purpose |
|---------------|---------|
| `GET /incidents?status=&severity=&service=&q=` | List / search |
| `POST /incidents` | Declare |
| `GET /incidents/:id` | Incident with roles, services, tasks, latest updates |
| `PATCH /incidents/:id` | Status, severity, summary, impact, privacy |
| `POST /incidents/:id/roles` | Assign / hand off role |
| `POST /incidents/:id/pages` | Page user / team / service |
| `GET /incidents/:id/timeline` · `POST .../timeline` | Read / add note |
| `POST /incidents/:id/updates` | Publish stakeholder update |
| `POST /incidents/:id/actions` · `PATCH /actions/:id` | Create / update task |
| `GET /incidents/:id/postmortem` · `PATCH ...` | Read / edit / change status |
| `GET /incidents/:id/stream` | SSE stream of changes |
| `POST /slack/commands` · `/slack/interactions` · `/slack/events` | Slack app endpoints (signature-verified) |
| `POST /webhooks/pagerduty` · `/webhooks/opsgenie` | Ack/escalate events (signature-verified) |
| `GET /reports/kpis` | KPI report |
| `/admin/*` | Services, severities, templates, integrations, users |

Errors use one shape: `{ error: { code, message, details } }`. Writes accept an `Idempotency-Key` header.

### 5.5 Background jobs (worker)

Queue: **pg-boss** (job queue on PostgreSQL). No extra infrastructure; transactional enqueue with the write that caused it.

| Job | Trigger | Behaviour |
|-----|---------|-----------|
| `page.trigger` | Declare, service added, severity upgrade, manual page | Call paging adapter; retry 3× with backoff; on final failure post to channel + DM/email owning team |
| `slack.createChannel` / `slack.post` / `slack.dm` | Declare, updates, role changes | Slack Web API; respects rate limits |
| `email.send` | Updates, postmortem reminders, fallbacks | SES |
| `reminder.update` | Scheduled at `last_update + cadence` | DM Comms Lead (or IC); escalate to IC after +10 min |
| `reminder.postmortem` | Due −2 days, due date, overdue | DM/email owner; overdue → manager |
| `slack.archiveChannel` | Closed + 7 days | Archive channel |

All jobs are **idempotent** (keyed by incident + event id) so retries never double-post or double-page.

---

## 6. Data

### 6.1 Storage
- **PostgreSQL 16 (Amazon RDS, Multi-AZ)**: system of record, job queue, and change notifications.
- **ORM / migrations:** Prisma; migrations run in CI before deploy.
- **Files** (postmortem images, exports): Amazon S3, private bucket, pre-signed URLs.

### 6.2 Core schema

Every table has `id (uuid)`, `workspace_id`, `created_at`, `updated_at`.

| Table | Key columns | Notes |
|-------|-------------|-------|
| `workspaces` | name, settings (jsonb) | One row in the internal rollout |
| `users` | email, name, slack_user_id, role (`admin`/`member`/`viewer`) | From SSO |
| `teams`, `team_members` | name, manager_user_id | |
| `services` | name, tier, team_id, paging_ref, runbook_url | |
| `severity_levels` | rank, label, definition, update_cadence_min, postmortem_required, postmortem_due_days, page_ic, page_exec, announce_channels | Seeded SEV1–SEV4 |
| `incidents` | number, title, description, severity_id, status, is_private, summary, impact, slack_channel_id, declared_at, detected_at, acknowledged_at, mitigated_at, resolved_at, closed_at | `number` unique per workspace |
| `incident_services` | incident_id, service_id | |
| `incident_roles` | incident_id, user_id, role, started_at, ended_at | History kept for handoffs |
| `incident_participants` | incident_id, user_id, joined_at | Drives private visibility |
| `pages` | incident_id, target, provider, external_id, status, sent_at, acked_at | |
| `timeline_events` | incident_id, type, occurred_at, actor_id, source (`system`/`slack`/`manual`), body (jsonb), slack_permalink, hidden_in_postmortem | **Append-only** |
| `status_updates` | incident_id, template_id, audience, body, destinations (jsonb), published_by, published_at | Immutable |
| `action_items` | incident_id, postmortem_id, title, type, owner_id, status, due_at, external_url | |
| `postmortems` | incident_id, owner_id, status, content (markdown), due_at, published_at | |
| `postmortem_reviewers` | postmortem_id, user_id, approved_at | |
| `templates` | kind, audience, body | |
| `subscriptions` | user_id, scope, scope_id, channel | |
| `integrations` | provider, config (jsonb), secret_ref | Secret in Secrets Manager |
| `audit_log` | actor_id, entity, entity_id, action, before, after, at | Append-only, no update/delete grants |

**Indexes:** `incidents (workspace_id, status, declared_at desc)`, `incidents (workspace_id, number)`, `timeline_events (incident_id, occurred_at)`, `action_items (owner_id, status)`, full-text GIN on incidents title/summary and postmortem content.

### 6.3 Data rules
- **Tenant scoping:** repository layer adds `workspace_id` to every query; Postgres Row-Level Security as a second guard.
- **Private incidents:** queries join `incident_participants` unless the incident is public; enforced in the repository, never only in the UI.
- **Append-only:** timeline, status updates and audit log are never updated in place; corrections are new rows.
- **Timestamps:** stored UTC (`timestamptz`); rendered in the user's time zone.
- **Retention:** incidents and postmortems kept indefinitely (configurable); audit log ≥ 2 years.

---

## 7. Integrations

All integrations sit behind interfaces in `packages/integrations`, so the domain never calls a vendor SDK directly. The demo implements the same interfaces with simulated adapters that write timeline events.

| Integration | Interface | Inbound | Outbound | Notes |
|-------------|-----------|---------|----------|-------|
| **Slack** | `ChatProvider` | Slash commands, interactivity, events (`reaction_added` for 📌) | Create/archive channels, post/update messages, DMs, pinned status card | Bolt for JS, HTTP mode, signing-secret verification; Teams later as another `ChatProvider` |
| **PagerDuty** | `PagingProvider` | Webhooks v3 (ack, escalate, resolve) | Events API v2 (trigger/resolve), REST (on-call lookup) | Service → routing key mapping in Catalog |
| **Opsgenie** | `PagingProvider` | Webhooks | Alert API, Who-is-on-call API | Same interface |
| **Email** | `EmailProvider` | Bounce/complaint via SNS | SES `SendEmail` | Templated HTML + text |
| **SSO** | — | OIDC / SAML callback | — | Auth.js (or similar) in web; sessions shared with API |

**Reliability rules:** outbound calls go through jobs; inbound webhooks verify signatures, are acknowledged fast (< 3 s for Slack) and processed asynchronously; external ids are stored for idempotency.

---

## 8. Key Flows

### 8.1 Declare (Slack)
```
User ─/incident declare─► Slack ─► API /slack/commands
  API: verify signature → open modal → on submit:
    TX: insert incident, roles, participants, timeline(declared)
        enqueue slack.createChannel, page.trigger(per service/severity), slack.post(#incidents)
    reply to user with incident link (< 10 s p95)
  Worker: create channel → invite people → post status card → timeline events
          trigger pages → timeline events; webhooks later add ack/escalate events
```

### 8.2 Publish update
```
Comms Lead ─► POST /incidents/:id/updates
  TX: insert status_update, timeline(update_published), reschedule reminder.update
      enqueue slack.post per channel, email.send per list
  SSE notifies open incident pages
```

### 8.3 Update reminder
```
reminder.update fires at last_update + cadence
  if a newer update exists → no-op (idempotent)
  else DM Comms Lead (or IC); schedule escalation in 10 min
```

### 8.4 Resolve → postmortem
```
IC sets status=resolved
  TX: resolved_at, timeline, (SEV1/2) insert postmortem draft from timeline + summary + tasks
      (SEV3/4) status=closed
      enqueue final announcement, PagerDuty resolve, reminder.postmortem
Owner publishes postmortem → incident closed → follow-ups stay tracked
```

---

## 9. Design (UI/UX)

### 9.1 Principles
- **Built for a stressed engineer at 2 a.m.:** title-only declare, the next action always visible, no dead ends.
- **One screen per incident:** everything needed to run the response on the incident page; no hunting across tabs.
- **Status at a glance:** colour-coded severity and status badges, update countdown that turns red when overdue.
- **Mobile-usable:** responsive down to 375 px; two-column layout collapses to one column below 860 px.

### 9.2 Incident page layout
```
┌─────────────────────────────────────────────────────────────┐
│ INC-n · #channel · declared …          Next update due in … │
│ Title                                                       │
│ [SEV1] [Investigating] [Private]  Duration                  │
├──────────────────────────────────┬──────────────────────────┤
│ Current summary + impact         │ Status buttons, severity │
│ Stakeholder updates (composer)   │ People & roles           │
│ Timeline (newest first)          │ Affected services        │
│                                  │ Tasks                    │
└──────────────────────────────────┴──────────────────────────┘
```

### 9.3 Visual language
| Element | Rule |
|---------|------|
| Severity | SEV1 red, SEV2 orange, SEV3 yellow, SEV4 grey (badge background + dark text) |
| Status | Investigating red, Identified orange, Monitoring blue, Resolved/Closed green |
| Private | Dark badge |
| Primary action | Blue; **Declare** is red; **Resolve/Publish** is green |
| Timeline source | Left border: system grey, note blue, Slack purple |
| Typography | System font stack, 14 px base; monospace for updates and postmortems |
| Tokens | CSS variables (`--bg`, `--card`, `--text`, `--muted`, `--accent`, `--danger`, `--success`) |

### 9.4 Accessibility
- WCAG 2.1 AA target: labels on every input, colour never the only signal (badges carry text), keyboard-operable forms, visible focus.

---

## 10. Security

| Area | Design |
|------|--------|
| **Authentication** | SSO (OIDC/SAML) via the organisation's IdP; HTTP-only, Secure, SameSite cookies; session lifetime 12 h |
| **Slack identity** | Slack user linked to IncidentHub user on first use; Slack actions run as that user |
| **Authorization** | Workspace roles (Admin, Member, Viewer) + incident roles (IC, Comms Lead); checks in the API/domain layer, not only the UI |
| **Private incidents** | Visible only to participants (admins included only if invited); excluded from list, search, broad channels and emails; existence visible to admins for audit |
| **Tenant isolation** | `workspace_id` on every query + Postgres RLS; automated cross-tenant tests |
| **Webhooks** | Slack signing secret, PagerDuty/Opsgenie signatures; replay window 5 min |
| **Secrets** | AWS Secrets Manager; never returned by the API after entry; rotated |
| **Transport / storage** | TLS 1.2+ everywhere; RDS and S3 encrypted with KMS |
| **Input** | Validation with Zod at API boundary; markdown rendered sanitised |
| **Audit** | Every mutation writes `audit_log` (actor, before/after) |
| **Server Actions (demo)** | Actions are reachable by direct POST, so status, severity, role, update and postmortem actions re-check the user's role on the server. Known demo gap: task and note actions don't yet check private-incident membership; the production API enforces it in the repository layer |

---

## 11. Reliability and Availability

| Topic | Design |
|-------|--------|
| **Target** | 99.95% monthly |
| **Independence** | Separate AWS account, and a region different from the organisation's production; no shared VPC, DNS zone, or IdP dependency for break-glass access |
| **Redundancy** | ECS tasks across 3 AZs; RDS Multi-AZ; ALB health checks |
| **Degraded mode** | Slack down → web app fully works, Slack jobs queue and replay. Paging tool down → visible failure + DM/email fallback. Email down → retries, Slack still works |
| **Break-glass** | Local admin login (hardware-key MFA) if the IdP is down |
| **Backups** | RDS automated backups + PITR (35 days); daily snapshot copied to a second region |
| **RTO / RPO (proposed)** | RTO 1 h, RPO 5 min (Multi-AZ failover is minutes; region loss uses cross-region restore) |
| **Timeouts / retries** | Outbound calls 5 s timeout; jobs retry 3× exponential backoff, then dead-letter + alert |

---

## 12. Infrastructure and Deployment (AWS)

```
Route 53 ─► CloudFront ─► ALB ─┬─► ECS Fargate: web     (Next.js)
                               ├─► ECS Fargate: api     (NestJS, Slack, webhooks, SSE)
                               │
                               └   ECS Fargate: worker  (pg-boss jobs)
                                          │
                     RDS PostgreSQL (Multi-AZ) · S3 · SES · Secrets Manager · KMS
```

| Item | Choice |
|------|--------|
| Compute | ECS Fargate (one image, three services: web, api, worker); autoscale on CPU and queue depth |
| Database | RDS PostgreSQL 16, Multi-AZ, encrypted |
| Edge | CloudFront + AWS WAF (managed rules, rate limiting) in front of ALB |
| Email | SES (verified domain, DKIM) |
| Secrets | Secrets Manager; injected as ECS task secrets |
| IaC | AWS CDK (TypeScript), one stack per environment |
| Environments | `dev`, `staging`, `prod` in separate AWS accounts |
| CI/CD | GitHub Actions: lint, typecheck, test → build image → push to ECR → migrate → deploy staging → smoke tests → manual approve → prod (rolling) |
| Demo | Local only: `npm run dev` in `incidenthub/` |

---

## 13. Observability

| Signal | Tooling | Key items |
|--------|---------|-----------|
| Logs | Structured JSON (pino) → CloudWatch Logs | Request id, workspace id, incident id on every line; no secrets or message bodies |
| Metrics | CloudWatch + OpenTelemetry | Declare latency, page-trigger latency, job queue depth/age, job failures, Slack/PagerDuty error rates, SSE connections |
| Traces | OpenTelemetry → AWS X-Ray | Web → API → DB/integrations |
| Alerts | CloudWatch alarms → a **separate** paging path (not IncidentHub itself) | 5xx rate, declare p95 > 10 s, page failures, queue age > 2 min, DB failover |
| Uptime | External synthetic check of declare flow every minute | |
| Product KPIs | Derived from lifecycle timestamps | MTTR, time to first update, adoption |

---

## 14. Performance and Scale

| Target (from PRD) | How |
|-------------------|-----|
| Declare < 10 s p95 | One DB transaction; channel/pages async in worker |
| Page trigger < 30 s p95 | Job picked up within seconds; queue-age alarm |
| Live updates < 2 s | SSE with Postgres `LISTEN/NOTIFY` per incident |
| Page load < 2 s | Server rendering, indexed queries, paginated timeline |
| 2,000 users, 500 services, 20 concurrent incidents, 10k history | Single RDS instance class is ample; horizontal ECS scaling for web/api |

---

## 15. Testing Strategy

| Level | Scope | Tools |
|-------|-------|-------|
| Unit | `domain`: state machine, severity rules, permissions, templates, postmortem builder | Vitest |
| Integration | API + real Postgres (Testcontainers); job handlers with fake adapters; privacy and tenant-isolation suites | Vitest, Supertest |
| Contract | Slack and PagerDuty payloads against recorded fixtures | Vitest |
| End-to-end | Declare → update → resolve → postmortem in the browser | Playwright |
| Resilience | Slack/paging adapters failing; worker restarts mid-job | Fault-injecting fake adapters |
| Load | Declare and SSE under concurrent incidents | k6 |

Demo status: typecheck and lint clean; core flow and private-incident visibility verified manually in the browser.

---

## 16. Demo → Production Migration Path

1. **Extract `domain` package** from `lib/config.ts` + `lib/logic.ts`; add unit tests.
2. **Add PostgreSQL + Prisma**; port the JSON model (`lib/types.ts`) to the schema in Section 6.2; replace `lib/db.ts` with repositories.
3. **Introduce the API** (NestJS); move Server Action logic into API handlers; web calls the API.
4. **SSO + RBAC**; remove the user picker.
5. **Integration adapters**: Slack, PagerDuty/Opsgenie, SES behind the interfaces; keep simulated adapters for local dev and tests.
6. **Worker + pg-boss**: paging, delivery, reminders.
7. **SSE** live updates; remove polling.
8. **Infrastructure** (CDK), CI/CD, observability, then pilot.

---

## 17. Key Decisions (ADR summary)

| # | Decision | Why | Alternatives considered |
|---|----------|-----|-------------------------|
| 1 | TypeScript end to end | One language for web, API, Slack (Bolt JS) and shared domain | Python, Java, Go |
| 2 | Modular monolith (web, api, worker from one repo) | Small team, fast iteration, clear boundaries for later splits | Microservices |
| 3 | PostgreSQL for data, queue (pg-boss) and notifications | Fewer moving parts; transactional enqueue | SQS + Redis |
| 4 | SSE for live updates | One-way updates are enough; simpler than WebSockets behind ALB | WebSockets, polling |
| 5 | Integrations behind adapter interfaces | Swap vendors (Opsgenie, Teams) and simulate in demo/tests | Direct SDK calls |
| 6 | Append-only timeline and audit log | Trustworthy record; postmortems built from it | Mutable history |
| 7 | AWS, separate account and region | Stays up when the organisation's production is down | Same account |
| 8 | `workspace_id` everywhere + RLS | Internal now, SaaS later without migration | Single-tenant schema |
| 9 | Demo uses JSON file + Server Actions | Working demo in minutes, same domain model | Full stack from day one |

---

## 18. Open Items

- Paging tool in use (PagerDuty, Opsgenie, or both) → build order of adapters.
- SSO provider (Google Workspace, Okta, Azure AD).
- Slack plan (standard or Enterprise Grid) and app approval process.
- Confirm RTO/RPO proposal (1 h / 5 min).
- Which AWS region(s), given where production runs.
- Alerting path for IncidentHub's own outages (must not depend on IncidentHub).
