// organizations.rules.js — rules for this feature. No React, no data access.
export const STATE = {
  live: {tone: "ok", label: "Live"},
  provisioning: {tone: "info", label: "Onboarding"},
  suspended: {tone: "warn", label: "Suspended"},
  churned: {tone: "idle", label: "Churned"},
  unknown: {tone: "idle", label: "Unknown"},
};

const CHIP_ORDER = ["live", "provisioning", "suspended", "churned", "unknown"];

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
