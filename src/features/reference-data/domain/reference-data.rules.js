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
