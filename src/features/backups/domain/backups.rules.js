// backups.rules.js — restore sources and dump freshness. No React, no data access.
export const DUMP_MAX_AGE_HOURS = 26;

export const SOURCES = {
  dump: {label: "Last night's dump", speed: "About 10 min", loss: "Up to 24h of changes", note: "Fast path. Restores this org's schema from S3."},
  pitr: {label: "Point in time", speed: "About 1 hr", loss: "About 5 min", note: "Restores the whole instance to a temporary copy, then takes this org's schema from it."},
};

export const dumpTone = dump => (dump.ageHours > DUMP_MAX_AGE_HOURS ? "crit" : dump.retried ? "warn" : "ok");
export const dumpLabel = dump => (dump.ageHours > DUMP_MAX_AGE_HOURS ? "Missed" : dump.retried ? "Retried" : "OK");

// ---- Against the admin API ----
export const CLI_NOTE = "Backups are taken with the command line: npm run org:backup in petcare-backend. A scheduled nightly backup is not set up yet, so no backup is taken unless someone runs it.";

export const BACKUP_STATUS = {RUNNING: {tone: "info", label: "Running"}, SUCCEEDED: {tone: "ok", label: "Succeeded"}, FAILED: {tone: "crit", label: "Failed"}};
export const backupStatus = s => BACKUP_STATUS[s] || {tone: "idle", label: String(s || "Unknown")};
export const backupKind = kind => (kind === "NIGHTLY" ? "Nightly" : kind === "MANUAL" ? "By hand" : String(kind || ""));

// A restore test restores the backup into an empty database and compares it table by table.
export function restoreTestState(t) {
  if (!t) return {tone: "idle", label: "Not tested"};
  if (t.status === "PASSED") return {tone: "ok", label: "Test passed"};
  if (t.status === "RUNNING") return {tone: "info", label: "Testing"};
  if (t.status === "FAILED") return {tone: "crit", label: t.mismatches ? `Test failed · ${t.mismatches} ${t.mismatches === 1 ? "mismatch" : "mismatches"}` : "Test failed"};
  return {tone: "idle", label: String(t.status)};
}

export function bytesLabel(bytes) {
  if (bytes == null) return "";
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Red when an organization has never had a good backup, or its newest one failed.
export const overviewRowTone = o => (!o.lastSuccessAt ? "crit" : o.lastBackup && o.lastBackup.status === "FAILED" ? "warn" : null);

export function backupKpis(orgs) {
  const n = test => orgs.filter(test).length;
  const never = n(o => !o.lastSuccessAt);
  const failed = n(o => o.lastBackup && o.lastBackup.status === "FAILED");
  return [
    {label: "Organizations with data", value: String(orgs.length), sub: "built and not deleted", tone: "idle"},
    {label: "Backed up", value: String(orgs.length - never), sub: "at least one good backup", tone: "idle"},
    {label: "Restore tested", value: String(n(o => !!o.lastPassedTestAt)), sub: "a restore test has passed", tone: "idle"},
    {label: "Never backed up", value: String(never), sub: "no good backup yet", tone: never ? "crit" : "idle"},
    {label: "Newest backup failed", value: String(failed), sub: "the last attempt failed", tone: failed ? "warn" : "idle"},
  ];
}

export const canAskRestore = (backup, can) => backup.status === "SUCCEEDED" && can("requestApproval");
