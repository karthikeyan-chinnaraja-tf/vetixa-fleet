// subscriptions.repository.js — one row per organization: its subscription and where it stands on paying.
// The admin API in api mode; subscriptions.sample.js in sample mode.
import {isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadBilling, setSubscription, cancelSubscription} from "../../../shared/infrastructure/billing.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleSubscriptions} from "./subscriptions.sample.js";

export const subscriptionsRepository = {
  // The organizations' route words come from the organization list, so a row can link to its Subscription tab.
  load: async () => {
    if (isSampleMode()) return sampleSubscriptions();
    const [standings, orgs] = await Promise.all([loadBilling(), loadOrganizationChoices()]);
    return {source: "api", standings: standings.map(s => ({...s, slug: (orgs.find(o => o.id === s.organizationId) || {}).slug || null}))};
  },
  set: (organizationId, input) => setSubscription(organizationId, input),
  cancel: (organizationId, reason) => cancelSubscription(organizationId, reason),
};
