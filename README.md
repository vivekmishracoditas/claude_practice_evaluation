# claude_practice_evaluation: IncidentHub

IncidentHub is an internal incident management tool: declare an incident, page the right people, run the response from one page, keep stakeholders updated, and get a postmortem drafted from the timeline.

**Status:** analysis, PRD and architecture complete; demo MVP built and tested; production build not started. Start with [HANDOVER.md](HANDOVER.md).

## Run the demo

```bash
cd incidenthub
npm install
npm run dev
```

Open http://localhost:3000. Needs Node.js 20.9+. Details in [RUNBOOK.md](RUNBOOK.md).

## Documents

| Document | Contents |
|----------|----------|
| [HANDOVER.md](HANDOVER.md) | What is delivered, known issues, open decisions, next steps |
| [analysis.md](analysis.md) | Business analysis and stakeholder decisions |
| [PRD.md](PRD.md) | Product requirements |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Demo and production architecture |
| [TECH_STACK.md](TECH_STACK.md) | Technologies and versions |
| [DATA_LAYER.md](DATA_LAYER.md) | Demo data storage and mapping to PostgreSQL |
| [API_ENDPOINTS.md](API_ENDPOINTS.md) | Demo pages and Server Actions, planned REST API |
| [ACCESS_NEEDED.md](ACCESS_NEEDED.md) | Accounts and permissions to request |
| [how_to_use.md](how_to_use.md) | Quick setup, dummy users and roles, step-by-step walkthrough |
| [RUNBOOK.md](RUNBOOK.md) | Run, demo script, reset, troubleshooting |
| [TESTING.md](TESTING.md) | Test cases, results, screenshots |
| [incidenthub/README.md](incidenthub/README.md) | Demo features and code map |

## Contributing

Never push to `main`: branch, commit (1–2 lines), open a pull request, merge after approval. See [CLAUDE.md](CLAUDE.md).
