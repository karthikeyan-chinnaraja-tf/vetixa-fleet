// mockSubscriptions.js — sample subscriptions by org code. Billing, Subscriptions and Organization detail all read this.
export const SUBSCRIPTIONS = {
  NW: {plan: "Scale", cycle: "Monthly", status: "active", next: "05 Jan", addons: []},
  MV: {plan: "Scale", cycle: "Monthly", status: "active", next: "05 Jan", addons: []},
  HP: {plan: "Starter", cycle: "Monthly", status: "active", next: "15 Dec", addons: ["multiclinic"], grants: [{id: "inventory", until: "31 Jan", by: "s.iyer", why: "Pilot for batch tracking"}]},
  SA: {plan: "Growth", cycle: "Monthly", status: "active", next: "05 Jan", addons: ["ai"]},
  CP: {plan: "Starter", cycle: "Monthly", status: "past_due", next: "overdue", daysLate: 4, addons: [], change: "Moves to Growth on 01 Jan"},
  BV: {plan: "Growth", cycle: "Monthly", status: "past_due", next: "retry 12 Dec", daysLate: 5, addons: []},
  RA: {plan: "Scale", cycle: "Monthly", status: "active", next: "15 Dec", addons: [], change: "Switches to annual on 02 Jan"},
  WV: {plan: "Growth", cycle: "Monthly", status: "active", next: "05 Jan", addons: []},
  CC: {plan: "Starter", cycle: "Monthly", status: "active", next: "05 Jan", addons: ["inventory"]},
  IA: {plan: "Growth", cycle: "Monthly", status: "past_due", next: "overdue", daysLate: 9, addons: ["reports"]},
  LV: {plan: "Scale", cycle: "Annual", status: "active", next: "02 Dec 2027", addons: []},
  FH: {plan: "Growth", cycle: "Monthly", status: "trial", next: "trial ends 30 Dec", addons: []},
  AW: {plan: "Growth", cycle: "Monthly", status: "trial", next: "trial ends 04 Jan", addons: []},
  PV: {plan: "Growth", cycle: "Monthly", status: "suspended", next: "—", daysLate: 56, addons: []},
};
