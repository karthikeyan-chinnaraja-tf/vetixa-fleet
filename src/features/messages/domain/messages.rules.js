// messages.rules.js — template approval and delivery states. No React, no data access.
export const APPROVAL = {
  approved: {label: "Approved", tone: "ok"},
  pending: {label: "Pending", tone: "info"},
  rejected: {label: "Rejected", tone: "crit"},
};

const RANK = {approved: 0, pending: 1, rejected: 2};

// A template is as healthy as its worst language.
export const templateState = template =>
  template.langs.reduce((worst, l) => (RANK[l.s] > RANK[worst] ? l.s : worst), "approved");

export const templateFilters = templates => ({
  all: templates,
  attention: templates.filter(t => templateState(t) !== "approved"),
  whatsapp: templates.filter(t => t.channels.includes("WhatsApp")),
  sms: templates.filter(t => t.channels.includes("SMS")),
});
