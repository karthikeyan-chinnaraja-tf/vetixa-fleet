// billing.rules.js — invoice states, GST and the dunning ladder of the earlier design (sample mode), and the invoices
// and standings the admin API returns (api mode). No React, no data access.
import {money} from "../../../shared/domain/commercial.js";
import {num} from "../../../shared/domain/numbers.js";
export const GST_RATE = 0.18;
export const withGst = net => Math.round(net * (1 + GST_RATE));
export const inr = amount => "₹" + amount.toLocaleString("en-IN");

export const INVOICE_STATUS = {
  paid: {label: "Paid", tone: "ok"},
  due: {label: "Due", tone: "info"},
  failed: {label: "Debit failed", tone: "warn"},
  overdue: {label: "Overdue", tone: "crit"},
};

export const isOutstanding = invoice => invoice.status !== "paid";

// What happens this many days after the due date. Suspension is not on the ladder: it is a person's decision.
export const DUNNING = [
  {day: 0, step: "Invoice sent by email and WhatsApp"},
  {day: 3, step: "First reminder to the billing contact"},
  {day: 7, step: "Second reminder, copied to Fleet ops"},
  {day: 15, step: "Banner for admins in the clinic app"},
  {day: 30, step: "SMS and WhatsApp stop. New seats and new clinics are blocked. Clinical records keep working"},
];

export const dunningStep = daysLate => {
  if (!daysLate) return null;
  return DUNNING.filter(d => d.day <= daysLate).pop();
};

export const invoiceFilters = invoices => ({
  all: invoices,
  overdue: invoices.filter(i => i.status === "overdue"),
  failed: invoices.filter(i => i.status === "failed"),
  due: invoices.filter(i => i.status === "due"),
  paid: invoices.filter(i => i.status === "paid"),
});

// ---- Api mode ----
export const EMPTY_INVOICE_FILTER = {organizationId: "", status: ""};
export const matchesFilter = (inv, filter) => (!filter.organizationId || inv.organizationId === filter.organizationId) && (!filter.status || inv.status === filter.status);

export function billingKpis(standings) {
  const sum = key => standings.reduce((a, s) => a + s[key], 0);
  const restricted = standings.filter(s => s.restrictedSince).length;
  const suspended = standings.filter(s => s.suspendedAt || s.organizationStatus === "SUSPENDED").length;
  const overdueOrgs = standings.filter(s => s.overdueInvoices > 0).length;
  return [
    {label: "Open invoices", value: num(sum("openInvoices")), sub: "issued and not yet paid or void", tone: sum("openInvoices") ? "info" : "idle"},
    {label: "Open amount", value: money(sum("openAmountPaise")), sub: "with tax", tone: "idle"},
    {label: "Overdue invoices", value: num(sum("overdueInvoices")), sub: `${num(overdueOrgs)} ${overdueOrgs === 1 ? "organization" : "organizations"}`, tone: sum("overdueInvoices") ? "warn" : "ok"},
    {label: "Restricted", value: num(restricted), sub: "no invites, clinics or SMS", tone: restricted ? "crit" : "ok", pulse: restricted > 0},
    {label: "Suspended", value: num(suspended), sub: "set on Organizations", tone: suspended ? "crit" : "idle"},
  ];
}

// The same restriction setting for every organization reads as one number; otherwise the rules name the setting.
export function sharedAfterDays(standings) {
  const values = [...new Set(standings.map(s => s.restrictAfterDays))];
  return values.length === 1 ? values[0] : null;
}
