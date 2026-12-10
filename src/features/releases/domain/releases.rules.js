// releases.rules.js — rules for this feature. No React, no data access.
export const REL_STATE = {
  head: {tone: "ok", label: "At head"},
  pending: {tone: "info", label: "Pending"},
  held: {tone: "idle", label: "Held"},
  failed: {tone: "crit", label: "Failed"},
};
