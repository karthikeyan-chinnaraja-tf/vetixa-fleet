// audit.repository.js — mock adapter for this feature. Swap the body of load() for the admin API client.
import {ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ, DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, MIGRATIONS, SCHEMA_STATE, APP_RELEASE, SESSIONS, AUDIT, TEAM, GOLIVE} from "../../../shared/infrastructure/mockAdminApi.js";

export const AUD_KPIS = [
  {label: "Active sessions", value: "1", sub: "r.kulkarni · Harborview · 6 min left", tone: "warn", pulse: true},
  {label: "Sessions 30d", value: "14", sub: "across 9 orgs · median 18 min", tone: "idle"},
  {label: "Fleet writes 24h", value: "37", sub: "29 by system · 8 by people", tone: "idle"},
  {label: "Danger actions 30d", value: "2", sub: "1 suspend · 1 scheduled delete", tone: "warn"},
  {label: "Team without MFA", value: "1", sub: "k.thomas · blocked from danger actions", tone: "crit"},
];

export const auditRepository = {
  // Synchronous while the data is sample data. It becomes async when it calls the admin API.
  load: () => ({AUD_KPIS, SESSIONS, AUDIT, TEAM}),
};
