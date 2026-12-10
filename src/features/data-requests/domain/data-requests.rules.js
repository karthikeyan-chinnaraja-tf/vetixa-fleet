// data-requests.rules.js — kinds and states of a data request. No React, no data access.
export const REQUEST_KIND = {
  export: {label: "Export", tone: "info"},
  delete: {label: "Delete", tone: "crit"},
  correct: {label: "Correct", tone: "idle"},
  offboard: {label: "Org offboarding", tone: "warn"},
};

export const REQUEST_STATE = {
  new: {label: "New", tone: "info"},
  verifying: {label: "Verifying", tone: "warn"},
  working: {label: "In progress", tone: "info"},
  waiting: {label: "Waiting on clinic", tone: "idle"},
  done: {label: "Done", tone: "ok"},
};

export const isOpen = request => request.state !== "done";
export const requestFilters = list => ({
  open: list.filter(isOpen),
  done: list.filter(r => r.state === "done"),
  all: list,
});
