// billing.repository.js — invoices raised in the accounting tool and recorded here by hand, and where each organization
// stands on paying. The admin API in api mode; billing.sample.js in sample mode.
import {isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadBilling, loadInvoices, recordInvoice, changeInvoice} from "../../../shared/infrastructure/billing.js";
import {sampleBilling} from "./billing.sample.js";

export const billingRepository = {
  // In api mode the page's parts load on their own: the standings and the invoices.
  load: async () => (isSampleMode() ? sampleBilling() : {source: "api"}),
  standings: () => loadBilling(),
  invoices: filter => loadInvoices(filter),
  record: input => recordInvoice(input),
  change: (kind, id, a, b) => changeInvoice(kind, id, a, b),
};
