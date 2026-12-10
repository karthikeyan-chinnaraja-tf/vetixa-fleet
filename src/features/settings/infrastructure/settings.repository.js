// settings.repository.js — mock adapter for console configuration.
import {TEAM} from "../../../shared/infrastructure/mockAdminApi.js";

const PERMISSIONS = [
  {action: "See every org, device and queue", allow: ["Ops", "Engineer"]},
  {action: "Provision an org, add a clinic", allow: ["Ops", "Engineer"]},
  {action: "Request sync, re-bootstrap a device", allow: ["Ops", "Engineer"]},
  {action: "Open a read-only support session", allow: ["Ops", "Engineer"]},
  {action: "Change a plan, add-ons, grants and top-ups", allow: ["Ops", "Engineer"]},
  {action: "Edit the plan and module catalog", allow: ["Engineer"]},
  {action: "Set a flag override on one org", allow: ["Ops", "Engineer"]},
  {action: "Change a flag default or ring", allow: ["Engineer"]},
  {action: "Run or re-run migrations", allow: ["Engineer"]},
  {action: "Publish reference data", allow: ["Engineer"]},
  {action: "Restore an org", allow: ["Engineer"], note: "MFA"},
  {action: "Suspend or export an org", allow: ["Engineer"], note: "MFA"},
  {action: "Delete an org", allow: ["Engineer"], note: "MFA + second approver"},
  {action: "Edit console settings", allow: ["Engineer"]},
];

const DEFAULTS = [
  ["Plan", "Growth · 30-day trial"], ["Data residency", "India only"], ["Rollout ring", "Broad"],
  ["Schema dump", "Nightly · 02:00 IST"], ["Invite expiry", "7 days"], ["Soft-delete hold", "30 days"],
  ["Minimum app version", "5.1.0"],
];

const ENVIRONMENT = [
  ["Environment", "Production"], ["Region", "ap-south-1"], ["Database", "pg-prod-02"],
  ["Tenancy", "schema-per-org"], ["Admin API", "separate from the clinic API"], ["Console", "v1.0.0"],
];

const SECURITY = [
  ["Sign-in", "Own Cognito pool"], ["MFA", "Required"], ["Idle timeout", "30 min"],
  ["Danger actions", "MFA re-prompt"], ["IP allowlist", "Off", "warn"],
];

const INTEGRATIONS = [
  {name: "CloudWatch", detail: "Alarms and dashboards", tone: "ok", state: "Connected"},
  {name: "SNS", detail: "Topic fleet-alerts", tone: "ok", state: "Connected"},
  {name: "WhatsApp Business", detail: "Meta Cloud API · 1 number", tone: "ok", state: "Connected"},
  {name: "SMS", detail: "Twilio", tone: "ok", state: "Connected"},
  {name: "Email", detail: "SES · domain verified", tone: "ok", state: "Connected"},
  {name: "Push", detail: "FCM · WNS credentials expire in 21 days", tone: "warn", state: "Renew soon"},
];

// Per-person preferences. The theme is separate: it is wired for real in shared/ui/theme.js.
const PREFERENCES = [
  {id: "landing", label: "Open Fleet on", hint: "After sign-in", options: ["Overview", "Organizations", "Incidents"], value: "Overview"},
  {id: "times", label: "Show times in", hint: "Logs stay in UTC", options: ["IST", "My time zone", "UTC"], value: "IST"},
  {id: "dates", label: "Date format", hint: "", options: ["14 Mar 2025", "14-03-2025", "2025-03-14"], value: "14 Mar 2025"},
  {id: "rows", label: "Rows per table page", hint: "", options: ["25", "50", "100"], value: "50"},
  {id: "refresh", label: "Auto-refresh", hint: "Overview, sync, health", options: ["Off", "30 s", "1 min", "5 min"], value: "1 min"},
  {id: "digest", label: "Email me", hint: "Alerts still go to on-call", options: ["Daily summary", "Only my orgs", "Nothing"], value: "Daily summary"},
];

export const settingsRepository = {
  load: () => ({TEAM, PERMISSIONS, DEFAULTS, ENVIRONMENT, SECURITY, INTEGRATIONS, PREFERENCES}),
};
