// commercial.js — subscriptions, invoices recorded by hand, where an organization stands on paying, and usage.
// Plain functions; the rules are the admin API's (fleet.validation.ts, docs/contracts/tenancy.md in petcare-backend).
import {formatDay, addDays, isDay} from "./time.js";
import {num} from "./numbers.js";

// Amounts arrive in paise. Shown in rupees with two decimals and Indian digit grouping: ₹4,72,000.00.
export function money(paise, currency = "INR") {
  if (typeof paise !== "number" || !Number.isFinite(paise)) return "";
  const whole = Math.trunc(Math.abs(paise) / 100);
  const cents = String(Math.round(Math.abs(paise) % 100)).padStart(2, "0");
  const text = `${whole.toLocaleString("en-IN")}.${cents}`;
  const sign = paise < 0 ? "-" : "";
  return currency && currency !== "INR" ? `${sign}${currency} ${text}` : `${sign}₹${text}`;
}

// What a person types in rupees ("4,720", "4720.5", "₹ 4,720.50") as whole paise. Anything else is null.
export function paiseFrom(text) {
  const t = String(text == null ? "" : text).replace(/[₹,\s]/g, "");
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0"));
}
export const rupeeText = paise => (typeof paise === "number" ? (paise / 100).toFixed(2) : "");

export const PRICE_MAX_PAISE = 100000000;
export const AMOUNT_MAX_PAISE = 10000000000;

export const SUBSCRIPTION_STATUS = {
  ACTIVE: {label: "Active", tone: "ok"},
  CANCELLED: {label: "Cancelled", tone: "idle"},
};
// A trial is not a status in the API: it is an active subscription whose trial has not ended.
export function subscriptionState(sub, today) {
  if (!sub) return {id: "none", label: "No subscription", tone: "idle"};
  if (sub.status === "CANCELLED") return {id: "cancelled", ...SUBSCRIPTION_STATUS.CANCELLED};
  if (sub.status === "ACTIVE" && sub.trialEndsOn && today && sub.trialEndsOn >= today) return {id: "trial", label: "Trial", tone: "info"};
  if (sub.status === "ACTIVE") return {id: "active", ...SUBSCRIPTION_STATUS.ACTIVE};
  return {id: "unknown", label: String(sub.status || "Unknown"), tone: "idle"};
}

// Where an organization stands, worst first. Suspension is set by a person; the restriction follows the invoices.
export function standingState(s) {
  if (s.suspendedAt || s.organizationStatus === "SUSPENDED") return {id: "suspended", label: "Suspended", tone: "crit"};
  if (s.restrictedSince) return {id: "restricted", label: "Restricted", tone: "crit"};
  if (s.overdueInvoices > 0) return {id: "overdue", label: "Overdue", tone: "warn"};
  if (s.openInvoices > 0) return {id: "open", label: "Invoice open", tone: "info"};
  return {id: "clear", label: "Nothing open", tone: "ok"};
}

export const INVOICE_STATUS = {
  ISSUED: {label: "Issued", tone: "info"},
  PAID: {label: "Paid", tone: "ok"},
  VOID: {label: "Void", tone: "idle"},
};
export const INVOICE_STATUSES = ["ISSUED", "PAID", "VOID"];
export const invoiceStatus = status => INVOICE_STATUS[status] || {label: String(status || "Unknown"), tone: "idle"};
export const isOverdue = inv => inv.status === "ISSUED" && (inv.overdueDays || 0) > 0;

// The day an unpaid invoice restricts its organization: restrictAfterDays after its due date.
export const restrictionDay = (inv, afterDays) => (typeof afterDays === "number" ? addDays(inv.dueOn, afterDays) : null);
export const restricts = (inv, afterDays) => isOverdue(inv) && typeof afterDays === "number" && inv.overdueDays >= afterDays;

export function invoiceTone(inv, afterDays) {
  if (!isOverdue(inv)) return null;
  return restricts(inv, afterDays) ? "crit" : "warn";
}

// What an overdue invoice means for its organization, in words. The API counts the days; Fleet only adds the date.
export function overdueWords(inv, afterDays) {
  if (!isOverdue(inv)) return "";
  const late = `${num(inv.overdueDays)} ${inv.overdueDays === 1 ? "day" : "days"} overdue`;
  const from = restrictionDay(inv, afterDays);
  if (!from) return late;
  if (restricts(inv, afterDays)) return `${late}. Restricted since ${formatDay(from)}: no new staff invites, no new clinics, no SMS.`;
  return `${late}. Unless it is paid, voided or its due date moves, the organization is restricted from ${formatDay(from)}.`;
}

export const restrictionRules = afterDays => [
  `${typeof afterDays === "number" ? `${afterDays} days` : "The billing.restrictAfterDays setting"} after an unpaid invoice's due date the organization is restricted: no new staff invites, no new clinics, no SMS. Clinical work is never blocked.`,
  "Paying the invoice, voiding it or moving its due date lifts the restriction. Nothing else does.",
  "The number of days is the billing.restrictAfterDays setting on Configuration, and an organization may have its own value.",
  "Suspension is separate: a person sets it on Organizations. The clinic app is then read only, once each device has sent the changes it queued.",
];

// Forms. Every rule here is one the API checks too; the form says so first.
const trimmed = v => String(v == null ? "" : v).trim();

export const emptySubscription = sub => ({
  price: sub ? rupeeText(sub.pricePerClinicPaise) : "",
  startsOn: sub ? sub.startsOn : "",
  trialEndsOn: sub && sub.trialEndsOn ? sub.trialEndsOn : "",
  notes: sub ? sub.notes || "" : "",
});

export function subscriptionProblems(form) {
  const p = {};
  const price = paiseFrom(form.price);
  if (price == null) p.price = "Type the price per clinic per month in rupees, for example 1500 or 1,500.00.";
  else if (price > PRICE_MAX_PAISE) p.price = `At most ${money(PRICE_MAX_PAISE)} per clinic.`;
  if (!isDay(form.startsOn)) p.startsOn = "Pick the day it starts.";
  if (trimmed(form.trialEndsOn) && !isDay(form.trialEndsOn)) p.trialEndsOn = "Pick a day, or leave it empty for no trial.";
  else if (isDay(form.trialEndsOn) && isDay(form.startsOn) && form.trialEndsOn < form.startsOn) p.trialEndsOn = "The trial cannot end before the subscription starts.";
  if (trimmed(form.notes).length > 1000) p.notes = "Keep the notes under 1,000 characters.";
  return p;
}

export function toSubscriptionInput(form) {
  const input = {pricePerClinicPaise: paiseFrom(form.price), startsOn: form.startsOn, trialEndsOn: isDay(form.trialEndsOn) ? form.trialEndsOn : null};
  if (trimmed(form.notes)) input.notes = trimmed(form.notes);
  return input;
}

export const emptyInvoice = (organizationId = "") => ({organizationId, number: "", periodStart: "", periodEnd: "", clinicCount: "", amount: "", tax: "", issuedOn: "", dueOn: ""});

export function invoiceProblems(form) {
  const p = {};
  if (!form.organizationId) p.organizationId = "Choose the organization.";
  const n = trimmed(form.number).length;
  if (n < 1 || n > 60) p.number = "Type the accounting tool's invoice number, up to 60 characters.";
  if (!isDay(form.periodStart)) p.periodStart = "Pick the first day of the period.";
  if (!isDay(form.periodEnd)) p.periodEnd = "Pick the last day of the period.";
  else if (isDay(form.periodStart) && form.periodEnd < form.periodStart) p.periodEnd = "The period cannot end before it starts.";
  if (!/^\d{1,6}$/.test(trimmed(form.clinicCount)) || Number(form.clinicCount) > 100000) p.clinicCount = "Type the number of clinics billed, as a whole number.";
  const amount = paiseFrom(form.amount);
  if (amount == null || amount > AMOUNT_MAX_PAISE) p.amount = "Type the amount before tax in rupees.";
  const tax = paiseFrom(form.tax);
  if (tax == null || tax > AMOUNT_MAX_PAISE) p.tax = "Type the tax in rupees; 0 if there is none.";
  if (!isDay(form.issuedOn)) p.issuedOn = "Pick the day it was issued.";
  if (!isDay(form.dueOn)) p.dueOn = "Pick the day it is due.";
  else if (isDay(form.issuedOn) && form.dueOn < form.issuedOn) p.dueOn = "The due date cannot be before the invoice was issued.";
  return p;
}

export const toInvoiceInput = form => ({
  organizationId: form.organizationId, number: trimmed(form.number), periodStart: form.periodStart, periodEnd: form.periodEnd,
  clinicCount: Number(trimmed(form.clinicCount)), amountPaise: paiseFrom(form.amount), taxPaise: paiseFrom(form.tax), issuedOn: form.issuedOn, dueOn: form.dueOn,
});

export function paidProblems(form, inv) {
  const p = {};
  if (!isDay(form.paidOn)) p.paidOn = "Pick the day the money arrived.";
  else if (inv && form.paidOn < inv.issuedOn) p.paidOn = "That is before the invoice was issued.";
  const n = trimmed(form.reference).length;
  if (n < 3 || n > 120) p.reference = "Type the bank or receipt reference, 3 to 120 characters.";
  return p;
}

export function dueDateProblem(inv, day) {
  if (!isDay(day)) return "Pick the new due date.";
  if (day < inv.issuedOn) return "The due date cannot be before the invoice was issued.";
  if (day === inv.dueOn) return "That is the due date it has now.";
  return null;
}

export const canChangeInvoice = inv => inv.status === "ISSUED";

export function storageLabel(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${num(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toLocaleString("en-IN", {maximumFractionDigits: v < 10 ? 1 : 0})} ${units[i]}`;
}

// Replaces one row in a list by a key, or puts a new one first.
export const replaceBy = (key, list, row) => (list.some(x => x[key] === row[key]) ? list.map(x => (x[key] === row[key] ? row : x)) : [row, ...list]);
