// flags.sample.js — sample data for sample mode only: the design's flags, with owners, ages and a staleness mark
// the admin API does not have.
const FLAG_LIST = [
  {key: "visit_v2_flow", desc: "Six-stage visit flow with sign-off", def: "off", on: 11, of: 40, overrides: 2, owner: "a.menon", age: "3 weeks", kind: "release"},
  {key: "ai_form_drafts", desc: "Voice to form draft during a visit", def: "off", on: 4, of: 40, overrides: 1, owner: "r.kulkarni", age: "5 days", kind: "release"},
  {key: "inventory_batches", desc: "Batch and expiry tracking in pharmacy", def: "off", on: 3, of: 40, overrides: 3, owner: "a.menon", age: "2 weeks", kind: "release"},
  {key: "bulk_import", desc: "CSV import for clients and patients", def: "off", on: 6, of: 40, overrides: 6, owner: "s.iyer", age: "2 months", kind: "ops"},
  {key: "new_rx_sheet", desc: "Redesigned prescription printout", def: "off", on: 0, of: 40, overrides: 0, owner: "a.menon", age: "1 week", kind: "release"},
  {key: "vaccination_certificates", desc: "Printable vaccination certificates", def: "on", on: 40, of: 40, overrides: 0, owner: "r.kulkarni", age: "4 months", kind: "release", stale: true},
  {key: "offline_first_sync", desc: "Local-first writes with background sync", def: "on", on: 40, of: 40, overrides: 0, owner: "r.kulkarni", age: "8 months", kind: "release", stale: true},
  {key: "sms_reminders", desc: "Outbound SMS reminders", def: "on", on: 40, of: 40, overrides: 0, owner: "ops", age: "1 year", kind: "kill switch"},
  {key: "whatsapp_outbound", desc: "Outbound WhatsApp messages", def: "on", on: 40, of: 40, overrides: 0, owner: "ops", age: "7 months", kind: "kill switch"},
];

const FLAG_DETAIL = {
  key: "visit_v2_flow",
  rings: [
    {name: "Canary", orgs: 2, on: true},
    {name: "Early", orgs: 8, on: true},
    {name: "Broad", orgs: 24, on: false},
    {name: "Held back", orgs: 6, on: false},
  ],
  overrides: [
    {org: "Ridgeline Animal Hospital", value: "on", by: "a.menon", when: "1 hr ago", why: "Pilot clinic for the new flow"},
    {org: "Harborview Pet Care", value: "off", by: "a.menon", when: "3 days ago", why: "Held back with its schema"},
  ],
};

export const sampleFlags = () => ({source: "sample", FLAG_LIST, FLAG_DETAIL});
