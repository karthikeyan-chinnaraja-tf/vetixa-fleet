// usage.repository.js — what each organization uses, counted from its own records when asked: clinics, seats,
// storage and messages this month. The admin API in api mode; usage.sample.js in sample mode.
import {isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadUsageOverview, loadUsage} from "../../../shared/infrastructure/billing.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleUsage} from "./usage.sample.js";

export const usageRepository = {
  // One row per built organization that is not deleted, with its route word for a link to its Usage tab.
  load: async () => {
    if (isSampleMode()) return sampleUsage();
    const [rows, orgs] = await Promise.all([loadUsageOverview(), loadOrganizationChoices()]);
    return {source: "api", rows: rows.map(r => ({...r, slug: (orgs.find(o => o.id === r.organizationId) || {}).slug || null}))};
  },
  organization: organizationId => loadUsage(organizationId),
};
