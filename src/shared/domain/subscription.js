// subscription.js — the states a subscription moves through, and what a clinic can do in each.
export const SUB_STATUS = {
  trial: {label: "Trial", tone: "info", access: "Full access"},
  active: {label: "Active", tone: "ok", access: "Full access"},
  past_due: {label: "Past due", tone: "warn", access: "Full access, with reminders"},
  read_only: {label: "Read-only", tone: "crit", access: "View and print only"},
  suspended: {label: "Suspended", tone: "crit", access: "No sign-in · data kept"},
  cancelled: {label: "Cancelled", tone: "idle", access: "Export only for 30 days"},
};

export const LIFECYCLE = ["trial", "active", "past_due", "read_only", "suspended", "cancelled"];

// Payment drives the state. Suspension is the one step a person must confirm.
export const statusFromDaysLate = days => (days >= 45 ? "suspended" : days >= 30 ? "read_only" : days > 0 ? "past_due" : "active");

export const inr = amount => "₹" + Math.round(amount).toLocaleString("en-IN");
