// announcements.rules.js — kinds and states of a notice. No React, no data access.
export const KIND = {
  maintenance: {label: "Maintenance", tone: "warn"},
  whatsnew: {label: "What's new", tone: "info"},
  billing: {label: "Billing", tone: "idle"},
  notice: {label: "Notice", tone: "idle"},
};

export const STATE = {
  live: {label: "Live", tone: "ok"},
  scheduled: {label: "Scheduled", tone: "info"},
  draft: {label: "Draft", tone: "idle"},
  ended: {label: "Ended", tone: "idle"},
};

export const announcementFilters = list => ({
  all: list,
  live: list.filter(a => a.state === "live"),
  scheduled: list.filter(a => a.state === "scheduled"),
  draft: list.filter(a => a.state === "draft"),
  ended: list.filter(a => a.state === "ended"),
});
