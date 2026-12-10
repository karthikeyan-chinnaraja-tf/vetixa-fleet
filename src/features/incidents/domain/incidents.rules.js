// incidents.rules.js — severity and alert states. No React, no data access.
export const SEVERITY = {
  1: {label: "SEV-1", tone: "crit"},
  2: {label: "SEV-2", tone: "crit"},
  3: {label: "SEV-3", tone: "warn"},
};

export const ALERT_STATE = {
  firing: {label: "Firing", tone: "crit"},
  muted: {label: "Muted", tone: "idle"},
  ok: {label: "OK", tone: "ok"},
};

export const alertFilters = alerts => ({
  firing: alerts.filter(a => a.state === "firing"),
  muted: alerts.filter(a => a.state === "muted"),
  all: alerts,
});
