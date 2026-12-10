// messages.repository.js — mock adapter. Templates come from communication_templates; approval from the WhatsApp provider.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

const TEMPLATES = [
  {id: "appointment_reminder_v3", purpose: "Appointment reminder", channels: "WhatsApp · SMS", langs: [{l: "en", s: "approved"}, {l: "ta", s: "approved"}, {l: "hi", s: "approved"}], changed: "3 weeks ago", sent: 1840},
  {id: "vaccination_due_v2", purpose: "Vaccination due", channels: "WhatsApp · SMS", langs: [{l: "en", s: "approved"}, {l: "ta", s: "approved"}, {l: "hi", s: "pending"}], changed: "4 days ago", sent: 960},
  {id: "visit_summary_v3", purpose: "Visit summary link", channels: "WhatsApp", langs: [{l: "en", s: "approved"}, {l: "ta", s: "rejected"}, {l: "kn", s: "rejected"}], changed: "2 hr ago", sent: 720},
  {id: "payment_reminder_v2", purpose: "Invoice reminder to the org", channels: "WhatsApp · Email", langs: [{l: "en", s: "approved"}, {l: "hi", s: "rejected"}], changed: "yesterday", sent: 14},
  {id: "prescription_ready_v1", purpose: "Prescription ready", channels: "WhatsApp", langs: [{l: "en", s: "approved"}, {l: "ta", s: "approved"}], changed: "2 months ago", sent: 610},
  {id: "otp_login_v1", purpose: "Sign-in code", channels: "SMS", langs: [{l: "en", s: "approved"}], changed: "5 months ago", sent: 212},
];

const TRAIL = {
  id: "job_7f21c0",
  to: "98450 •••••",
  org: "Maple Vet Group",
  template: "visit_summary_v3 · ta",
  steps: [
    {label: "Job created", meta: "11:42:07 · visit signed off", state: "done"},
    {label: "Consent and quiet hours checked", meta: "WhatsApp allowed · inside sending hours", state: "done"},
    {label: "Template and language resolved", meta: "visit_summary_v3 · Tamil", state: "done"},
    {label: "Handed to the provider", meta: "11:42:09", state: "done"},
    {label: "Rejected by the provider", meta: "Template not approved for this language", state: "fail"},
    {label: "Fell back to SMS", meta: "11:42:31 · delivered", state: "done"},
  ],
};

const SENDERS = [
  {code: "MV", wa: "Own number", sms: "MAPLVT", mail: "Verified"},
  {code: "NW", wa: "Own number", sms: "NRTHWD", mail: "Verified"},
  {code: "HP", wa: "Shared Vetixa number", sms: "VETIXA", mail: "Shared"},
  {code: "CP", wa: "Shared Vetixa number", sms: "VETIXA", mail: "Shared"},
].map(withOrg);

const MS_KPIS = [
  {label: "Templates", value: "6", sub: "14 language versions", tone: "idle"},
  {label: "Pending approval", value: "1", sub: "vaccination_due_v2 · Hindi", tone: "info"},
  {label: "Rejected", value: "3", sub: "language versions · 2 templates", tone: "crit", pulse: true},
  {label: "Delivered 24h", value: "91.8", unit: "%", sub: "WhatsApp · objective 95%", tone: "warn"},
];

export const messagesRepository = {
  load: () => ({TEMPLATES, TRAIL, SENDERS, MS_KPIS}),
};
