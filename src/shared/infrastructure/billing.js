// billing.js — subscriptions, invoices recorded by hand, where each organization stands on paying, and usage, from
// the admin API. Read by Subscriptions, Billing, Usage and an organization's Subscription and Usage tabs.
import {adminApi} from "./adminApi.js";

const SUBSCRIPTION = "organizationId organizationName pricePerClinicPaise currency startsOn trialEndsOn status notes cancelledAt cancelReason activeClinics monthlyAmountPaise createdByEmail changedByEmail updatedAt";
const INVOICE = "id organizationId organizationName number periodStart periodEnd clinicCount amountPaise taxPaise totalPaise issuedOn dueOn status overdueDays paidOn paymentReference voidReason createdByEmail createdAt";
const USAGE = "organizationId organizationName activeClinics seats storageBytes monthStart emailsThisMonth smsThisMonth whatsappThisMonth";

export const BILLING_QUERY = `query FleetBilling { billing { organizationId organizationName organizationStatus subscription { ${SUBSCRIPTION} } openInvoices openAmountPaise overdueInvoices restrictAfterDays restrictedSince suspendedAt } }`;
export const INVOICES_QUERY = `query FleetInvoices($organizationId: ID, $status: FleetInvoiceStatus) { invoices(organizationId: $organizationId, status: $status) { ${INVOICE} } }`;
export const USAGE_QUERY = `query FleetUsage($organizationId: ID!) { usage(organizationId: $organizationId) { ${USAGE} } }`;
export const USAGE_OVERVIEW_QUERY = `query FleetUsageOverview { usageOverview { ${USAGE} } }`;
export const SET_SUBSCRIPTION = `mutation FleetSetSubscription($organizationId: ID!, $input: FleetSubscriptionInput!) { setSubscription(organizationId: $organizationId, input: $input) { ${SUBSCRIPTION} } }`;
export const CANCEL_SUBSCRIPTION = `mutation FleetCancelSubscription($organizationId: ID!, $reason: String!) { cancelSubscription(organizationId: $organizationId, reason: $reason) { ${SUBSCRIPTION} } }`;
export const RECORD_INVOICE = `mutation FleetRecordInvoice($input: FleetInvoiceInput!) { recordInvoice(input: $input) { ${INVOICE} } }`;
export const MARK_INVOICE_PAID = `mutation FleetMarkInvoicePaid($id: ID!, $paidOn: AWSDate!, $reference: String!) { markInvoicePaid(id: $id, paidOn: $paidOn, reference: $reference) { ${INVOICE} } }`;
export const VOID_INVOICE = `mutation FleetVoidInvoice($id: ID!, $reason: String!) { voidInvoice(id: $id, reason: $reason) { ${INVOICE} } }`;
export const CHANGE_INVOICE_DUE_DATE = `mutation FleetChangeInvoiceDueDate($id: ID!, $dueOn: AWSDate!, $reason: String!) { changeInvoiceDueDate(id: $id, dueOn: $dueOn, reason: $reason) { ${INVOICE} } }`;

export const mapSubscription = s => (s ? {
  organizationId: s.organizationId, organization: s.organizationName, pricePerClinicPaise: s.pricePerClinicPaise, currency: s.currency || "INR",
  startsOn: s.startsOn, trialEndsOn: s.trialEndsOn || null, status: s.status, notes: s.notes || "", cancelledAt: s.cancelledAt || null, cancelReason: s.cancelReason || "",
  activeClinics: s.activeClinics, monthlyAmountPaise: s.monthlyAmountPaise, createdBy: s.createdByEmail, changedBy: s.changedByEmail || null, updatedAt: s.updatedAt,
} : null);

export const mapStanding = s => ({
  organizationId: s.organizationId, organization: s.organizationName, organizationStatus: s.organizationStatus, subscription: mapSubscription(s.subscription),
  openInvoices: s.openInvoices, openAmountPaise: s.openAmountPaise, overdueInvoices: s.overdueInvoices, restrictAfterDays: s.restrictAfterDays,
  restrictedSince: s.restrictedSince || null, suspendedAt: s.suspendedAt || null,
});

export const mapInvoice = i => ({
  id: i.id, organizationId: i.organizationId, organization: i.organizationName, number: i.number, periodStart: i.periodStart, periodEnd: i.periodEnd,
  clinicCount: i.clinicCount, amountPaise: i.amountPaise, taxPaise: i.taxPaise, totalPaise: i.totalPaise, issuedOn: i.issuedOn, dueOn: i.dueOn, status: i.status,
  overdueDays: typeof i.overdueDays === "number" ? i.overdueDays : null, paidOn: i.paidOn || null, reference: i.paymentReference || "", voidReason: i.voidReason || "",
  createdBy: i.createdByEmail, createdAt: i.createdAt,
});

export const mapUsage = u => ({
  organizationId: u.organizationId, organization: u.organizationName, activeClinics: u.activeClinics, seats: u.seats, storageBytes: u.storageBytes,
  monthStart: u.monthStart, emails: u.emailsThisMonth, sms: u.smsThisMonth, whatsapp: u.whatsappThisMonth,
});

export const loadBilling = async () => (await adminApi.query(BILLING_QUERY)).billing.map(mapStanding);
// Only the filters set are sent; the API answers newest first.
export async function loadInvoices({organizationId, status} = {}) {
  const variables = {};
  if (organizationId) variables.organizationId = organizationId;
  if (status) variables.status = status;
  return (await adminApi.query(INVOICES_QUERY, variables)).invoices.map(mapInvoice);
}
export const loadUsage = async organizationId => mapUsage((await adminApi.query(USAGE_QUERY, {organizationId})).usage);
export const loadUsageOverview = async () => (await adminApi.query(USAGE_OVERVIEW_QUERY)).usageOverview.map(mapUsage);

export const setSubscription = async (organizationId, input) => mapSubscription((await adminApi.query(SET_SUBSCRIPTION, {organizationId, input})).setSubscription);
export const cancelSubscription = async (organizationId, reason) => mapSubscription((await adminApi.query(CANCEL_SUBSCRIPTION, {organizationId, reason})).cancelSubscription);
export const recordInvoice = async input => mapInvoice((await adminApi.query(RECORD_INVOICE, {input})).recordInvoice);

// One change to an issued invoice: "paid" (paidOn, reference), "void" (reason) or "due" (dueOn, reason).
export async function changeInvoice(kind, id, a, b) {
  if (kind === "paid") return mapInvoice((await adminApi.query(MARK_INVOICE_PAID, {id, paidOn: a, reference: String(b).trim()})).markInvoicePaid);
  if (kind === "void") return mapInvoice((await adminApi.query(VOID_INVOICE, {id, reason: a})).voidInvoice);
  if (kind === "due") return mapInvoice((await adminApi.query(CHANGE_INVOICE_DUE_DATE, {id, dueOn: a, reason: b})).changeInvoiceDueDate);
  throw new Error(`Unknown invoice change ${kind}`);
}
