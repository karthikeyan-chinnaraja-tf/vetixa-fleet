// jobs.rules.js — results of a scheduled run. No React, no data access.
export const RESULT = {
  ok: {label: "OK", tone: "ok"},
  partial: {label: "Partial", tone: "warn"},
  failed: {label: "Failed", tone: "crit"},
  running: {label: "Running", tone: "info"},
  late: {label: "Late", tone: "warn"},
  paused: {label: "Paused", tone: "idle"},
};

export const needsAttention = job => ["failed", "partial", "late"].includes(job.result);

export const jobFilters = jobs => ({
  all: jobs,
  attention: jobs.filter(needsAttention),
  running: jobs.filter(j => j.result === "running"),
  paused: jobs.filter(j => j.result === "paused"),
});
