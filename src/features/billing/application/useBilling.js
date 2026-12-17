// useBilling.js — the page's use cases: where each organization stands, the invoices with the filters the viewer set,
// recording an invoice and changing an issued one. Sample mode prices the earlier plan design instead.
import React from "react";
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {billingRepository} from "../infrastructure/billing.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {addonsTotal} from "../../../shared/domain/modules.js";
import {replaceBy} from "../../../shared/domain/commercial.js";
import {withGst, inr, isOutstanding, dunningStep, invoiceFilters, INVOICE_STATUS, matchesFilter} from "../domain/billing.rules.js";

export const useBilling = () => useRemote(() => billingRepository.load(), []);
export const useStandings = () => useRemote(() => billingRepository.standings(), []);
export const useInvoices = filter => useRemote(() => billingRepository.invoices(filter), [filter.organizationId, filter.status]);
export const useBillingPermissions = usePermissions;

// What a remote last loaded, kept while it loads again, so a form that reads it is not cleared by a reload.
export function useLastReady(remote) {
  const last = React.useRef(null);
  if (remote.status === "ready") last.current = remote.data;
  return last.current;
}

// A change answers with the invoice; the standings are read again, since paying or moving one can lift a restriction.
export const useRecordInvoice = (invoices, standings, filter) => useAction(input => billingRepository.record(input), inv => {
  if (matchesFilter(inv, filter)) invoices.update(list => replaceBy("id", list, inv));
  standings.reload();
});
export const useInvoiceChange = (invoices, standings) => useAction((kind, id, a, b) => billingRepository.change(kind, id, a, b), inv => {
  invoices.update(list => list.map(x => (x.id === inv.id ? inv : x)));
  standings.reload();
});

const total = rows => rows.reduce((a, r) => a + r.amount, 0);

// Sample mode only.
export function sampleBillingView({invoices, UPCOMING}) {
  const rows = invoices.map(inv => {
    const net = (PLAN_LIMITS[inv.plan].net + addonsTotal(inv.addons)) * (inv.cycle === "Annual" ? 12 : 1);
    return {...inv, net, amount: withGst(net), state: INVOICE_STATUS[inv.status], step: dunningStep(inv.daysLate)};
  });
  const sets = invoiceFilters(rows);
  const outstanding = rows.filter(isOutstanding);
  const kpis = [
    {label: "Billed · Dec", value: inr(total(rows)), sub: `${rows.length} invoices · incl. GST`, tone: "idle"},
    {label: "Collected", value: inr(total(sets.paid)), sub: `${sets.paid.length} paid`, tone: "ok"},
    {label: "Outstanding", value: inr(total(outstanding)), sub: `${outstanding.length} invoices`, tone: "warn"},
    {label: "Overdue", value: String(sets.overdue.length), sub: "orgs past the due date", tone: "crit", pulse: true},
    {label: "Debits failed", value: String(sets.failed.length), sub: "auto-debit will retry", tone: "warn"},
  ];
  return {rows, sets, kpis, upcoming: UPCOMING};
}
