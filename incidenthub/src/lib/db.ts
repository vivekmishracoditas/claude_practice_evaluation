import fs from "node:fs";
import path from "node:path";
import type { DB, Incident } from "./types";

// Demo storage: one JSON file. Same shape as the planned PostgreSQL model.
const FILE = path.join(process.cwd(), "data", "db.json");

export const newId = () => Math.random().toString(36).slice(2, 10);

function seed(): DB {
  const t = (minsAgo: number) => new Date(Date.now() - minsAgo * 60_000).toISOString();
  const declared = 3 * 24 * 60;
  const incident: Incident = {
    id: 101,
    title: "Search results empty for some users",
    description: "Search index rebuild left a shard empty.",
    severity: 2,
    status: "closed",
    isPrivate: false,
    summary: "A failed index rebuild left one search shard empty. Rebuilt the shard; search fully restored.",
    summaryUpdatedAt: t(declared - 95),
    summaryUpdatedById: "marcus",
    impact: "About 15% of searches returned no results for 1h 40m.",
    serviceIds: ["search"],
    icId: "marcus",
    commsId: "sam",
    participantIds: ["mei", "marcus", "sam", "omar"],
    slackChannel: "#inc-101-search-results-empty",
    declaredAt: t(declared),
    mitigatedAt: t(declared - 80),
    resolvedAt: t(declared - 100),
    closedAt: t(declared - 2 * 24 * 60),
    timeline: [
      { id: newId(), at: t(declared), actorId: "mei", text: "Incident declared as SEV2 Major", source: "system" },
      { id: newId(), at: t(declared - 1), actorId: null, text: "Slack channel #inc-101-search-results-empty created (simulated)", source: "system" },
      { id: newId(), at: t(declared - 1), actorId: null, text: "Paged Marcus Lee (IC on-call) via PagerDuty (simulated)", source: "system" },
      { id: newId(), at: t(declared - 5), actorId: "mei", text: "IC handed from Mei Chen to Marcus Lee", source: "system" },
      { id: newId(), at: t(declared - 30), actorId: "mei", text: "Shard 7 has 0 documents after last night's rebuild", source: "slack" },
      { id: newId(), at: t(declared - 80), actorId: "marcus", text: "Status changed to Monitoring", source: "system" },
      { id: newId(), at: t(declared - 100), actorId: "marcus", text: "Status changed to Resolved", source: "system" },
    ],
    updates: [
      { id: newId(), at: t(declared - 20), byId: "sam", audience: "Internal - business", body: "Some customers see empty search results. Cause identified, fix in progress. Next update in 60 min.", destinations: ["#inc-101-search-results-empty", "#incidents"] },
    ],
    actions: [
      { id: newId(), title: "Alert when a shard document count drops to zero", ownerId: "mei", type: "follow-up", status: "in_progress", createdAt: t(declared - 120) },
    ],
    postmortem: {
      ownerId: "omar",
      dueAt: t(declared - 5 * 24 * 60),
      status: "published",
      content: "## Summary\nA failed index rebuild left shard 7 empty.\n\n## Contributing factors\n- Rebuild job reported success on partial failure\n- No alert on shard document counts\n",
      publishedAt: t(declared - 2 * 24 * 60),
    },
  };
  return { nextId: 102, incidents: [incident] };
}

export function readDB(): DB {
  if (!fs.existsSync(FILE)) writeDB(seed());
  return JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
}

export function writeDB(db: DB) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(db, null, 2));
  fs.renameSync(FILE + ".tmp", FILE);
}

export function getIncident(id: number): Incident | undefined {
  return readDB().incidents.find((i) => i.id === id);
}

/** Load, change one incident, save. */
export function mutateIncident(id: number, fn: (inc: Incident) => void) {
  const db = readDB();
  const inc = db.incidents.find((i) => i.id === id);
  if (!inc) throw new Error(`Incident ${id} not found`);
  fn(inc);
  writeDB(db);
}
