// releases.repository.js — mock adapter for this feature. Swap the body of load() for the admin API client.
import {ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ, DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, MIGRATIONS, SCHEMA_STATE, APP_RELEASE, SESSIONS, AUDIT, TEAM, GOLIVE} from "../../../shared/infrastructure/mockAdminApi.js";

export const REL_KPIS = [
  {label: "Head migration", value: "0148", sub: "0148_visit_index", tone: "idle"},
  {label: "Schemas at head", value: "33", sub: "of 40 org schemas", tone: "ok"},
  {label: "Pending", value: "6", sub: "1 queued tonight · 5 held", tone: "warn"},
  {label: "Blocked", value: "1", sub: "org_harborview · stuck at 0145", tone: "crit", pulse: true},
  {label: "Latest app", value: "5.2.1", sub: "published 3 days ago", tone: "idle"},
  {label: "Below minimum", value: "17", sub: "devices under v5.1.0", tone: "warn"},
];

export const releasesRepository = {
  // Synchronous while the data is sample data. It becomes async when it calls the admin API.
  load: () => ({REL_KPIS, ORGS, SCHEMA_STATE, MIGRATIONS, ROLLOUT, APP_RELEASE}),
};
