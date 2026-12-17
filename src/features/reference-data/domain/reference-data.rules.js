// reference-data.rules.js — kinds of dataset and kinds of change. No React, no data access.
export const KIND = {
  shared: {label: "Shared", note: "Read from the ref schema by every org"},
  template: {label: "Template", note: "Copied into an org when it is provisioned"},
};

export const OP = {
  add: {label: "Add", tone: "ok"},
  edit: {label: "Edit", tone: "info"},
  remove: {label: "Remove", tone: "crit"},
};

export const hasDraft = dataset => dataset.draft > 0;

// Counts for the KPI strip, from what the page holds. Nothing is estimated.
export function referenceTotals(page) {
  const sum = key => page.datasets.reduce((a, d) => a + (d[key] || 0), 0);
  return {datasets: page.datasets.length, rows: sum("rows"), clinicAdded: sum("clinicAdded"), pending: page.pendingCount};
}
