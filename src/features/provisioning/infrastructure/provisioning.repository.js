// provisioning.repository.js — mock adapter for this feature. Swap the body of load() for the admin API client.
import {ORGS, KPIS, SERVICES, ROLLOUT, ACTIVITY, DATAQ, DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, MIGRATIONS, SCHEMA_STATE, APP_RELEASE, SESSIONS, AUDIT, TEAM, GOLIVE} from "../../../shared/infrastructure/mockAdminApi.js";

export const INFLIGHT = [
  {name: "Fernhill Pet Hospital", code: "FH", color: "#a85c40", step: 2, of: 7, stage: "Provisioned · awaiting owner invite acceptance", tone: "warn", age: "6 days"},
  {name: "Alderway Pet Clinic", code: "AW", color: "#a85c40", step: 1, of: 7, stage: "Run in progress · step 3 of 6, seeding", tone: "info", age: "12 min"},
];

export const PLANS = [
  {id: "starter", name: "Starter", price: "₹4,900", seats: "25 seats", storage: "25 GB", sms: "3,000 SMS", wa: "2,000 WhatsApp"},
  {id: "growth", name: "Growth", price: "₹12,400", seats: "50 seats", storage: "50 GB", sms: "10,000 SMS", wa: "8,000 WhatsApp"},
  {id: "scale", name: "Scale", price: "₹28,000", seats: "100 seats", storage: "100 GB", sms: "40,000 SMS", wa: "30,000 WhatsApp"},
];

export const SEEDS = [
  {id: "breeds", label: "Breed catalog", desc: "412 rows · read from the shared ref schema, not copied", on: true},
  {id: "diagnoses", label: "Diagnosis codes", desc: "1,180 rows · read from the shared ref schema, not copied", on: true},
  {id: "problems", label: "Common problems", desc: "86 rows", on: true},
  {id: "templates", label: "Message templates", desc: "14 SMS + 9 email", on: true},
  {id: "hours", label: "Working-hours preset", desc: "Mon–Sat 09:00–19:00", on: true},
  {id: "demo", label: "Demo clients & pets", desc: "20 clients, 31 pets — for training only", on: false},
];

export const ADMINS = [
  {name: "Vinay Prabhu", mail: "vinay@brightwatervets.in", role: "ADMIN"},
  {name: "Asha Rane", mail: "asha@brightwatervets.in", role: "MANAGER"},
];

export const CREATES = [
  {t: "platform.orgs", v: "Brightwater Veterinary LLP", n: "1 catalog row · schema, version, database"},
  {t: "schema", v: "org_brightwater", n: "74 tables · created at migration 0148"},
  {t: "ref grants", v: "breeds, diagnosis codes", n: "read access to the shared ref schema · nothing copied"},
  {t: "seed data", v: "problems, templates, working hours", n: "109 rows copied in"},
  {t: "clinics", v: "Brightwater — Indiranagar", n: "1 row · with its own GSTIN"},
  {t: "addresses", v: "Indiranagar, Bengaluru", n: "1 row"},
  {t: "platform.users", v: "sneha@ + 2 admins", n: "3 directory rows · Cognito users INVITED"},
  {t: "clinic_members", v: "OWNER, ADMIN, MANAGER", n: "3 rows"},
];

export const CHECKS = [
  {label: "Org code is unique across the fleet", ok: true},
  {label: "Schema name available on pg-prod-02", ok: true},
  {label: "Migrations folder is at head 0148", ok: true},
  {label: "GSTIN format valid for org and clinic", ok: true},
  {label: "Billing email deliverable", ok: true},
  {label: "Support phone provided", ok: false},
  {label: "Database has headroom for a new schema", ok: true},
];

export const provisioningRepository = {
  // Synchronous while the data is sample data. It becomes async when it calls the admin API.
  load: () => ({INFLIGHT, PLANS, SEEDS, ADMINS, CREATES, CHECKS, GOLIVE}),
};
