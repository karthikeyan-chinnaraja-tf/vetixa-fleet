// overview.rules.js — rules for the fleet board. No React, no data access.
import {num, plural} from "../../../shared/domain/numbers.js";

// ---- Sample mode: the design's board ----
export const needsAttention = org => Boolean(org.issue);
export const isHealthy = org => org.tone === "ok" && !org.issue;

// ---- The admin API: every count is the API's. Fleet only decides which rows to point at. ----
// An organization needs a look when the API counts anything against it. This is Fleet's own reading, not a policy.
export function lookReasons(org) {
  const reasons = [];
  if (org.failing > 0) reasons.push(`${plural(org.failing, "device", "devices")} failing`);
  if (org.failed > 0) reasons.push(`${plural(org.failed, "change", "changes")} given up`);
  if (org.silent > 0) reasons.push(`${plural(org.silent, "device", "devices")} silent`);
  if (org.warnings > 0) reasons.push(`${plural(org.warnings, "security warning", "security warnings")} in 24 hours`);
  return reasons;
}
export const needsALook = org => lookReasons(org).length > 0;
export const overviewRowTone = org => (org.failing > 0 || org.failed > 0 ? "crit" : needsALook(org) ? "warn" : null);

export const overviewChips = orgs => [
  {id: "all", label: "All", n: orgs.length},
  {id: "look", label: "Needs a look", n: orgs.filter(needsALook).length, accent: true},
  {id: "nodevices", label: "No devices yet", n: orgs.filter(o => o.devices === 0).length},
];
export const filterOverview = (orgs, chip) => (chip === "look" ? orgs.filter(needsALook) : chip === "nodevices" ? orgs.filter(o => o.devices === 0) : orgs);

export function overviewKpis(page) {
  const t = page.totals;
  const unknownQueues = page.deadLetters == null;
  return [
    {label: "Organizations", value: num(t.organizations), sub: `${plural(t.clinics, "clinic", "clinics")} · ${num(t.staff)} staff`, tone: "idle"},
    {label: "Devices", value: num(t.devices), sub: `${num(t.failing)} failing · ${num(t.silent)} silent`, tone: t.failing ? "crit" : t.silent ? "warn" : "idle"},
    {label: "Unsent changes", value: num(t.pending), sub: "waiting on devices to push", tone: "idle"},
    {label: "Changes given up", value: num(t.failed), sub: "devices stopped retrying these", tone: t.failed ? "crit" : "idle"},
    {label: "Unhealthy jobs", value: num(t.unhealthyJobs), sub: `of ${plural(t.jobs, "scheduled job", "scheduled jobs")}`, tone: t.unhealthyJobs ? "crit" : "idle"},
    {label: "Security warnings", value: num(t.warnings), sub: "in the last 24 hours", tone: t.warnings ? "warn" : "idle"},
    {label: "Dead-letter messages", value: unknownQueues ? "Unknown" : num(page.deadLetters), sub: unknownQueues ? "the queues could not be read" : "failed every retry", tone: unknownQueues ? "warn" : page.deadLetters ? "crit" : "idle"},
  ];
}
