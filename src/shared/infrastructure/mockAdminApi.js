// mockAdminApi.js — sample payloads shaped like the admin API's responses.
// Feature repositories read from here; nothing else may.

const ORGS = [
  {name: "Northwind Health", code: "NW", color: "#a85c40", schema: "org_northwind", plan: "Scale", clinics: 3, seats: 48, version: "5.2.1", tone: "ok", uptime: 99.98, p95: 214, backlog: 12, storage: 41.2, quota: 100, offline: 0, active: "2 min", spark: [210,204,219,208,224,214,209,214]},
  {name: "Maple Vet Group", code: "MV", color: "#5a6e57", schema: "org_maplevet", plan: "Scale", clinics: 5, seats: 71, version: "5.2.1", tone: "ok", uptime: 99.95, p95: 268, backlog: 4, storage: 63.8, quota: 100, offline: 1, active: "1 min", spark: [255,262,249,271,266,258,270,268]},
  {name: "Harborview Pet Care", code: "HP", color: "#9a4a2c", schema: "org_harborview", plan: "Starter", clinics: 2, seats: 14, version: "5.1.4", tone: "crit", uptime: 97.21, p95: 1840, backlog: 1204, storage: 19.4, quota: 25, offline: 3, active: "18 min", spark: [420,610,880,1150,1320,1610,1780,1840], issue: "Sync pushes rejected since failed migration 0146 · 1.2k changes stuck on devices"},
  {name: "Sunrise Animal Clinics", code: "SA", color: "#a85c40", schema: "org_sunrise", plan: "Growth", clinics: 4, seats: 39, version: "5.2.1", tone: "ok", uptime: 99.99, p95: 189, backlog: 0, storage: 28.1, quota: 50, offline: 0, active: "just now", spark: [192,186,195,180,188,191,185,189]},
  {name: "Cedar & Paw", code: "CP", color: "#5a6e57", schema: "org_cedarpaw", plan: "Starter", clinics: 1, seats: 6, version: "5.0.9", tone: "warn", uptime: 99.62, p95: 402, backlog: 38, storage: 23.9, quota: 25, offline: 0, active: "3 hr", spark: [310,328,355,344,381,392,398,402], issue: "Storage at 96% of quota · 2 versions behind"},
  {name: "Bluegrass Veterinary", code: "BV", color: "#a85c40", schema: "org_bluegrass", plan: "Growth", clinics: 3, seats: 31, version: "5.2.1", tone: "ok", uptime: 99.91, p95: 241, backlog: 7, storage: 34.5, quota: 50, offline: 0, active: "6 min", spark: [238,244,232,251,240,236,245,241]},
  {name: "Ridgeline Animal Hospital", code: "RA", color: "#9a4a2c", schema: "org_ridgeline", plan: "Scale", clinics: 6, seats: 88, version: "5.2.1", tone: "warn", uptime: 99.74, p95: 512, backlog: 96, storage: 82.6, quota: 100, offline: 2, active: "4 min", spark: [388,402,441,468,495,502,508,512], issue: "p95 latency climbing 6h · slow query on visits"},
  {name: "Willowbrook Vets", code: "WV", color: "#5a6e57", schema: "org_willowbrook", plan: "Growth", clinics: 2, seats: 22, version: "5.2.0", tone: "ok", uptime: 99.96, p95: 226, backlog: 2, storage: 17.3, quota: 50, offline: 0, active: "12 min", spark: [231,228,220,234,222,229,224,226]},
  {name: "Coral Coast Pet Clinic", code: "CC", color: "#a85c40", schema: "org_coralcoast", plan: "Starter", clinics: 1, seats: 9, version: "5.2.1", tone: "ok", uptime: 99.88, p95: 258, backlog: 0, storage: 8.1, quota: 25, offline: 0, active: "41 min", spark: [262,254,266,249,255,261,252,258]},
  {name: "Ironwood Animal Care", code: "IA", color: "#9a4a2c", schema: "org_ironwood", plan: "Growth", clinics: 3, seats: 27, version: "5.1.4", tone: "warn", uptime: 99.55, p95: 331, backlog: 21, storage: 39.7, quota: 50, offline: 4, active: "27 min", spark: [298,312,305,326,318,340,334,331], issue: "4 devices not synced > 24h"},
  {name: "Lantern Veterinary Group", code: "LV", color: "#5a6e57", schema: "org_lantern", plan: "Scale", clinics: 4, seats: 54, version: "5.2.1", tone: "ok", uptime: 99.97, p95: 203, backlog: 3, storage: 55.4, quota: 100, offline: 0, active: "8 min", spark: [208,199,212,204,196,210,201,203]},
  {name: "Fernhill Pet Hospital", code: "FH", color: "#a85c40", schema: "org_fernhill", plan: "Provisioning", clinics: 0, seats: 0, version: "—", tone: "idle", uptime: null, p95: null, backlog: 0, storage: 0, quota: 25, offline: 0, active: "—", spark: [0,0,0,0,0,0,0,0], issue: "Go-live 2 of 7 · awaiting owner invite acceptance"},
];

const KPIS = [
  {label: "Organizations", value: "42", sub: "38 live · 2 provisioning · 2 suspended", tone: "idle"},
  {label: "Clinics", value: "168", sub: "+4 this month", tone: "ok"},
  {label: "Open incidents", value: "3", sub: "1 critical · 2 degraded", tone: "crit", pulse: true},
  {label: "Unsynced changes", value: "1,381", sub: "waiting on 14 devices · 6 orgs", tone: "warn"},
  {label: "p95 API latency", value: "268", unit: "ms", sub: "fleet-wide, last hour", tone: "ok"},
  {label: "Uptime 30d", value: "99.94", unit: "%", sub: "SLO 99.90 · met", tone: "ok"},
];

const SERVICES = [
  {name: "AppSync API", state: "Operational", tone: "ok", meta: "212 ms p95", src: "infra"},
  {name: "Postgres (RDS)", state: "Operational", tone: "ok", meta: "cpu 41%", src: "infra"},
  {name: "RDS Proxy", state: "Operational", tone: "ok", meta: "38 conns · 0 pinned", src: "infra"},
  {name: "Auth (Cognito)", state: "Operational", tone: "ok", meta: "24 failed logins 1h", src: "infra"},
  {name: "Object storage (S3)", state: "Operational", tone: "ok", meta: "1.9 TB", src: "infra"},
  {name: "Notification queues", state: "Degraded", tone: "warn", meta: "2 dead-lettered", src: "infra", pulse: true},
  {name: "Device sync", state: "Degraded", tone: "warn", meta: "11 devices stale", src: "product"},
  {name: "WhatsApp", state: "Degraded", tone: "warn", meta: "8.2% fail rate", src: "product"},
  {name: "SMS", state: "Operational", tone: "ok", meta: "1.1% fail rate", src: "product"},
  {name: "Email (SES)", state: "Operational", tone: "ok", meta: "0.3% bounce", src: "product"},
  {name: "Push (FCM · WNS)", state: "Operational", tone: "ok", meta: "0.9% fail rate", src: "product"},
];

const ROLLOUT = {
  version: "5.2.1", started: "3 days ago",
  rings: [
    {name: "Canary", orgs: 2, done: 2, tone: "ok"},
    {name: "Early", orgs: 8, done: 8, tone: "ok"},
    {name: "Broad", orgs: 24, done: 23, tone: "warn"},
    {name: "Held back", orgs: 6, done: 0, tone: "idle"},
  ],
  migration: {name: "0148_visit_index", applied: 33, total: 40, failed: 1, pending: 6},
};

const ACTIVITY = [
  {who: "r.kulkarni", tone: "warn", action: "Re-ran migration", target: "0146 · Harborview · failed again", when: "6 min ago"},
  {who: "system", tone: "crit", action: "Alert", target: "Unsynced changes > 1000 · Harborview", when: "22 min ago"},
  {who: "a.menon", tone: "info", action: "Enabled flag", target: "visit_v2_flow · Ridgeline", when: "1 hr ago"},
  {who: "r.kulkarni", tone: "idle", action: "Support session", target: "Maple Vet · 30 min · expired", when: "2 hr ago"},
  {who: "system", tone: "ok", action: "Migration", target: "0148_visit_index · 12 orgs", when: "4 hr ago"},
  {who: "s.iyer", tone: "info", action: "Provisioned", target: "Fernhill Pet Hospital", when: "yesterday"},
];

const DATAQ = [
  {label: "Clients without clinic_clients row", n: 14, tone: "warn"},
  {label: "Patients missing primary owner", n: 3, tone: "warn"},
  {label: "Providers without clinic_members", n: 0, tone: "ok"},
  {label: "Orphaned appointment rows", n: 1, tone: "warn"},
];

// ---- Devices & sync. Each row is one device heartbeat: the clinic app reports it on every sync cycle. ----
const DEVICES = [
  {id: "dev_7f3a", name: "Reception PC", org: "Harborview Pet Care", code: "HP", color: "#9a4a2c", clinic: "Harborview Central", os: "Windows 11", app: "5.2.1", lastSync: "3h 12m ago", pending: 812, failed: 41, tone: "crit", state: "Failing", reason: "ROW_VERSION_STALE"},
  {id: "dev_2c91", name: "Consult room 2", org: "Harborview Pet Care", code: "HP", color: "#9a4a2c", clinic: "Harborview Central", os: "Windows 11", app: "5.2.1", lastSync: "58 min ago", pending: 251, failed: 14, tone: "crit", state: "Failing", reason: "VALIDATION_FAILED"},
  {id: "dev_a044", name: "Dr. Rao · tablet", org: "Harborview Pet Care", code: "HP", color: "#9a4a2c", clinic: "Harborview East", os: "Android 15", app: "5.1.4", lastSync: "42 min ago", pending: 141, failed: 7, tone: "warn", state: "Retrying", reason: "ROW_VERSION_STALE"},
  {id: "dev_51be", name: "Front desk", org: "Ironwood Animal Care", code: "IA", color: "#9a4a2c", clinic: "Ironwood North", os: "Windows 10", app: "5.1.4", lastSync: "2 days ago", pending: 96, failed: 0, tone: "warn", state: "Stale", reason: "No heartbeat since Tue 18:40"},
  {id: "dev_9d17", name: "Pharmacy counter", org: "Ironwood Animal Care", code: "IA", color: "#9a4a2c", clinic: "Ironwood North", os: "Windows 10", app: "5.1.4", lastSync: "2 days ago", pending: 38, failed: 0, tone: "warn", state: "Stale", reason: "No heartbeat since Tue 18:41"},
  {id: "dev_e302", name: "Reception PC", org: "Cedar & Paw", code: "CP", color: "#5a6e57", clinic: "Cedar & Paw", os: "Windows 11", app: "5.0.9", lastSync: "3 hr ago", pending: 38, failed: 0, tone: "warn", state: "Outdated app", reason: "Below minimum supported 5.1.0"},
  {id: "dev_30aa", name: "Surgery laptop", org: "Ridgeline Animal Hospital", code: "RA", color: "#9a4a2c", clinic: "Ridgeline Main", os: "Windows 11", app: "5.2.1", lastSync: "4 min ago", pending: 5, failed: 0, tone: "ok", state: "Healthy", reason: null},
  {id: "dev_c7d8", name: "Reception PC", org: "Northwind Health", code: "NW", color: "#a85c40", clinic: "Northwind Adyar", os: "Windows 11", app: "5.2.1", lastSync: "2 min ago", pending: 0, failed: 0, tone: "ok", state: "Healthy", reason: null},
  {id: "dev_18f5", name: "Dr. Menon · iPad", org: "Maple Vet Group", code: "MV", color: "#5a6e57", clinic: "Maple Central", os: "iPadOS 18", app: "5.2.0", lastSync: "1 min ago", pending: 0, failed: 0, tone: "ok", state: "Healthy", reason: null},
];

const SYNC_KPIS = [
  {label: "Devices reporting", value: "420", sub: "of 431 registered", tone: "ok"},
  {label: "Stale > 24h", value: "11", sub: "in 4 orgs", tone: "warn"},
  {label: "Unsynced changes", value: "1,381", sub: "on 14 devices · oldest 3h 12m", tone: "warn"},
  {label: "Rejected pushes", value: "62", sub: "last 24h · 2 orgs", tone: "crit", pulse: true},
  {label: "Outbox lag", value: "4", unit: "s", sub: "outbox_events to EventBridge", tone: "ok"},
  {label: "Dead-lettered", value: "2", sub: "notification-jobs queue", tone: "warn"},
];

// Server side: transactional outbox, then EventBridge, then SQS queues and workers.
const PIPELINE = [
  {name: "outbox_events", kind: "Outbox", depth: 14, oldest: "4s", dead: 0, tone: "ok", note: "Unpublished rows, summed across org schemas"},
  {name: "petcare-bus", kind: "EventBridge", depth: 0, oldest: "—", dead: 0, tone: "ok", note: "2.1k events in the last hour"},
  {name: "notification-jobs", kind: "SQS", depth: 37, oldest: "9m", dead: 2, tone: "warn", note: "WhatsApp template rejected for 2 jobs"},
  {name: "reminder-due", kind: "SQS", depth: 0, oldest: "—", dead: 0, tone: "ok", note: "Cron scheduler · last run 06:00 IST"},
  {name: "file-processing", kind: "SQS", depth: 3, oldest: "40s", dead: 0, tone: "ok", note: "Uploads confirmed by mutation"},
  {name: "ai-form-jobs", kind: "SQS", depth: 1, oldest: "12s", dead: 0, tone: "ok", note: "Voice to form drafts"},
];

const CHANNELS = [
  {name: "WhatsApp", provider: "Meta Cloud API", sent: 4210, fail: 8.2, tone: "warn"},
  {name: "SMS", provider: "Twilio", sent: 1840, fail: 1.1, tone: "ok"},
  {name: "Email", provider: "SES", sent: 960, fail: 0.3, tone: "ok"},
  {name: "Push", provider: "FCM · WNS", sent: 2204, fail: 0.9, tone: "ok"},
];

const PUSH_ERRORS = [
  {code: "ROW_VERSION_STALE", n: 41, tone: "crit", hint: "Server row is newer; device must pull first"},
  {code: "VALIDATION_FAILED", n: 14, tone: "warn", hint: "Payload fails the current schema"},
  {code: "CLINIC_ACCESS_DENIED", n: 5, tone: "warn", hint: "Membership removed while offline"},
  {code: "INTERNAL", n: 2, tone: "warn", hint: "Unhandled; see request id"},
];

// ---- Releases & migrations. One runner, one schema at a time, each in its own transaction. ----
const MIGRATIONS = [
  {id: "0148_visit_index", phase: "expand", compat: true, started: "3 days ago", applied: 33, pending: 6, blocked: 1, total: 40, tone: "warn", state: "Rolling out"},
  {id: "0147_rx_dose_unit", phase: "expand", compat: true, started: "9 days ago", applied: 39, pending: 0, blocked: 1, total: 40, tone: "warn", state: "1 blocked"},
  {id: "0146_visit_owner_fk", phase: "contract", compat: true, started: "16 days ago", applied: 39, pending: 0, blocked: 1, total: 40, tone: "crit", state: "Failed on 1"},
  {id: "0145_clinic_gstin", phase: "expand", compat: true, started: "24 days ago", applied: 40, pending: 0, blocked: 0, total: 40, tone: "ok", state: "Complete"},
];

const SCHEMA_STATE = {
  NW: {ver: "0148", ring: "Canary", state: "head", took: "41s"},
  SA: {ver: "0148", ring: "Canary", state: "head", took: "38s"},
  MV: {ver: "0148", ring: "Early", state: "head", took: "52s"},
  BV: {ver: "0148", ring: "Early", state: "head", took: "44s"},
  LV: {ver: "0148", ring: "Early", state: "head", took: "47s"},
  WV: {ver: "0148", ring: "Broad", state: "head", took: "36s"},
  CC: {ver: "0148", ring: "Broad", state: "head", took: "29s"},
  RA: {ver: "0147", ring: "Broad", state: "pending", took: "—", note: "Queued · runs tonight 01:00 IST"},
  IA: {ver: "0147", ring: "Held back", state: "held", took: "—", note: "Owner asked for a freeze until 15 Dec"},
  CP: {ver: "0147", ring: "Held back", state: "held", took: "—", note: "Storage at 96% · index build needs headroom"},
  HP: {ver: "0145", ring: "Held back", state: "failed", took: "rolled back", note: "0146 failed: 3 visits point at a deleted owner"},
  FH: {ver: "0148", ring: "—", state: "head", took: "—", note: "Provisioned at head"},
};

const APP_RELEASE = {
  latest: "5.2.1", minSupported: "5.1.0", published: "3 days ago", channel: "stable",
  versions: [
    {v: "5.2.1", devices: 318, tone: "ok"},
    {v: "5.2.0", devices: 44, tone: "ok"},
    {v: "5.1.4", devices: 52, tone: "warn"},
    {v: "5.0.9", devices: 14, tone: "crit"},
    {v: "4.9.2", devices: 3, tone: "crit"},
  ],
};

// ---- Audit & support access ----
const SESSIONS = [
  {who: "r.kulkarni", org: "Harborview Pet Care", code: "HP", color: "#9a4a2c", reason: "Investigating rejected sync pushes (INC-2041)", mode: "Read-only", started: "24 min ago", expires: "in 6 min", reads: 212, state: "active", tone: "warn"},
  {who: "a.menon", org: "Maple Vet Group", code: "MV", color: "#5a6e57", reason: "Owner reported a missing vaccination certificate", mode: "Read-only", started: "2 hr ago", expires: "expired", reads: 38, state: "ended", tone: "idle"},
  {who: "s.iyer", org: "Ridgeline Animal Hospital", code: "RA", color: "#9a4a2c", reason: "Slow visits list · checking the query plan", mode: "Read-only", started: "yesterday", expires: "ended early", reads: 9, state: "ended", tone: "idle"},
];

const AUDIT = [
  {t: "09:52:14", who: "r.kulkarni", cat: "migrations", action: "migration.rerun", target: "org_harborview · 0146", result: "failed", req: "req_8fk2a1"},
  {t: "09:34:40", who: "r.kulkarni", cat: "support", action: "support_session.open", target: "org_harborview · 30 min · read-only", result: "ok", req: "req_8fj9c7"},
  {t: "09:36:02", who: "system", cat: "alerts", action: "alert.raise", target: "Unsynced changes > 1000 · org_harborview", result: "ok", req: "evt_41d0aa"},
  {t: "08:51:19", who: "a.menon", cat: "flags", action: "flag.override", target: "visit_v2_flow = on · org_ridgeline", result: "ok", req: "req_8f1b03"},
  {t: "07:58:33", who: "a.menon", cat: "support", action: "support_session.open", target: "org_maplevet · 30 min · read-only", result: "ok", req: "req_8ex771"},
  {t: "05:41:07", who: "system", cat: "migrations", action: "migration.apply", target: "0148_visit_index · 12 schemas", result: "ok", req: "run_0148_c"},
  {t: "02:14:55", who: "system", cat: "backups", action: "schema.dump", target: "40 schemas to S3 · 3.1 GB", result: "ok", req: "job_dump_1210"},
  {t: "Yesterday", who: "s.iyer", cat: "provisioning", action: "org.provision", target: "org_fernhill · Fernhill Pet Hospital", result: "ok", req: "req_8c20e4"},
  {t: "Yesterday", who: "k.thomas", cat: "danger", action: "org.suspend", target: "org_peakside · non-payment", result: "ok", req: "req_8bz5d9"},
  {t: "12 Jun", who: "a.menon", cat: "danger", action: "org.delete.schedule", target: "org_thornfield · drop after 30-day hold", result: "ok", req: "req_7m3q18"},
];

const TEAM = [
  {name: "R. Kulkarni", mail: "r.kulkarni@ops", role: "Engineer", mfa: true, last: "now"},
  {name: "A. Menon", mail: "a.menon@ops", role: "Engineer", mfa: true, last: "1 hr ago"},
  {name: "S. Iyer", mail: "s.iyer@ops", role: "Ops", mfa: true, last: "yesterday"},
  {name: "K. Thomas", mail: "k.thomas@ops", role: "Ops", mfa: false, last: "yesterday"},
];

// ---- Go-live checklist. An org is Live only when every gate is met. ----
const GOLIVE = [
  {label: "Schema created and at head", ok: true, meta: "0148"},
  {label: "First clinic created", ok: true, meta: "FH-01"},
  {label: "Owner accepted the invite", ok: false, meta: "sent 6 days ago · expires tomorrow"},
  {label: "First device bootstrapped", ok: false, meta: "no heartbeat yet"},
  {label: "Letterhead and logo uploaded", ok: false, meta: ""},
  {label: "Master data loaded", ok: false, meta: "services, medicines, price list"},
  {label: "First visit recorded", ok: false, meta: ""},
];

export {
  ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ, DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, MIGRATIONS, SCHEMA_STATE, APP_RELEASE, SESSIONS, AUDIT, TEAM, GOLIVE,
};
