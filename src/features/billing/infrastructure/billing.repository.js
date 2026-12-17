// billing.repository.js — mock adapter. In production, payment status comes from the payment
// provider's webhooks and invoice numbers from the accounting system; Fleet stores neither as the book of record.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";
import {SUBSCRIPTIONS} from "../../../shared/infrastructure/mockSubscriptions.js";

const STATE = {
  NW: {status: "paid", method: "Card", due: "05 Dec"},
  MV: {status: "paid", method: "UPI AutoPay", due: "05 Dec"},
  HP: {status: "due", method: "UPI AutoPay", due: "15 Dec"},
  SA: {status: "paid", method: "UPI AutoPay", due: "05 Dec"},
  CP: {status: "overdue", method: "Bank transfer", due: "06 Dec", daysLate: 4},
  BV: {status: "failed", method: "UPI AutoPay", due: "05 Dec", daysLate: 5, note: "Mandate declined by the bank. Retry scheduled for 12 Dec."},
  RA: {status: "due", method: "Bank transfer", due: "15 Dec"},
  WV: {status: "paid", method: "Card", due: "05 Dec"},
  CC: {status: "paid", method: "UPI AutoPay", due: "05 Dec"},
  IA: {status: "overdue", method: "Bank transfer", due: "01 Dec", daysLate: 9, note: "Owner promised payment by Friday."},
  LV: {status: "paid", method: "Bank transfer", due: "05 Dec"},
};

const SUSPENDED = {code: "PV", name: "Peakside Veterinary", color: "#6c6258", plan: "Growth", status: "overdue", method: "Bank transfer", due: "15 Oct", daysLate: 56, note: "Suspended 11 days ago by k.thomas, after a call to the owner."};

const UPCOMING = [
  {org: "Fernhill Pet Hospital", what: "Trial ends", when: "30 Dec", detail: "Growth · no payment method on file"},
  {org: "Cedar & Paw", what: "Plan change", when: "01 Jan", detail: "Starter to Growth, asked by the owner"},
  {org: "Ridgeline Animal Hospital", what: "Cycle change", when: "02 Jan", detail: "Scale · monthly to annual"},
];

export const billingRepository = {
  load: () => ({
    invoices: [
      ...ORGS.filter(o => STATE[o.code]).map(o => ({code: o.code, name: o.name, color: o.color, plan: o.plan, ...STATE[o.code]})),
      SUSPENDED,
    ].map((inv, i) => ({
      ...inv,
      no: "VX/26-27/" + String(412 + i).padStart(4, "0"),
      addons: (SUBSCRIPTIONS[inv.code] || {}).addons || [],
      cycle: (SUBSCRIPTIONS[inv.code] || {}).cycle || "Monthly",
    })),
    UPCOMING,
  }),
};
