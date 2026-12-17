import { cookies } from "next/headers";
import { SEVERITIES, STATUS_LABEL, USERS, service, userName } from "./config";
import { newId } from "./db";
import type { Incident, User } from "./types";

export async function currentUser(): Promise<User> {
  const id = (await cookies()).get("uid")?.value;
  return USERS.find((u) => u.id === id) ?? USERS[0];
}

export const canView = (inc: Incident, user: User) =>
  !inc.isPrivate || inc.participantIds.includes(user.id);

export const isIC = (inc: Incident, user: User) => inc.icId === user.id;

export const canPublish = (inc: Incident, user: User) =>
  inc.icId === user.id || inc.commsId === user.id;

export function addEvent(inc: Incident, actorId: string | null, text: string, source: "system" | "slack" | "manual" = "system") {
  inc.timeline.push({ id: newId(), at: new Date().toISOString(), actorId, text, source });
}

export function addParticipant(inc: Incident, userId: string) {
  if (!inc.participantIds.includes(userId)) inc.participantIds.push(userId);
}

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
}

export function formatDuration(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export function incidentDuration(inc: Incident) {
  const end = inc.resolvedAt ? new Date(inc.resolvedAt).getTime() : Date.now();
  return formatDuration(end - new Date(inc.declaredAt).getTime());
}

/** When the next stakeholder update is due, or null if no cadence applies. */
export function nextUpdateDue(inc: Incident): Date | null {
  const cadence = SEVERITIES[inc.severity].updateCadenceMin;
  if (!cadence || inc.status === "resolved" || inc.status === "closed") return null;
  const last = inc.updates.at(-1)?.at ?? inc.declaredAt;
  return new Date(new Date(last).getTime() + cadence * 60_000);
}

export function updateTemplates(inc: Incident) {
  const sev = SEVERITIES[inc.severity].label;
  const services = inc.serviceIds.map((s) => service(s)?.name ?? s).join(", ") || "unknown";
  const cadence = SEVERITIES[inc.severity].updateCadenceMin;
  const next = cadence ? `Next update in ${cadence} minutes.` : "We will update when we have more information.";
  return {
    "Internal - technical": `[INC-${inc.id}] ${sev} - ${STATUS_LABEL[inc.status]}\nAffected services: ${services}\n\nCurrent summary: ${inc.summary || "(none yet)"}\n\nIC: ${userName(inc.icId)}. ${next}`,
    "Internal - business": `We are responding to an incident: ${inc.title}.\nImpact: ${inc.impact || "being assessed"}\nStatus: ${STATUS_LABEL[inc.status]}.\n\n${next}`,
  };
}

export function buildPostmortem(inc: Incident) {
  const lines = (arr: string[]) => (arr.length ? arr.join("\n") : "- (none)");
  const timeline = inc.timeline.map((e) => `- ${fmtTime(e.at)} - ${e.text}${e.actorId ? ` (${userName(e.actorId)})` : ""}`);
  const actions = inc.actions.map((a) => `- [${a.status === "done" ? "x" : " "}] ${a.title} - ${userName(a.ownerId)} (${a.type})`);
  return `# Postmortem: INC-${inc.id} ${inc.title}

## Summary
${inc.summary || "(add summary)"}

## Impact
${inc.impact || "(add impact)"}
- Severity: ${SEVERITIES[inc.severity].label}
- Duration: ${incidentDuration(inc)}
- Services: ${inc.serviceIds.join(", ") || "-"}

## Timeline
${lines(timeline)}

## Contributing factors
- (blameless: focus on systems and processes)

## What went well
-

## What went poorly
-

## Follow-up actions
${lines(actions)}

## Participants
${lines(inc.participantIds.map((p) => `- ${userName(p)}`))}
`;
}

/** Countdown to the next update: { overdue, text } or null. */
export function updateCountdown(inc: Incident) {
  const due = nextUpdateDue(inc);
  if (!due) return null;
  const diff = due.getTime() - Date.now();
  return { overdue: diff < 0, text: formatDuration(Math.abs(diff)) };
}
