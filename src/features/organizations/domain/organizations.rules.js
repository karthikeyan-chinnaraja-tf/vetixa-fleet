// organizations.rules.js — rules for this feature. No React, no data access.
export const STATE = {
  live: {tone: "ok", label: "Live"},
  provisioning: {tone: "info", label: "Onboarding"},
  suspended: {tone: "warn", label: "Suspended"},
  churned: {tone: "idle", label: "Churned"},
};
