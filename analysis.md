# Business Analysis: Incident Management Product

| | |
|---|---|
| **Document** | Business Analysis / Requirements Discovery |
| **Role** | Business Analyst |
| **Date** | 2026-12-17 |
| **Status** | Draft v1 for review |
| **Working product name** | *IncidentHub* (placeholder) |

---

## 1. Problem Statement

> When a production system goes down, engineering teams need to **coordinate people**, **understand what's broken**, **communicate updates**, **track actions**, and **document what happened**.

### 1.1 Restated problem

During an outage, teams are under time pressure, stress, and incomplete information. The work of *responding* (fixing the system) competes with the work of *managing the response*: who is doing what, who needs to know, what has been tried, and what has to be written down. Today that overhead is spread across chat channels, phone calls, dashboards, spreadsheets, and people's memory. The result is slower recovery, confused stakeholders, duplicate effort, and post-incident reviews that are incomplete or never happen.

### 1.2 Core insight

The problem is **not** a lack of tools. Teams already have monitoring, chat, ticketing, and docs. The problem is that **nothing ties them together around the incident**, and that **documentation and communication cost the most effort exactly when people have the least time for them**.

So the product's job is to:
1. Give every incident **one place** where it lives, from detection to retrospective.
2. **Capture what happens automatically** (timeline, decisions, actions) instead of asking people to write it up later.
3. **Take routine coordination work off the responders** (paging, reminders, status updates, role handoffs).

### 1.3 The five needs, analysed

| # | Need | What goes wrong today | Root cause | What the product must do |
|---|------|------------------------|------------|---------------------------|
| 1 | **Coordinate people** | Wrong or too many people paged; nobody clearly in charge; experts hard to find; responders burn out on long incidents | No clear roles, no reliable on-call and service-ownership data, manual escalation | Declare the incident, assign roles (Incident Commander, etc.), page the right on-call by service, escalate automatically, support handoffs |
| 2 | **Understand what's broken** | Context scattered across dashboards, alerts, deploy logs; each new joiner asks "what's going on?" | No shared, current view of the incident's impact and suspected cause | One incident page with impact, affected services, linked alerts, recent changes and deploys, and current hypothesis |
| 3 | **Communicate updates** | Stakeholders interrupt responders; customers hear late or inconsistently; support has no script | Updates are ad hoc, unowned, and written from scratch each time | Scheduled update reminders, templates by audience (internal, exec, customer), one-click publishing to chat, email, and status page |
| 4 | **Track actions** | Tasks are said aloud or in chat and lost; two people do the same thing; follow-ups never get done | No structured task list during or after the incident | Action items with owner, status, and due date, both live (mitigation) and after (follow-ups), synced to the team's ticketing tool |
| 5 | **Document what happened** | Postmortems written days later from memory; timelines rebuilt by scrolling chat; lessons not shared; same incident repeats | Documentation is a separate manual job done after the fact | Auto-built timeline, postmortem template pre-filled from incident data, review workflow, searchable incident history and trends |

---

## 2. Incident Lifecycle (scope of the product)

```
 Detect ──► Triage & Declare ──► Mobilize ──► Investigate & Mitigate ──► Resolve ──► Review & Learn
   │              │                  │                  │                    │              │
 alerts,      severity,          roles, paging,    timeline, tasks,     close, notify,  postmortem,
 reports      incident page     war room, notify   updates, context      final update    follow-ups,
                                                                                         analytics
```

| Stage | Key activities | Product support |
|-------|----------------|-----------------|
| **Detect** | Alert fires, or a human/customer reports a problem | Ingest alerts from monitoring; manual "declare incident" from web, chat or mobile |
| **Triage & Declare** | Decide whether it is an incident and how bad | Severity guide, impact questions, dedupe against open incidents |
| **Mobilize** | Get the right people together | Auto-page on-call for affected services, create chat channel and bridge, assign roles |
| **Investigate & Mitigate** | Find cause, stop the bleeding | Live timeline, task board, linked context (alerts, deploys, runbooks), hypotheses log |
| **Resolve** | Confirm recovery, stand down | Resolution checklist, final stakeholder update, status page closed |
| **Review & Learn** | Understand why and prevent repeats | Pre-filled postmortem, review meeting, follow-up actions tracked to done, trend reports |

---

## 3. Stakeholders and Personas

### 3.1 Stakeholder map

| Stakeholder | Interest | Influence | Involvement |
|-------------|----------|-----------|-------------|
| On-call engineers | Get paged correctly, fix fast, less admin | Medium | Primary users |
| Incident Commanders (ICs) | Run a calm, organised response | High | Primary users |
| SRE / Platform team | Reliability practice, tooling owner | High | Admins, champions |
| Engineering managers | Team health, follow-up completion, MTTR | High | Secondary users |
| Customer support / Success | Know what to tell customers, and when | Medium | Secondary users |
| Communications / PR | Accurate external messaging for major incidents | Medium | Occasional users |
| Executives (CTO, VP Eng) | Business impact, risk, trends | High | Consumers of reports |
| Customers / end users | Know if service is down and when it's back | Low (direct) / High (indirect) | Read-only via status page |
| Security / Compliance | Audit trail, incident records, regulatory reporting | Medium | Reviewers |

### 3.2 Personas

**P1. Priya, On-call Engineer**
- Paged at 2 a.m., half awake, not always the owner of the failing service.
- *Needs:* to know instantly what's affected, what changed recently, and who else is involved; to focus on fixing, not on writing updates.
- *Frustrations:* noisy alerts, unclear ownership, being pinged by five managers asking for status.

**P2. Marcus, Incident Commander**
- Senior engineer or SRE who coordinates instead of debugging.
- *Needs:* a single view of who is doing what, open tasks, and when the next update is due; easy role delegation and handoff.
- *Frustrations:* keeping track in his head; repeating the summary every time someone joins.

**P3. Aisha, Engineering Manager**
- Not on the front line; accountable for reliability of her team's services.
- *Needs:* incident status without disturbing responders; afterwards, follow-ups done and patterns visible.
- *Frustrations:* postmortems that never happen; the same root cause recurring.

**P4. Leo, Customer Support Lead**
- Fielding a spike in tickets and calls.
- *Needs:* an approved, current customer-facing message and ETA, and a place to report customer impact back to engineering.
- *Frustrations:* learning about outages from customers first.

**P5. Dana, VP Engineering / Executive**
- *Needs:* a short business-impact summary for major incidents; monthly reliability trends.
- *Frustrations:* detail-heavy updates; no consistent metrics across teams.

**P6. External customer**
- *Needs:* an honest, timely status page and notification when service is restored.

---

## 4. Current State (As-Is) vs Future State (To-Be)

| Area | As-Is | To-Be |
|------|-------|-------|
| Declaration | Someone posts in a general channel; unclear if it's "official" | One action (web, chat command, or alert) declares an incident with severity, creating a page, channel, and bridge |
| Paging | Manual lookup of who is on call; phone calls | Auto-page on-call by affected service; escalation if not acknowledged |
| Roles | Implicit; whoever is loudest leads | Explicit roles shown on the incident page; handoff is logged |
| Shared context | Each person opens their own dashboards | Incident page links alerts, services, recent deploys, runbooks, current summary |
| Updates | Ad hoc, typed from scratch, often forgotten | Reminders at a cadence set by severity; templates per audience; publish once to many channels |
| Tasks | Spoken or in chat, lost | Live task list with owners; follow-ups synced to the ticketing tool |
| Timeline | Rebuilt from chat days later | Built automatically from events, chat messages pinned to the timeline, and role changes |
| Postmortem | Blank doc, often skipped | Pre-filled draft, owner assigned, due date tracked, review workflow |
| Learning | Knowledge stays in people's heads | Searchable incident history, tags, trends, recurring-cause reports |

---

## 5. Goals and Non-Goals

### 5.1 Business goals
- **G1** Reduce Mean Time To Resolve (MTTR) by cutting coordination overhead.
- **G2** Reduce Mean Time To Acknowledge/Mobilize (MTTA) through correct, automatic paging.
- **G3** Improve stakeholder and customer trust through timely, consistent communication.
- **G4** Raise postmortem completion and follow-up closure, so incidents don't repeat.
- **G5** Provide leadership with reliable reliability metrics.

### 5.2 Non-goals (for the first release)
- Replacing monitoring/observability tools (we integrate with them, we don't collect metrics).
- Replacing chat or ticketing tools (we sit on top of them).
- Automated root-cause diagnosis or self-healing remediation (possible later, AI-assisted).
- Full ITSM suite (change management, asset management, service catalog beyond what incidents need).

---

## 6. Scope and Prioritisation (MoSCoW)

### 6.1 MVP: Must have
1. Incident declaration (web + chat command) with title, severity, affected services, description.
2. Incident page: status, severity, impact summary, roles, participants, live timeline.
3. Roles: Incident Commander, Communications Lead, responders; assign, reassign, handoff.
4. Basic service catalog: services with owning team and on-call contact.
5. Paging/notification of the on-call for affected services, with acknowledgement and escalation.
6. Auto-created chat channel per incident, two-way sync of key messages to the timeline.
7. Status updates: compose with templates, reminder cadence by severity, publish to internal channels and email.
8. Action items: create, assign, status, during and after the incident.
9. Automatic timeline of all state changes, role changes, updates, and pinned messages.
10. Postmortem template pre-filled from incident data, with owner and due date.
11. Incident list with search and filters (status, severity, service, date).
12. Authentication (SSO) and role-based access control.
13. Audit log of all changes.

### 6.2 Should have (Phase 2)
- Public status page with subscriber notifications.
- Integrations with monitoring/alerting tools (alerts open or attach to incidents).
- Two-way sync of follow-up actions with ticketing tools.
- On-call schedules and rotations built in (if not delegated to an existing paging tool).
- Runbook linking per service, with checklists inside the incident.
- Metrics dashboard: MTTA, MTTR, incidents by severity/service, postmortem and follow-up completion.
- Video/voice bridge auto-creation.
- Mobile-friendly experience and push notifications.

### 6.3 Could have (Phase 3)
- AI assistance: summarise the incident for late joiners, draft stakeholder updates, draft postmortem narrative, suggest similar past incidents.
- Change correlation: show recent deploys and config changes for affected services.
- Customer-impact estimation (affected users, revenue at risk).
- Workflow automation rules ("when SEV1 is declared, page exec on-call and open bridge").
- Incident drills / game days mode.

### 6.4 Won't have (this release)
- Built-in metric collection or log storage.
- Automated remediation actions on production systems.

---

## 7. Functional Requirements

IDs: `FR-<area>-<n>`. Priority: M = Must, S = Should, C = Could.

### 7.1 Incident declaration and lifecycle (DEC)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DEC-1 | Any authenticated user can declare an incident from the web app or a chat command. | M |
| FR-DEC-2 | Declaration captures title, severity, affected services, short description; only title is mandatory so declaring is fast. | M |
| FR-DEC-3 | The system warns about possible duplicates (open incidents on the same services). | S |
| FR-DEC-4 | Incident states: *Investigating → Identified → Monitoring → Resolved → Closed (postmortem done)*. Every change is timestamped and attributed. | M |
| FR-DEC-5 | Severity can be changed during the incident; a change triggers re-evaluation of paging and update cadence. | M |
| FR-DEC-6 | Incidents can be opened automatically from an incoming alert. | S |
| FR-DEC-7 | Incidents can be merged, or linked as related. | S |

### 7.2 People coordination (PPL)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-PPL-1 | Roles: Incident Commander (exactly one), Communications Lead, Scribe (optional), Responders. | M |
| FR-PPL-2 | The declarer becomes IC by default until reassigned. | M |
| FR-PPL-3 | Role handoff records who handed to whom and when; the new holder is notified. | M |
| FR-PPL-4 | On declaration, the on-call person for each affected service is paged. | M |
| FR-PPL-5 | Pages need acknowledgement; unacknowledged pages escalate per policy (e.g. after 5 min to secondary, then manager). | M |
| FR-PPL-6 | The IC can add people or teams to the incident by name, team or service. | M |
| FR-PPL-7 | A dedicated chat channel is created per incident, with responders invited. | M |
| FR-PPL-8 | A voice/video bridge link is created and shown on the incident page. | S |
| FR-PPL-9 | Show how long each responder has been engaged, to prompt handoffs on long incidents. | C |

### 7.3 Situational awareness (CTX)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-CTX-1 | Incident page shows: current status, severity, current summary, impact, affected services, roles, duration, next update due. | M |
| FR-CTX-2 | A "current summary" field, editable by IC, always shown at the top for late joiners. | M |
| FR-CTX-3 | Linked alerts, dashboards, and runbooks per affected service are shown. | S |
| FR-CTX-4 | Recent deployments/changes for affected services are shown. | C |
| FR-CTX-5 | Hypotheses log: record what was suspected, tested, and ruled out. | S |
| FR-CTX-6 | AI summary of the incident so far on request. | C |

### 7.4 Communication (COM)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-COM-1 | Compose status updates with templates per audience (internal technical, internal business/exec, external customer). | M |
| FR-COM-2 | Update reminders at a cadence set by severity (e.g. SEV1 every 30 min, SEV2 every 60 min); the reminder goes to the Comms Lead or IC. | M |
| FR-COM-3 | Publish one update to multiple destinations: incident channel, broader announcement channel, email lists. | M |
| FR-COM-4 | Stakeholders can subscribe to an incident or to all incidents for a service/severity. | S |
| FR-COM-5 | Public status page with component status and incident history; customer-facing updates require explicit approval. | S |
| FR-COM-6 | AI-drafted updates from the timeline, edited by a human before publishing. | C |

### 7.5 Action tracking (ACT)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ACT-1 | Create action items during the incident with title, owner, status (open / in progress / done), optional due time. | M |
| FR-ACT-2 | Create action items from a chat message (command or message action). | S |
| FR-ACT-3 | Action types: *mitigation* (during incident) and *follow-up* (after, preventive). | M |
| FR-ACT-4 | Follow-up actions sync two-way with the team's ticketing tool. | S |
| FR-ACT-5 | Overdue follow-ups are reported to owners and managers. | S |

### 7.6 Documentation and learning (DOC)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DOC-1 | The timeline records automatically: declaration, status/severity changes, role changes, people joining, updates published, actions created/completed, pinned chat messages. | M |
| FR-DOC-2 | Users can add manual timeline entries and edit timestamps (with audit). | M |
| FR-DOC-3 | On resolution, a postmortem is created from a template, pre-filled with summary, timeline, impact, participants, and actions. | M |
| FR-DOC-4 | Postmortem has an owner, due date (set by severity), review/approval step, and is required for SEV1/SEV2 by default. | M |
| FR-DOC-5 | Postmortems follow a blameless format: impact, timeline, contributing factors, what went well, what went poorly, follow-ups. | M |
| FR-DOC-6 | Incidents and postmortems are searchable and taggable (cause category, service, team). | M |
| FR-DOC-7 | Similar past incidents are suggested during a live incident. | C |
| FR-DOC-8 | Export of incident record and postmortem (PDF/Markdown) for compliance. | S |

### 7.7 Analytics (ANL)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ANL-1 | Dashboard: incident count, MTTA, MTTR by severity, service, and team over time. | S |
| FR-ANL-2 | Postmortem completion rate and follow-up closure rate. | S |
| FR-ANL-3 | Top recurring causes and most incident-prone services. | S |

### 7.8 Administration (ADM)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ADM-1 | Configure severity levels, definitions, and their defaults (paging, update cadence, postmortem required). | M |
| FR-ADM-2 | Manage service catalog: services, owning team, on-call contact or schedule, runbooks. | M |
| FR-ADM-3 | Manage teams, users, roles and permissions; SSO. | M |
| FR-ADM-4 | Manage templates (updates, postmortems) and integrations. | M |

---

## 8. Key User Stories with Acceptance Criteria

**US-1 Declare an incident (Priya, On-call)**
*As an on-call engineer, I want to declare an incident in seconds so that the response starts immediately.*
- Given I'm signed in, when I run the declare command with only a title, then an incident is created with default severity, I am IC, a chat channel is created, and I see a link to the incident page within 10 seconds.
- Severity and affected services can be added later without blocking declaration.

**US-2 Page the right people (Marcus, IC)**
*As an IC, I want the on-call for affected services paged automatically so that I don't have to look up who to call.*
- When affected services are set, their on-call contacts are paged.
- If a page is not acknowledged within the configured time, it escalates to the next level, and the escalation appears on the timeline.

**US-3 Bring a late joiner up to speed (Responder)**
*As someone joining mid-incident, I want a current summary so that I don't interrupt the team asking what's going on.*
- The incident page shows the current summary, status, severity, roles, open actions, and timeline in one view.
- The summary shows when it was last updated and by whom.

**US-4 Publish a stakeholder update (Comms Lead)**
*As a Comms Lead, I want reminders and templates so that updates go out on time and consistently.*
- A reminder fires at the severity's cadence if no update has been published in that window.
- I can choose a template, edit, and publish to several channels in one action; the update is recorded on the timeline.

**US-5 Track a mitigation task (Marcus, IC)**
*As an IC, I want to assign tasks during the incident so that nothing is dropped or duplicated.*
- I can create a task with an owner from the incident page or chat; the owner is notified.
- Open tasks are visible on the incident page; completion is recorded on the timeline.

**US-6 Get a draft postmortem (Aisha, Manager)**
*As an engineering manager, I want a pre-filled postmortem so that reviews actually happen and are accurate.*
- When the incident is resolved, a postmortem draft is created containing timeline, impact, participants and actions, with an owner and a due date.
- Overdue postmortems appear on my dashboard.

**US-7 Inform customers (Leo, Support)**
*As a support lead, I want an approved customer-facing message so that we tell customers the same thing everywhere.*
- I can see the latest approved external update on the incident page.
- External updates require approval before they appear on the status page.

**US-8 See reliability trends (Dana, Executive)**
*As a VP Engineering, I want monthly reliability metrics so that I can direct investment.*
- Dashboard shows incidents by severity, MTTA, MTTR, and follow-up closure rate, filterable by team and period.

---

## 9. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-1 | **Availability** | The product must be up when the customer's production is down. Target 99.95%+, hosted on infrastructure independent of customers' stacks, multi-region. **This is the most critical NFR.** |
| NFR-2 | **Graceful degradation** | If an integration (chat, paging, ticketing) is down, core incident page, timeline, and updates still work; queued actions retry. |
| NFR-3 | **Performance** | Declare-to-page under 30 seconds; incident page loads under 2 seconds; timeline updates in near real time (under 2 seconds). |
| NFR-4 | **Notification reliability** | Pages delivered via at least two channels (push, SMS, phone call) with delivery confirmation. |
| NFR-5 | **Security** | SSO (SAML/OIDC), MFA, RBAC, encryption in transit and at rest; some incidents (e.g. security breaches) restricted to named people. |
| NFR-6 | **Auditability** | Immutable audit log of every change, including edits to timeline and postmortems. |
| NFR-7 | **Compliance** | Support for SOC 2 / ISO 27001 evidence, data retention policies, data residency options. |
| NFR-8 | **Usability** | Usable by a stressed, sleepy engineer on a phone: minimal mandatory fields, clear next steps, mobile-friendly. |
| NFR-9 | **Accessibility** | WCAG 2.1 AA. |
| NFR-10 | **Scalability** | Support organisations with thousands of users, hundreds of services, and many concurrent incidents. |
| NFR-11 | **Interoperability** | Public API and webhooks for all core objects (incidents, updates, actions, timeline). |

---

## 10. Domain Model (Key Entities)

| Entity | Key attributes | Relationships |
|--------|----------------|---------------|
| **Incident** | id, title, severity, status, summary, impact, started_at, detected_at, acknowledged_at, mitigated_at, resolved_at, visibility | has many Roles, Participants, TimelineEvents, StatusUpdates, ActionItems; affects many Services; has one Postmortem |
| **Severity** | level, name, definition, page policy, update cadence, postmortem required | used by Incidents |
| **Service** | name, description, owning team, tier, runbook links, dashboards | belongs to Team; has OnCall; affected by Incidents |
| **Team** | name, members, escalation policy | owns Services |
| **User** | name, contact methods, notification preferences | member of Teams; holds Roles |
| **Role assignment** | role type, user, assigned_at, ended_at | belongs to Incident |
| **TimelineEvent** | type, timestamp, actor, content, source (system/chat/manual) | belongs to Incident |
| **StatusUpdate** | audience, content, published_at, channels, approved_by | belongs to Incident |
| **ActionItem** | title, type (mitigation/follow-up), owner, status, due, external ticket link | belongs to Incident or Postmortem |
| **Postmortem** | owner, due date, status (draft/in review/published), content sections | belongs to Incident; has ActionItems |
| **Alert** | source, payload, fired_at | may open or attach to Incident |
| **Subscription** | subscriber, scope (incident/service/severity), channel | — |

---

## 11. Proposed Severity Model (default, configurable)

| Severity | Definition | Example | Paging | Update cadence | Postmortem |
|----------|------------|---------|--------|----------------|------------|
| **SEV1 – Critical** | Core product unavailable or data loss/security breach for many customers | Checkout down for all users | On-call + IC + exec on-call | Every 30 min | Required, within 5 business days |
| **SEV2 – Major** | Major feature degraded, or significant subset of customers affected | Payments slow for one region | On-call + IC | Every 60 min | Required |
| **SEV3 – Minor** | Limited impact, workaround available | Report export failing | Owning team on-call | As needed | Optional |
| **SEV4 – Low** | Cosmetic or internal-only impact | Internal admin page error | No page, business hours | None | No |

---

## 12. Integrations

| Category | Purpose | Priority |
|----------|---------|----------|
| Chat (e.g. Slack, Microsoft Teams) | Declare, channel per incident, commands, updates, timeline capture | Must |
| Email / SMS / voice / push | Paging and notifications | Must |
| SSO identity providers | Authentication, user provisioning | Must |
| Monitoring & alerting tools | Alerts open or attach to incidents | Should |
| Existing paging / on-call tools | Use their schedules instead of building our own | Should |
| Ticketing (e.g. Jira, Linear) | Follow-up action sync | Should |
| Video conferencing | Auto-create bridge | Should |
| CI/CD and change tracking | Recent deploys for affected services | Could |
| Docs / wiki | Export postmortems | Could |

---

## 13. Success Metrics (KPIs)

| Metric | Definition | Target direction |
|--------|------------|------------------|
| **MTTA** | Time from detection to first responder acknowledgement | ↓ |
| **Time to mobilize** | Declaration to IC + responders engaged | ↓ |
| **MTTR** | Detection to resolution | ↓ (e.g. 20–30% in 6 months) |
| **Time to first update** | Declaration to first stakeholder update | ↓ (< 15 min for SEV1) |
| **Update cadence adherence** | % of required updates published on time | ↑ (> 90%) |
| **Postmortem completion** | % of SEV1/SEV2 incidents with a published postmortem by due date | ↑ (> 90%) |
| **Follow-up closure rate** | % of follow-up actions closed within target | ↑ |
| **Repeat incidents** | Incidents with the same root-cause category within 90 days | ↓ |
| **Adoption** | % of incidents managed in the product vs outside it | ↑ (> 95%) |
| **Responder satisfaction** | Post-incident pulse survey | ↑ |

---

## 14. Competitive Landscape (for positioning)

| Category | Typical players | Gap we can address |
|----------|-----------------|--------------------|
| Paging / on-call | PagerDuty, Opsgenie | Strong at alerting, weaker at end-to-end coordination and learning |
| Chat-native incident response | incident.io, FireHydrant, Rootly | Closest competitors; differentiate on simplicity, price, AI assistance, or fit for a target segment |
| Status pages | Atlassian Statuspage, Instatus | Communication only, no response workflow |
| ITSM | ServiceNow, Jira Service Management | Heavyweight, process-centric, slow for engineering teams |

**Positioning hypothesis:** an opinionated, chat-first incident workspace that captures the timeline automatically and produces the postmortem for you, aimed at engineering teams of 20–500 who have outgrown "a Slack channel and a Google Doc" but don't want enterprise ITSM.

---

## 15. Assumptions, Constraints, Risks

### 15.1 Assumptions
- A1. Target teams already use a chat tool and at least one monitoring tool.
- A2. Teams accept a lightweight incident process (roles, severities, postmortems); the product can ship sensible defaults.
- A3. Some customers will keep their existing paging tool; we must integrate rather than replace.

### 15.2 Constraints
- C1. Must be independent from customer infrastructure to stay available during their outages.
- C2. Must handle sensitive data (security incidents, customer data in timelines) under strict access control.

### 15.3 Risks and mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Our own outage during a customer's outage | Critical loss of trust | Multi-region, independent providers, degraded mode, status of our own service |
| Low adoption: teams keep working in plain chat | Product value not realised | Chat-first design, minimal fields, automation that saves visible time |
| Alert/notification fatigue | Responders ignore pages | Dedupe, severity-based routing, quiet hours for low severity |
| Postmortems seen as blame | People avoid documenting | Blameless template and guidance, focus on systems |
| Integration sprawl | High build and maintenance cost | Prioritise top chat, paging, ticketing tools; public API and webhooks for the rest |
| Sensitive information leaks in public updates | Legal/reputation damage | Approval step for external updates, separate internal and external fields |

---

## 16. Open Questions for Stakeholders

1. **Target customer:** internal tool for one organisation, or a multi-tenant SaaS product for many companies?
2. **Chat platform:** which one(s) must be supported first (Slack, Teams, Google Chat)?
3. **Paging:** build our own on-call scheduling and paging, or integrate with an existing tool first?
4. **Status page:** is a public customer status page in scope for the MVP?
5. **Severity definitions:** adopt the proposed SEV1–SEV4 model or an existing internal one?
6. **Compliance:** any regulatory requirements (SOC 2, ISO, HIPAA, GDPR, data residency)?
7. **Security incidents:** do they follow the same flow, with restricted visibility, or a separate flow?
8. **AI features:** appetite and data-privacy constraints for sending incident data to an AI model?
9. **Platform:** web-only MVP, or a native mobile app needed from day one?
10. **Success criteria:** which 2–3 KPIs will define success for the first release?

---

## 17. Recommended Next Steps

1. Review this analysis with stakeholders; answer the open questions (Section 16).
2. Confirm MVP scope (Section 6.1) and the default severity model (Section 11).
3. Produce user journey maps and low-fidelity wireframes for: declare, incident page, publish update, postmortem.
4. Write the Product Requirements Document (PRD) and break MVP into epics and stories.
5. Technical design: architecture, data model, integration approach, availability strategy.
6. Plan a pilot with one or two engineering teams; measure baseline MTTA/MTTR before rollout.
