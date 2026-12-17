// settings.sample.js — the parts of Console settings that have no API yet. They are sample values in every mode
// and the page marks them. In sample mode this file also supplies the signed-in person and the team.
const DEFAULTS = [
  ["Price", "Per clinic, per month · amount not decided"], ["Trial", "30 days"], ["Data residency", "India only"], ["Rollout ring", "Broad"],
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

export const SAMPLE_CARDS = {DEFAULTS, ENVIRONMENT, SECURITY, INTEGRATIONS};
