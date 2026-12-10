// backups.rules.js — restore sources and dump freshness. No React, no data access.
export const DUMP_MAX_AGE_HOURS = 26;

export const SOURCES = {
  dump: {label: "Last night's dump", speed: "About 10 min", loss: "Up to 24h of changes", note: "Fast path. Restores this org's schema from S3."},
  pitr: {label: "Point in time", speed: "About 1 hr", loss: "About 5 min", note: "Restores the whole instance to a temporary copy, then takes this org's schema from it."},
};

export const dumpTone = dump => (dump.ageHours > DUMP_MAX_AGE_HOURS ? "crit" : dump.retried ? "warn" : "ok");
export const dumpLabel = dump => (dump.ageHours > DUMP_MAX_AGE_HOURS ? "Missed" : dump.retried ? "Retried" : "OK");
