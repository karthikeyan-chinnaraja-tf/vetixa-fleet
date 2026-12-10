// useBilling.js — prices each invoice from its plan, works out its dunning step, and totals the month.
import {billingRepository} from "../infrastructure/billing.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {addonsTotal} from "../../../shared/domain/modules.js";
import {withGst, inr, isOutstanding, dunningStep, invoiceFilters, INVOICE_STATUS} from "../domain/billing.rules.js";

const total = rows => rows.reduce((a, r) => a + r.amount, 0);

export function useBilling() {
  const {invoices, UPCOMING} = billingRepository.load();
  const rows = invoices.map(inv => {
    // Plan plus add-ons, for one month or twelve.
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
