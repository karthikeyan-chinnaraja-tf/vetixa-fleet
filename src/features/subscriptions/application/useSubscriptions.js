// useSubscriptions.js — the page's use cases: every organization's subscription and standing, setting one up or
// changing it, and cancelling it. Sample mode prices the earlier plan design instead.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {subscriptionsRepository} from "../infrastructure/subscriptions.repository.js";
import {monthlyNet, listPrice, subscriptionFilters, withSubscription} from "../domain/subscriptions.rules.js";
import {SUB_STATUS, inr} from "../../../shared/domain/subscription.js";
import {moduleById} from "../../../shared/domain/modules.js";

export const useSubscriptions = () => useRemote(() => subscriptionsRepository.load(), []);
export const useSubscriptionPermissions = usePermissions;

const shown = remote => sub => remote.update(page => ({...page, standings: withSubscription(page.standings, sub)}));
export const useSetSubscription = remote => useAction((organizationId, input) => subscriptionsRepository.set(organizationId, input), shown(remote));
export const useCancelSubscription = remote => useAction((organizationId, reason) => subscriptionsRepository.cancel(organizationId, reason), shown(remote));

// Sample mode only.
export function sampleSubscriptionsView({subs, CHANGES}) {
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
