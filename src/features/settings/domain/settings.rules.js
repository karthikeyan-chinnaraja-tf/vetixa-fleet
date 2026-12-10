// settings.rules.js — who may do what in Fleet, and the per-person preferences. No React, no data access.
export const ROLES = ["Viewer", "Ops", "Engineer"];

export const can = (permission, role) => permission.allow.includes(role);

const ALL = ["Viewer", "Ops", "Engineer"];
const OPS = ["Ops", "Engineer"];
const ENG = ["Engineer"];

// From the decisions doc: Viewer reads everything; Ops provisions, announces, opens support sessions and records
// payments; Engineer also runs migrations, flags, fleet-wide switches and restores.
export const PERMISSIONS = [
  {action: "See every organization, clinic and audit log", allow: ALL},
  {action: "Save their own console preferences", allow: ALL},
  {action: "Provision an organization, add a clinic", allow: OPS},
  {action: "Publish an announcement", allow: OPS},
  {action: "Open a read-only support session", allow: OPS},
  {action: "Record a payment", allow: OPS},
  {action: "Run or re-run migrations", allow: ENG},
  {action: "Change a feature flag", allow: ENG},
  {action: "Flip a fleet-wide switch", allow: ENG, note: "MFA + reason"},
  {action: "Suspend an organization", allow: ENG, note: "MFA + reason"},
  {action: "Restore an organization", allow: ENG, note: "MFA + second person"},
  {action: "Delete an organization", allow: ENG, note: "MFA + second person"},
];

// Per-person preferences, saved to the person's Fleet account. The theme and side menu stay in the browser.
export const PREFERENCES = [
  {id: "landing", label: "Open Fleet on", hint: "After sign-in", options: ["Organizations", "Audit and access", "Overview"], value: "Organizations"},
  {id: "times", label: "Show times in", hint: "Logs stay in UTC", options: ["IST", "My time zone", "UTC"], value: "IST"},
  {id: "dates", label: "Date format", hint: "", options: ["14 Mar 2025", "14-03-2025", "2025-03-14"], value: "14 Mar 2025"},
  {id: "rows", label: "Rows per table page", hint: "", options: ["25", "50", "100"], value: "50"},
  {id: "refresh", label: "Auto-refresh", hint: "", options: ["Off", "30 s", "1 min", "5 min"], value: "1 min"},
  {id: "digest", label: "Email me", hint: "Alerts still go to on-call", options: ["Daily summary", "Only my orgs", "Nothing"], value: "Daily summary"},
];

// What is stored merged over the defaults. A stored value that is no longer an option falls back to the default,
// and keys this version does not know are kept so an older console does not erase a newer one's settings.
export function resolvePreferences(stored) {
  const saved = stored && typeof stored === "object" ? stored : {};
  const out = {...saved};
  for (const p of PREFERENCES) out[p.id] = p.options.includes(saved[p.id]) ? saved[p.id] : p.value;
  return out;
}
