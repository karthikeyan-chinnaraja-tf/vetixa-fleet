// org-detail.rules.js — rules for a single organization. No React, no data access.
import {resolveFlag} from "../../../shared/domain/controls.js";

export const ORG_TAB_IDS = ["overview", "clinics", "sync", "subscription", "config", "flags", "usage", "audit"];
export const flagOverridden = flag => flag.state !== flag.def;
export const userTone = user => (user.status === "ACTIVE" ? "ok" : user.status === "INVITED" ? "info" : "idle");

// Where one org setting gets its value. `by` says who is allowed to change it.
//   owner — the clinic owner sets it in the clinic app; Fleet only shows it
//   plan  — it comes with the subscription; change the plan, not the setting
//   fleet — Fleet sets it. It is the org's own value (`own`), the fleet default, or an override of it
export function configSource(row) {
  if (row.by === "owner") return {id: "owner", label: "Set by owner", tone: "idle"};
  if (row.by === "plan") return {id: "plan", label: "From plan", tone: "ok"};
  if (row.own) return {id: "own", label: "Set in Fleet", tone: "info"};
  return row.value !== row.def ? {id: "override", label: "Overridden", tone: "warn"} : {id: "default", label: "Fleet default", tone: "idle"};
}
export const configCounts = sections => {
  const rows = sections.flatMap(s => s.rows);
  const n = id => rows.filter(r => configSource(r).id === id).length;
  return {total: rows.length, override: n("override"), own: n("own"), owner: n("owner"), plan: n("plan"), default: n("default")};
};

// Tabs that read the admin API: all of them.
export const WIRED_TABS = ["overview", "clinics", "sync", "subscription", "config", "flags", "usage", "audit"];

// This organization's flags, each with what it gets and why. Archived flags are not sent, so they are not listed.
export const orgFlags = (flags, org) => flags.filter(f => !f.archived).map(f => ({flag: f, ...resolveFlag(f, org)}));
export function orgFlagWhy(row, org) {
  if (row.source === "override") return "An override for this organization.";
  if (row.source === "ring") return `Ring ${org.ring} is in the flag's rollout.`;
  if (row.flag.rolloutRing != null) return `Ring ${org.ring == null ? "unknown" : org.ring} is outside the rollout, so the default applies.`;
  return "The flag's default.";
}
export const orgFlagCounts = rows => ({on: rows.filter(r => r.on).length, overrides: rows.filter(r => r.source === "override").length, total: rows.length});
export const ORG_STATE = {
  live: {tone: "ok", label: "Live"},
  provisioning: {tone: "info", label: "Onboarding"},
  suspended: {tone: "warn", label: "Suspended"},
  deleted: {tone: "idle", label: "Deleted"},
  unknown: {tone: "idle", label: "Unknown"},
};
// A clinic or group status from the API, for a pill. Only ACTIVE is known to be healthy.
export const statusTone = status => (status === "ACTIVE" ? "ok" : status === "PENDING" ? "info" : "idle");
export const statusLabel = status => String(status || "unknown").toLowerCase().replace(/_/g, " ");
