// fleetFixtures.js — made-up data shaped exactly like the admin API's SDL (test/fixtures/fleet.schema.gql).
// Used by the unit tests and by the api-mode pass of `npm run check`. Never part of the app bundle.
const ORG_A = "6f1d2c3b-4a59-4e6f-8a7b-9c0d1e2f3a4b";
const ORG_B = "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c";
const ORG_C = "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d";

export const FIXTURE_ORG = {id: ORG_A, slug: "lakeside", name: "Lakeside Veterinary Group"};

const organizations = [
  {id: ORG_A, code: "lakeside", name: "Lakeside Veterinary Group", schemaName: "org_lakeside", status: "LIVE", createdAt: "2025-03-14T06:30:00.000Z", clinicGroupCount: 2, clinicCount: 4, activeClinicCount: 3, staffCount: 37, clientCount: 5120, patientCount: 7344, lastActivityAt: "2026-12-10T09:41:07.000Z"},
  {id: ORG_B, code: "NORTH-GATE", name: "North Gate Animal Hospital", schemaName: "org_north_gate", status: "PROVISIONING", createdAt: "2026-12-01T10:00:00.000Z", clinicGroupCount: 0, clinicCount: 0, activeClinicCount: 0, staffCount: 0, clientCount: 0, patientCount: 0, lastActivityAt: null},
  {id: ORG_C, code: "peepal_tree", name: "Peepal Tree Pet Clinic", schemaName: "org_peepal_tree", status: "SUSPENDED", createdAt: "2024-08-19T04:15:00.000Z", clinicGroupCount: 1, clinicCount: 1, activeClinicCount: 0, staffCount: 6, clientCount: 812, patientCount: 1033, lastActivityAt: "2026-10-02T12:00:00.000Z"},
];

const details = {
  [ORG_A]: {
    clinicGroups: [
      {id: "g-a1", name: "Lakeside Vets", code: "LKV", status: "ACTIVE", clinicCount: 2},
      {id: "g-a2", name: "Lakeside Exotics", code: null, status: "ACTIVE", clinicCount: 1},
    ],
    clinics: [
      {id: "c-a1", name: "Lakeside Indiranagar", code: "LKV-01", groupId: "g-a1", groupName: "Lakeside Vets", status: "ACTIVE", city: "Bengaluru", state: "Karnataka", timeZone: "Asia/Kolkata", memberCount: 14, pendingInviteCount: 2, createdAt: "2025-03-14T06:30:00.000Z"},
      {id: "c-a2", name: "Lakeside Whitefield", code: "LKV-02", groupId: "g-a1", groupName: "Lakeside Vets", status: "ACTIVE", city: "Bengaluru", state: "Karnataka", timeZone: "Asia/Kolkata", memberCount: 11, pendingInviteCount: 0, createdAt: "2025-06-02T05:00:00.000Z"},
      {id: "c-a3", name: "Lakeside Exotics Kochi", code: null, groupId: "g-a2", groupName: "Lakeside Exotics", status: "ACTIVE", city: "Kochi", state: null, timeZone: "Asia/Kolkata", memberCount: 9, pendingInviteCount: 1, createdAt: "2026-01-20T05:00:00.000Z"},
      {id: "c-a4", name: "Lakeside Mobile Unit", code: "LKV-M1", groupId: null, groupName: null, status: "INACTIVE", city: null, state: null, timeZone: null, memberCount: 3, pendingInviteCount: 0, createdAt: "2026-09-09T05:00:00.000Z"},
    ],
  },
  [ORG_B]: {clinicGroups: [], clinics: []},
  [ORG_C]: {
    clinicGroups: [{id: "g-c1", name: "Peepal Tree", code: "PPT", status: "INACTIVE", clinicCount: 1}],
    clinics: [{id: "c-c1", name: "Peepal Tree Jayanagar", code: "PPT-01", groupId: "g-c1", groupName: "Peepal Tree", status: "INACTIVE", city: "Bengaluru", state: "Karnataka", timeZone: "Asia/Kolkata", memberCount: 6, pendingInviteCount: 0, createdAt: "2024-08-19T04:15:00.000Z"}],
  },
};

const pad = n => String(n).padStart(2, "0");
const ACTIONS = ["UPDATE", "CREATE", "DELETE", "EXPORT", "LOGIN"];
const TABLES = ["visits", "patients", "prescriptions", "invoices", "users"];

// 60 events for the first organization, newest first, so paging has something to page through.
const auditEvents = Array.from({length: 60}, (_, i) => ({
  id: `ae-${pad(i)}`,
  occurredAt: `2026-12-${pad(10 - Math.floor(i / 12))}T${pad(18 - (i % 12))}:${pad(59 - (i % 60))}:00.000Z`,
  clinicId: i % 7 === 0 ? null : i % 2 ? "c-a1" : "c-a2",
  clinicName: i % 7 === 0 ? null : i % 2 ? "Lakeside Indiranagar" : "Lakeside Whitefield",
  actorName: i % 11 === 0 ? null : i % 3 ? "Dr. Meera Pillai" : "Arjun Nambiar",
  actorRoles: i % 11 === 0 ? [] : i % 3 ? ["VET"] : ["CLINIC_ADMIN", "MANAGER"],
  action: ACTIONS[i % ACTIONS.length],
  entityTable: TABLES[i % TABLES.length],
  changedFieldNames: i % 5 === 0 ? ["status", "discharge_notes"] : [],
  apiName: i % 4 === 0 ? null : "updateVisit",
  success: i % 9 !== 0,
  requestId: i % 4 === 0 ? null : `req_${pad(i)}a7c1`,
}));

const dataAccessEvents = Array.from({length: 5}, (_, i) => ({
  id: `da-${i}`, occurredAt: `2026-12-09T1${i}:05:00.000Z`,
  clinicId: i ? "c-a1" : null, clinicName: i ? "Lakeside Indiranagar" : null,
  actorName: i === 3 ? null : "Dr. Meera Pillai", entityType: i % 2 ? "patient" : "visit",
  accessType: i === 4 ? null : "VIEW", purpose: i % 2 ? "Treatment" : null, success: i !== 2, requestId: i ? `req_da${i}` : null,
}));

const activity = [
  {id: "act-1", occurredAt: "2026-12-10T08:00:00.000Z", actorEmail: "engineer@fleet.test", actorRole: "ENGINEER", action: "preferences.save", target: "own console settings", organizationId: null, reason: null, success: true},
  {id: "act-2", occurredAt: "2026-12-09T15:30:00.000Z", actorEmail: "ops@fleet.test", actorRole: "OPS", action: "organization.view", target: null, organizationId: ORG_A, reason: "Checking invites", success: true},
  {id: "act-3", occurredAt: "2026-12-08T11:12:00.000Z", actorEmail: "viewer@fleet.test", actorRole: "VIEWER", action: "preferences.save", target: "own console settings", organizationId: null, reason: null, success: false},
];

const team = [
  {id: "t-1", email: "engineer@fleet.test", displayName: "Local Fleet Engineer", role: "ENGINEER", status: "ACTIVE", lastSeenAt: "2026-12-10T09:50:00.000Z", createdAt: "2026-11-01T05:00:00.000Z"},
  {id: "t-2", email: "ops@fleet.test", displayName: "Nandini Rao", role: "OPS", status: "ACTIVE", lastSeenAt: "2026-12-09T15:30:00.000Z", createdAt: "2026-11-03T05:00:00.000Z"},
  {id: "t-3", email: "viewer@fleet.test", displayName: "Tarun Sethi", role: "VIEWER", status: "ACTIVE", lastSeenAt: null, createdAt: "2026-11-20T05:00:00.000Z"},
  {id: "t-4", email: "former@fleet.test", displayName: "Former Colleague", role: "OPS", status: "DISABLED", lastSeenAt: "2026-07-01T05:00:00.000Z", createdAt: "2026-01-10T05:00:00.000Z"},
];

const referenceData = {
  datasets: [
    {id: "breeds", name: "Breeds", rowCount: 412, clinicAddedCount: 9, lastChangedAt: "2026-12-07T05:00:00.000Z"},
    {id: "allergens", name: "Allergens", rowCount: 58, clinicAddedCount: 0, lastChangedAt: "2026-07-11T05:00:00.000Z"},
    {id: "clinical-codes", name: "Clinical codes", rowCount: 1180, clinicAddedCount: 0, lastChangedAt: null},
    {id: "units", name: "Units", rowCount: 34, clinicAddedCount: 0, lastChangedAt: "2025-03-14T06:30:00.000Z"},
    {id: "medicines", name: "Medicines", rowCount: 2260, clinicAddedCount: 41, lastChangedAt: "2026-12-09T08:00:00.000Z"},
    {id: "languages", name: "Languages", rowCount: 12, clinicAddedCount: 0, lastChangedAt: null},
  ],
  pendingRequestCount: 3,
  pendingRequests: [
    {id: "cr-1", kind: "BREED", requestedName: "Rajapalayam", requestedCode: null, clinicName: "Lakeside Indiranagar", requestedByName: "Dr. Meera Pillai", status: "PENDING", createdAt: "2026-12-08T06:00:00.000Z"},
    {id: "cr-2", kind: "MEDICINE", requestedName: "Maropitant 16 mg", requestedCode: "MRP-16", clinicName: "Lakeside Whitefield", requestedByName: null, status: "PENDING", createdAt: "2026-12-05T06:00:00.000Z"},
    {id: "cr-3", kind: "ALLERGEN", requestedName: "Chicken protein", requestedCode: null, clinicName: null, requestedByName: "Arjun Nambiar", status: "PENDING", createdAt: "2026-11-28T06:00:00.000Z"},
  ],
};
const emptyReferenceData = {datasets: [], pendingRequestCount: 0, pendingRequests: []};

const appReleases = {
  available: true,
  unavailableReason: null,
  channels: [
    {
      platform: "windows", channel: "stable",
      latest: {version: "5.2.1", releasedAt: "2026-12-07T05:00:00.000Z", mandatory: false, minSupportedVersion: "5.1.0", rolloutPercentage: 100, notes: "Fixes prescription print margins", releaseNotesUrl: "https://example.test/notes/5.2.1", fileName: "Vetixa-5.2.1-win-x64.msix", sizeBytes: 88080384, sha256: "41be0f5a9c2d7e8813a6b4c5d6e7f80912a3b4c5d6e7f8091a2b3c4d5e6f07c2", signed: true, gitCommit: "9f2c1e41a7b3c5d6e7f8091a2b3c4d5e6f708192"},
      revoked: [{version: "5.1.3", revokedAt: "2026-10-22T05:00:00.000Z", reason: "Crash when printing a prescription"}, {version: "5.0.9", revokedAt: null, reason: null}],
    },
    {
      platform: "windows", channel: "beta",
      latest: {version: "5.3.0-beta.2", releasedAt: null, mandatory: true, minSupportedVersion: null, rolloutPercentage: 10, notes: null, releaseNotesUrl: null, fileName: null, sizeBytes: null, sha256: null, signed: null, gitCommit: null},
      revoked: [],
    },
    {platform: "android", channel: "stable", latest: null, revoked: []},
  ],
};
const unavailableReleases = {available: false, unavailableReason: "The release bucket is not readable from the local API.", channels: []};

// A fresh, mutable copy of everything, so one test cannot leak into the next.
export function makeFixtures({empty = false} = {}) {
  return JSON.parse(JSON.stringify({
    me: {id: "t-1", email: "engineer@fleet.test", displayName: "Local Fleet Engineer", role: "ENGINEER", stage: "dev", preferences: JSON.stringify({rows: "100", futureKey: "kept"})},
    team: empty ? [] : team,
    organizations: empty ? [] : organizations,
    details,
    auditEvents: {[ORG_A]: auditEvents},
    dataAccessEvents: {[ORG_A]: dataAccessEvents},
    activity: empty ? [] : activity,
    referenceData: {[ORG_A]: referenceData},
    emptyReferenceData,
    appReleases: empty ? unavailableReleases : appReleases,
  }));
}
