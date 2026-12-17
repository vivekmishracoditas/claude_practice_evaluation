# IncidentHub: Runbook (Demo)

| | |
|---|---|
| **Date** | 2026-12-17 |
| **Applies to** | The local demo in [incidenthub/](incidenthub/). The production runbook will be written with the production build |
| **Access needed** | [ACCESS_NEEDED.md](ACCESS_NEEDED.md) Stage 1 only |

---

## 1. Prerequisites

| Item | Check |
|------|-------|
| Node.js 20.9 or later | `node -v` |
| npm | `npm -v` |
| Git + repository access | `git clone https://github.com/vivekmishracoditas/claude_practice_evaluation.git` |
| Port 3000 free | `lsof -i :3000` shows nothing |

---

## 2. Install and Run

```bash
cd claude_practice_evaluation/incidenthub
npm install
npm run dev
```

Open http://localhost:3000. On first load the app creates `data/db.json` with one closed example incident (INC-101).

| Task | Command (in `incidenthub/`) |
|------|-----------------------------|
| Dev server | `npm run dev` |
| Production build + run locally | `npm run build` then `npm start` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Use another port | `npm run dev -- -p 3001` |

---

## 3. Everyday Operations

| Task | How |
|------|-----|
| **Switch user** | Header dropdown "Signed in as (SSO simulated)". Permissions follow the selected user |
| **Reset all data** | Stop the server, delete `incidenthub/data/db.json`, start again |
| **Back up data** | Copy `incidenthub/data/db.json` |
| **Restore data** | Stop the server, copy the backup over `data/db.json`, start again |
| **Add a user or service** | Edit `USERS` / `SERVICES` in `src/lib/config.ts`, restart |
| **Change severity rules** (cadence, paging, postmortem) | Edit `SEVERITIES` in `src/lib/config.ts`, restart |
| **Make an update overdue** (for a demo) | Declare a SEV1, then move its `declaredAt` back 45 minutes in `db.json`, or wait 30 minutes |

---

## 4. Stakeholder Demo Script (about 10 minutes)

| Step | As user | Do | Show |
|------|---------|----|------|
| 1 | Priya Shah | Open the list | Seeded INC-101, closed, with its published postmortem |
| 2 | Priya Shah | **Declare**: title "Checkout failing", SEV1, service `checkout-api` | Incident page opens; timeline shows channel created, on-call and IC/exec paged, announcement (simulated) |
| 3 | Priya Shah | Save a summary and impact; assign Sam Patel as Comms Lead | Timeline records each change |
| 4 | Priya Shah | Add a mitigation task for Raj Mehta | Raj becomes a participant |
| 5 | Sam Patel | Publish an update from the template | Countdown resets to 30 min |
| 6 | Leo Garcia | Try to change status | Not allowed: only the IC can |
| 7 | Priya Shah | Status → Monitoring → Resolved | Postmortem draft created, pre-filled from timeline, tasks and people |
| 8 | Aisha Khan | Open the postmortem, edit, publish | Incident closes |
| 9 | Aisha Khan | Declare a **private** incident | Switch to Leo Garcia: not in the list, page access denied |
| 10 | Any | Resize to a phone width | Layout works at 375 px |

Screenshots of each flow: [TESTING.md](TESTING.md) Section 5.

---

## 5. Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `npm install` fails or hangs | No access to the npm registry (proxy/firewall) | Configure `npm config set proxy ...` or use the company registry mirror |
| `Port 3000 is in use` | Another process on the port | Stop it, or `npm run dev -- -p 3001` |
| Next.js error about Node version | Node older than 20.9 | Install Node LTS |
| Page shows old data after a change | Live refresh pauses while a field has focus | Click outside the field; the page refreshes within 5 s |
| `Unexpected token` / JSON error on load | `data/db.json` was edited by hand and is invalid | Fix the JSON or delete the file to reseed |
| `Incident N not found` | Incident id doesn't exist (e.g. after a reset) | Go back to the list |
| Incident missing from the list | It's private and the current user isn't a participant | Switch to a participant |
| `npm run dev` re-adds text to `AGENTS.md` | Next.js 16 writes agent rules on dev start | Expected; leave or commit it |

---

## 6. What Is Not Covered Here

Deployment, monitoring, backups, secrets and on-call for the production system. These are designed in [ARCHITECTURE.md](ARCHITECTURE.md) Sections 11–13 and get their own runbook when the production build exists.
