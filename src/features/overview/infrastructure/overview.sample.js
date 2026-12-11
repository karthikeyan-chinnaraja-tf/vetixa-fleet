// overview.sample.js — sample data for sample mode only: the design's board with plans, latency, uptime, storage,
// service health, the rollout, data-quality checks and recent activity. Never shown against a real API.
import {ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ} from "../../../shared/infrastructure/mockAdminApi.js";

export const sampleOverview = () => ({source: "sample", ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ});
