// organizations.sample.js — sample rows for sample mode only. Never shown against a real API.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

const EXTRA = [
  {name: "Peakside Veterinary", code: "PV", color: "#6c6258", schema: "org_peakside", plan: "Growth", clinics: 2, seats: 18, version: "5.1.4", tone: "idle", backlog: 0, storage: 12.2, quota: 50, offline: 0, state: "suspended", created: "02 Feb 2025", owner: "Nikhil Bose", note: "Non-payment · suspended after a call to the owner"},
  {name: "Thornfield Animal Care", code: "TA", color: "#6c6258", schema: "org_thornfield", plan: "Starter", clinics: 1, seats: 4, version: "4.9.2", tone: "idle", backlog: 0, storage: 3.1, quota: 25, offline: 0, state: "churned", created: "19 Sep 2024", owner: "Meera Das", note: "Cancelled 12 Jun 2026 · 30-day hold"},
  {name: "Alderway Pet Clinic", code: "AW", color: "#a85c40", schema: "org_alderway", plan: "Growth", clinics: 0, seats: 0, version: "—", tone: "info", backlog: 0, storage: 0, quota: 50, offline: 0, state: "provisioning", created: "05 Aug 2026", owner: "Rohan Patel", note: "Go-live 1 of 7 · schema at head, seeding"},
];

const CREATED = {NW: "11 Jan 2024", MV: "03 Mar 2024", HP: "14 Mar 2025", SA: "22 Apr 2024", CP: "08 Aug 2025", BV: "30 Nov 2024", RA: "17 Feb 2024", WV: "09 Jun 2025", CC: "25 Oct 2025", IA: "14 Jul 2024", LV: "02 Dec 2023", FH: "31 Jul 2026"};

const REG = [
  ...ORGS.map(o => ({...o, state: o.plan === "Provisioning" ? "provisioning" : "live", created: CREATED[o.code], note: o.issue || null})),
  ...EXTRA,
];

// The same shape the API mapper produces, plus the columns only the sample has (health, notes).
// TOTAL is the fleet-wide count the design shows; the sample holds one page of it.
export const sampleOrganizations = () => ({
  source: "sample",
  total: 42,
  rows: REG.map(o => ({
    id: o.code, name: o.name, mark: o.code, color: o.color, schema: o.schema, state: o.state, route: "org-harborview",
    clinics: o.clinics, staff: o.seats, created: o.created, note: o.note, tone: o.tone, offline: o.offline,
  })),
});
