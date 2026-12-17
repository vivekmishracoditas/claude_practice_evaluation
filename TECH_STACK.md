# IncidentHub: Tech Stack

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Purpose** | Every technology used in the demo, and the stack chosen for production |
| **Inputs** | [incidenthub/package.json](incidenthub/package.json), [ARCHITECTURE.md](ARCHITECTURE.md), [PRD.md](PRD.md) Section 15 |

The stack decision ([PRD.md](PRD.md) Section 15): **TypeScript full stack** on **AWS**, with a React (Next.js) web app, a Node.js API, and PostgreSQL. The demo uses a subset of it; the rest is the production target.

---

## 1. At a Glance

| Layer | Demo (built, in `incidenthub/`) | Production (planned) |
|-------|-------------------------------|----------------------|
| Language | TypeScript 5.9 | TypeScript |
| Runtime | Node.js 20.9+ (tested on 24.22.1) | Node.js LTS in containers |
| Web framework | Next.js 16.5.3 (App Router) | Next.js |
| UI library | React 19.3.1 | React |
| Styling | Plain CSS with CSS variables | Same tokens in CSS Modules or a small component library |
| Mutations / API | Next.js Server Actions | REST API on NestJS (`/api/v1`) |
| Data store | JSON file `data/db.json` | PostgreSQL 16 on Amazon RDS (Multi-AZ) |
| ORM / migrations | None | Prisma |
| Background jobs | None (simulated inline) | pg-boss (queue on PostgreSQL) in a worker process |
| Real-time | Polling every 5 s (`router.refresh`) | Server-Sent Events + Postgres `LISTEN/NOTIFY` |
| Auth | User picker, `uid` cookie | SSO (OIDC/SAML) via Auth.js, RBAC |
| Slack | Simulated timeline events | Slack app on Bolt for JS (HTTP mode) |
| Paging | Simulated timeline events | PagerDuty Events API v2 / Opsgenie Alert API |
| Email | Simulated | Amazon SES |
| Validation | Basic form checks | Zod at the API boundary |
| Lint / types | ESLint 10 + `eslint-config-next`, `tsc --noEmit` | Same, in CI |
| Tests | Manual browser testing ([TESTING.md](TESTING.md)) | Vitest, Supertest, Testcontainers, Playwright, k6 |
| Hosting | Local (`npm run dev`) | AWS ECS Fargate behind ALB + CloudFront |
| IaC | None | AWS CDK (TypeScript) |
| CI/CD | None | GitHub Actions → ECR → ECS |
| Observability | Console | pino logs, CloudWatch, OpenTelemetry, X-Ray |

---

## 2. Demo Stack (as built)

### 2.1 Runtime dependencies
| Package | Version | Used for |
|---------|---------|----------|
| `next` | 16.5.3 | App Router pages, Server Components, Server Actions, routing, dev server, build |
| `react` | 19.3.1 | UI components |
| `react-dom` | 19.3.1 | Rendering in the browser |

No other runtime libraries: no ORM, UI kit, state manager, or date library. Dates use the built-in `Date` and `toLocaleString`; IDs use `Math.random().toString(36)`.

### 2.2 Development dependencies
| Package | Version | Used for |
|---------|---------|----------|
| `typescript` | 5.9.3 | Type checking (`strict: true`) |
| `@types/node`, `@types/react`, `@types/react-dom` | 20.x, 19.x, 19.x | Type definitions |
| `eslint` | 10.17.0 | Linting |
| `eslint-config-next` | 16.5.3 | Next.js rules: `core-web-vitals` + `typescript` presets |

### 2.3 Next.js features used
| Feature | Where |
|---------|-------|
| App Router (file-based routes) | `src/app/` |
| Server Components (default) | All pages read data on the server with `readDB()` |
| Client Components (`"use client"`) | `UserPicker`, `UpdateComposer`, `AutoRefresh` |
| Server Actions (`"use server"`) | `src/app/actions.ts`: every mutation, called from `<form action={...}>` |
| `revalidatePath` | Re-render pages after a write |
| `redirect` | After declaring an incident or creating a postmortem |
| `cookies()` | Simulated sign-in (`uid` cookie) |
| `useRouter().refresh()` | Live updates by polling |

### 2.4 Built-in Node.js modules
| Module | Used for |
|--------|----------|
| `node:fs` | Read/write `data/db.json` (atomic write via temp file + rename) |
| `node:path` | Resolve the data file path |

### 2.5 Tooling and conventions
| Item | Detail |
|------|--------|
| Package manager | npm (`package-lock.json` committed) |
| Path alias | `@/*` → `src/*` |
| TypeScript target | ES2017, `moduleResolution: bundler`, `jsx: react-jsx` |
| Scripts | `npm run dev` (dev server), `npm run build`, `npm start`, `npm run lint` |
| Styling | One `globals.css`; design tokens `--bg`, `--card`, `--text`, `--muted`, `--line`, `--accent`, `--danger`, `--success`; system font stack, 14 px base |
| Responsive | Two columns collapse to one below 860 px; rows wrap below 600 px; tested at 375 px |

### 2.6 Simulated in the demo
Sign-in (SSO), Slack, PagerDuty/Opsgenie, and email are **not** integrated. They are written to the incident timeline as "(simulated)" events, so the flow can be shown without any external account. See [ACCESS_NEEDED.md](ACCESS_NEEDED.md) for what the real integrations need.

---

## 3. Production Stack (planned)

### 3.1 Application
| Component | Technology | Why |
|-----------|------------|-----|
| Web app | Next.js + React + TypeScript | Same as demo; server rendering for fast page load |
| API | NestJS (Node.js) | Structured modules, DI, guards for RBAC; hosts Slack and webhook endpoints |
| Worker | Node.js process running pg-boss jobs | Paging, Slack/email delivery, reminders off the request path |
| Shared domain | Pure TypeScript package (`packages/domain`) | Severity rules, state machine, permissions, used by API and worker |
| Monorepo | `apps/` (web, api, worker) + `packages/` (domain, db, integrations, ui) | One codebase, separate deployables |

### 3.2 Data and messaging
| Component | Technology | Why |
|-----------|------------|-----|
| Database | PostgreSQL 16 (Amazon RDS, Multi-AZ, KMS-encrypted) | Relational model, full-text search, RLS for tenants |
| ORM / migrations | Prisma | Typed queries, migration history |
| Job queue | pg-boss | Queue in the same database; transactional enqueue |
| Live updates | Server-Sent Events + `LISTEN/NOTIFY` | One-way updates; simpler than WebSockets |
| File storage | Amazon S3 (private, pre-signed URLs) | Postmortem images, exports |

### 3.3 Integrations
| System | Technology |
|--------|-----------|
| Slack | Bolt for JS, HTTP mode, signing-secret verification |
| PagerDuty | Events API v2, REST API, Webhooks v3 |
| Opsgenie | Alert API, Who-is-on-call API, webhooks |
| Email | Amazon SES (+ SNS for bounces) |
| SSO | Auth.js with OIDC or SAML (provider to be decided) |

All behind adapter interfaces (`ChatProvider`, `PagingProvider`, `EmailProvider`), so vendors can be swapped and simulated in tests.

### 3.4 Infrastructure (AWS)
| Concern | Service |
|---------|---------|
| Compute | ECS Fargate (web, api, worker from one image) |
| Images | Amazon ECR |
| Edge | Route 53, CloudFront, AWS WAF, Application Load Balancer |
| Secrets | AWS Secrets Manager, KMS |
| IaC | AWS CDK (TypeScript), one stack per environment |
| Environments | `dev`, `staging`, `prod` in separate AWS accounts |

### 3.5 Quality and operations
| Concern | Tool |
|---------|------|
| Unit / integration tests | Vitest, Supertest, Testcontainers (real Postgres) |
| End-to-end | Playwright |
| Load | k6 |
| CI/CD | GitHub Actions: lint, typecheck, test → build → ECR → migrate → staging → smoke → approve → prod |
| Logs | pino (JSON) → CloudWatch Logs |
| Metrics / traces | CloudWatch, OpenTelemetry → AWS X-Ray |

---

## 4. Version Policy

| Item | Policy |
|------|--------|
| Node.js | Use the active LTS; minimum 20.9 (Next.js 16 requirement) |
| Next.js / React | Pinned exact versions in `package.json`; upgrade deliberately (Next.js 16 has breaking changes from earlier versions; see [incidenthub/AGENTS.md](incidenthub/AGENTS.md)) |
| Other dependencies | Caret ranges; `package-lock.json` is the source of truth |
| Security updates | Run `npm audit` before each release; enable Dependabot when CI is set up |

---

## 5. Why This Stack

Summary of the decisions in [ARCHITECTURE.md](ARCHITECTURE.md) Section 17:
- **One language (TypeScript)** across web, API, worker, Slack app and shared rules.
- **Next.js** gives a working demo fast and stays the production web app.
- **PostgreSQL does three jobs** (data, job queue, change notifications), so there is less infrastructure to run.
- **Adapters for integrations** let the demo simulate Slack/paging/email with the same domain code.
- **AWS, separate account and region**, so IncidentHub stays up when the systems it tracks are down.
