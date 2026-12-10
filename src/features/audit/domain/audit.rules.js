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
