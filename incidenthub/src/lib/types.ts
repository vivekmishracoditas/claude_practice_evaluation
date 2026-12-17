export type Severity = 1 | 2 | 3 | 4;
export type Status = "investigating" | "identified" | "monitoring" | "resolved" | "closed";

export interface User {
  id: string;
  name: string;
  title: string;
}

export interface Service {
  id: string;
  name: string;
  team: string;
  managerId: string;
  onCallId: string;
  runbook: string;
}

export interface TimelineEvent {
  id: string;
  at: string;
  actorId: string | null;
  text: string;
  source: "system" | "slack" | "manual";
}

export interface StatusUpdate {
  id: string;
  at: string;
  byId: string;
  audience: string;
  body: string;
  destinations: string[];
}

export interface ActionItem {
  id: string;
  title: string;
  ownerId: string;
  type: "mitigation" | "follow-up";
  status: "open" | "in_progress" | "done";
  createdAt: string;
}

export interface Postmortem {
  ownerId: string;
  dueAt: string;
  status: "draft" | "in_review" | "published";
  content: string;
  publishedAt?: string;
}

export interface Incident {
  id: number;
  title: string;
  description: string;
  severity: Severity;
  status: Status;
  isPrivate: boolean;
  summary: string;
  summaryUpdatedAt: string;
  summaryUpdatedById: string;
  impact: string;
  serviceIds: string[];
  icId: string;
  commsId: string | null;
  participantIds: string[];
  slackChannel: string;
  declaredAt: string;
  mitigatedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  timeline: TimelineEvent[];
  updates: StatusUpdate[];
  actions: ActionItem[];
  postmortem: Postmortem | null;
}

export interface DB {
  nextId: number;
  incidents: Incident[];
}
