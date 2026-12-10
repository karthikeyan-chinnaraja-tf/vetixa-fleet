// plans.rules.js — how a module shows up for a plan. No React, no data access.
export const cellFor = (module, plan) => {
  if (module.plans.includes(plan)) return {kind: "included"};
  if (module.addon) return {kind: "addon", price: module.addon};
  return {kind: "none"};
};

export const LIMIT_ROWS = [
  {key: "seats", label: "Staff seats"},
  {key: "storage", label: "Storage", unit: " GB"},
  {key: "sms", label: "SMS per month"},
  {key: "wa", label: "WhatsApp per month"},
];
