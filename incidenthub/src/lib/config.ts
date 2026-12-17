import type { Service, Severity, Status, User } from "./types";

// Demo users (SSO is simulated: pick a user in the header).
export const USERS: User[] = [
  { id: "priya", name: "Priya Shah", title: "On-call Engineer" },
  { id: "marcus", name: "Marcus Lee", title: "SRE / Incident Commander" },
  { id: "sam", name: "Sam Patel", title: "Communications Lead" },
  { id: "raj", name: "Raj Mehta", title: "Backend Engineer" },
  { id: "mei", name: "Mei Chen", title: "Platform Engineer" },
  { id: "aisha", name: "Aisha Khan", title: "Engineering Manager, Payments" },
  { id: "omar", name: "Omar Farouk", title: "Engineering Manager, Platform" },
  { id: "leo", name: "Leo Garcia", title: "Customer Support Lead" },
  { id: "dana", name: "Dana Brooks", title: "VP Engineering" },
];

// Paging is simulated: these stand in for PagerDuty / Opsgenie schedules.
export const IC_ON_CALL = "marcus";
export const EXEC_ON_CALL = "dana";

export const SERVICES: Service[] = [
  { id: "checkout-api", name: "checkout-api", team: "Payments", managerId: "aisha", onCallId: "priya", runbook: "https://runbooks.example/checkout-api" },
  { id: "payments-gateway", name: "payments-gateway", team: "Payments", managerId: "aisha", onCallId: "raj", runbook: "https://runbooks.example/payments-gateway" },
  { id: "auth-service", name: "auth-service", team: "Platform", managerId: "omar", onCallId: "mei", runbook: "https://runbooks.example/auth-service" },
  { id: "search", name: "search", team: "Platform", managerId: "omar", onCallId: "mei", runbook: "https://runbooks.example/search" },
  { id: "notifications", name: "notifications", team: "Platform", managerId: "omar", onCallId: "raj", runbook: "https://runbooks.example/notifications" },
];

export interface SeverityRule {
  label: string;
  definition: string;
  updateCadenceMin: number | null;
  postmortemRequired: boolean;
  pageIC: boolean;
  pageExec: boolean;
  announce: boolean;
}

export const SEVERITIES: Record<Severity, SeverityRule> = {
  1: { label: "SEV1 Critical", definition: "Core product down, data loss or security breach for many customers", updateCadenceMin: 30, postmortemRequired: true, pageIC: true, pageExec: true, announce: true },
  2: { label: "SEV2 Major", definition: "Major feature degraded or significant subset of customers affected", updateCadenceMin: 60, postmortemRequired: true, pageIC: true, pageExec: false, announce: true },
  3: { label: "SEV3 Minor", definition: "Limited impact, workaround exists", updateCadenceMin: null, postmortemRequired: false, pageIC: false, pageExec: false, announce: true },
  4: { label: "SEV4 Low", definition: "Cosmetic or internal-only impact", updateCadenceMin: null, postmortemRequired: false, pageIC: false, pageExec: false, announce: false },
};

export const STATUS_LABEL: Record<Status, string> = {
  investigating: "Investigating",
  identified: "Identified",
  monitoring: "Monitoring",
  resolved: "Resolved",
  closed: "Closed",
};

export const ACTIVE_STATUSES: Status[] = ["investigating", "identified", "monitoring"];

export const userName = (id: string | null | undefined) =>
  USERS.find((u) => u.id === id)?.name ?? "System";

export const service = (id: string) => SERVICES.find((s) => s.id === id);
