// security-events.rules.js — event kinds and when one needs a person. No React, no data access.
export const EVENT = {
  failed_signin: {label: "Failed sign-ins", tone: "warn"},
  lockout: {label: "Account locked", tone: "crit"},
  new_device: {label: "New device", tone: "info"},
  new_place: {label: "New location", tone: "warn"},
  role_change: {label: "Role change", tone: "warn"},
  wipe: {label: "Tokens wiped", tone: "idle"},
};

export const needsReview = event => !event.reviewed && ["lockout", "new_place", "role_change"].includes(event.kind);

export const eventFilters = events => ({
  review: events.filter(needsReview),
  lockouts: events.filter(e => e.kind === "lockout"),
  roles: events.filter(e => e.kind === "role_change"),
  all: events,
});
