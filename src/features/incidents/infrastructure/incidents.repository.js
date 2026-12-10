// incidents.repository.js — mock adapter. Alarms come from CloudWatch; Fleet rules and incidents from the platform schema.
const INCIDENTS = [
  {id: "INC-2041", sev: 2, title: "Sync pushes rejected on org_harborview", scope: "Harborview Pet Care", owner: "r.kulkarni", opened: "18 min ago", update: "Migration 0146 re-run failed. Fixing 3 orphaned visits by hand.", link: "#releases", linkLabel: "Open migration"},
  {id: "INC-2040", sev: 3, title: "WhatsApp failure rate above 5%", scope: "Fleet-wide", owner: "a.menon", opened: "2 hr ago", update: "Meta rejected a visit-summary template in 2 languages. Resubmitted for review.", link: "#sync", linkLabel: "Open delivery"},
  {id: "INC-2039", sev: 3, title: "p95 latency climbing on Ridgeline", scope: "Ridgeline Animal Hospital", owner: null, opened: "6 hr ago", update: "Slow query on the visits list. Index migration 0148 is queued for tonight.", link: "#health", linkLabel: "Open health"},
];

const ALERTS = [
  {name: "fleet-unsynced-changes-high", source: "Fleet rule", scope: "org_harborview", state: "firing", since: "22 min", route: "On-call"},
  {name: "fleet-migration-failed", source: "Fleet rule", scope: "org_harborview", state: "firing", since: "16 days", route: "Engineers"},
  {name: "fleet-whatsapp-fail-rate", source: "Fleet rule", scope: "fleet", state: "firing", since: "2 hr", route: "On-call"},
  {name: "appsync-p95-latency", source: "CloudWatch", scope: "org_ridgeline", state: "firing", since: "6 hr", route: "Engineers"},
  {name: "sqs-dlq-not-empty", source: "CloudWatch", scope: "notification-jobs", state: "firing", since: "40 min", route: "Engineers"},
  {name: "fleet-storage-quota-90", source: "Fleet rule", scope: "org_cedarpaw", state: "muted", since: "3 days", route: "Ops"},
  {name: "fleet-invite-pending-5d", source: "Fleet rule", scope: "org_fernhill", state: "muted", since: "1 day", route: "Ops"},
  {name: "rds-cpu-high", source: "CloudWatch", scope: "pg-prod-02", state: "ok", since: "—", route: "On-call"},
  {name: "rds-free-storage-low", source: "CloudWatch", scope: "pg-prod-02", state: "ok", since: "—", route: "On-call"},
];

const RULES = [
  {name: "Unsynced changes per org", threshold: "> 1,000", on: true},
  {name: "Stale devices per org", threshold: "> 3 for 24h", on: true},
  {name: "Migration failed on a schema", threshold: "any", on: true},
  {name: "Schema dump missing", threshold: "> 26h old", on: true},
  {name: "Owner invite pending", threshold: "> 5 days", on: true},
  {name: "Storage against quota", threshold: "> 90%", on: true},
  {name: "WhatsApp failure rate", threshold: "> 5% for 30 min", on: true},
  {name: "Support session left open", threshold: "> 60 min", on: false},
];

const ROUTING = [
  ["On-call this week", "r.kulkarni"], ["Critical", "phone call + chat"], ["Degraded", "team chat + email"],
  ["Info", "email digest 09:00"], ["Transport", "SNS · fleet-alerts"],
];

const RESOLVED = [
  {id: "INC-2038", title: "SMS delivery delay at the provider", took: "34 min", when: "2 days ago"},
  {id: "INC-2037", title: "Pinned sessions spike on RDS Proxy", took: "1 hr 10 min", when: "5 days ago"},
  {id: "INC-2036", title: "Provisioning stuck at step 5", took: "22 min", when: "8 days ago"},
];

const INC_KPIS = [
  {label: "Open incidents", value: "3", sub: "1 SEV-2 · 2 SEV-3", tone: "crit", pulse: true},
  {label: "Alerts firing", value: "5", sub: "3 Fleet rules · 2 CloudWatch", tone: "warn"},
  {label: "Unassigned", value: "1", sub: "INC-2039", tone: "warn"},
  {label: "Time to acknowledge", value: "7", unit: "min", sub: "median · 30 days", tone: "ok"},
  {label: "Time to resolve", value: "48", unit: "min", sub: "median · 30 days", tone: "ok"},
];

export const incidentsRepository = {
  load: () => ({INCIDENTS, ALERTS, RULES, ROUTING, RESOLVED, INC_KPIS}),
};
