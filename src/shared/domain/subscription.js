// subscription.js — the states a subscription moves through, and what a clinic can do in each.
export const SUB_STATUS = {
  trial: {label: "Trial", tone: "info", access: "Full access"},
  active: {label: "Active", tone: "ok", access: "Full access"},
  past_due: {label: "Past due", tone: "warn", access: "Full access, with reminders"},
  restricted: {label: "Restricted", tone: "crit", access: "Records keep working · SMS and WhatsApp stop · no new seats or clinics"},
  suspended: {label: "Suspended", tone: "crit", access: "Decided by a person · reading and export kept"},
  cancelled: {label: "Cancelled", tone: "idle", access: "Export only for 30 days"},
};

export const LIFECYCLE = ["trial", "active", "past_due", "restricted", "suspended", "cancelled"];

// Payment drives the state up to day 30. There is no read-only mode: clinical records always keep working.
// Suspension is never derived from the days late. A person decides it after a call to the owner.
export const RESTRICT_AFTER_DAYS = 30;
export const statusFromDaysLate = days => (days >= RESTRICT_AFTER_DAYS ? "restricted" : days > 0 ? "past_due" : "active");

export const inr = amount => "₹" + Math.round(amount).toLocaleString("en-IN");
