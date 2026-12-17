// subscriptions.rules.js — what a subscription is worth and which ones need a person. No React, no data access.
// Sample mode prices the earlier plan design; api mode reads the standing the admin API returns.
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {addonsTotal} from "../../../shared/domain/modules.js";
import {subscriptionState, standingState, money} from "../../../shared/domain/commercial.js";
import {num} from "../../../shared/domain/numbers.js";

// Monthly recurring revenue before GST. A trial or a suspended org earns nothing.
export const monthlyNet = sub => (["trial", "suspended", "cancelled"].includes(sub.status) ? 0 : PLAN_LIMITS[sub.plan].net + addonsTotal(sub.addons));
export const listPrice = sub => PLAN_LIMITS[sub.plan].net + addonsTotal(sub.addons);
export const needsAttention = sub => ["past_due", "restricted", "suspended"].includes(sub.status);

export const subscriptionFilters = subs => ({
  all: subs,
  active: subs.filter(s => s.status === "active"),
  trial: subs.filter(s => s.status === "trial"),
  attention: subs.filter(needsAttention),
});

// ---- Api mode ----

const stateOf = (s, today) => subscriptionState(s.subscription, today).id;
const FILTERS = {
  all: () => true,
  active: (s, today) => ["active", "trial"].includes(stateOf(s, today)),
  trial: (s, today) => stateOf(s, today) === "trial",
  none: (s, today) => ["none", "cancelled"].includes(stateOf(s, today)),
  overdue: s => s.overdueInvoices > 0,
  restricted: s => !!s.restrictedSince,
  suspended: s => standingState(s).id === "suspended",
};
export const filterStandings = (list, id, today) => list.filter(s => (FILTERS[id] || FILTERS.all)(s, today));
export function standingChips(list, today) {
  const n = id => filterStandings(list, id, today).length;
  return [
    {id: "all", label: "All", n: list.length},
    {id: "active", label: "Active", n: n("active")},
    {id: "trial", label: "In trial", n: n("trial")},
    {id: "none", label: "None or cancelled", n: n("none")},
    {id: "overdue", label: "Overdue", n: n("overdue"), accent: true},
    {id: "restricted", label: "Restricted", n: n("restricted"), accent: true},
    {id: "suspended", label: "Suspended", n: n("suspended"), accent: true},
  ];
}

export function standingKpis(list, today) {
  const active = filterStandings(list, "active", today);
  const monthly = list.reduce((a, s) => a + (s.subscription ? s.subscription.monthlyAmountPaise || 0 : 0), 0);
  const openN = list.reduce((a, s) => a + s.openInvoices, 0);
  const openAmount = list.reduce((a, s) => a + s.openAmountPaise, 0);
  const overdue = filterStandings(list, "overdue", today).length;
  const restricted = filterStandings(list, "restricted", today).length;
  const suspended = filterStandings(list, "suspended", today).length;
  return [
    {label: "Organizations", value: num(list.length), sub: `${num(active.length)} with an active subscription`, tone: "idle"},
    {label: "Monthly, before tax", value: money(monthly), sub: "active clinics at each price entered", tone: "idle"},
    {label: "Open invoices", value: num(openN), sub: openN ? `${money(openAmount)} with tax` : "nothing unpaid", tone: openN ? "info" : "idle"},
    {label: "Overdue", value: num(overdue), sub: "organizations with an invoice past due", tone: overdue ? "warn" : "ok"},
    {label: "Restricted", value: num(restricted), sub: "no invites, clinics or SMS", tone: restricted ? "crit" : "ok"},
    {label: "Suspended", value: num(suspended), sub: "set on Organizations", tone: suspended ? "crit" : "idle"},
  ];
}

export const withSubscription = (list, sub) => list.map(s => (s.organizationId === sub.organizationId ? {...s, subscription: sub} : s));
