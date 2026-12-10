// sync.repository.js — mock adapter for this feature. Swap the body of load() for the admin API client.
import {ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ, DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, MIGRATIONS, SCHEMA_STATE, APP_RELEASE, SESSIONS, AUDIT, TEAM, GOLIVE} from "../../../shared/infrastructure/mockAdminApi.js";

export const syncRepository = {
  // Synchronous while the data is sample data. It becomes async when it calls the admin API.
  load: () => ({DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, APP_RELEASE}),
};
