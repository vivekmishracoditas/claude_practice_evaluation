# IncidentHub: API Endpoints

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Purpose** | Every endpoint the demo exposes today, and the REST API planned for production |
| **Inputs** | [incidenthub/src/app/actions.ts](incidenthub/src/app/actions.ts), [incidenthub/src/lib/types.ts](incidenthub/src/lib/types.ts), [ARCHITECTURE.md](ARCHITECTURE.md) Section 5.4 |

**Summary:** the demo has **no JSON/REST API**. It uses Next.js **pages** for reads and **Server Actions** for writes; both are called by the browser UI. The production system adds a versioned REST API under `/api/v1` ([ARCHITECTURE.md](ARCHITECTURE.md) Section 5.4). Section 4 maps each demo action to its production endpoint.

---

## 1. Demo: Pages (reads)

Server-rendered HTML. The current user comes from the `uid` cookie (default `priya`). See [how_to_use.md](how_to_use.md) for the dummy users.

| Method | Path | Returns | Access |
|--------|------|---------|--------|
| GET | `/` | Incident list, newest first, with a count of hidden private incidents | Private incidents filtered to participants |
| GET | `/incidents/new` | Declare form | Anyone |
| GET | `/incidents/:id` | Incident page: status, severity, summary, roles, services, updates, tasks, timeline | 404 if missing. Private + not a participant: "Private incident" page |
| GET | `/incidents/:id/postmortem` | Postmortem editor | 404 if missing, no postmortem, or private + not a participant |

The incident page re-fetches every 5 seconds (`router.refresh()` in `AutoRefresh`), paused while the user is typing.

---

## 2. Demo: Server Actions (writes)

All in [`src/app/actions.ts`](incidenthub/src/app/actions.ts). Each is a Next.js Server Action: the browser sends a `POST` to the page URL with a `Next-Action` header and `FormData` body. They are not meant to be called by hand, but **they can be reached by a direct POST**, so permissions are checked on the server.

**Common behaviour**
- Input is `FormData`; strings are trimmed. Most actions take `incidentId` (number).
- On a failed permission check or empty required field, the action **does nothing and returns no error**.
- An unknown `incidentId` throws `Incident N not found`.
- After a write, `/` and `/incidents/:id` are revalidated.
- "(simulated)" means a timeline event stands in for a real Slack, PagerDuty or email call.

### 2.1 `switchUser`
Simulated sign-in (header dropdown).

| Field | Type | Required |
|-------|------|----------|
| `uid` | user id (`priya`, `marcus`, ...) | Yes |

**Permission:** anyone. **Effect:** sets the `uid` cookie if the id is a known user; otherwise ignored.

### 2.2 `declareIncident`
| Field | Type | Required | Default |
|-------|------|----------|---------|
| `title` | string | Yes | - |
| `severity` | `1`-`4` | No | `3` |
| `services` | service id, repeatable | No | none |
| `description` | string | No | `""` |
| `private` | `"on"` | No | public |

**Permission:** anyone. **Effect:**
- Creates incident `nextId` with status `investigating`; **the caller is IC** and first participant.
- Slack channel name `#inc-<id>-<slugified title>` (simulated).
- Pages on-call for each service (SEV1-3), IC on-call Marcus (SEV1-2), exec on-call Dana (SEV1). All simulated.
- Announces in `#incidents` unless private or SEV4 (simulated).
- **Redirects** to `/incidents/<id>`.

### 2.3 `setStatus`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `status` | `investigating` \| `identified` \| `monitoring` \| `resolved` \| `closed` | Yes |

**Permission:** IC only. **Effect:**
- `monitoring`: sets `mitigatedAt` the first time.
- `resolved`: sets `resolvedAt`, announces (unless private). SEV1/SEV2: creates the postmortem draft (owner = manager of the first service, else the IC). SEV3/SEV4: closes automatically.
- `investigating` from `resolved`/`closed`: **reopens** and clears `resolvedAt`/`closedAt`.

### 2.4 `setSeverity`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `severity` | `1`-`4` | Yes |

**Permission:** IC only; no-op if unchanged. **Effect:** logs the change and re-runs paging for the new severity (only people not already participants are paged).

### 2.5 `updateSummary`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `summary` | string | No |
| `impact` | string | No |

**Permission:** anyone who can view the incident. **Effect:** replaces summary and impact, records who and when, logs "pinned in Slack (simulated)".

### 2.6 `assignRole`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `role` | `ic` \| `comms` \| `responder` (default) | No |
| `userId` | user id | Yes |

**Permission:** IC only. **Effect:** adds the user as participant, then:
- `ic`: hands IC to the user (Slack DM simulated). The caller loses IC rights.
- `comms`: sets the Communications Lead.
- `responder`: pages the user (simulated).

### 2.7 `publishUpdate`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `body` | string | Yes |
| `audience` | template name, e.g. `Internal - technical` | No |
| `destinations` | `#inc-...`, `#incidents`, `leadership@company.example`; repeatable | No |

**Permission:** IC or Comms Lead. **Effect:** stores the update and logs its destinations (simulated). Private incidents only post to their own channel. No destinations means the incident channel. Restarts the next-update countdown (SEV1 30 min, SEV2 60 min).

### 2.8 `addAction`
| Field | Type | Required | Default |
|-------|------|----------|---------|
| `incidentId` | number | Yes | - |
| `title` | string | Yes | - |
| `ownerId` | user id | No | caller |
| `type` | `mitigation` \| `follow-up` | No | `mitigation` |

**Permission:** none checked (see Section 5). **Effect:** creates a task with status `open`; the owner becomes a participant.

### 2.9 `setActionStatus`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `actionId` | task id | Yes |
| `status` | `open` \| `in_progress` \| `done` | Yes |

**Permission:** none checked. **Effect:** updates the task; logs only when set to `done`.

### 2.10 `addNote`
| Field | Type | Required | Default |
|-------|------|----------|---------|
| `incidentId` | number | Yes | - |
| `text` | string | Yes | - |
| `source` | `manual` \| `slack` | No | `manual` |

**Permission:** none checked. **Effect:** adds a timeline event; `slack` shows it as a pinned Slack message.

### 2.11 `createPostmortem`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |

**Permission:** none checked. **Effect:** creates the postmortem draft if none exists (used for SEV3/SEV4 when a postmortem is wanted anyway), then **redirects** to `/incidents/<id>/postmortem`.

### 2.12 `savePostmortem`
| Field | Type | Required |
|-------|------|----------|
| `incidentId` | number | Yes |
| `content` | markdown string | Yes |
| `status` | `draft` \| `in_review` \| `published` | No |

**Permission:** postmortem owner or IC. **Effect:** saves the content; on a status change logs it. `published` sets `publishedAt` and **closes the incident**.

---

## 3. Production: REST API (planned)

Not built yet. Endpoint list from [ARCHITECTURE.md](ARCHITECTURE.md) Section 5.4; request and response shapes below are the proposed contract, based on the demo data model.

### 3.1 Conventions
| Topic | Rule |
|-------|------|
| Base URL | `https://<host>/api/v1` |
| Format | JSON (`Content-Type: application/json`); timestamps ISO 8601 UTC |
| Auth | SSO session cookie (web) or bearer token; every call scoped to the caller's workspace |
| Authorization | Workspace roles (Admin, Member, Viewer) + incident roles (IC, Comms Lead), checked in the API/domain layer. Private incidents: non-participants get `404` |
| Validation | Zod at the boundary |
| Lists | `?limit=` (default 50, max 200) and `?cursor=`; response `{ "items": [...], "nextCursor": "..." }` |
| Idempotency | `Idempotency-Key` header on `POST` |
| Webhooks | Slack signing secret, PagerDuty/Opsgenie signatures; 5-minute replay window; acknowledged in under 3 s, processed async |

**Errors**
```json
{ "error": { "code": "forbidden", "message": "Only the IC can change status" } }
```
| Status | When |
|--------|------|
| 400 | Validation failed |
| 401 | No session |
| 403 | Signed in but not allowed (for example, not IC) |
| 404 | Not found, or private and not a participant |
| 409 | Invalid state change (for example, publishing a postmortem that does not exist) |
| 429 | Rate limited |

### 3.2 Incidents
| Method | Path | Purpose | Who |
|--------|------|---------|-----|
| GET | `/incidents?status=&severity=&service=&q=` | List / search | Members (private filtered) |
| POST | `/incidents` | Declare | Members |
| GET | `/incidents/:id` | Incident with roles, services, tasks, latest updates | Viewers of the incident |
| PATCH | `/incidents/:id` | Status, severity, summary, impact, privacy | IC (summary/impact: participants) |
| GET | `/incidents/:id/stream` | Server-Sent Events of changes | Viewers of the incident |

**Declare: `POST /incidents`**
```json
{
  "title": "Checkout failing for card payments",
  "severity": 1,
  "serviceIds": ["checkout-api"],
  "description": "Card payments return 502",
  "isPrivate": false
}
```
Response `201`:
```json
{
  "id": 102,
  "title": "Checkout failing for card payments",
  "severity": 1,
  "status": "investigating",
  "isPrivate": false,
  "icId": "priya",
  "commsId": null,
  "serviceIds": ["checkout-api"],
  "participantIds": ["priya", "marcus", "dana"],
  "slackChannel": "#inc-102-checkout-failing-for-card-paym",
  "declaredAt": "2026-12-17T10:00:00Z"
}
```

**Change status: `PATCH /incidents/:id`**
```json
{ "status": "resolved" }
```
Response `200`: the updated incident. Resolving a SEV1/SEV2 also returns `"postmortem": { "status": "draft", "ownerId": "aisha", ... }`.

### 3.3 People, timeline and updates
| Method | Path | Purpose | Who |
|--------|------|---------|-----|
| POST | `/incidents/:id/roles` | Assign / hand off a role: `{ "role": "ic" \| "comms", "userId": "marcus" }` | IC |
| POST | `/incidents/:id/pages` | Page a user, team or service: `{ "userId": "raj" }` or `{ "serviceId": "search" }` | IC |
| GET | `/incidents/:id/timeline` | Timeline events | Viewers |
| POST | `/incidents/:id/timeline` | Add a note: `{ "text": "...", "source": "manual" }` | Participants |
| POST | `/incidents/:id/updates` | Publish a stakeholder update: `{ "audience": "Internal - technical", "body": "...", "destinations": ["#inc-102-..."] }` | IC or Comms Lead |

### 3.4 Tasks
| Method | Path | Purpose | Who |
|--------|------|---------|-----|
| POST | `/incidents/:id/actions` | Create: `{ "title": "...", "ownerId": "raj", "type": "mitigation" }` | Participants |
| PATCH | `/actions/:id` | Update status, owner or title: `{ "status": "done" }` | Participants |

### 3.5 Postmortem
| Method | Path | Purpose | Who |
|--------|------|---------|-----|
| GET | `/incidents/:id/postmortem` | Read | Viewers |
| PATCH | `/incidents/:id/postmortem` | Edit or change status: `{ "content": "...", "status": "published" }`. Publishing closes the incident | Owner or IC |

### 3.6 Integrations and reports
| Method | Path | Purpose | Auth |
|--------|------|---------|------|
| POST | `/slack/commands` | `/incident declare` and other slash commands | Slack signature |
| POST | `/slack/interactions` | Modal submits, button clicks | Slack signature |
| POST | `/slack/events` | Pinned messages and channel events into the timeline | Slack signature |
| POST | `/webhooks/pagerduty` | Acknowledge / escalate / resolve events | PagerDuty signature |
| POST | `/webhooks/opsgenie` | Same for Opsgenie | Opsgenie signature |
| GET | `/reports/kpis` | KPI report (MTTA, MTTR, postmortem completion) | Members |

---

## 4. Demo Action → Production Endpoint

| Demo Server Action | Production endpoint |
|--------------------|---------------------|
| `switchUser` | Replaced by SSO (OIDC/SAML) |
| `declareIncident` | `POST /incidents` |
| `setStatus` | `PATCH /incidents/:id` `{ status }` |
| `setSeverity` | `PATCH /incidents/:id` `{ severity }` |
| `updateSummary` | `PATCH /incidents/:id` `{ summary, impact }` |
| `assignRole` (ic / comms) | `POST /incidents/:id/roles` |
| `assignRole` (responder) | `POST /incidents/:id/pages` |
| `publishUpdate` | `POST /incidents/:id/updates` |
| `addAction` | `POST /incidents/:id/actions` |
| `setActionStatus` | `PATCH /actions/:id` |
| `addNote` | `POST /incidents/:id/timeline` |
| `createPostmortem` / `savePostmortem` | `GET` / `PATCH /incidents/:id/postmortem` |
| Page auto-refresh (5 s polling) | `GET /incidents/:id/stream` (SSE) |

---

## 5. Known Gaps in the Demo

| Gap | Risk | Production fix |
|-----|------|----------------|
| `addAction`, `setActionStatus`, `addNote`, `createPostmortem` don't check private-incident membership | A non-participant who knows the id can write to a private incident by direct POST | Membership enforced in the repository layer; non-participants get `404` |
| Permission failures return nothing | The UI can't tell the user why nothing happened | `403` with an error body |
| No validation of enum values (`status`, `severity`) or status order | A direct POST could set an invalid value | Zod schemas; allowed status transitions only |
| Unknown `incidentId` throws a server error | Error page instead of a clean 404 | `404` |
| Postmortem `dueAt` is 7 days, the timeline says "5 business days" | Inconsistent due date | Business-day calculation |

See also [TESTING.md](TESTING.md) Section 4 and [DATA_LAYER.md](DATA_LAYER.md).
