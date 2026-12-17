// releases.sample.js — sample data for sample mode only: the design's migration run, schema states and app rollout.
import {ORGS, MIGRATIONS, SCHEMA_STATE, ROLLOUT, APP_RELEASE} from "../../../shared/infrastructure/mockAdminApi.js";

const REL_KPIS = [
  {label: "Head migration", value: "0148", sub: "0148_visit_index", tone: "idle"},
  {label: "Schemas at head", value: "33", sub: "of 40 org schemas", tone: "ok"},
  {label: "Pending", value: "6", sub: "1 queued tonight · 5 held", tone: "warn"},
  {label: "Blocked", value: "1", sub: "org_harborview · stuck at 0145", tone: "crit", pulse: true},
  {label: "Latest app", value: "5.2.1", sub: "published 3 days ago", tone: "idle"},
  {label: "Below minimum", value: "17", sub: "devices under v5.1.0", tone: "warn"},
];

export const sampleReleases = () => ({source: "sample", REL_KPIS, ORGS, SCHEMA_STATE, MIGRATIONS, ROLLOUT, APP_RELEASE});
