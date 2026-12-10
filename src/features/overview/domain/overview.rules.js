// overview.rules.js — rules for the fleet board. No React, no data access.
export const needsAttention = org => Boolean(org.issue);
export const isHealthy = org => org.tone === "ok" && !org.issue;
