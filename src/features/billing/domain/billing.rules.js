// billing.rules.js — invoice states, GST and the dunning ladder. No React, no data access.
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

// What happens this many days after the due date. Suspension is never automatic.
export const DUNNING = [
  {day: 0, step: "Invoice sent by email and WhatsApp"},
  {day: 3, step: "First reminder to the billing contact"},
  {day: 7, step: "Second reminder, copied to Fleet ops"},
  {day: 15, step: "Banner for admins in the clinic app"},
  {day: 30, step: "Read-only mode: records can be viewed and printed, not added"},
  {day: 45, step: "Suspension, only after a call to the owner"},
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
