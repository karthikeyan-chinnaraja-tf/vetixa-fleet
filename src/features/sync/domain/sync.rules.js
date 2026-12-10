// sync.rules.js — rules for device sync. No React, no data access.
export const STALE_AFTER_HOURS = 24;

export const deviceFilters = devices => ({
  all: devices,
  attention: devices.filter(d => d.tone !== "ok"),
  failing: devices.filter(d => d.failed > 0),
  stale: devices.filter(d => d.state === "Stale"),
  outdated: devices.filter(d => d.state === "Outdated app"),
});
