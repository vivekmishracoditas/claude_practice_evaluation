# IncidentHub: Project Handover

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Audience** | Stakeholders, product owner, and the team taking over the build |
| **Status** | Analysis, PRD and architecture complete; **demo MVP built and tested**; production build not started |
| **Repository** | `vivekmishracoditas/claude_practice_evaluation` (code in [incidenthub/](incidenthub/)) |

---

## 1. What IncidentHub Is

An internal incident management tool: declare an incident in seconds, page the right people, run the response from one page (and later Slack), keep stakeholders updated on a schedule, and get a postmortem drafted automatically from the timeline. Internal first, SaaS later ([analysis.md](analysis.md) Section 16).

---

## 2. What Is Delivered

| # | Deliverable | Where | State |
|---|-------------|-------|-------|
| 1 | Business analysis (problem, personas, scope, stakeholder decisions) | [analysis.md](analysis.md) | Done; all 10 stakeholder questions answered |
| 2 | Product requirements (epics, journeys, NFRs, release plan) | [PRD.md](PRD.md) | Done |
| 3 | Architecture (demo + production target on AWS) | [ARCHITECTURE.md](ARCHITECTURE.md) | Done; production design proposed, not built |
| 4 | Runnable demo MVP | [incidenthub/](incidenthub/) | Done; runs locally, integrations simulated |
| 5 | Test cases, results and screenshots | [TESTING.md](TESTING.md), [docs/testing/screenshots/](docs/testing/screenshots/) | 31 cases pass; 4 bugs found and fixed |
| 6 | Access needed | [ACCESS_NEEDED.md](ACCESS_NEEDED.md) | Done; production access not yet requested |
| 7 | Tech stack | [TECH_STACK.md](TECH_STACK.md) | Done |
| 8 | Data layer | [DATA_LAYER.md](DATA_LAYER.md) | Done |
| 9 | Runbook (run, demo, reset, troubleshoot) | [RUNBOOK.md](RUNBOOK.md) | Done |

### 2.1 Demo scope (what works today)
Declare (title only required) → incident page with status, severity, summary, roles, services and on-call → automatic timeline → templated stakeholder updates with an overdue countdown → tasks → resolve → pre-filled postmortem (SEV1/2) or auto-close (SEV3/4) → publish postmortem closes the incident. Private incidents are visible only to participants. Works on phones (375 px).

### 2.2 Simulated in the demo
Sign-in (user picker instead of SSO), Slack, PagerDuty/Opsgenie, and email are written to the timeline as "(simulated)" events. Data is a local JSON file. See [DATA_LAYER.md](DATA_LAYER.md).

---

## 3. Document Map (read in this order)

| Need | Read |
|------|------|
| Why we're building it, for whom | [analysis.md](analysis.md) |
| What it must do | [PRD.md](PRD.md) |
| How it's built, now and in production | [ARCHITECTURE.md](ARCHITECTURE.md), [TECH_STACK.md](TECH_STACK.md), [DATA_LAYER.md](DATA_LAYER.md) |
| How to run and demo it | [RUNBOOK.md](RUNBOOK.md), [incidenthub/README.md](incidenthub/README.md) |
| What was tested | [TESTING.md](TESTING.md) |
| What access to request | [ACCESS_NEEDED.md](ACCESS_NEEDED.md) |
| How decisions were reached | [conversations/](conversations/) (log of every working session) |

---

## 4. Known Issues and Gaps

| Item | Impact | Plan |
|------|--------|------|
| Task, note and create-postmortem actions don't check private-incident membership | A crafted direct POST could add to a private incident; the UI never exposes it | Deferred by decision on 2026-12-17; fixed in the production API's repository layer |
| JSON file storage, no locking | Simultaneous edits: last write wins | PostgreSQL in production |
| No real integrations | Nobody is actually paged or messaged | Slack, paging, email, SSO adapters ([ACCESS_NEEDED.md](ACCESS_NEEDED.md)) |
| Reminders only on-page | Overdue updates show red but send nothing | Worker jobs in production |
| No automated tests | Regressions caught only by manual testing | Vitest + Playwright ([ARCHITECTURE.md](ARCHITECTURE.md) Section 15) |
| Postmortem due date | Stored as 7 days; timeline says "5 business days" | Business-day rule in production |
| Out of demo scope | Escalation, audit log, search, KPI report, admin screens | Production MVP ([PRD.md](PRD.md) epics E1–E11) |

---

## 5. Open Decisions (need stakeholder answers)

| # | Decision | Blocks | Suggested owner |
|---|----------|--------|-----------------|
| 1 | Paging tool: PagerDuty, Opsgenie, or both | Paging adapter, service mapping | SRE lead |
| 2 | SSO provider: Google Workspace, Okta, or Azure AD | Sign-in | IT |
| 3 | Slack plan and app approval process | Slack app | IT / Slack admin |
| 4 | AWS region(s) and separate account setup | All hosting | Platform lead |
| 5 | Domain name for the app | SSO, Slack, webhook callbacks | IT |
| 6 | RTO 1 h / RPO 5 min (proposed) | Backup and failover design | Engineering leadership |
| 7 | Alerting path for IncidentHub's own outages | Operations | SRE lead |
| 8 | Exec sponsor and 1–2 pilot teams | Pilot | Engineering leadership |
| 9 | Ticketing tool for follow-up sync (Jira, Linear) | Phase 2 | Engineering managers |
| 10 | Announcement channel name and leadership email list | Updates | Comms / IT |

---

## 6. Recommended Next Steps

1. **Stakeholder demo and sign-off** of the demo flow ([RUNBOOK.md](RUNBOOK.md) Section 4 has a 10-minute script).
2. **Answer the open decisions** in Section 5 and **request access** ([ACCESS_NEEDED.md](ACCESS_NEEDED.md) Section 1).
3. **Measure baselines** (MTTR, time to first update, current tool usage) before rollout.
4. **Start the production build** following [ARCHITECTURE.md](ARCHITECTURE.md) Section 16: domain package and tests → PostgreSQL + Prisma → API → SSO → integrations → worker → SSE → AWS infrastructure and CI/CD.
5. **Pilot** with 1–2 teams, then roll out.

---

## 7. Ownership and Ways of Working

| Topic | Detail |
|-------|--------|
| Product owner | *To be named by stakeholders* |
| Tech lead | *To be named* |
| Repository | GitHub; `main` is protected by convention: every change goes through a branch and pull request |
| Branch names | `docs/...`, `feat/...`, `fix/...`, `chore/...` |
| Commit messages | 1–2 lines, imperative |
| Merge | Only after explicit approval |
| Working-session log | Each session is recorded in `conversations/N.txt` ([CLAUDE.md](CLAUDE.md)) |

---

## 8. Handover Checklist

| Item | Done |
|------|------|
| Repository access granted to the receiving team | ☐ |
| Demo run on the receiving team's machine ([RUNBOOK.md](RUNBOOK.md)) | ☐ |
| Stakeholder demo held | ☐ |
| Known issues (Section 4) reviewed and accepted | ☐ |
| Open decisions (Section 5) assigned to owners | ☐ |
| Access requests (Stage 2) raised | ☐ |
| Product owner and tech lead named | ☐ |
