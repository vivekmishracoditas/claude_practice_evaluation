# How to Use IncidentHub (Demo)

A quick guide to set up the IncidentHub demo, sign in as a dummy user, and run an incident from start to finish.

- Product spec: [PRD.md](PRD.md)
- Stack: [TECH_STACK.md](TECH_STACK.md)
- Access needed for production: [ACCESS_NEEDED.md](ACCESS_NEEDED.md)
- Operations, 10-minute demo script, troubleshooting: [RUNBOOK.md](RUNBOOK.md)

---

## 1. Setup

### Prerequisites
| Tool | Version |
|------|---------|
| Node.js | 20.9 or newer (tested on 24.22.1) |
| npm | Comes with Node.js |
| Git | Any recent version |

No database, Docker, API keys, or `.env` file is needed. Slack, paging, email and SSO are all simulated.

### Install and run
```bash
git clone https://github.com/vivekmishracoditas/claude_practice_evaluation.git
cd claude_practice_evaluation/incidenthub
npm install
npm run dev
```

Open **http://localhost:3000**.

### Other commands (run inside `incidenthub/`)
| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build (run `build` first) |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type check |

### Data and reset
- Data is stored in `incidenthub/data/db.json`. It is created on first run and seeded with one closed SEV2 incident (**INC-101 "Search results empty for some users"**).
- The file is git-ignored.
- **To reset:** stop the server, delete `incidenthub/data/db.json`, start again.

### Troubleshooting
| Problem | Fix |
|---------|-----|
| Port 3000 already in use | `npm run dev -- -p 3001`, then open http://localhost:3001 |
| Strange data or errors after testing | Reset the data (see above) |
| `node: command not found` or old Node | Install Node.js 20.9+ (for example with `nvm install 24`) |

---

## 2. Dummy Users

There are no passwords. Sign-in is simulated: **pick a user from the dropdown in the header**. The choice is kept in a `uid` cookie. With no choice, you are Priya Shah.

| User ID | Name | Role | Use them to |
|---------|------|------|-------------|
| `priya` | Priya Shah | On-call Engineer (checkout-api) | Declare an incident (default user). Whoever declares becomes the IC |
| `marcus` | Marcus Lee | SRE / Incident Commander | IC on-call: paged for SEV1/SEV2. Take over as IC to run the incident |
| `sam` | Sam Patel | Communications Lead | Post stakeholder updates |
| `raj` | Raj Mehta | Backend Engineer (payments-gateway, notifications) | Responder; owns tasks |
| `mei` | Mei Chen | Platform Engineer (auth-service, search) | Responder; owns tasks |
| `aisha` | Aisha Khan | Engineering Manager, Payments | Owns the postmortem for Payments incidents |
| `omar` | Omar Farouk | Engineering Manager, Platform | Owns the postmortem for Platform incidents |
| `leo` | Leo Garcia | Customer Support Lead | Non-participant: check private incidents are hidden |
| `dana` | Dana Brooks | VP Engineering | Exec on-call, paged for SEV1 |

All names are fictional.

### Services and who is on call
| Service | Team | On call | Manager |
|---------|------|---------|---------|
| checkout-api | Payments | Priya Shah | Aisha Khan |
| payments-gateway | Payments | Raj Mehta | Aisha Khan |
| auth-service | Platform | Mei Chen | Omar Farouk |
| search | Platform | Mei Chen | Omar Farouk |
| notifications | Platform | Raj Mehta | Omar Farouk |

### Who can do what
| Action | Who |
|--------|-----|
| Declare an incident | Anyone |
| View a public incident | Anyone |
| View a private incident | Participants only |
| Change status or severity, assign roles, hand off IC | IC only |
| Publish a stakeholder update | IC or Comms Lead |
| Edit or publish the postmortem | Postmortem owner (manager of the first affected service) or IC |

---

## 3. Severity Rules

| Severity | Meaning | Update every | Postmortem | Pages |
|----------|---------|--------------|------------|-------|
| SEV1 Critical | Core product down, data loss or breach | 30 min | Required | IC on-call (Marcus) + exec (Dana) |
| SEV2 Major | Major feature degraded | 60 min | Required | IC on-call (Marcus) |
| SEV3 Minor | Limited impact, workaround exists | - | No | - |
| SEV4 Low | Cosmetic or internal only | - | No | - |

Status flow: **Investigating → Identified → Monitoring → Resolved → Closed**.

---

## 4. Walkthrough (about 5 minutes)

1. **Declare.** As **Priya Shah**, click **Declare incident**. Title: `Checkout failing for card payments`. Severity **SEV1**, service **checkout-api**. Submit.
   - You land on the incident page with Priya as IC. The timeline shows the simulated Slack channel and announcement, and simulated pages to Marcus (IC on-call) and Dana (exec).
2. **Hand off IC.** Still as Priya, in **Roles** choose **Hand off IC to** → Marcus Lee. Then switch the header to **Marcus Lee**.
3. **Build the team.** As Marcus: **Make Comms Lead** → Sam Patel, and **Page as responder** → Raj Mehta. Set status to **Identified** and fill in the current summary and impact.
4. **Communicate.** Switch to **Sam Patel**. Pick the **Internal - technical** template, edit it, and click **Publish update**. The "next update due" countdown restarts (30 min for SEV1).
5. **Tasks.** Add a mitigation task `Roll back payments config` owned by Raj, and a follow-up task `Add alert for card auth failures`. Mark the mitigation done.
6. **Resolve.** As Marcus, set status to **Monitoring**, then **Resolved**. A postmortem draft is created, owned by **Aisha Khan** (manager of checkout-api) and pre-filled with the summary, impact, timeline and tasks.
7. **Postmortem.** As Aisha or Marcus, open the postmortem, edit it, choose **Publish (closes incident)** and save. The incident moves to **Closed**.
8. **Private incident (optional).** Declare a SEV3 with **Private incident** ticked. Switch to **Leo Garcia**: it is hidden from his list. SEV3/SEV4 close automatically on resolve, with no postmortem.

To see a finished example, open **INC-101** from the incident list.

---

## 5. What Is Simulated

| Real system | In the demo |
|-------------|-------------|
| SSO login | User picker in the header |
| Slack channel and messages | "(simulated)" timeline events and "pinned Slack messages" |
| PagerDuty / Opsgenie paging | "(simulated)" timeline events |
| Email to stakeholders | "(simulated)" timeline events |
| PostgreSQL | `incidenthub/data/db.json` |
| Real-time updates | Page refreshes every 5 seconds |

Known gap: task and note actions do not check private-incident membership (see [TESTING.md](TESTING.md) Section 4).
