// releases.rules.js — rules for migrations. No React, no data access.
export const REL_STATE = {
  head: {tone: "ok", label: "At head"},
  pending: {tone: "info", label: "Pending"},
  held: {tone: "idle", label: "Held"},
  failed: {tone: "crit", label: "Failed"},
};

// A ring in words: nothing in it, all current, behind and runnable, or behind and waiting for an earlier ring.
export function ringState(r) {
  if (r.organizations === 0) return {tone: "idle", label: "Empty", text: "No organization is in this ring."};
  if (r.behind === 0) return {tone: "ok", label: "Current", text: `All ${r.organizations} up to date.`};
  if (r.blockedReason) return {tone: "warn", label: "Waiting", text: r.blockedReason};
  return {tone: "info", label: "Behind", text: `${r.behind} of ${r.organizations} behind. Ready to run.`};
}
export const canRunRing = (r, can) => r.behind > 0 && !r.blockedReason && can("runMigrations");

// A schema whose newest migration failed is marked red; one that is only behind, terracotta.
export function schemaState(s) {
  const op = s.lastOperation;
  if (op && op.status === "FAILED") return {tone: "crit", label: "Failed"};
  if (op && (op.status === "QUEUED" || op.status === "RUNNING")) return {tone: "info", label: op.status === "QUEUED" ? "Queued" : "Running"};
  if (s.pending > 0) return {tone: "warn", label: "Behind"};
  return {tone: "ok", label: "Current"};
}
export const schemaRowTone = s => {
  const t = schemaState(s).tone;
  return t === "crit" ? "crit" : t === "warn" ? "warn" : null;
};

export function migrationKpis(m) {
  const behind = m.schemas.filter(s => s.pending > 0).length;
  const failed = m.schemas.filter(s => schemaState(s).tone === "crit").length;
  return [
    {label: "Migration files", value: String(m.filesTotal), sub: m.newestFile ? `newest ${m.newestFile}` : "none shipped", tone: "idle"},
    {label: "Current", value: String(m.schemas.length - behind), sub: `of ${m.schemas.length} built schemas`, tone: "idle"},
    {label: "Behind", value: String(behind), sub: "one or more files not applied", tone: behind ? "warn" : "idle"},
    {label: "Last run failed", value: String(failed), sub: "the newest migration failed", tone: failed ? "crit" : "idle"},
  ];
}
