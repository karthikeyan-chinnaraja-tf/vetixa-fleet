// provisioning.rules.js — rules for provisioning. No React, no data access.
export const GO_LIVE_GATES = 7;
export const blockedChecks = checks => checks.filter(c => !c.ok).length;
export const isLive = gates => gates.every(g => g.ok);
