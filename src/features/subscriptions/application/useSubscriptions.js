// useSubscriptions.js — prices each subscription and totals the recurring revenue.
import {subscriptionsRepository} from "../infrastructure/subscriptions.repository.js";
import {monthlyNet, listPrice, subscriptionFilters} from "../domain/subscriptions.rules.js";
import {SUB_STATUS, inr} from "../../../shared/domain/subscription.js";
import {moduleById} from "../../../shared/domain/modules.js";

export function useSubscriptions() {
  const {subs, CHANGES} = subscriptionsRepository.load();
  const rows = subs.map(s => ({
    ...s, state: SUB_STATUS[s.status], mrr: monthlyNet(s), price: listPrice(s),
    addonNames: s.addons.map(id => moduleById(id).name),
  }));
  const sets = subscriptionFilters(rows);
  const kpis = [
    {label: "Recurring revenue", value: inr(rows.reduce((a, r) => a + r.mrr, 0)), sub: "per month, before GST · orgs shown", tone: "idle"},
    {label: "Active", value: String(sets.active.length), sub: "paying, nothing overdue", tone: "ok"},
    {label: "Trials", value: String(sets.trial.length), sub: "first ends 30 Dec", tone: "info"},
    {label: "Past due or worse", value: String(sets.attention.length), sub: "3 past due · 1 suspended", tone: "warn"},
    {label: "With add-ons", value: String(rows.filter(r => r.addons.length).length), sub: "bought beyond the plan", tone: "idle"},
  ];
  return {sets, kpis, changes: CHANGES};
}
