# IncidentHub: Data Layer

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Purpose** | What data the demo stores, where, how it is read and written, and how it maps to the production database |
| **Code** | [incidenthub/src/lib/types.ts](incidenthub/src/lib/types.ts), [db.ts](incidenthub/src/lib/db.ts), [config.ts](incidenthub/src/lib/config.ts), [actions.ts](incidenthub/src/app/actions.ts) |
| **Production design** | [ARCHITECTURE.md](ARCHITECTURE.md) Section 6 |

---

## 1. Overview

The demo has two kinds of data:

| Kind | Where | Changes at runtime? |
|------|-------|---------------------|
| **Incident data** (incidents and everything inside them) | `incidenthub/data/db.json` | Yes, through Server Actions |
| **Reference data** (users, services, on-call, severity rules) | Constants in `src/lib/config.ts` | No (edit the code) |

```
 Browser form ──► Server Action (actions.ts) ──► mutateIncident() / readDB()+writeDB() (db.ts)
                                                         │
                                                         ▼
                                              data/db.json  (one JSON document)
 Server Component page ──► readDB() / getIncident() ─────┘
```

- **One JSON document** holds all incidents. Each incident embeds its timeline, updates, tasks and postmortem.
- The shape mirrors the planned PostgreSQL schema, so moving to Postgres changes storage, not the domain model.
- `data/` is **git-ignored**: each machine has its own data.

---

## 2. Storage

| Item | Detail |
|------|--------|
| File | `incidenthub/data/db.json`, resolved from the process working directory (`process.cwd()/data/db.json`) |
| Created | Automatically on first read if missing, with seed data (Section 5) |
| Format | Pretty-printed JSON (2-space indent) |
| Write method | Write to `db.json.tmp`, then rename over `db.json` (atomic on one filesystem, so a crash never leaves a half-written file) |
| Reset | Stop the app, delete `data/db.json`, start again: it reseeds |
| Backup | Copy the file. There is no other backup |

---

## 3. Data Model

Defined in [types.ts](incidenthub/src/lib/types.ts).

### 3.1 Root document: `DB`
| Field | Type | Meaning |
|-------|------|---------|
| `nextId` | number | Next incident number to assign (seed: 102) |
| `incidents` | `Incident[]` | All incidents |

### 3.2 `Incident`
| Field | Type | Notes |
|-------|------|-------|
| `id` | number | Incident number, shown as `INC-<id>`; also used in the URL |
| `title` | string | Required at declaration |
| `description` | string | Optional |
| `severity` | `1 \| 2 \| 3 \| 4` | SEV1 (critical) to SEV4 (low) |
| `status` | `investigating \| identified \| monitoring \| resolved \| closed` | |
| `isPrivate` | boolean | Visible only to `participantIds` |
| `summary`, `impact` | string | "Current summary" card |
| `summaryUpdatedAt`, `summaryUpdatedById` | ISO string, user id | Who last edited the summary |
| `serviceIds` | string[] | Affected services (ids from `config.ts`) |
| `icId` | user id | Incident Commander |
| `commsId` | user id \| null | Communications Lead |
| `participantIds` | user id[] | Everyone involved; drives private visibility |
| `slackChannel` | string | Simulated channel name, `#inc-<id>-<slug of title>` |
| `declaredAt` | ISO string | |
| `mitigatedAt`, `resolvedAt`, `closedAt` | ISO string, optional | Lifecycle timestamps (for MTTR) |
| `timeline` | `TimelineEvent[]` | Append-only history |
| `updates` | `StatusUpdate[]` | Published stakeholder updates |
| `actions` | `ActionItem[]` | Tasks |
| `postmortem` | `Postmortem \| null` | Created on resolve for SEV1/SEV2 |

### 3.3 Embedded records
| Type | Fields | Notes |
|------|--------|-------|
| `TimelineEvent` | `id`, `at`, `actorId` (null = system), `text`, `source` (`system` / `slack` / `manual`) | Only ever appended |
| `StatusUpdate` | `id`, `at`, `byId`, `audience`, `body`, `destinations[]` | Never edited after publishing |
| `ActionItem` | `id`, `title`, `ownerId`, `type` (`mitigation` / `follow-up`), `status` (`open` / `in_progress` / `done`), `createdAt` | |
| `Postmortem` | `ownerId`, `dueAt`, `status` (`draft` / `in_review` / `published`), `content` (markdown), `publishedAt?` | One per incident |

**IDs:** incidents use the `nextId` counter; embedded records use an 8-character random string (`newId()`). **Timestamps** are ISO 8601 UTC strings, shown in the browser's local time.

---

## 4. Reference Data (`config.ts`)

| Constant | Content |
|----------|---------|
| `USERS` | 9 demo users (id, name, title), e.g. `priya` On-call Engineer, `marcus` SRE / IC, `sam` Comms Lead, `dana` VP Engineering |
| `SERVICES` | 5 services: `checkout-api`, `payments-gateway` (Payments team, manager `aisha`), `auth-service`, `search`, `notifications` (Platform team, manager `omar`); each with an on-call user and runbook URL |
| `IC_ON_CALL`, `EXEC_ON_CALL` | `marcus`, `dana`: stand-ins for paging schedules |
| `SEVERITIES` | Per severity: label, definition, update cadence (SEV1 30 min, SEV2 60 min, SEV3/4 none), postmortem required (SEV1/2), page IC (SEV1/2), page exec (SEV1), announce (SEV1–3) |
| `STATUS_LABEL`, `ACTIVE_STATUSES` | Display labels; open statuses (`investigating`, `identified`, `monitoring`) |

To change users, services or severity rules in the demo, edit `config.ts` and restart. In production these become the `users`, `services`, `teams` and `severity_levels` tables, edited in an admin screen.

---

## 5. Seed Data

On first run, `seed()` in [db.ts](incidenthub/src/lib/db.ts) writes one example so the list is not empty:

| Field | Value |
|-------|-------|
| Incident | **INC-101** "Search results empty for some users", SEV2, **closed**, public |
| Service | `search` |
| People | IC Marcus Lee, Comms Lead Sam Patel; participants Mei, Marcus, Sam, Omar |
| Timeline | 7 events (declared, channel created, paged, IC handoff, Slack note, monitoring, resolved) |
| Updates / tasks | 1 published update; 1 follow-up task (in progress) |
| Postmortem | Published, owner Omar Farouk |
| `nextId` | 102, so the first new incident is INC-102 |

Seed timestamps are relative to "now" (declared 3 days ago), so the example always looks recent.

---

## 6. Data Access Functions (`db.ts`)

| Function | Does |
|----------|------|
| `readDB()` | Returns the whole document; creates and seeds the file if missing |
| `writeDB(db)` | Saves the whole document atomically; creates `data/` if needed |
| `getIncident(id)` | Reads the file and returns one incident, or `undefined` |
| `mutateIncident(id, fn)` | Reads, runs `fn` on one incident, writes back; throws if the id doesn't exist |
| `newId()` | Random 8-character id for embedded records |

Every read reads the file from disk; there is no cache.

---

## 7. Writes (Server Actions)

All writes are in [actions.ts](incidenthub/src/app/actions.ts). Each one checks permissions on the server, changes the data, appends a timeline event, and calls `revalidatePath`.

| Action | Changes | Permission check |
|--------|---------|------------------|
| `declareIncident` | New incident (`nextId++`), declarer as IC and participant, simulated channel, pages and announcement events | Signed-in user |
| `setStatus` | `status`; sets `mitigatedAt` / `resolvedAt` / `closedAt`; on resolve creates postmortem (SEV1/2) or auto-closes (SEV3/4); reopen clears resolved/closed | IC only |
| `setSeverity` | `severity`; re-applies paging rules | IC only |
| `updateSummary` | `summary`, `impact`, `summaryUpdated*` | Can view the incident |
| `assignRole` | `icId` / `commsId` / adds responder to `participantIds` | IC only |
| `publishUpdate` | Appends `StatusUpdate`; private incidents publish only to their own channel | IC or Comms Lead |
| `addAction`, `setActionStatus` | Appends / updates `ActionItem`; owner becomes participant | None beyond sign-in (see Section 9) |
| `addNote` | Appends `TimelineEvent` (`manual` or `slack`) | None beyond sign-in (see Section 9) |
| `createPostmortem` | Creates postmortem draft from incident data | None beyond sign-in |
| `savePostmortem` | Edits `content`, moves status; publishing closes the incident | Postmortem owner or IC |
| `switchUser` | Sets `uid` cookie (no data file change) | Must be a known user |

**Derived data** (not stored, computed in [logic.ts](incidenthub/src/lib/logic.ts)): incident duration, next update due and overdue countdown, update templates, and the postmortem draft text.

---

## 8. Data Rules

| Rule | How the demo enforces it |
|------|--------------------------|
| Timeline is append-only | Code only ever pushes events; nothing edits or deletes them |
| Published updates are immutable | No action edits an update |
| Private incidents are hidden | List and incident pages filter with `canView()` (public, or user in `participantIds`) |
| Anyone paged, assigned or given a task becomes a participant | `addParticipant()` |
| Postmortem owner | Manager of the first affected service, else the IC |
| Lifecycle timestamps | Set by status changes, cleared on reopen |

---

## 9. Limitations (demo only)

| Limitation | Effect | Production answer |
|------------|--------|-------------------|
| Single JSON file, whole-file read/write | Fine for a demo; slows as data grows | PostgreSQL with indexes |
| No locking | Two simultaneous writes: last write wins, the other is lost | Row-level transactions |
| One process, one machine | Cannot run more than one server instance | Shared RDS database |
| No audit log | Only the timeline records changes | `audit_log` table |
| Task, note and postmortem-create actions don't check private membership | A crafted direct POST could add to a private incident (UI never shows it) | Checks in the repository layer |
| Reference data is code | Changing users/services needs a deploy | Admin-managed tables |
| No backups, no retention policy | Delete the file and the data is gone | RDS backups + PITR |
| Postmortem due date | Stored as 7 calendar days; the timeline text says "5 business days" | Business-day calculation from `severity_levels.postmortem_due_days` |

---

## 10. Mapping to PostgreSQL (production)

Full schema: [ARCHITECTURE.md](ARCHITECTURE.md) Section 6.2. Every table also gets `id (uuid)`, `workspace_id`, `created_at`, `updated_at`.

| Demo | Production table(s) |
|------|---------------------|
| `DB.nextId` | `incidents.number`, unique per workspace (sequence) |
| `Incident` | `incidents` |
| `Incident.serviceIds` | `incident_services` |
| `Incident.icId`, `commsId` | `incident_roles` (with `started_at` / `ended_at` history) |
| `Incident.participantIds` | `incident_participants` |
| `Incident.timeline` | `timeline_events` (append-only; `body` jsonb) |
| `Incident.updates` | `status_updates` |
| `Incident.actions` | `action_items` |
| `Incident.postmortem` | `postmortems` (+ `postmortem_reviewers`) |
| `USERS` | `users` (from SSO) |
| `SERVICES` | `services`, `teams`, `team_members` |
| `SEVERITIES` | `severity_levels` |
| `IC_ON_CALL`, `EXEC_ON_CALL`, `onCallId` | PagerDuty / Opsgenie schedules (looked up live) |
| Simulated pages | `pages` |
| Update templates in `logic.ts` | `templates` |
| *(none)* | `workspaces`, `subscriptions`, `integrations`, `audit_log` |

**Migration steps** ([ARCHITECTURE.md](ARCHITECTURE.md) Section 16): add Prisma and the schema; write repositories with the same functions as `db.ts` (`getIncident`, `mutateIncident` as a transaction); optionally import existing `db.json` incidents with a one-off script; remove `db.ts`.
