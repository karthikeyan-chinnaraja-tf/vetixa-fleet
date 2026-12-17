// fleetTeam.js — the people who can sign in to Fleet. Shared by Audit and access and Console settings.
import {roleLabel} from "../domain/fleetRoles.js";

export const TEAM_FIELDS = "id email displayName role status lastSeenAt createdAt";

export const mapTeamMember = m => ({
  id: m.id, email: m.email, name: m.displayName || m.email, role: m.role, roleLabel: roleLabel(m.role),
  active: m.status === "ACTIVE", lastSeenAt: m.lastSeenAt || null, createdAt: m.createdAt,
});

// Sample mode only, shaped like the API's FleetStaffMember.
export const SAMPLE_TEAM = [
  {id: "st-1", email: "r.kulkarni@ops", displayName: "R. Kulkarni", role: "ENGINEER", status: "ACTIVE", lastSeenAt: "2026-12-10T04:20:00Z", createdAt: "2024-01-08T05:00:00Z"},
  {id: "st-2", email: "a.menon@ops", displayName: "A. Menon", role: "ENGINEER", status: "ACTIVE", lastSeenAt: "2026-12-10T03:10:00Z", createdAt: "2024-01-08T05:00:00Z"},
  {id: "st-3", email: "s.iyer@ops", displayName: "S. Iyer", role: "OPS", status: "ACTIVE", lastSeenAt: "2026-12-09T11:45:00Z", createdAt: "2024-06-17T05:00:00Z"},
  {id: "st-4", email: "k.thomas@ops", displayName: "K. Thomas", role: "OPS", status: "ACTIVE", lastSeenAt: "2026-12-09T09:02:00Z", createdAt: "2025-02-03T05:00:00Z"},
  {id: "st-5", email: "d.fernandes@ops", displayName: "D. Fernandes", role: "VIEWER", status: "DISABLED", lastSeenAt: null, createdAt: "2026-09-21T05:00:00Z"},
];
