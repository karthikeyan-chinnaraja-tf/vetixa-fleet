// support-inbox.rules.js — ticket priority and state. No React, no data access.
export const PRIORITY = {
  high: {label: "High", tone: "crit"},
  normal: {label: "Normal", tone: "idle"},
  low: {label: "Low", tone: "idle"},
};

export const TICKET_STATE = {
  open: {label: "Waiting on us", tone: "warn"},
  replied: {label: "Waiting on clinic", tone: "idle"},
};
