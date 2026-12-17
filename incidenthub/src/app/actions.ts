"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EXEC_ON_CALL, IC_ON_CALL, SEVERITIES, STATUS_LABEL, USERS, service, userName } from "@/lib/config";
import { mutateIncident, newId, readDB, writeDB } from "@/lib/db";
import { addEvent, addParticipant, buildPostmortem, canPublish, canView, currentUser, isIC, slug } from "@/lib/logic";
import type { Incident, Severity, Status } from "@/lib/types";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const incId = (f: FormData) => Number(f.get("incidentId"));

function refresh(id?: number) {
  revalidatePath("/");
  if (id) revalidatePath(`/incidents/${id}`);
}

/** Simulated PagerDuty/Opsgenie page. */
function page(inc: Incident, userId: string, reason: string) {
  if (inc.participantIds.includes(userId)) return;
  addParticipant(inc, userId);
  addEvent(inc, null, `Paged ${userName(userId)} (${reason}) via PagerDuty (simulated)`);
}

function applySeverityPaging(inc: Incident) {
  const rule = SEVERITIES[inc.severity];
  if (inc.severity <= 3) {
    for (const sid of inc.serviceIds) {
      const s = service(sid);
      if (s) page(inc, s.onCallId, `on-call for ${s.name}`);
    }
  }
  if (rule.pageIC) page(inc, IC_ON_CALL, "IC on-call");
  if (rule.pageExec) page(inc, EXEC_ON_CALL, "exec on-call");
}

export async function switchUser(formData: FormData) {
  const uid = str(formData, "uid");
  if (USERS.some((u) => u.id === uid)) (await cookies()).set("uid", uid);
  refresh();
}

export async function declareIncident(formData: FormData) {
  const user = await currentUser();
  const title = str(formData, "title");
  if (!title) return;
  const severity = (Number(formData.get("severity")) || 3) as Severity;
  const isPrivate = formData.get("private") === "on";
  const db = readDB();
  const id = db.nextId++;
  const now = new Date().toISOString();
  const inc: Incident = {
    id,
    title,
    description: str(formData, "description"),
    severity,
    status: "investigating",
    isPrivate,
    summary: "",
    summaryUpdatedAt: now,
    summaryUpdatedById: user.id,
    impact: "",
    serviceIds: formData.getAll("services").map(String),
    icId: user.id,
    commsId: null,
    participantIds: [user.id],
    slackChannel: `#inc-${id}-${slug(title)}`,
    declaredAt: now,
    timeline: [],
    updates: [],
    actions: [],
    postmortem: null,
  };
  addEvent(inc, user.id, `Incident declared as ${SEVERITIES[severity].label}${isPrivate ? " (private)" : ""}; ${user.name} is IC`);
  addEvent(inc, null, `${isPrivate ? "Private " : ""}Slack channel ${inc.slackChannel} created (simulated)`);
  applySeverityPaging(inc);
  if (!isPrivate && SEVERITIES[severity].announce) addEvent(inc, null, "Announced in #incidents (simulated)");
  db.incidents.push(inc);
  writeDB(db);
  refresh();
  redirect(`/incidents/${id}`);
}

export async function setStatus(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const status = str(formData, "status") as Status;
  mutateIncident(id, (inc) => {
    if (!isIC(inc, user)) return;
    const now = new Date().toISOString();
    const reopening = (inc.status === "resolved" || inc.status === "closed") && status === "investigating";
    inc.status = status;
    addEvent(inc, user.id, reopening ? "Incident reopened" : `Status changed to ${STATUS_LABEL[status]}`);
    if (status === "monitoring" && !inc.mitigatedAt) inc.mitigatedAt = now;
    if (reopening) {
      inc.resolvedAt = undefined;
      inc.closedAt = undefined;
    }
    if (status === "resolved") {
      inc.resolvedAt = now;
      if (!inc.isPrivate) addEvent(inc, null, "Resolution announced in #incidents (simulated)");
      if (SEVERITIES[inc.severity].postmortemRequired) {
        createPostmortemFor(inc);
      } else {
        inc.status = "closed";
        inc.closedAt = now;
        addEvent(inc, null, "Closed automatically (postmortem not required for this severity)");
      }
    }
  });
  refresh(id);
}

function createPostmortemFor(inc: Incident) {
  if (inc.postmortem) return;
  const owner = service(inc.serviceIds[0] ?? "")?.managerId ?? inc.icId;
  inc.postmortem = {
    ownerId: owner,
    dueAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
    status: "draft",
    content: buildPostmortem(inc),
  };
  addEvent(inc, null, `Postmortem draft created, owner ${userName(owner)}, due in 5 business days`);
}

export async function createPostmortem(formData: FormData) {
  const id = incId(formData);
  mutateIncident(id, createPostmortemFor);
  refresh(id);
  redirect(`/incidents/${id}/postmortem`);
}

export async function setSeverity(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const severity = Number(formData.get("severity")) as Severity;
  mutateIncident(id, (inc) => {
    if (!isIC(inc, user) || inc.severity === severity) return;
    addEvent(inc, user.id, `Severity changed from ${SEVERITIES[inc.severity].label} to ${SEVERITIES[severity].label}`);
    inc.severity = severity;
    applySeverityPaging(inc);
  });
  refresh(id);
}

export async function updateSummary(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  mutateIncident(id, (inc) => {
    if (!canView(inc, user)) return;
    inc.summary = str(formData, "summary");
    inc.impact = str(formData, "impact");
    inc.summaryUpdatedAt = new Date().toISOString();
    inc.summaryUpdatedById = user.id;
    addEvent(inc, user.id, "Current summary updated (pinned in Slack, simulated)");
  });
  refresh(id);
}

export async function assignRole(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const role = str(formData, "role");
  const target = str(formData, "userId");
  mutateIncident(id, (inc) => {
    if (!isIC(inc, user) || !target) return;
    addParticipant(inc, target);
    if (role === "ic") {
      addEvent(inc, user.id, `IC handed from ${userName(inc.icId)} to ${userName(target)} (Slack DM sent, simulated)`);
      inc.icId = target;
    } else if (role === "comms") {
      inc.commsId = target;
      addEvent(inc, user.id, `${userName(target)} assigned as Communications Lead`);
    } else {
      page(inc, target, "added as responder");
    }
  });
  refresh(id);
}

export async function publishUpdate(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const body = str(formData, "body");
  if (!body) return;
  mutateIncident(id, (inc) => {
    if (!canPublish(inc, user)) return;
    let destinations = formData.getAll("destinations").map(String);
    if (inc.isPrivate) destinations = destinations.filter((d) => d === inc.slackChannel);
    if (!destinations.length) destinations = [inc.slackChannel];
    inc.updates.push({ id: newId(), at: new Date().toISOString(), byId: user.id, audience: str(formData, "audience"), body, destinations });
    addEvent(inc, user.id, `Status update published to ${destinations.join(", ")} (simulated)`);
  });
  refresh(id);
}

export async function addAction(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const title = str(formData, "title");
  if (!title) return;
  mutateIncident(id, (inc) => {
    const ownerId = str(formData, "ownerId") || user.id;
    const type = str(formData, "type") === "follow-up" ? "follow-up" : "mitigation";
    inc.actions.push({ id: newId(), title, ownerId, type, status: "open", createdAt: new Date().toISOString() });
    addParticipant(inc, ownerId);
    addEvent(inc, user.id, `Task "${title}" (${type}) assigned to ${userName(ownerId)}`);
  });
  refresh(id);
}

export async function setActionStatus(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const actionId = str(formData, "actionId");
  const status = str(formData, "status") as "open" | "in_progress" | "done";
  mutateIncident(id, (inc) => {
    const a = inc.actions.find((x) => x.id === actionId);
    if (!a) return;
    a.status = status;
    if (status === "done") addEvent(inc, user.id, `Task "${a.title}" completed`);
  });
  refresh(id);
}

export async function addNote(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const text = str(formData, "text");
  if (!text) return;
  const source = str(formData, "source") === "slack" ? "slack" : "manual";
  mutateIncident(id, (inc) => addEvent(inc, user.id, text, source));
  refresh(id);
}

export async function savePostmortem(formData: FormData) {
  const user = await currentUser();
  const id = incId(formData);
  const next = str(formData, "status") as "draft" | "in_review" | "published";
  mutateIncident(id, (inc) => {
    const pm = inc.postmortem;
    if (!pm || (user.id !== pm.ownerId && !isIC(inc, user))) return;
    pm.content = String(formData.get("content") ?? "");
    if (next && next !== pm.status) {
      pm.status = next;
      addEvent(inc, user.id, `Postmortem moved to ${next.replace("_", " ")}`);
      if (next === "published") {
        pm.publishedAt = new Date().toISOString();
        inc.status = "closed";
        inc.closedAt = pm.publishedAt;
        addEvent(inc, null, "Incident closed (postmortem published)");
      }
    }
  });
  refresh(id);
  revalidatePath(`/incidents/${id}/postmortem`);
}
