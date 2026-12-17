// organizations.rules.js — rules for this feature. No React, no data access.
export const STATE = {
  live: {tone: "ok", label: "Live"},
  provisioning: {tone: "info", label: "Onboarding"},
  suspended: {tone: "warn", label: "Suspended"},
  churned: {tone: "idle", label: "Churned"},
  deleted: {tone: "idle", label: "Deleted"},
  unknown: {tone: "idle", label: "Unknown"},
};

const CHIP_ORDER = ["live", "provisioning", "suspended", "deleted", "churned", "unknown"];

// Filter chips: All, then one per state. A state nobody is in shows only if it is one the API can return.
export function stateChips(rows) {
  const count = state => rows.filter(o => o.state === state).length;
  return [
    {id: "all", label: "All", n: rows.length},
    ...CHIP_ORDER
      .filter(s => count(s) > 0 || ["live", "provisioning", "suspended"].includes(s))
      .map(s => ({id: s, label: STATE[s].label, n: count(s), accent: s === "provisioning" || s === "suspended"})),
  ];
}

export function filterOrganizations(rows, state, text) {
  const q = (text || "").trim().toLowerCase();
  return rows.filter(o =>
    (state === "all" || o.state === state) &&
    (!q || [o.name, o.mark, o.schema].some(v => String(v || "").toLowerCase().includes(q))));
}

// Totals across the rows, for the counts the rows carry. Nothing is estimated.
export function organizationTotals(rows) {
  const sum = key => rows.reduce((a, o) => a + (typeof o[key] === "number" ? o[key] : 0), 0);
  const has = key => rows.some(o => typeof o[key] === "number");
  return {
    organizations: rows.length, live: rows.filter(o => o.state === "live").length,
    clinics: sum("clinics"), activeClinics: has("activeClinics") ? sum("activeClinics") : null,
    staff: sum("staff"), clients: has("clients") ? sum("clients") : null, patients: has("patients") ? sum("patients") : null,
  };
}

// The changes the signed-in person may make to one organization. can(action) comes from their Fleet role.
export function actionsFor(row, can) {
  const status = row.status;
  const open = !!status && status !== "DELETED";
  const out = {
    setRing: open && can("setRing"),
    suspend: status === "LIVE" && can("suspend"),
    resume: status === "SUSPENDED" && can("resume"),
    requestDelete: open && can("requestApproval"),
  };
  out.any = out.setRing || out.suspend || out.resume || out.requestDelete;
  // What an Ops person does not get, said once in the panel.
  out.engineerOnly = open && !can("setRing") && can("suspend");
  return out;
}

// After the API answers a change with the organization, its row is replaced and the rest stay.
export const replaceRow = (page, row) => ({...page, rows: page.rows.map(r => (r.id === row.id ? row : r))});
