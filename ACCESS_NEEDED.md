# IncidentHub: Access Needed

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Purpose** | Every account, permission, and credential needed to run IncidentHub, from the local demo to production |
| **Inputs** | [ARCHITECTURE.md](ARCHITECTURE.md), [PRD.md](PRD.md) Section 12 (Dependencies), [incidenthub/](incidenthub/) |

Access is grouped by stage. **Stage 1 is all that is needed to run the demo today.** Stages 2–4 are needed for the production build described in [ARCHITECTURE.md](ARCHITECTURE.md).

> **Secrets rule:** no credential goes into the repository, a chat, or a ticket. Local secrets live in `.env.local` (already git-ignored); deployed secrets live in AWS Secrets Manager.

---

## 1. Summary

| # | Access | Stage | Needed for | Owner / who grants it | Status |
|---|--------|-------|------------|-----------------------|--------|
| A1 | GitHub repository (read; write for developers) | 1 | Get the code, open PRs | Repo owner | Required now |
| A2 | Developer machine with Node.js 20.9+ and npm | 1 | Run the demo | Developer / IT | Required now |
| A3 | npm registry (public) | 1 | `npm install` | IT (proxy/firewall) | Required now |
| A4 | AWS accounts: `dev`, `staging`, `prod` | 2 | Hosting, database, email, secrets | Platform / Cloud admin | Not yet requested |
| A5 | SSO identity provider app registration (OIDC/SAML) | 2 | User sign-in | IT | Provider not chosen |
| A6 | Slack app install + admin approval | 2 | Slash commands, channels, messages | Slack admin / IT | Not yet requested |
| A7 | PagerDuty and/or Opsgenie API access | 2 | Paging on-call engineers | SRE | Tool not confirmed |
| A8 | Email sending domain (Amazon SES) + distribution lists | 2 | Stakeholder email updates, reminders | IT | Not yet requested |
| A9 | Service catalog data (services, owners, on-call) | 2 | Correct paging | Engineering managers | Not yet requested |
| A10 | GitHub Actions + AWS deploy role (OIDC) | 3 | CI/CD | Platform + repo owner | Not yet requested |
| A11 | Domain name + TLS certificate | 3 | Public URL for web app and Slack callbacks | IT / DNS owner | Not yet requested |
| A12 | Alerting path independent of IncidentHub | 4 | Paging when IncidentHub itself is down | SRE | Not yet decided |

---

## 2. Stage 1: Run the Demo (local, today)

The demo in [incidenthub/](incidenthub/) has **no external integrations**. Slack, paging, email, and SSO are simulated, and data is a local file. It needs only:

| Access | Details |
|--------|---------|
| **GitHub repository** | `vivekmishracoditas/claude_practice_evaluation`. Read access to run; write access to push branches and open PRs (direct pushes to `main` are not allowed). |
| **Node.js** | Version **20.9 or later** (required by Next.js 16). Tested on Node.js 24.22.1 and npm 11.19.1. |
| **npm registry** | Outbound HTTPS to `registry.npmjs.org` for `npm install`. Behind a corporate proxy, set `npm config set proxy ...`. |
| **Local port 3000** | Free on the machine; the app runs at http://localhost:3000. |
| **File write access** | To `incidenthub/data/` (the app creates `db.json` on first run). |

No accounts, API keys, or environment variables are needed for the demo.

---

## 3. Stage 2: Integrations (production build)

### A4. AWS accounts
| Item | Detail |
|------|--------|
| Accounts | Three accounts (`dev`, `staging`, `prod`), separate from the organisation's production AWS account, in a different region ([ARCHITECTURE.md](ARCHITECTURE.md) Section 11) |
| Services used | ECS Fargate, ECR, RDS PostgreSQL, S3, SES, Secrets Manager, KMS, CloudFront, WAF, ALB, Route 53, CloudWatch, X-Ray |
| People access | IAM Identity Center (SSO) roles: `Admin` (platform team), `Developer` (deploy to dev, read staging/prod), `ReadOnly` (support, auditors) |
| Decision needed | Which region(s), given where production runs |

### A5. SSO identity provider
| Item | Detail |
|------|--------|
| What | An OIDC (preferred) or SAML application registration for IncidentHub |
| Values we receive | Issuer URL, client ID, client secret (or SAML metadata) |
| Redirect URIs to register | `https://<domain>/api/auth/callback/<provider>` for each environment, plus `http://localhost:3000/...` for dev |
| Claims needed | `email`, `name`, and group membership (to map Admin / Member / Viewer roles) |
| Break-glass | One local admin account with hardware-key MFA, for when the IdP is down |
| Decision needed | Provider: Google Workspace, Okta, or Azure AD |

### A6. Slack app
| Item | Detail |
|------|--------|
| What | A custom Slack app installed in the workspace, approved by a Slack admin |
| Bot token scopes | `commands`, `chat:write`, `chat:write.public`, `channels:manage`, `channels:read`, `channels:join`, `groups:write` (private incident channels), `groups:read`, `im:write`, `pins:write`, `reactions:read`, `users:read`, `users:read.email` |
| Events | `reaction_added` (📌 pins a message to the timeline) |
| Request URLs | `https://<domain>/api/v1/slack/commands`, `/slack/interactions`, `/slack/events` |
| Values we receive | Bot token (`xoxb-...`), signing secret, app ID |
| Channels | Name of the announcement channel (e.g. `#incidents`) |
| Decision needed | Slack plan (Standard or Enterprise Grid) and the app approval process |

### A7. PagerDuty and/or Opsgenie
| Item | PagerDuty | Opsgenie |
|------|-----------|----------|
| To trigger pages | Events API v2 **integration (routing) key** per service | API integration key |
| To look up on-call | REST API key (read-only) | API key with read access |
| Inbound | Webhook v3 subscription to `https://<domain>/api/v1/webhooks/pagerduty` + its signing secret | Webhook to `/api/v1/webhooks/opsgenie` |
| Mapping | Each IncidentHub service → PagerDuty service / escalation policy; IC and exec on-call schedules | Each service → team / schedule |
| Decision needed | Which tool is in use today (PagerDuty, Opsgenie, or both) |

### A8. Email
| Item | Detail |
|------|--------|
| What | A sending domain verified in Amazon SES (DKIM, SPF, DMARC records), moved out of the SES sandbox |
| DNS access | Someone who can add TXT/CNAME records to the domain |
| Lists | Leadership and support distribution lists for stakeholder updates |
| Sender | e.g. `incidents@<domain>` |

### A9. Service catalog data
| Item | Detail |
|------|--------|
| What | List of services with owning team, manager, paging mapping, and runbook URL |
| Format | Spreadsheet or export from an existing catalog (Backstage, CMDB) |
| Why | Wrong or missing data pages the wrong people ([PRD.md](PRD.md) Section 13) |

---

## 4. Stage 3: Deployment

| Access | Detail |
|--------|--------|
| **A10. CI/CD** | GitHub Actions enabled on the repo; an IAM role per AWS account trusted via GitHub OIDC (no long-lived AWS keys); permission to push to ECR, run migrations, and update ECS services. Branch protection on `main` with required checks. |
| **A11. Domain + TLS** | A DNS name (e.g. `incidents.<company>.com`), a Route 53 hosted zone or delegated subdomain, and an ACM certificate. Needed before Slack, SSO, and PagerDuty callbacks can be registered. |

---

## 5. Stage 4: Operations

| Access | Detail |
|--------|--------|
| **A12. Independent alerting** | IncidentHub's own alarms must page through a path that does not depend on IncidentHub (e.g. a separate PagerDuty service directly from CloudWatch). |
| **Logs and dashboards** | CloudWatch read access for the on-call team supporting IncidentHub. |
| **Database** | No direct human access to prod RDS by default; break-glass role with audit for emergencies. |

---

## 6. Environment Variables (production build)

The demo uses none. The production build will read these (from `.env.local` locally, Secrets Manager when deployed):

| Variable | Source |
|----------|--------|
| `DATABASE_URL` | RDS (A4) |
| `AUTH_SECRET`, `AUTH_ISSUER`, `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET` | SSO (A5) |
| `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET` | Slack app (A6) |
| `PAGERDUTY_API_KEY`, `PAGERDUTY_WEBHOOK_SECRET` | PagerDuty (A7) |
| `OPSGENIE_API_KEY` | Opsgenie (A7) |
| `SES_FROM_ADDRESS`, `AWS_REGION` | SES (A8) |
| `APP_BASE_URL` | Domain (A11) |

---

## 7. Decisions Blocking Access Requests

| Decision | Blocks | Who decides |
|----------|--------|-------------|
| Paging tool (PagerDuty, Opsgenie, both) | A7, A9 | SRE lead |
| SSO provider | A5 | IT |
| Slack plan and app approval process | A6 | IT / Slack admin |
| AWS region(s) | A4, A11 | Platform lead |
| Domain name | A5, A6, A7, A11 | IT |
