// org-detail.sample.js — sample data for one organization (Harborview). Sample mode only: never shown against a real API.
import {DEVICES, PUSH_ERRORS, SESSIONS, AUDIT} from "../../../shared/infrastructure/mockAdminApi.js";
import {SUBSCRIPTIONS} from "../../../shared/infrastructure/mockSubscriptions.js";

export const ORG = {
  name: "Harborview Pet Care", code: "HP", color: "#9a4a2c", schema: "org_harborview",
  id: "org_01HQ8F3K2M", plan: "Starter", created: "14 Mar 2025", owner: "Dr. Anita Rao",
  region: "ap-south-1", tone: "crit", version: "5.1.4", latest: "5.2.1",
};

export const ORG_KPIS = [
  {label: "Uptime 30d", value: "97.21", unit: "%", sub: "SLO 99.90 · breached", tone: "crit"},
  {label: "p95 latency", value: "1,840", unit: "ms", sub: "fleet median 268 ms", tone: "crit"},
  {label: "Unsynced changes", value: "1,204", sub: "on 3 devices · oldest 3h 12m", tone: "crit", pulse: true},
  {label: "Storage", value: "19.4", unit: "GB", sub: "78% of 25 GB quota", tone: "warn"},
  {label: "Seats used", value: "14", sub: "of 25 licensed", tone: "ok"},
  {label: "Devices failing", value: "3", sub: "of 11 registered devices", tone: "warn"},
];

export const CLINICS = [
  {name: "Harborview Central", code: "HPC-01", tz: "Asia/Kolkata", cur: "INR", staff: 9, appts: 24, tone: "warn", state: "Degraded"},
  {name: "Harborview East", code: "HPC-02", tz: "Asia/Kolkata", cur: "INR", staff: 5, appts: 11, tone: "ok", state: "Healthy"},
];

export const ORG_DEVICES = [
  ...DEVICES.filter(d => d.code === "HP"),
  {id: "dev_b610", name: "Lab PC", clinic: "Harborview Central", os: "Windows 11", app: "5.2.1", lastSync: "6 min ago", pending: 0, failed: 0, tone: "ok", state: "Healthy"},
  {id: "dev_44c2", name: "Front desk", clinic: "Harborview East", os: "Windows 10", app: "5.1.4", lastSync: "11 min ago", pending: 0, failed: 0, tone: "ok", state: "Healthy"},
];

export const PEOPLE = [
  {name: "Dr. Anita Rao", role: "Owner", mail: "anita@harborview.in", tone: "ok", last: "12 min ago"},
  {name: "Vikram Shetty", role: "Admin", mail: "vikram@harborview.in", tone: "ok", last: "2 hr ago"},
  {name: "Priya Nair", role: "Admin", mail: "priya@harborview.in", tone: "idle", last: "9 days ago"},
];

export const QUOTAS = [
  {label: "Storage", used: 19.4, cap: 25, unit: "GB", tone: "warn"},
  {label: "WhatsApp sent (30d)", used: 1180, cap: 2000, unit: "", tone: "ok"},
  {label: "SMS sent (30d)", used: 2840, cap: 3000, unit: "", tone: "crit"},
  {label: "Seats", used: 14, cap: 25, unit: "", tone: "ok"},
];

export const FLAGS = [
  {name: "visit_v2_flow", state: "off", def: "on", by: "a.menon", when: "3 days ago"},
  {name: "offline_first_sync", state: "on", def: "on", by: null},
  {name: "sms_reminders", state: "on", def: "on", by: null},
  {name: "bulk_import", state: "on", def: "off", by: "r.kulkarni", when: "2 weeks ago"},
  {name: "new_rx_sheet", state: "off", def: "off", by: null},
];

export const ORG_DQ = [
  {label: "Clients without clinic_clients row", n: 6, tone: "warn"},
  {label: "Patients missing primary owner", n: 2, tone: "warn"},
  {label: "Providers without clinic_members", n: 0, tone: "ok"},
];

export const TIMELINE = [
  {tone: "crit", title: "Unsynced changes crossed 1,000", meta: "auto-alert · 18 min ago", body: "3 devices report rejected pushes. Most rejections are ROW_VERSION_STALE on visits."},
  {tone: "warn", title: "Migration 0146 re-run failed", meta: "r.kulkarni · 6 min ago", body: "Same 3 visits point at a deleted owner. Rolled back; schema stays at 0145."},
  {tone: "idle", title: "Support session opened", meta: "r.kulkarni · 24 min ago", body: "Read-only. Reason: investigating rejected sync pushes. Expires in 6 min."},
  {tone: "warn", title: "Schema held back", meta: "release policy · 16 days ago", body: "0146 failed on this schema, so 0147 and 0148 are blocked and devices on v5.2.1 send payloads it rejects."},
];

// ---- Tabs: Clinics & users, Devices & sync, Usage, Audit ----
export const ORG_CLINICS = [
  {name: "Harborview Central", code: "HPC-01", gstin: "29AAHCH1204L1Z3", tz: "Asia/Kolkata", staff: 9, devices: 7, tone: "warn", state: "Degraded"},
  {name: "Harborview East", code: "HPC-02", gstin: "29AAHCH1204L1Z3", tz: "Asia/Kolkata", staff: 5, devices: 4, tone: "ok", state: "Healthy"},
];

export const ORG_USERS = [
  {name: "Dr. Anita Rao", mail: "anita@harborview.in", role: "OWNER", clinics: "Both", status: "ACTIVE", last: "12 min ago"},
  {name: "Vikram Shetty", mail: "vikram@harborview.in", role: "CLINIC_ADMIN", clinics: "Both", status: "ACTIVE", last: "2 hr ago"},
  {name: "Priya Nair", mail: "priya@harborview.in", role: "MANAGER", clinics: "Central", status: "ACTIVE", last: "9 days ago"},
  {name: "Dr. Kiran Bhat", mail: "kiran@harborview.in", role: "VET", clinics: "East", status: "ACTIVE", last: "yesterday"},
  {name: "Sahana Pai", mail: "sahana@harborview.in", role: "TECHNICIAN", clinics: "Central", status: "INVITED", last: "invite sent 3 days ago"},
];

export const ORG_QUEUES = [
  {name: "outbox_events", kind: "Outbox", depth: 3, oldest: "2s", dead: 0, tone: "ok"},
  {name: "notification-jobs", kind: "SQS", depth: 12, oldest: "9m", dead: 1, tone: "warn"},
  {name: "reminder-due", kind: "SQS", depth: 0, oldest: "—", dead: 0, tone: "ok"},
];

export const ORG_ERRORS = PUSH_ERRORS.slice(0, 2);

export const ORG_TRENDS = {
  "Storage": [14.1, 15.0, 16.2, 17.4, 18.3, 19.4],
  "WhatsApp sent (30d)": [640, 720, 810, 990, 1060, 1180],
  "SMS sent (30d)": [1900, 2100, 2250, 2400, 2610, 2840],
  "Seats": [11, 11, 12, 13, 14, 14],
};

export const ORG_TOPUPS = [
  {what: "+1,000 SMS", why: "Vaccination drive reminders", by: "s.iyer", until: "31 Dec"},
];

export const ORG_SESSIONS = SESSIONS.filter(s => s.code === ORG.code);
export const ORG_AUDIT = AUDIT.filter(a => a.target.includes(ORG.schema));
export const ORG_ACCESS = [
  ["Support sessions 30d", "4"],
  ["Rows read by support", "611"],
  ["Last accessed by", "r.kulkarni"],
  ["Bulk exports 30d", "0"],
];

export const ORG_SUBSCRIPTION = {
  ...SUBSCRIPTIONS[ORG.code],
  history: [
    {what: "Inventory and pharmacy granted free until 31 Jan", when: "2 weeks ago", by: "s.iyer"},
    {what: "Add-on: one extra clinic (Harborview East)", when: "8 months ago", by: "owner, in the clinic app"},
    {what: "Trial converted to Starter, monthly", when: "14 Apr 2025", by: "owner"},
  ],
};

// Configuration tab. `by` is who may change the value: owner (in the clinic app), plan, or fleet.
// For fleet rows `def` is the fleet-wide value from the Configuration page; `own` marks a value that
// belongs to this org alone (its name, its GSTIN), so there is no fleet value to fall back to.
const c = (name, value, by, extra) => ({name, value, by, def: value, ...extra});
export const ORG_CONFIG = [
  {id: "identity", title: "Identity and tax", icon: "building", caption: "Printed on invoices and used for billing", rows: [
    c("Legal name", "Harborview Pet Care Pvt Ltd", "fleet", {own: true, hint: "Changing it re-issues nothing; new invoices use the new name."}),
    c("Display name", "Harborview Pet Care", "owner"),
    c("GSTIN (head office)", "29ABCDE1234F1Z5", "fleet", {own: true, hint: "Sample number. Each clinic carries its own GSTIN."}),
    c("Billing contact", "accounts@harborview.in", "fleet", {own: true}),
    c("Escalation contact", "Dr. Anita Rao · +91 98450 •• 212", "fleet", {own: true}),
  ]},
  {id: "locale", title: "Language and region", icon: "calendar", caption: "How dates, money and text appear in the clinic app", rows: [
    c("Language", "English (India)", "owner"),
    c("Time zone", "Asia/Kolkata", "fleet", {own: true}),
    c("Currency", "INR", "fleet", {own: true, hint: "Fixed after the first invoice."}),
    c("Date format", "DD-MM-YYYY", "owner"),
    c("Financial year", "April to March", "fleet", {own: true}),
    c("Week starts on", "Monday", "owner"),
  ]},
  {id: "documents", title: "Documents", icon: "clipboard", caption: "Invoices, receipts and prescriptions", rows: [
    c("Invoice number format", "HP/{FY}/{seq}", "fleet", {def: "{code}/{FY}/{seq}"}),
    c("Letterhead", "Uploaded · 2 clinics", "owner"),
    c("Receipt paper size", "A5", "owner"),
    c("Prescription footer", "Set", "owner"),
  ]},
  {id: "operations", title: "Clinic operations", icon: "clock", caption: "Set by the clinic, shown here for support", rows: [
    c("Working hours", "09:00 to 20:00, Mon to Sat", "owner"),
    c("Appointment slot", "15 min", "owner"),
    c("Reminder lead times", "24 h and 2 h before", "owner"),
    c("Sender name", "Harborview", "fleet", {own: true, hint: "Needs WhatsApp and DLT approval, so Fleet sets it."}),
    c("No reminders between", "21:00 and 08:00 IST", "fleet"),
    c("Channel order", "WhatsApp · SMS · Email", "fleet"),
  ]},
  {id: "rollout", title: "Rollout and maintenance", icon: "rocket", caption: "How this org receives releases and migrations", rows: [
    c("Rollout ring", "Held back", "fleet", {def: "Broad", hint: "Moved while the sync incident is open."}),
    c("Minimum supported app version", "5.1.4", "fleet", {def: "5.1.0", hint: "Held until migration 0146 is fixed."}),
    c("Pinned app version", "None", "fleet"),
    c("Migration window", "01:00 to 04:00 IST", "fleet"),
    c("Keep schema dumps for", "35 days", "fleet"),
  ]},
  {id: "limits", title: "Limits and thresholds", icon: "sliders", caption: "Quotas come from the plan; thresholds can be changed here", rows: [
    c("Seats", "25", "plan"),
    c("Storage", "25 GB", "plan"),
    c("SMS per month", "3,000", "plan"),
    c("Stop SMS and WhatsApp at", "110% of quota", "fleet"),
    c("A device counts as stale after", "24 hours", "fleet"),
    c("Alert on unsynced changes above", "1,000", "fleet"),
    c("Clinic app session lasts", "12 hours", "fleet"),
  ]},
  {id: "access", title: "Access and data", icon: "shield", caption: "What Fleet staff and the owner may do with this org's data", rows: [
    c("Support sessions", "Allowed · read-only", "owner", {hint: "The owner can switch this off in the clinic app."}),
    c("Data residency", "India only", "fleet", {own: true}),
    c("Deleted records can be restored for", "30 days", "fleet"),
    c("Owner may export all data", "Yes", "fleet", {own: true}),
    c("Trial length", "30 days", "fleet"),
    c("Messages stop and new seats are blocked on day", "30 late", "fleet"),
  ]},
];

export const ORG_CONFIG_CHANGES = [
  {t: "2 days ago", who: "a.menon", what: "Minimum supported app version", from: "5.1.0", to: "5.1.4"},
  {t: "14 Mar 2025", who: "r.kulkarni", what: "Invoice number format", from: "{code}/{FY}/{seq}", to: "HP/{FY}/{seq}"},
  {t: "14 Mar 2025", who: "system", what: "Created with fleet defaults", from: "", to: ""},
];

// The same organization, shaped exactly like the admin API's FleetOrganizationDetail.
export const SAMPLE_DETAIL = {
  organization: {
    id: "0b6f1c2e-5a41-4e0b-9d53-7c1f2a9e4d10", code: "harborview", name: ORG.name, schemaName: ORG.schema, status: "LIVE",
    createdAt: "2025-03-14T06:30:00Z", clinicGroupCount: 1, clinicCount: 2, activeClinicCount: 2,
    staffCount: 14, clientCount: 3184, patientCount: 4410, lastActivityAt: "2026-12-10T04:18:12Z",
  },
  clinicGroups: [{id: "sg-1", name: "Harborview Pet Care", code: "HPC", status: "ACTIVE", clinicCount: 2}],
  clinics: [
    {id: "sc-1", name: "Harborview Central", code: "HPC-01", groupId: "sg-1", groupName: "Harborview Pet Care", status: "ACTIVE", city: "Bengaluru", state: "Karnataka", timeZone: "Asia/Kolkata", memberCount: 9, pendingInviteCount: 1, createdAt: "2025-03-14T06:30:00Z"},
    {id: "sc-2", name: "Harborview East", code: "HPC-02", groupId: "sg-1", groupName: "Harborview Pet Care", status: "ACTIVE", city: "Bengaluru", state: "Karnataka", timeZone: "Asia/Kolkata", memberCount: 5, pendingInviteCount: 0, createdAt: "2025-04-02T05:00:00Z"},
  ],
};

// Everything the tabs that are still sample read, in one bundle.
export const SAMPLE_BUNDLE = {ORG, ORG_KPIS, CLINICS, ORG_DEVICES, PEOPLE, QUOTAS, FLAGS, ORG_DQ, TIMELINE, ORG_CLINICS, ORG_USERS, ORG_QUEUES, ORG_ERRORS, ORG_TRENDS, ORG_TOPUPS, ORG_SESSIONS, ORG_AUDIT, ORG_ACCESS, ORG_SUBSCRIPTION, ORG_CONFIG, ORG_CONFIG_CHANGES};
