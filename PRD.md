# Product Requirements Document: IncidentHub MVP

| | |
|---|---|
| **Product** | *IncidentHub* (working name): incident management workspace |
| **Release** | MVP (v1.0): internal tool for one organisation |
| **Date** | 2026-12-17 |
| **Status** | Draft v1 for review |
| **Source** | [analysis.md](analysis.md) (business analysis v2, stakeholder decisions in Section 16) |

---

## 1. Overview

When a production system goes down, engineers have to fix it **and** run the response around it: get the right people, keep everyone informed, track who is doing what, and write it all down afterwards. Today that happens across Slack threads, phone calls, dashboards, and memory.

IncidentHub gives every incident **one home**, from declaration to postmortem. It works where engineers already are (Slack), pages people through the tools they already use (PagerDuty / Opsgenie), and **records the timeline automatically** so documentation is a by-product of responding, not extra work.

### 1.1 Decisions this PRD is built on

| Area | Decision |
|------|----------|
| Customer | Internal tool for one organisation first; data model ready for multi-tenant SaaS later |
| Channels | Responsive web app + Slack app; no native mobile app |
| Paging | Integrate with PagerDuty / Opsgenie; no built-in scheduling or SMS/phone paging |
| Status page | Not in MVP (Phase 2); updates go to Slack and email |
| Severity | SEV1–SEV4 default model, editable by admins |
| Security incidents | Same workflow, restricted visibility (private incidents) |
| Compliance | No formal certification in MVP; good security practice |
| AI | Not in MVP (Phase 3, opt-in) |

---

## 2. Problem and Goals

### 2.1 Problem
Engineering teams lack a single place to **coordinate people, understand what's broken, communicate updates, track actions, and document what happened** during a production outage. The result is slower recovery, interrupted responders, inconsistent stakeholder communication, lost tasks, and postmortems that are late, inaccurate or skipped.

### 2.2 Goals for MVP
1. Make declaring an incident and mobilising the right people take **under a minute**.
2. Give everyone involved a **single, current view** of each incident.
3. Make stakeholder updates **timely and consistent** without the responders writing from scratch.
4. Ensure **no task is lost**, during or after the incident.
5. Produce an **accurate postmortem draft automatically** on resolution.

### 2.3 Success metrics (primary KPIs)

| KPI | Definition | Target (6 months after rollout) |
|-----|------------|----------------------------------|
| **MTTR** | Detection (or declaration if no detection time) to resolution, per severity | 20–30% lower than baseline |
| **Time to first update** | Declaration to first published stakeholder update | < 15 min for SEV1, < 30 min for SEV2 |
| **Adoption** | % of SEV1–SEV3 incidents managed in IncidentHub | > 95% |

Secondary (tracked, not targeted in MVP): MTTA, update cadence adherence, postmortem completion, follow-up closure rate.

**Baseline:** measure current MTTR, time to first update, and how incidents are run today for the 4–6 weeks before the pilot.

### 2.4 Non-goals for MVP
- Public status page, Microsoft Teams, monitoring-tool alert ingestion, ticketing sync, analytics dashboard (Phase 2).
- AI features, workflow automation, change correlation, multi-tenant onboarding and billing, formal compliance (Phase 3).
- Built-in on-call scheduling, SMS/phone paging, native mobile apps, metric/log collection, automated remediation (not planned).

---

## 3. Users

| Persona | Role in an incident | Primary surface |
|---------|---------------------|-----------------|
| **On-call engineer** (Priya) | Declares, investigates, fixes | Slack (often on phone), web |
| **Incident Commander** (Marcus) | Coordinates people, tasks, decisions | Web incident page + Slack |
| **Communications Lead** | Writes and publishes stakeholder updates | Web + Slack |
| **Responder / SME** | Joins to help investigate | Slack, web |
| **Engineering Manager** (Aisha) | Follows status, owns postmortem and follow-ups | Web, email |
| **Support Lead** (Leo) | Needs current status to answer customers | Slack announcements, web (read-only) |
| **Executive** (Dana) | Needs business-impact summaries for major incidents | Email, Slack announcements |
| **Workspace Admin** (SRE/Platform) | Configures services, severities, templates, integrations | Web admin |

---

## 4. Core Concepts

### 4.1 Incident statuses

```
Investigating ──► Identified ──► Monitoring ──► Resolved ──► Closed
      ▲                │              │            │
      └────────────────┴──────────────┘            │
            (can move back if it recurs)            └─ Closed = postmortem published
                                                       (or not required for the severity)
```

| Status | Meaning | Entered when |
|--------|---------|--------------|
| **Investigating** | Impact confirmed, cause unknown | On declaration (default) |
| **Identified** | Cause found, fix in progress | IC sets it |
| **Monitoring** | Fix applied, watching for recovery | IC sets it |
| **Resolved** | Impact over | IC sets it; records `resolved_at` |
| **Closed** | Postmortem done or not required | Postmortem published, or automatically on resolve for SEV3/SEV4 if no postmortem required |

- A resolved incident can be **reopened** (back to Investigating) within 72 hours; after that, declare a new linked incident.
- Every status change is timestamped, attributed, and added to the timeline.

### 4.2 Severity (default, admin-editable)

| Severity | Definition | Paging | Update reminder | Postmortem | Announce to |
|----------|------------|--------|-----------------|------------|-------------|
| **SEV1 Critical** | Core product unavailable, data loss, or security breach affecting many customers | On-call of affected services + IC on-call + exec on-call | Every 30 min | Required, due 5 business days after resolve | #incidents + leadership email list |
| **SEV2 Major** | Major feature degraded or significant subset of customers affected | On-call of affected services + IC on-call | Every 60 min | Required, due 5 business days | #incidents |
| **SEV3 Minor** | Limited impact, workaround exists | On-call of affected services | None (manual) | Optional | #incidents |
| **SEV4 Low** | Cosmetic or internal-only | None | None | Not required | None |

- Default severity on declaration if none chosen: **SEV3** (so declaring is never blocked; IC adjusts).
- Changing severity re-applies the new severity's paging, reminders, and postmortem rules. Upgrades page anyone not yet paged; downgrades do not un-page.

### 4.3 Roles

**Incident roles** (per incident):

| Role | Count | Responsibilities |
|------|-------|------------------|
| **Incident Commander (IC)** | Exactly 1 | Owns the response, status, severity, roles, summary |
| **Communications Lead** | 0–1 | Publishes stakeholder updates; receives update reminders (IC receives them if unset) |
| **Scribe** | 0–1 | Keeps timeline and summary tidy (optional) |
| **Responder** | Any | Investigates and works on tasks |

**Workspace roles** (permissions):

| Action | Admin | Member | Viewer |
|--------|:-----:|:------:|:------:|
| View public incidents | ✓ | ✓ | ✓ |
| Declare incident | ✓ | ✓ | – |
| Edit incident (if participant) | ✓ | ✓ | – |
| Change status, severity, roles | ✓ | IC only | – |
| Publish stakeholder update | ✓ | IC or Comms Lead | – |
| View private incidents | Only if invited (Admins included) | Only if invited | Only if invited |
| Configure services, severities, templates, integrations | ✓ | – | – |
| Edit / publish postmortem | ✓ | Postmortem owner + IC | – |

> Admins are deliberately **not** able to see private incidents unless invited, so security incidents stay need-to-know. An Admin can see that a private incident exists (title hidden) for audit purposes.

---

## 5. User Journeys

### J1. Declare and mobilise (SEV1, 2 a.m.)
1. PagerDuty pages Priya for elevated checkout errors.
2. In Slack she types `/incident declare Checkout failing for all users`.
3. A modal asks for severity (default SEV3, she picks SEV1) and affected services (she picks *checkout-api*). She submits.
4. Within 10 seconds: incident **INC-142** is created, `#inc-142-checkout-failing` Slack channel is created with her in it, she is IC, the incident page link is posted, and a short announcement goes to `#incidents`.
5. IncidentHub triggers pages via PagerDuty for *checkout-api* on-call, the IC on-call, and exec on-call. Acknowledgements appear in the channel and on the timeline.
6. Marcus (IC on-call) joins; Priya hands IC to him with `/incident role ic @marcus` and goes back to debugging.

### J2. Run the response
1. Marcus updates the **current summary** on the incident page; it is pinned in the channel.
2. He assigns Comms Lead to Sam. He creates tasks: "Roll back deploy 4512 – @priya", "Check payment provider status – @lee".
3. Responders post findings in the channel; important messages are added to the timeline with the 📌 reaction or the "Add to timeline" message action.
4. At 30 minutes since the last update, Sam gets a reminder in Slack with a link to compose an update.

### J3. Publish an update
1. Sam opens the composer (web or `/incident update`), picks the "Internal – business" template, which pre-fills status, severity, summary, and impact.
2. Edits, selects destinations (`#incidents`, leadership email list), and publishes.
3. The update is posted, emailed, and recorded on the timeline; the next reminder resets.

### J4. Resolve and review
1. After the rollback, Marcus sets **Monitoring**, then **Resolved** 20 minutes later; a final update is prompted.
2. A postmortem draft is created and assigned to Aisha (owning team's manager by default), due in 5 business days, pre-filled with summary, impact, timeline, participants and tasks.
3. Aisha edits it, adds contributing factors and follow-up actions with owners, sends it for review, then publishes. The incident moves to **Closed**.

### J5. Private security incident
1. A security engineer declares with "Private" ticked.
2. The Slack channel is private, no `#incidents` announcement is sent, and only invited people can open the incident page or find it in search.

---

## 6. Functional Requirements by Epic

Priority: **P0** = required for MVP launch, **P1** = MVP if capacity allows, otherwise first fast-follow. Traceability to [analysis.md](analysis.md) FR IDs in brackets.

### Epic E1. Foundations: workspace, identity, access, audit

| ID | Story | Priority |
|----|-------|----------|
| E1-1 | As a user, I sign in with the organisation's SSO (SAML/OIDC) so I don't manage another password. [FR-ADM-3] | P0 |
| E1-2 | As an admin, I manage users, teams, and workspace roles (Admin, Member, Viewer). [FR-ADM-3] | P0 |
| E1-3 | As a user, my Slack identity is linked to my IncidentHub account so Slack actions are attributed to me. | P0 |
| E1-4 | As an auditor, every create/update/delete is recorded in an immutable audit log with actor, time, before/after. [NFR-6] | P0 |
| E1-5 | All data is scoped to a workspace id; every query enforces it. [NFR-12] | P0 |

**Acceptance criteria**
- Users without an SSO session cannot access any page or API; SSO-provisioned users default to **Member** (configurable).
- Slack actions by an unlinked Slack user prompt them to link their account once; the action proceeds after linking.
- Audit log entries cannot be edited or deleted through the UI or API; admins can view and export them.
- Automated test proves a user in workspace A cannot read workspace B data via any API.

### Epic E2. Service catalog and paging integration

| ID | Story | Priority |
|----|-------|----------|
| E2-1 | As an admin, I create services with name, description, owning team, tier, and links (runbook, dashboard). [FR-ADM-2] | P0 |
| E2-2 | As an admin, I connect PagerDuty and/or Opsgenie with an API key and map each service to a paging-tool service / escalation policy. | P0 |
| E2-3 | As an admin, I set the IC on-call and exec on-call schedules (paging-tool schedules) used for SEV1/SEV2. | P0 |
| E2-4 | As an IC, when an incident is declared or services are added, the on-call for each affected service is paged automatically per severity rules. [FR-PPL-4] | P0 |
| E2-5 | As an IC, I see who has been paged, who acknowledged, and escalations, on the incident page and timeline. [FR-PPL-5] | P0 |
| E2-6 | As an IC, I can manually page a person, team, or service from the incident. [FR-PPL-6] | P0 |
| E2-7 | As anyone, I can see who is currently on call for a service from the service page. | P1 |

**Acceptance criteria**
- Page triggered within **30 seconds** of declaration (p95).
- Page payload includes incident id, title, severity, affected service, and incident link.
- Acknowledge/escalate events from the paging tool (webhook) appear on the timeline within 10 seconds.
- If the paging call fails, the IC sees a visible error on the incident page and in the Slack channel, the call is retried (3 attempts, backoff), and a fallback Slack DM + email is sent to the service's owning team.
- Resolving the incident resolves the related paging-tool incidents.

### Epic E3. Incident declaration and lifecycle

| ID | Story | Priority |
|----|-------|----------|
| E3-1 | As any Member, I declare an incident from Slack (`/incident declare <title>`) or the web, with only a title required. [FR-DEC-1, FR-DEC-2] | P0 |
| E3-2 | As the declarer, I can set severity, affected services, description, and "Private" at declaration or later. | P0 |
| E3-3 | As an IC, I move the incident through statuses (Section 4.1), and can reopen a resolved incident within 72 h. [FR-DEC-4] | P0 |
| E3-4 | As an IC, I change severity; the new severity's rules apply. [FR-DEC-5] | P0 |
| E3-5 | As a declarer, I'm warned if an open incident already affects the same service, and can join it instead. [FR-DEC-3] | P1 |
| E3-6 | As an IC, I mark an incident private, or a private incident public (one-way warning shown). [FR-DEC-8] | P0 |
| E3-7 | As an IC, I link related incidents. [FR-DEC-7] | P1 |

**Acceptance criteria**
- Incidents get a sequential human-readable id (`INC-<n>`).
- Declaration completes (incident + Slack channel + page link) in **under 10 seconds** (p95).
- Declarer becomes IC by default. [FR-PPL-2]
- Times recorded: `declared_at`, `detected_at` (editable, defaults to declared), `acknowledged_at` (first ack), `mitigated_at` (first entry into Monitoring), `resolved_at`, `closed_at`.
- Setting Resolved prompts for a final update and a resolution note (both skippable with one click).

### Epic E4. Incident workspace: page, Slack channel, roles

| ID | Story | Priority |
|----|-------|----------|
| E4-1 | As anyone involved, I see one incident page with status, severity, duration, current summary, impact, affected services (with runbook/dashboard links), roles, participants, open tasks, next update due, and timeline. [FR-CTX-1, FR-CTX-3] | P0 |
| E4-2 | As an IC, I edit a **current summary** shown at the top of the page and pinned in Slack, with "last updated by/at". [FR-CTX-2] | P0 |
| E4-3 | As an IC, I assign/reassign IC, Comms Lead, Scribe and add Responders from web or Slack (`/incident role <role> @user`). Handoffs are logged and the new holder notified. [FR-PPL-1, FR-PPL-3] | P0 |
| E4-4 | As a declarer, a Slack channel `#inc-<n>-<slug>` is created automatically; paged and assigned people are invited. Private incidents get a private channel. [FR-PPL-7] | P0 |
| E4-5 | As a responder, I can run `/incident status` in the channel to see a summary card. | P0 |
| E4-6 | As an IC, I record hypotheses (suspected / testing / ruled out). [FR-CTX-5] | P1 |
| E4-7 | As an IC, I add a video bridge link to the incident (manual field). | P1 |

**Acceptance criteria**
- Incident page updates in real time (no refresh) within 2 seconds of a change.
- Page usable on a 375 px wide phone screen: summary, status, severity, roles, and tasks visible without horizontal scrolling.
- Incident cannot be left without an IC; removing the IC requires naming a replacement.
- Slack channel is archived 7 days after the incident is Closed (configurable).

### Epic E5. Automatic timeline

| ID | Story | Priority |
|----|-------|----------|
| E5-1 | The system adds timeline events for: declaration, status/severity/privacy changes, role changes, people paged/acked/joined, summary edits, updates published, tasks created/completed, postmortem created. [FR-DOC-1] | P0 |
| E5-2 | As a responder, I add a Slack message to the timeline with the 📌 reaction or the "Add to timeline" message action. | P0 |
| E5-3 | As a participant, I add manual timeline entries and adjust timestamps (with audit). [FR-DOC-2] | P0 |
| E5-4 | As a participant, I filter the timeline (all / key events / updates / Slack messages). | P1 |

**Acceptance criteria**
- System events appear within 2 seconds of the action.
- Slack messages added to the timeline keep author, original timestamp, text, and a permalink.
- Edits to timeline entries show "edited" and are in the audit log; system events cannot be deleted, only hidden from the postmortem.

### Epic E6. Stakeholder updates and reminders

| ID | Story | Priority |
|----|-------|----------|
| E6-1 | As a Comms Lead / IC, I compose an update from a template per audience (Internal – technical, Internal – business/exec), pre-filled with status, severity, summary, impact. [FR-COM-1] | P0 |
| E6-2 | As a Comms Lead / IC, I publish one update to multiple destinations: incident channel, `#incidents` (or other configured channels), and email lists. [FR-COM-3] | P0 |
| E6-3 | As a Comms Lead (or IC if unset), I get a Slack reminder when no update has been published within the severity's cadence. [FR-COM-2] | P0 |
| E6-4 | As a stakeholder, I subscribe to an incident, or to all incidents of a severity or service, by Slack DM or email. [FR-COM-4] | P1 |
| E6-5 | As an IC, a short announcement is posted to `#incidents` automatically on declaration of public SEV1–SEV3 incidents. | P0 |

**Acceptance criteria**
- Reminder fires at cadence ± 1 minute after the last published update (or after declaration if none); escalates to IC if not acted on after 10 more minutes.
- Published updates are immutable; corrections are published as a new update.
- Private incidents never publish to broad channels or lists; only to the private incident channel and explicitly chosen people.
- Email updates include incident id, severity, status, summary, and link; they render correctly in common email clients.

### Epic E7. Action items

| ID | Story | Priority |
|----|-------|----------|
| E7-1 | As a participant, I create a task with title, owner, type (mitigation / follow-up), optional due date, from web or `/incident action "<title>" @owner`. [FR-ACT-1, FR-ACT-3] | P0 |
| E7-2 | As a responder, I create a task from a Slack message via a message action. [FR-ACT-2] | P1 |
| E7-3 | As an owner, I get notified on assignment and can update status (open / in progress / done) from Slack or web. | P0 |
| E7-4 | As a manager, I see all open follow-ups for my team's incidents, with overdue items highlighted. [FR-ACT-5] | P1 |
| E7-5 | As an owner, I get a weekly Slack digest of my overdue follow-ups. | P1 |

**Acceptance criteria**
- Open mitigation tasks are listed on the incident page; resolving the incident prompts to close or convert them to follow-ups.
- Follow-ups can have an external ticket URL (manual) until ticketing sync ships in Phase 2.

### Epic E8. Postmortems

| ID | Story | Priority |
|----|-------|----------|
| E8-1 | On resolve, a postmortem draft is created for severities that require one (and optionally for others), pre-filled with summary, impact, duration, affected services, participants, timeline (key events), and tasks. [FR-DOC-3] | P0 |
| E8-2 | The postmortem gets an owner (default: owning team's manager of the first affected service, else IC) and a due date per severity. [FR-DOC-4] | P0 |
| E8-3 | As an owner, I edit the postmortem in a blameless template: summary, impact, timeline, contributing factors, what went well, what went poorly, follow-up actions. [FR-DOC-5] | P0 |
| E8-4 | As an owner, I move it Draft → In review → Published; reviewers (IC + chosen people) can comment and approve. [FR-DOC-4] | P0 |
| E8-5 | As an owner, I get reminders 2 days before and on the due date; overdue postmortems are flagged to the manager. | P0 |
| E8-6 | As anyone, I export a published postmortem as Markdown or PDF. [FR-DOC-8] | P1 |

**Acceptance criteria**
- Publishing a postmortem moves the incident to Closed.
- Follow-up actions created in the postmortem appear in E7 lists.
- Editor supports headings, lists, links, code blocks, and images (paste/upload).

### Epic E9. Incident list and search

| ID | Story | Priority |
|----|-------|----------|
| E9-1 | As anyone, I see a list of incidents with id, title, severity, status, services, IC, duration, started time; open incidents first. [FR-DOC-6] | P0 |
| E9-2 | I filter by status, severity, service, team, date range, and tag, and search by text across title, summary, and postmortem. | P0 |
| E9-3 | As an IC or postmortem owner, I add tags (e.g. cause category). | P1 |

**Acceptance criteria**
- Search results respect privacy: private incidents only for invited users.
- List loads in under 2 seconds for 10,000 incidents.

### Epic E10. Administration

| ID | Story | Priority |
|----|-------|----------|
| E10-1 | As an admin, I edit severity levels: names, definitions, paging rules, update cadence, postmortem requirement and due days, announcement channels. [FR-ADM-1] | P0 |
| E10-2 | As an admin, I edit update and postmortem templates with placeholders (e.g. `{{status}}`, `{{summary}}`). [FR-ADM-4] | P0 |
| E10-3 | As an admin, I install the Slack app, choose the announcement channel, and set channel naming and archive rules. | P0 |
| E10-4 | As an admin, I manage email distribution lists used for updates. | P0 |

### Epic E11. KPI measurement

| ID | Story | Priority |
|----|-------|----------|
| E11-1 | The system stores all lifecycle timestamps needed for MTTR, time to first update, MTTA. | P0 |
| E11-2 | As an admin, I see a simple report of the three primary KPIs (MTTR, time to first update, adoption proxy: incidents declared per month) by severity and month, with CSV export. | P0 |

> Note: the full analytics dashboard is Phase 2. E11 is the minimum needed to measure MVP success. "Adoption" is measured by comparing incidents in IncidentHub against the organisation's other incident sources (e.g. paging-tool incidents) during the pilot.

---

## 7. Slack App Specification

| Command / action | Where | Result |
|------------------|-------|--------|
| `/incident declare [title]` | Any channel | Opens declare modal (title prefilled) |
| `/incident status` | Incident channel | Posts summary card (ephemeral) |
| `/incident summary <text>` | Incident channel | Updates current summary (IC/Scribe) |
| `/incident severity <1-4>` | Incident channel | Changes severity (IC) |
| `/incident set <investigating\|identified\|monitoring\|resolved>` | Incident channel | Changes status (IC) |
| `/incident role <ic\|comms\|scribe\|responder> @user` | Incident channel | Assigns role |
| `/incident page <@user\|team\|service>` | Incident channel | Pages via paging tool |
| `/incident update` | Incident channel | Opens update composer modal |
| `/incident action "<title>" @owner [follow-up]` | Incident channel | Creates task |
| `/incident help` | Anywhere | Lists commands |
| 📌 reaction / "Add to timeline" | Message in incident channel | Adds message to timeline |
| "Create action" message action | Message in incident channel | Opens task modal prefilled with message |

- Pinned **status card** in each incident channel updates live (status, severity, IC, Comms Lead, summary, next update due).
- Commands that need a role reply with a clear ephemeral error if the user lacks it.

---

## 8. Notifications

| Event | Who | Channel |
|-------|-----|---------|
| Incident declared (public, SEV1–SEV3) | Announcement channel | Slack |
| Paged | On-call per rules | Paging tool |
| Role assigned / handed off | New role holder | Slack DM |
| Update due | Comms Lead (else IC); IC after +10 min | Slack DM |
| Update published | Chosen destinations, subscribers | Slack, email |
| Task assigned | Owner | Slack DM |
| Incident resolved | Incident channel, announcement channel, subscribers | Slack, email |
| Postmortem assigned / due soon / overdue | Owner; manager when overdue | Slack DM, email |
| Paging failure | IC, incident channel; owning team (fallback) | Slack, email |

---

## 9. Data Model (summary)

Every entity carries `workspace_id`.

| Entity | Key fields |
|--------|------------|
| Workspace | id, name, settings |
| User | id, name, email, slack_user_id, workspace_role |
| Team | id, name, manager_user_id, members |
| Service | id, name, description, tier, team_id, paging_service_ref, links |
| SeverityLevel | id, rank, name, definition, paging_rules, update_cadence_min, postmortem_required, postmortem_due_days, announce_channels |
| Incident | id, number, title, description, severity_id, status, is_private, summary, summary_updated_by/at, impact, declared/detected/acknowledged/mitigated/resolved/closed_at, slack_channel_id |
| IncidentService | incident_id, service_id |
| IncidentRole | incident_id, user_id, role, assigned_at, ended_at |
| Participant | incident_id, user_id, joined_at |
| Page | incident_id, target, paging_tool, external_id, status, sent/acked_at |
| TimelineEvent | incident_id, type, occurred_at, actor_id, content, source (system/slack/manual), slack_permalink, hidden_from_postmortem |
| StatusUpdate | incident_id, template_id, audience, body, destinations, published_by, published_at |
| ActionItem | incident_id, postmortem_id?, title, type, owner_id, status, due_at, external_url |
| Postmortem | incident_id, owner_id, due_at, status, content, reviewers, published_at |
| Template | id, kind (update/postmortem), audience, body |
| Subscription | user_id, scope (incident/severity/service), scope_id, channel |
| AuditLog | actor_id, entity, entity_id, action, before, after, at |

---

## 10. Non-Functional Requirements

| Area | Requirement |
|------|-------------|
| **Availability** | 99.95% monthly; hosted independently of the organisation's production infrastructure, multi-zone; documented degraded mode. |
| **Degraded mode** | If Slack is unavailable, the web app keeps full function and queues Slack actions; if the paging tool is unavailable, fallback notifications (Section E2). |
| **Performance** | Declare < 10 s end to end (p95); page trigger < 30 s (p95); real-time updates < 2 s; page load < 2 s. |
| **Security** | SSO, RBAC, workspace scoping, private incidents, TLS 1.2+, encryption at rest, secrets (API keys) stored encrypted and never shown after entry. |
| **Audit** | Immutable audit log, retained ≥ 2 years. |
| **Data retention** | Incidents and postmortems kept indefinitely by default; admin-configurable. |
| **Usability** | Mandatory field for declaration: title only. Responsive down to 375 px. |
| **Accessibility** | WCAG 2.1 AA for the web app. |
| **Scale (MVP)** | 2,000 users, 500 services, 20 concurrent open incidents, 10,000 historical incidents. |
| **API** | Internal REST API used by the web app, documented, ready to expose publicly later. |
| **Observability** | The product monitors itself (uptime, error rates, Slack/paging integration health) with alerts to the product team. |

---

## 11. Release Plan

| Milestone | Scope | Exit criteria |
|-----------|-------|---------------|
| **M0 Foundations** | E1, E10-3 (Slack install), service catalog (E2-1) | Users sign in via SSO; Slack app installed; services configured |
| **M1 Declare & coordinate** | E3, E4, E5 | Incident declared from Slack with channel, roles, live page, automatic timeline |
| **M2 Page & communicate** | E2 (paging), E6, E7 | On-call paged via PagerDuty/Opsgenie; updates published with reminders; tasks tracked |
| **M3 Learn & measure** | E8, E9, E10 (rest), E11 | Postmortem flow end to end; search; KPI report |
| **Pilot** | 1–2 engineering teams, 4–6 weeks | All pilot-team incidents run in IncidentHub; no P0 bugs open; pilot feedback reviewed |
| **GA (internal)** | All engineering teams | Launch checklist done; runbook and training material published |

P1 stories are scheduled after their milestone's P0 stories and may move to the fast-follow release after GA.

---

## 12. Dependencies

| Dependency | Needed for | Owner |
|------------|-----------|-------|
| SSO provider app registration | E1 | IT |
| Slack workspace admin approval for the app (scopes: channels, chat, commands, reactions, users) | E3–E7 | IT / Slack admin |
| PagerDuty or Opsgenie API access and service/schedule mapping | E2 | SRE |
| Email sending service and distribution lists | E6, E8 | IT |
| Service catalog data (services, owners) | E2 | Engineering managers |
| Hosting independent of production | NFR availability | Platform |

---

## 13. Risks

| Risk | Mitigation |
|------|------------|
| Teams keep using plain Slack channels | Slack-first commands, title-only declaration, visible time savings (auto timeline, pre-filled postmortem); exec sponsorship for pilot |
| Paging tool outage blocks mobilisation | Retry + fallback Slack DM/email; visible failure to IC |
| Slack API limits or outages | Queue and retry; web app fully functional on its own |
| Service catalog incomplete, so wrong people paged | Seed catalog before pilot; "unmapped service" warning; manual paging always available |
| Private incident data leakage | Privacy checks on every query, search, and notification; dedicated test suite |

---

## 14. Open Questions

1. Which paging tool is used today: PagerDuty, Opsgenie, or both? (Affects E2 build order.)
2. Which SSO provider (Google Workspace, Okta, Azure AD)?
3. Name of the Slack announcement channel and leadership email list?
4. Who is the exec sponsor and which 1–2 teams will pilot?
5. Which ticketing tool for Phase 2 follow-up sync (Jira, Linear)?

---

## 15. Technical Decisions (architecture inputs, 2026-12-17)

| Topic | Decision |
|-------|----------|
| Cloud (target) | **AWS** |
| Isolation from production | **Not now: demo setup first.** Separate account + region is the target for the real rollout |
| Tech stack | **TypeScript full stack**: Node.js API, React (Next.js) web app, PostgreSQL for the real build |
| Timeline | **Working MVP demo in ~20 minutes** |

### 15.1 Demo MVP scope (20-minute build)

Given the timebox, the first build is a **runnable demo**, not the production system:

- **One Next.js app** (UI + API routes), run locally; no cloud deployment yet.
- **Storage:** local file/SQLite instead of PostgreSQL; same data model, so it can move later.
- **No real integrations:** Slack, PagerDuty/Opsgenie, email, and SSO are **simulated** (user picker instead of sign-in, "paged" and "posted to Slack" events written to the timeline).
- **Covers the core loop:** declare incident (title, severity, services, private) → incident page with status, roles, current summary → automatic timeline → status updates with templates → action items → resolve → pre-filled postmortem draft → incident list.
- **Out of the demo:** reminders, escalation, permissions, audit log, search, KPI report, admin settings (seeded defaults instead).

Deferred until after the demo: recovery targets (RTO/RPO), scale validation, deployment model, Slack plan and app approval, email service, on-call for IncidentHub itself.

---

## 16. Glossary

| Term | Meaning |
|------|---------|
| **IC** | Incident Commander: the person running the response |
| **MTTA** | Mean time to acknowledge |
| **MTTR** | Mean time to resolve |
| **Postmortem** | Blameless written review of an incident and its follow-ups |
| **SEV** | Severity level (SEV1 most severe) |
| **On-call** | Engineer currently responsible for responding to pages for a service |
