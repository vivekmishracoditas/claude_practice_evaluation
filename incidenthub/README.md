# IncidentHub (demo MVP)

A runnable demo of the incident management product described in
[`../PRD.md`](../PRD.md) (Section 15.1 has the demo scope).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## What it does

- **Declare** an incident (title only required; severity, services, private).
- **Incident page**: status flow, severity, current summary and impact, roles
  (IC, Comms Lead, responders), affected services with on-call, live refresh.
- **Automatic timeline** of every change, plus notes and "pinned Slack messages".
- **Stakeholder updates** from templates, with a countdown to the next update
  due (SEV1 every 30 min, SEV2 every 60 min).
- **Tasks**: mitigation and follow-up, with owners and status.
- **Resolve**: SEV1/SEV2 get a postmortem draft pre-filled from the incident;
  SEV3/SEV4 close automatically. Publishing the postmortem closes the incident.
- **Private incidents** are visible only to participants.

## Simulated in the demo

- **Sign-in**: pick a user in the header instead of SSO.
- **Slack, PagerDuty/Opsgenie, email**: shown as "(simulated)" timeline events.
- **Storage**: `data/db.json` (created and seeded on first run; delete it to reset).

## Code map

- `src/lib/config.ts`: demo users, services, severity rules
- `src/lib/db.ts`: JSON file storage and seed data
- `src/lib/logic.ts`: permissions, templates, postmortem builder, timings
- `src/app/actions.ts`: all server actions (declare, status, roles, updates, tasks, postmortem)
- `src/app/page.tsx`: incident list; `src/app/incidents/...`: declare, incident, postmortem pages
