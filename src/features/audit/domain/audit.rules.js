// audit.rules.js — rules for this feature. No React, no data access.
import {dayBoundary} from "../../../shared/domain/time.js";

export const LOGS = [
  {id: "audit", label: "Clinic audit log"},
  {id: "access", label: "Data access"},
  {id: "activity", label: "Fleet activity"},
];

export const EMPTY_FILTER = {clinicId: "", action: "", entityTable: "", entityType: "", result: "", fromDay: "", toDay: ""};

// What the viewer typed, as the API's filter. Days become the start and end of that day in the viewer's time zone.
export function toApiFilter(organizationId, f) {
  return {
    organizationId,
    clinicId: f.clinicId, action: f.action, entityTable: f.entityTable, entityType: f.entityType,
    success: f.result === "ok" ? true : f.result === "failed" ? false : null,
    from: dayBoundary(f.fromDay, false) || "", to: dayBoundary(f.toDay, true) || "",
  };
}

// Counts the API returns about the team. Nothing here is estimated.
export function teamKpis(team) {
  const active = team.filter(p => p.active);
  const n = role => active.filter(p => p.role === role).length;
  return [
    {label: "Fleet team", value: String(active.length), sub: `${team.length - active.length} disabled`, tone: "idle"},
    {label: "Engineers", value: String(n("ENGINEER")), sub: "migrations, flags, switches, restore", tone: "idle"},
    {label: "Ops", value: String(n("OPS")), sub: "provisioning, announcements, payments", tone: "idle"},
    {label: "Viewers", value: String(n("VIEWER")), sub: "read everything, change nothing", tone: "idle"},
  ];
}

// ---- Support sessions (api mode) ----
export const SUPPORT_ENTITIES = [
  {value: "CLIENT", label: "Client"}, {value: "PATIENT", label: "Patient"}, {value: "VISIT", label: "Visit"},
  {value: "STAFF_USER", label: "Staff user"}, {value: "CLINIC", label: "Clinic"},
];
export const entityLabel = e => (SUPPORT_ENTITIES.find(x => x.value === e) || {label: String(e)}).label;

export {sessionState, minutesLeft} from "../../../shared/domain/support.js";
export const isMine = (s, email) => !!email && s.staff === email;

// Lengths to offer, up to the support.maxSessionMinutes setting.
export function minuteChoices(max) {
  const top = Number.isInteger(max) && max > 0 ? max : 60;
  const list = [15, 30, 60, 90, 120, 180, 240].filter(m => m <= top);
  if (!list.includes(top)) list.push(top);
  return list;
}

// Only an organization whose schema is built and that is not deleted has data to look at.
export const supportOrgChoices = orgs => orgs.filter(o => o.schemaReady && o.status !== "DELETED");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const recordIdProblem = id => (UUID.test(String(id || "").trim()) ? null : "A record id looks like 0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d.");

export const replaceSession = (list, s) => (list.some(x => x.id === s.id) ? list.map(x => (x.id === s.id ? s : x)) : [s, ...list]);
export const countLookup = (list, sessionId) => list.map(s => (s.id === sessionId ? {...s, lookups: s.lookups + 1} : s));
