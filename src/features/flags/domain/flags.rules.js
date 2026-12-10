// flags.rules.js — what state a flag is in. No React, no data access.
export const rolloutPct = flag => Math.round((flag.on / flag.of) * 100);

export const flagStatus = flag => {
  if (flag.kind === "kill switch") return {id: "kill", label: "Kill switch", tone: "idle"};
  if (flag.on === 0) return {id: "off", label: "Off", tone: "idle"};
  if (flag.on === flag.of) return flag.stale ? {id: "stale", label: "Stale", tone: "warn"} : {id: "on", label: "On for all", tone: "ok"};
  return {id: "rolling", label: "Rolling out", tone: "info"};
};

export const flagFilters = flags => ({
  all: flags,
  rolling: flags.filter(f => flagStatus(f).id === "rolling"),
  overrides: flags.filter(f => f.overrides > 0),
  stale: flags.filter(f => flagStatus(f).id === "stale"),
});
