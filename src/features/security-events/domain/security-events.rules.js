// security-events.rules.js — event kinds, severities and filters. No React, no data access.
import {dayBoundary} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";

// ---- Sample mode: the design's event kinds and when one needs a person ----
export const EVENT = {
  failed_signin: {label: "Failed sign-ins", tone: "warn"},
  lockout: {label: "Account locked", tone: "crit"},
  new_device: {label: "New device", tone: "info"},
  new_place: {label: "New location", tone: "warn"},
  role_change: {label: "Role change", tone: "warn"},
  wipe: {label: "Tokens wiped", tone: "idle"},
};

export const needsReview = event => !event.reviewed && ["lockout", "new_place", "role_change"].includes(event.kind);

export const eventFilters = events => ({
  review: events.filter(needsReview),
  lockouts: events.filter(e => e.kind === "lockout"),
  roles: events.filter(e => e.kind === "role_change"),
  all: events,
});

// ---- The admin API: what the clinic API refused or flagged. Types and severities are the API's own words. ----

export const SEVERITY = {
  INFO: {label: "Info", tone: "idle"},
  WARN: {label: "Warning", tone: "warn"},
  ERROR: {label: "Error", tone: "crit"},
};
// A severity this build does not know is shown by its own name.
export const severityOf = value => SEVERITY[value] || {label: String(value || "Unknown"), tone: "idle"};
export const eventRowTone = event => (event.severity === "ERROR" ? "crit" : event.severity === "WARN" ? "warn" : null);

export const EMPTY_EVENT_FILTER = {eventType: "", severity: "", fromDay: "", toDay: ""};
export const hasEventFilter = f => !!(f.eventType.trim() || f.severity || f.fromDay || f.toDay);

// What the viewer chose, as the API's filter. Days become the start and end of that day in the viewer's time zone.
export function toEventFilter(organizationId, f) {
  return {organizationId, eventType: f.eventType, severity: f.severity, from: dayBoundary(f.fromDay, false) || "", to: dayBoundary(f.toDay, true) || ""};
}

// Counts the API returns for one organization. Nothing here is estimated.
export function securityKpis(summary) {
  return [
    {label: "Events in 24 hours", value: num(summary.last24h), sub: "refused or flagged by the clinic API", tone: "idle"},
    {label: "Warnings in 24 hours", value: num(summary.warnings24h), sub: "as counted by the admin API", tone: summary.warnings24h ? "warn" : "idle"},
    {label: "Kinds of event", value: num(summary.byType.length), sub: "in the API's summary", tone: "idle"},
  ];
}

// Biggest first; the bar is each type's share of the largest count.
export function typeShares(byType) {
  const max = byType.reduce((a, t) => Math.max(a, t.count), 0);
  return [...byType].sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)).map(t => ({...t, share: max ? (t.count / max) * 100 : 0}));
}
