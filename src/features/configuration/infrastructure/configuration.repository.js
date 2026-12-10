// configuration.repository.js — mock adapter. Real rows come from platform.settings (one row per key)
// and platform.org_setting_overrides. Every value below is a sample default, not a decided policy.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

// s(key, name, value, default, extra). scope "org" means one org may override it.
const s = (key, name, value, def, extra) => ({key, name, value, def, scope: "fleet", ...extra});

const GROUPS = [
  {id: "sync", title: "Sync and devices", icon: "refresh", usedBy: "Sync & queues", href: "#sync", items: [
    s("sync.staleAfter", "A device counts as stale after", "24", "24", {unit: "hours", min: 1, max: 168, scope: "org", hint: "No heartbeat for this long turns the device amber."}),
    s("sync.unsyncedAlert", "Alert when an org has unsynced changes above", "1,000", "1,000", {unit: "changes", min: 100, scope: "org"}),
    s("sync.heartbeat", "Clinic app heartbeat interval", "5", "5", {unit: "min", min: 1, max: 60}),
    s("sync.pushRetries", "Retries before a push is dead-lettered", "5", "5", {unit: "tries", min: 1, max: 20}),
    s("sync.dlqRetention", "Keep dead-lettered messages for", "14", "14", {unit: "days", min: 1, max: 14, hint: "SQS allows 14 days at most."}),
  ]},
  {id: "migrations", title: "Migrations", icon: "rocket", usedBy: "Migrations", href: "#releases", items: [
    s("migr.canarySoak", "Canary soak before the next ring", "48", "24", {unit: "hours", min: 1, max: 168}),
    s("migr.window", "Migration window", "01:00 to 04:00 IST", "01:00 to 04:00 IST", {scope: "org", hint: "An org can ask for its own window."}),
    s("migr.parallel", "Schemas migrated at the same time", "4", "4", {unit: "schemas", min: 1, max: 16}),
    s("migr.lockTimeout", "Lock timeout per statement", "5", "5", {unit: "sec", min: 1, max: 60}),
    s("migr.stmtTimeout", "Statement timeout", "30", "30", {unit: "sec", min: 5, max: 600}),
    s("migr.stopOnFail", "Stop the ring on the first failed schema", "On", "On"),
  ]},
  {id: "app", title: "App releases", icon: "monitor", usedBy: "App releases", href: "#app-releases", items: [
    s("app.minVersion", "Minimum supported app version", "5.1.0", "5.1.0", {scope: "org", hint: "Older builds must update before they can sync."}),
    s("app.deferrals", "Times a user may defer an update", "3", "3", {unit: "times", min: 0, max: 10}),
    s("app.checkEvery", "Update check interval", "6", "6", {unit: "hours", min: 1, max: 24}),
    s("app.rolloutSteps", "Staged rollout steps", "5% · 25% · 100%", "5% · 25% · 100%"),
    s("app.forceSecurity", "Force the update for a security fix", "On", "On"),
  ]},
  {id: "backup", title: "Backups and restore", icon: "database", usedBy: "Backups & restore", href: "#backups", items: [
    s("backup.dumpAt", "Nightly per-schema dump starts at", "02:00 IST", "02:00 IST"),
    s("backup.dumpRetention", "Keep schema dumps for", "35", "35", {unit: "days", min: 7, max: 365, scope: "org"}),
    s("backup.pitr", "Point-in-time recovery window", "14", "7", {unit: "days", min: 1, max: 35, hint: "RDS allows 35 days at most."}),
    s("backup.crossRegion", "Copy backups to ap-south-2", "On", "On"),
    s("backup.drillEvery", "Run a restore drill every", "30", "30", {unit: "days", min: 7, max: 180}),
  ]},
  {id: "billing", title: "Subscriptions and billing", icon: "calendar", usedBy: "Subscriptions", href: "#subscriptions", items: [
    s("billing.trialDays", "Trial length", "30", "30", {unit: "days", min: 0, max: 90, scope: "org"}),
    s("billing.reminderDays", "Reminders after the due date, on day", "0 · 3 · 7 · 15", "0 · 3 · 7 · 15"),
    s("billing.readOnlyDay", "Org becomes read-only on day", "30", "30", {unit: "days late", min: 1, max: 120, scope: "org"}),
    s("billing.suspendDay", "Org may be suspended from day", "45", "45", {unit: "days late", min: 1, max: 180, scope: "org", hint: "After a call. Never automatic."}),
    s("billing.invoiceDay", "Invoices are raised on", "1st of the month", "1st of the month"),
    s("billing.gst", "GST on the subscription", "18", "18", {unit: "%", min: 0, max: 28, hint: "Confirm the rate and SAC code with your accountant."}),
    s("billing.invoiceFormat", "Invoice number format", "VTX/{FY}/{seq}", "VTX/{FY}/{seq}"),
  ]},
  {id: "usage", title: "Usage and quotas", icon: "sliders", usedBy: "Usage & quotas", href: "#usage", items: [
    s("usage.warnPct", "Show a warning in Fleet at", "80", "80", {unit: "% of quota", min: 50, max: 99}),
    s("usage.notifyPct", "Tell the org owner at", "100", "100", {unit: "% of quota", min: 80, max: 150}),
    s("usage.stopPct", "Stop SMS and WhatsApp at", "110", "110", {unit: "% of quota", min: 100, max: 300, scope: "org"}),
    s("usage.storageStop", "Block uploads when storage is full", "Off", "Off", {hint: "Clinical records are never blocked. Ops calls the org instead."}),
  ]},
  {id: "messaging", title: "Messaging", icon: "chat", usedBy: "Messages", href: "#messages", items: [
    s("msg.quietHours", "No reminders are sent between", "21:00 and 08:00 IST", "21:00 and 08:00 IST", {scope: "org"}),
    s("msg.fallback", "Channel order when one fails", "WhatsApp · SMS · Email", "WhatsApp · SMS · Email", {scope: "org"}),
    s("msg.retries", "Retries per channel before falling back", "2", "3", {unit: "tries", min: 0, max: 5}),
    s("msg.templateApproval", "A new template needs approval before use", "On", "On"),
  ]},
  {id: "security", title: "Security and access", icon: "shield", usedBy: "Security events", href: "#security-events", items: [
    s("security.lockAfter", "Lock a clinic account after", "10", "10", {unit: "wrong passwords", min: 3, max: 20}),
    s("security.lockWindow", "Counted within", "10", "10", {unit: "min", min: 1, max: 60}),
    s("security.clinicSession", "Clinic app session lasts", "12", "12", {unit: "hours", min: 1, max: 720, scope: "org"}),
    s("security.inviteExpiry", "An invite expires after", "7", "7", {unit: "days", min: 1, max: 30}),
    s("security.idleTimeout", "Fleet signs you out after idle", "30", "30", {unit: "min", min: 5, max: 120}),
    s("security.supportMax", "Longest support session", "60", "60", {unit: "min", min: 15, max: 240}),
    s("security.supportMode", "Support sessions open as", "Read-only", "Read-only"),
  ]},
  {id: "data", title: "Data lifecycle", icon: "clipboard", usedBy: "Data requests", href: "#data-requests", items: [
    s("data.softDeleteHold", "Deleted records can be restored for", "30", "30", {unit: "days", min: 7, max: 365, scope: "org"}),
    s("data.cancelledHold", "Keep a cancelled org's schema for", "90", "90", {unit: "days", min: 30, max: 730}),
    s("data.importRetention", "Keep uploaded import files for", "14", "14", {unit: "days", min: 1, max: 90}),
    s("data.exportExpiry", "An export link expires after", "72", "72", {unit: "hours", min: 1, max: 168}),
    s("data.auditRetention", "Keep the Fleet audit log for", "3", "3", {unit: "years", min: 1, max: 10, hint: "Check the legal minimum before lowering."}),
  ]},
  {id: "alerts", title: "Alerts and targets", icon: "pulse", usedBy: "Health & SLOs", href: "#health", items: [
    s("alerts.uptimeSlo", "Uptime target", "99.90", "99.90", {unit: "%", min: 90, max: 100}),
    s("alerts.latencySlo", "p95 API latency target", "400", "400", {unit: "ms", min: 50, max: 5000}),
    s("alerts.critical", "A critical alarm goes to", "On-call phone and email", "On-call phone and email", {hint: "Sent by CloudWatch and SNS, not by Fleet."}),
    s("alerts.autoIncident", "Open an incident for a critical alarm", "On", "Off"),
    s("alerts.digest", "Daily summary email", "09:00 IST to Ops", "09:00 IST to Ops"),
  ]},
];

// Fleet-wide switches: one flip affects every org. Each needs MFA and a reason.
const SWITCHES = [
  {id: "provisioning", label: "New organizations can be provisioned", on: true, off: "Provisioning is paused"},
  {id: "migrations", label: "Migrations may run", on: true, off: "Every ring is paused"},
  {id: "messages", label: "Outbound messages are sent", on: true, off: "Reminders queue up, none are sent"},
  {id: "imports", label: "Data imports may run", on: true, off: "New imports are blocked"},
  {id: "banner", label: "Maintenance banner in the clinic app", on: false, off: "No banner"},
];

const OVERRIDES = [
  {code: "NW", key: "Migration window", value: "Sun 02:00 to 05:00 IST", why: "24-hour hospital"},
  {code: "NW", key: "Keep schema dumps for", value: "90 days", why: "Contract"},
  {code: "MV", key: "Clinic app session lasts", value: "8 hours", why: "Owner request"},
  {code: "HP", key: "Minimum supported app version", value: "5.1.4", why: "Held until 0146 is fixed"},
  {code: "RA", key: "Stop SMS and WhatsApp at", value: "150%", why: "Vaccination drive"},
].map(withOrg);

const CHANGES = [
  {t: "9 days ago", who: "a.menon", what: "Canary soak", from: "24 hours", to: "48 hours", why: "After migration 0146"},
  {t: "3 weeks ago", who: "s.iyer", what: "Point-in-time recovery window", from: "7 days", to: "14 days", why: "Restore drill finding"},
  {t: "1 month ago", who: "a.menon", what: "Open an incident for a critical alarm", from: "Off", to: "On", why: "Missed page"},
  {t: "2 months ago", who: "s.iyer", what: "Retries per channel", from: "3", to: "2", why: "Duplicate reminders"},
];

const RESOLUTION = [
  {label: "Org override", meta: "Set on the org's Configuration tab"},
  {label: "Plan", meta: "Limits and modules that come with the plan"},
  {label: "Fleet value", meta: "This page"},
  {label: "Built-in default", meta: "Ships with the code, shown in the Default column"},
];

export const configurationRepository = {
  load() {
    return {GROUPS, SWITCHES, OVERRIDES, CHANGES, RESOLUTION};
  },
};
