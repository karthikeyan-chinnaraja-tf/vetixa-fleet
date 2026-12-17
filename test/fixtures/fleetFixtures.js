// fleetFixtures.js — made-up data shaped exactly like the admin API's SDL (test/fixtures/fleet.schema.gql).
// Used by the unit tests and by the api-mode pass of `npm run check`. Never part of the app bundle.
const ORG_A = "6f1d2c3b-4a59-4e6f-8a7b-9c0d1e2f3a4b";
const ORG_B = "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c";
const ORG_C = "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d";

export const FIXTURE_ORG = {id: ORG_A, slug: "lakeside", name: "Lakeside Veterinary Group"};

const organizations = [
  {id: ORG_A, code: "lakeside", name: "Lakeside Veterinary Group", schemaName: "org_lakeside", status: "LIVE", createdAt: "2025-03-14T06:30:00.000Z", clinicGroupCount: 2, clinicCount: 4, activeClinicCount: 3, staffCount: 37, clientCount: 5120, patientCount: 7344, lastActivityAt: "2026-12-10T09:41:07.000Z",
    ring: 0, ownerEmail: "owner@lakeside.test", schemaReady: true, liveAt: "2025-03-20T05:00:00.000Z", suspendedAt: null, suspendedReason: null},
  {id: ORG_B, code: "NORTH-GATE", name: "North Gate Animal Hospital", schemaName: "org_north_gate", status: "PROVISIONING", createdAt: "2026-12-01T10:00:00.000Z", clinicGroupCount: 0, clinicCount: 0, activeClinicCount: 0, staffCount: 0, clientCount: 0, patientCount: 0, lastActivityAt: null,
    ring: 2, ownerEmail: "dr.rao@northgate.test", schemaReady: false, liveAt: null, suspendedAt: null, suspendedReason: null},
  {id: ORG_C, code: "peepal_tree", name: "Peepal Tree Pet Clinic", schemaName: "org_peepal_tree", status: "SUSPENDED", createdAt: "2024-08-19T04:15:00.000Z", clinicGroupCount: 1, clinicCount: 1, activeClinicCount: 0, staffCount: 6, clientCount: 812, patientCount: 1033, lastActivityAt: "2026-10-02T12:00:00.000Z",
    ring: 1, ownerEmail: null, schemaReady: true, liveAt: "2024-08-20T04:15:00.000Z", suspendedAt: "2026-10-03T06:00:00.000Z", suspendedReason: "Unpaid since August; the owner asked for time to settle"},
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

// ---- Phase 2: what devices report, server queues, scheduled jobs and security events ----
const CLINIC_NAMES = {"c-a1": "Lakeside Indiranagar", "c-a2": "Lakeside Whitefield", "c-a3": "Lakeside Exotics Kochi"};
const DEVICE_STATES = ["HEALTHY", "HEALTHY", "BEHIND", "HEALTHY", "SILENT", "HEALTHY", "FAILING", "HEALTHY"];
const DEVICE_VERSIONS = [["windows", "5.2.1"], ["windows", "5.2.1"], ["windows", "5.1.4"], ["android", "5.2.0"], ["windows", "5.2.1"]];

// 32 devices for the first organization. The first is in trouble and the second has every optional field empty.
const devices = [
  {id: "dev-00", deviceName: "Reception PC", platform: "windows", osVersion: "Windows 11", appVersion: "5.2.1", userName: "Arjun Nambiar", clinicId: "c-a1", clinicName: "Lakeside Indiranagar", state: "FAILING", pendingChanges: 41, failedChanges: 3, lastPullAt: "2026-12-10T09:38:00.000Z", lastPushAt: "2026-12-10T06:02:00.000Z", lastErrorCode: "ROW_VERSION_STALE", lastErrorAt: "2026-12-10T09:38:00.000Z", firstSeenAt: "2025-03-20T05:00:00.000Z", lastSeenAt: "2026-12-10T09:40:00.000Z"},
  {id: "dev-01", deviceName: null, platform: "android", osVersion: null, appVersion: "5.0.9", userName: null, clinicId: null, clinicName: null, state: "SILENT", pendingChanges: 0, failedChanges: 0, lastPullAt: null, lastPushAt: null, lastErrorCode: null, lastErrorAt: null, firstSeenAt: "2026-11-02T05:00:00.000Z", lastSeenAt: "2026-12-04T05:00:00.000Z"},
  ...Array.from({length: 30}, (_, n) => {
    const i = n + 2;
    const state = DEVICE_STATES[i % DEVICE_STATES.length];
    const [platform, appVersion] = DEVICE_VERSIONS[i % DEVICE_VERSIONS.length];
    const clinicId = ["c-a1", "c-a2", "c-a3"][i % 3];
    return {
      id: `dev-${pad(i)}`, deviceName: `Consult room ${i}`, platform, osVersion: platform === "windows" ? "Windows 11" : "Android 15", appVersion,
      userName: i % 4 ? "Dr. Meera Pillai" : null, clinicId, clinicName: CLINIC_NAMES[clinicId], state,
      pendingChanges: state === "HEALTHY" ? 0 : 5 + i, failedChanges: state === "FAILING" ? 2 : 0,
      lastPullAt: `2026-12-10T08:${pad(i)}:00.000Z`, lastPushAt: state === "SILENT" ? null : `2026-12-10T07:${pad(i)}:00.000Z`,
      lastErrorCode: state === "FAILING" ? "VALIDATION_FAILED" : null, lastErrorAt: state === "FAILING" ? `2026-12-10T07:${pad(i)}:30.000Z` : null,
      firstSeenAt: "2025-06-02T05:00:00.000Z", lastSeenAt: state === "SILENT" ? "2026-12-05T05:00:00.000Z" : `2026-12-10T09:${pad(i)}:00.000Z`,
    };
  }),
];

const countWhere = (rows, test) => rows.filter(test).length;
const versionCounts = rows => {
  const groups = new Map();
  for (const d of rows) {
    const key = `${d.platform}/${d.appVersion}`;
    groups.set(key, {platform: d.platform, appVersion: d.appVersion, deviceCount: (groups.get(key) || {deviceCount: 0}).deviceCount + 1});
  }
  return [...groups.values()];
};
const summaryOf = (organizationId, rows) => ({
  organizationId, deviceCount: rows.length,
  healthyCount: countWhere(rows, d => d.state === "HEALTHY"), behindCount: countWhere(rows, d => d.state === "BEHIND"),
  failingCount: countWhere(rows, d => d.state === "FAILING"), silentCount: countWhere(rows, d => d.state === "SILENT"),
  pendingChanges: rows.reduce((a, d) => a + d.pendingChanges, 0), failedChanges: rows.reduce((a, d) => a + d.failedChanges, 0),
  lastHeartbeatAt: rows.length ? rows.map(d => d.lastSeenAt).sort().pop() : null, versions: versionCounts(rows),
});

const FAILURE_KINDS = [["visit", "UPDATE", "ROW_VERSION_STALE"], ["prescription", "CREATE", "VALIDATION_FAILED"], ["appointment", "DELETE", "CLINIC_ACCESS_DENIED"]];
// 30 changes devices gave up on, newest first. There is no record id and no value anywhere in a row.
const syncFailures = [
  {id: "sf-00", deviceId: "dev-00", deviceName: "Reception PC", clinicName: "Lakeside Indiranagar", userName: "Arjun Nambiar", entityType: "visit", operation: "UPDATE", errorCode: "ROW_VERSION_STALE", attempts: 8, firstFailedAt: "2026-12-10T06:02:00.000Z", lastFailedAt: "2026-12-10T09:38:00.000Z"},
  {id: "sf-01", deviceId: "dev-08", deviceName: null, clinicName: null, userName: null, entityType: "invoice", operation: "CREATE", errorCode: "INTERNAL", attempts: 5, firstFailedAt: "2026-12-09T10:00:00.000Z", lastFailedAt: "2026-12-10T08:00:00.000Z"},
  ...Array.from({length: 28}, (_, n) => {
    const i = n + 2;
    const [entityType, operation, errorCode] = FAILURE_KINDS[i % FAILURE_KINDS.length];
    return {id: `sf-${pad(i)}`, deviceId: `dev-${pad(6 + (i % 3) * 8)}`, deviceName: `Consult room ${6 + (i % 3) * 8}`, clinicName: "Lakeside Whitefield", userName: "Dr. Meera Pillai", entityType, operation, errorCode, attempts: 3 + (i % 5), firstFailedAt: `2026-12-08T${pad(23 - Math.floor(n / 2))}:10:00.000Z`, lastFailedAt: `2026-12-09T${pad(23 - Math.floor(n / 2))}:${n % 2 ? "05" : "40"}:00.000Z`};
  }),
];

const queues = {
  available: true, unavailableReason: null, checkedAt: "2026-12-10T09:45:00.000Z",
  queues: [
    {name: "notification-jobs", waiting: 37, inFlight: 4, delayed: 1, deadLetter: 2},
    {name: "reminder-due", waiting: 0, inFlight: 0, delayed: 0, deadLetter: 0},
    {name: "file-processing", waiting: 3, inFlight: 1, delayed: 0, deadLetter: 0},
  ],
};
const unavailableQueues = {available: false, unavailableReason: "The local API has no queues to read.", checkedAt: null, queues: []};

const run = (id, jobName, status, startedAt, more = {}) => ({id, jobName, status, startedAt, finishedAt: null, durationMs: null, recordsProcessed: null, recordsFailed: null, errorMessage: null, ...more});
const jobs = [
  {name: "reminder-due-scan", schedule: "rate(15 minutes)", intervalSeconds: 900, state: "OK", lastRun: run("jr-00", "reminder-due-scan", "SUCCEEDED", "2026-12-10T09:30:00.000Z", {finishedAt: "2026-12-10T09:30:11.000Z", durationMs: 11000, recordsProcessed: 42, recordsFailed: 0}), lastSuccessAt: "2026-12-10T09:30:11.000Z", runsLast24h: 96, failuresLast24h: 0},
  {name: "outbox-dispatcher", schedule: "rate(1 minute)", intervalSeconds: 60, state: "RUNNING", lastRun: run("jr-01", "outbox-dispatcher", "RUNNING", "2026-12-10T09:44:00.000Z"), lastSuccessAt: "2026-12-10T09:43:02.000Z", runsLast24h: 1440, failuresLast24h: 2},
  {name: "nightly-schema-dump", schedule: "cron(30 0 * * ? *)", intervalSeconds: 86400, state: "FAILED", lastRun: run("jr-02", "nightly-schema-dump", "FAILED", "2026-12-10T00:30:00.000Z", {finishedAt: "2026-12-10T00:51:20.000Z", durationMs: 1280000, recordsProcessed: 39, recordsFailed: 1, errorMessage: "QueryCanceled: canceling statement due to statement timeout"}), lastSuccessAt: "2026-12-09T00:48:00.000Z", runsLast24h: 1, failuresLast24h: 1},
  {name: "tombstone-purge", schedule: "cron(0 4 ? * SUN *)", intervalSeconds: 604800, state: "LATE", lastRun: run("jr-03", "tombstone-purge", "SUCCEEDED", "2026-11-22T04:00:00.000Z", {finishedAt: "2026-11-22T04:00:00.850Z", durationMs: 850, recordsProcessed: 0, recordsFailed: 0}), lastSuccessAt: "2026-11-22T04:00:00.850Z", runsLast24h: 0, failuresLast24h: 0},
  {name: "usage-rollup", schedule: "rate(1 hour)", intervalSeconds: 3600, state: "STUCK", lastRun: run("jr-04", "usage-rollup", "RUNNING", "2026-12-10T03:00:00.000Z"), lastSuccessAt: "2026-12-10T02:02:30.000Z", runsLast24h: 18, failuresLast24h: 0},
  {name: "trial-expiry-check", schedule: "cron(0 9 L * ? *)", intervalSeconds: null, state: "NEVER_RAN", lastRun: null, lastSuccessAt: null, runsLast24h: 0, failuresLast24h: 0},
];

// 60 runs, newest first: the last run of each job among older ones.
const byStartDesc = (a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0);
const jobRuns = [
  ...jobs.filter(j => j.lastRun).map(j => j.lastRun),
  ...Array.from({length: 55}, (_, n) => {
    const failedRun = n % 9 === 0;
    const jobName = failedRun ? "outbox-dispatcher" : ["reminder-due-scan", "outbox-dispatcher", "usage-rollup"][n % 3];
    const startedAt = `2026-12-09T${pad(23 - Math.floor(n / 3))}:${pad(59 - (n % 3) * 15)}:00.000Z`;
    return run(`jr-${pad(n + 5)}`, jobName, failedRun ? "FAILED" : "SUCCEEDED", startedAt, {
      finishedAt: startedAt.replace(":00.000Z", ":09.000Z"), durationMs: 9000, recordsProcessed: n % 4 ? 12 + n : null, recordsFailed: failedRun ? 1 : 0,
      errorMessage: failedRun ? "ConnectionError: could not connect to the event bus" : null,
    });
  }),
].sort(byStartDesc);

const SECURITY_KINDS = [
  ["CLINIC_ACCESS_DENIED", "WARN", "A request for a clinic this user is not a member of was refused."],
  ["PERMISSION_DENIED", "WARN", "A request this user's role does not allow was refused."],
  ["NEW_DEVICE", "INFO", "First sign-in on a device not seen before."],
  ["ACCOUNT_INACTIVE", "ERROR", "A request from an inactive account was refused."],
];
const securityEvents = [
  {id: "se-00", occurredAt: "2026-12-10T09:12:00.000Z", eventType: "ROLE_CHANGED", severity: "WARN", userName: "Arjun Nambiar", clinicId: "c-a1", clinicName: "Lakeside Indiranagar", summary: "Role changed from MANAGER to CLINIC_ADMIN."},
  {id: "se-01", occurredAt: "2026-12-10T08:47:00.000Z", eventType: "ACCOUNT_INACTIVE", severity: "ERROR", userName: null, clinicId: null, clinicName: null, summary: "A request from an inactive account was refused."},
  ...Array.from({length: 38}, (_, n) => {
    const i = n + 2;
    const [eventType, severity, summary] = SECURITY_KINDS[i % SECURITY_KINDS.length];
    return {id: `se-${pad(i)}`, occurredAt: new Date(Date.UTC(2026, 11, 10, 8, 0) - i * 55 * 60000).toISOString(), eventType, severity, userName: i % 5 ? "Dr. Meera Pillai" : null, clinicId: i % 2 ? "c-a2" : "c-a1", clinicName: i % 2 ? "Lakeside Whitefield" : "Lakeside Indiranagar", summary};
  }),
];
const securitySummary = {
  organizationId: ORG_A, last24h: 14, warningsLast24h: 9,
  byType: [{eventType: "CLINIC_ACCESS_DENIED", count: 5}, {eventType: "PERMISSION_DENIED", count: 4}, {eventType: "NEW_DEVICE", count: 3}, {eventType: "ACCOUNT_INACTIVE", count: 1}, {eventType: "ROLE_CHANGED", count: 1}],
};


// ---- Phase 3: building organizations, migrations, backups and approvals ----
const FILES_TOTAL = 52;
const op = (id, kind, status, orgId, orgName, ring, requestedAt, more = {}) => ({
  id, kind, status, organizationId: orgId, organizationName: orgName, ring, step: null, filesApplied: 0, errorMessage: null,
  requestedByEmail: "engineer@fleet.test", requestedAt, startedAt: null, finishedAt: null, ...more,
});
const BUILD_FAILED = "12_clinics.sql, statement 4: relation \"clinic_groups\" does not exist";
const MIGRATE_FAILED = "51_reminder_snooze.sql, statement 2: column \"snoozed_until\" already exists";
// 32 operations, most recently requested first: the failed build of North Gate leads, then migrations.
const operations = [
  op("op-00", "PROVISION", "FAILED", ORG_B, "North Gate Animal Hospital", 2, "2026-12-10T08:00:00.000Z", {step: "Applying migration files", filesApplied: 11, errorMessage: BUILD_FAILED, requestedByEmail: "ops@fleet.test", startedAt: "2026-12-10T08:04:00.000Z", finishedAt: "2026-12-10T08:04:09.000Z"}),
  op("op-01", "MIGRATE", "FAILED", ORG_C, "Peepal Tree Pet Clinic", 1, "2026-12-09T22:00:00.000Z", {step: "Applying migration files", filesApplied: 0, errorMessage: MIGRATE_FAILED, startedAt: "2026-12-09T22:05:00.000Z", finishedAt: "2026-12-09T22:05:02.000Z"}),
  op("op-02", "MIGRATE", "SUCCEEDED", ORG_A, "Lakeside Veterinary Group", 0, "2026-12-09T21:00:00.000Z", {step: "Done", filesApplied: 1, startedAt: "2026-12-09T21:03:00.000Z", finishedAt: "2026-12-09T21:03:04.000Z"}),
  ...Array.from({length: 29}, (_, n) => op(`op-${pad(n + 3)}`, "MIGRATE", "SUCCEEDED", n % 2 ? ORG_C : ORG_A, n % 2 ? "Peepal Tree Pet Clinic" : "Lakeside Veterinary Group", n % 2 ? 1 : 0,
    `2026-11-${pad(28 - Math.floor(n / 2))}T21:${n % 2 ? "30" : "00"}:00.000Z`, {step: "Done", filesApplied: 1 + (n % 3), startedAt: `2026-11-${pad(28 - Math.floor(n / 2))}T21:${n % 2 ? "33" : "03"}:00.000Z`, finishedAt: `2026-11-${pad(28 - Math.floor(n / 2))}T21:${n % 2 ? "33" : "03"}:05.000Z`})),
];

const gate = (id, label, required, passed, detail = null) => ({id, label, required, passed, detail});
const gatesFor = (built, owner, more) => [
  gate("schema-built", "Schema built", true, built),
  gate("owner-invited", "Owner invited", true, more.invited, owner),
  gate("owner-signed-in", "Owner has signed in", true, more.signedIn),
  gate("first-clinic", "First clinic created", true, more.clinic, "The owner creates it in the clinic app."),
  gate("device-reported", "A device has reported in", false, more.device),
  gate("backup-taken", "A backup exists", false, more.backup),
  gate("medicines-loaded", "Medicines catalog loaded", false, more.medicines, "A new organization starts with no medicines."),
];
const provisioning = {
  [ORG_A]: {operation: null, gates: gatesFor(true, "owner@lakeside.test", {invited: true, signedIn: true, clinic: true, device: true, backup: true, medicines: true})},
  [ORG_B]: {operation: "op-00", gates: gatesFor(false, "dr.rao@northgate.test", {invited: false, signedIn: false, clinic: false, device: false, backup: false, medicines: false})},
  [ORG_C]: {operation: null, gates: gatesFor(true, null, {invited: false, signedIn: false, clinic: true, device: false, backup: true, medicines: false})},
};

const migrations = {
  filesTotal: FILES_TOTAL, newestFile: "51_reminder_snooze.sql",
  rings: [
    {ring: 0, organizationCount: 1, behindCount: 1, blockedReason: null},
    {ring: 1, organizationCount: 1, behindCount: 1, blockedReason: "Ring 0 is not finished: Lakeside Veterinary Group still behind."},
    {ring: 2, organizationCount: 0, behindCount: 0, blockedReason: null},
  ],
  organizations: [
    {organizationId: ORG_A, organizationName: "Lakeside Veterinary Group", schemaName: "org_lakeside", ring: 0, status: "LIVE", filesApplied: 50, filesPending: 2, baseline: true, lastAppliedAt: "2026-12-09T21:03:04.000Z", lastOperation: null},
    {organizationId: ORG_C, organizationName: "Peepal Tree Pet Clinic", schemaName: "org_peepal_tree", ring: 1, status: "SUSPENDED", filesApplied: 51, filesPending: 1, baseline: false, lastAppliedAt: "2026-11-28T21:33:05.000Z", lastOperation: null},
  ],
};
const emptyMigrations = {filesTotal: FILES_TOTAL, newestFile: "51_reminder_snooze.sql", rings: [0, 1, 2].map(ring => ({ring, organizationCount: 0, behindCount: 0, blockedReason: null})), organizations: []};

const backup = (id, status, startedAt, more = {}) => ({
  id, kind: "MANUAL", status, location: null, sizeBytes: null, sha256: null, tableCount: null, rowCount: null, errorMessage: null,
  startedAt, finishedAt: null, restoreTest: null, ...more,
});
const backups = {
  [ORG_A]: [
    backup("b-a1", "SUCCEEDED", "2026-12-09T20:00:00.000Z", {location: "s3://vetixa-backups-dev/org_lakeside/2026-12-09T20-00.dump", sizeBytes: 429916160, sha256: "9c1e44a0b7d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2", tableCount: 74, rowCount: 1284033, finishedAt: "2026-12-09T20:01:02.000Z",
      restoreTest: {id: "rt-a1", status: "PASSED", tablesCompared: 74, rowsCompared: 1284033, mismatches: 0, errorMessage: null, startedAt: "2026-12-09T20:05:00.000Z", finishedAt: "2026-12-09T20:09:40.000Z"}}),
    backup("b-a2", "FAILED", "2026-12-02T20:00:00.000Z", {errorMessage: "pg_dump: error: query was canceled due to statement timeout", finishedAt: "2026-12-02T20:15:00.000Z"}),
    backup("b-a3", "SUCCEEDED", "2026-11-25T20:00:00.000Z", {kind: "NIGHTLY", location: "s3://vetixa-backups-dev/org_lakeside/2026-11-25T20-00.dump", sizeBytes: 418381824, sha256: "1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e", tableCount: 74, rowCount: 1270110, finishedAt: "2026-11-25T20:01:00.000Z",
      restoreTest: {id: "rt-a3", status: "FAILED", tablesCompared: 74, rowsCompared: 1270108, mismatches: 2, errorMessage: "2 tables differ: visits, invoices", startedAt: "2026-11-25T20:05:00.000Z", finishedAt: "2026-11-25T20:10:00.000Z"}}),
  ],
  [ORG_C]: [
    backup("b-c1", "FAILED", "2026-12-08T20:00:00.000Z", {errorMessage: "Could not write to the backup bucket", finishedAt: "2026-12-08T20:00:30.000Z"}),
    backup("b-c2", "SUCCEEDED", "2026-09-30T20:00:00.000Z", {location: "s3://vetixa-backups-dev/org_peepal_tree/2026-09-30T20-00.dump", sizeBytes: 52428800, tableCount: 74, rowCount: 98012, finishedAt: "2026-09-30T20:00:40.000Z"}),
  ],
};

const approval = (id, action, status, orgId, orgName, requestedAt, more = {}) => ({
  id, action, status, organizationId: orgId, organizationName: orgName, backupId: null, reason: "", requestedByEmail: "second.engineer@fleet.test", requestedAt,
  decidedByEmail: null, decidedAt: null, decisionNote: null, executedAt: null,
  expiresAt: new Date(Date.parse(requestedAt) + 24 * 3600000).toISOString(), ...more,
});
const OLD_MILL = "9c4a5f6e-7d8c-4192-bdae-2f3a4b5c6d7e";
const approvals = [
  approval("ap-1", "DELETE_ORGANIZATION", "PENDING", ORG_C, "Peepal Tree Pet Clinic", "2026-12-10T07:00:00.000Z", {reason: "The owner closed the clinic and asked us to stop the account."}),
  approval("ap-2", "RESTORE_ORGANIZATION", "PENDING", ORG_A, "Lakeside Veterinary Group", "2026-12-10T06:30:00.000Z", {backupId: "b-a1", reason: "A bulk import on 9 Dec overwrote 300 patient records.", requestedByEmail: "engineer@fleet.test"}),
  approval("ap-3", "RESTORE_ORGANIZATION", "APPROVED", ORG_C, "Peepal Tree Pet Clinic", "2026-12-09T10:00:00.000Z", {backupId: "b-c2", reason: "Restore the September copy for the owner's records.", decidedByEmail: "engineer@fleet.test", decidedAt: "2026-12-09T11:00:00.000Z"}),
  approval("ap-4", "DELETE_ORGANIZATION", "EXECUTED", OLD_MILL, "Old Mill Vets", "2026-12-05T09:00:00.000Z", {reason: "Trial ended; the owner did not continue.", decidedByEmail: "engineer@fleet.test", decidedAt: "2026-12-05T10:00:00.000Z", decisionNote: "Checked with the owner by phone.", executedAt: "2026-12-05T10:00:00.000Z"}),
  approval("ap-5", "RESTORE_ORGANIZATION", "REJECTED", ORG_A, "Lakeside Veterinary Group", "2026-12-03T09:00:00.000Z", {backupId: "b-a3", reason: "Owner says yesterday's invoices are wrong.", decidedByEmail: "engineer@fleet.test", decidedAt: "2026-12-03T09:30:00.000Z", decisionNote: "The invoices were fixed in the app; no restore needed."}),
  approval("ap-6", "DELETE_ORGANIZATION", "EXPIRED", ORG_A, "Lakeside Veterinary Group", "2026-11-20T09:00:00.000Z", {reason: "Asked by mistake during a test of the form."}),
];

const summaryA = summaryOf(ORG_A, devices);
const overview = {
  generatedAt: "2026-12-10T09:46:00.000Z",
  organizationCount: 3, clinicCount: 5, staffCount: 43,
  deviceCount: summaryA.deviceCount, failingDeviceCount: summaryA.failingCount, silentDeviceCount: summaryA.silentCount,
  pendingChanges: summaryA.pendingChanges, failedChanges: summaryA.failedChanges,
  jobCount: jobs.length, unhealthyJobCount: 4, securityWarningsLast24h: 9, deadLetterMessages: 2,
  versions: summaryA.versions,
  organizations: [
    {id: ORG_A, name: "Lakeside Veterinary Group", code: "lakeside", clinicCount: 4, staffCount: 37, deviceCount: summaryA.deviceCount, failingDeviceCount: summaryA.failingCount, silentDeviceCount: summaryA.silentCount, pendingChanges: summaryA.pendingChanges, failedChanges: summaryA.failedChanges, securityWarningsLast24h: 9, lastActivityAt: "2026-12-10T09:41:07.000Z"},
    {id: ORG_B, name: "North Gate Animal Hospital", code: "NORTH-GATE", clinicCount: 0, staffCount: 0, deviceCount: 0, failingDeviceCount: 0, silentDeviceCount: 0, pendingChanges: 0, failedChanges: 0, securityWarningsLast24h: 0, lastActivityAt: null},
    {id: ORG_C, name: "Peepal Tree Pet Clinic", code: "peepal_tree", clinicCount: 1, staffCount: 6, deviceCount: 0, failingDeviceCount: 0, silentDeviceCount: 0, pendingChanges: 0, failedChanges: 0, securityWarningsLast24h: 0, lastActivityAt: "2026-10-02T12:00:00.000Z"},
  ],
};
const emptyOverview = {
  generatedAt: "2026-12-10T09:46:00.000Z", organizationCount: 0, clinicCount: 0, staffCount: 0, deviceCount: 0, failingDeviceCount: 0, silentDeviceCount: 0,
  pendingChanges: 0, failedChanges: 0, jobCount: 0, unhealthyJobCount: 0, securityWarningsLast24h: 0, deadLetterMessages: null, versions: [], organizations: [],
};

// A fresh, mutable copy of everything, so one test cannot leak into the next.
// What the API answers for an organization whose devices have reported nothing.
export const summaryFor = (organizationId, rows = []) => summaryOf(organizationId, rows);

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
    overview: empty ? emptyOverview : overview,
    devices: {[ORG_A]: devices},
    syncFailures: {[ORG_A]: syncFailures},
    queues: empty ? unavailableQueues : queues,
    jobs: empty ? [] : jobs,
    jobRuns: empty ? [] : jobRuns,
    securitySummary: {[ORG_A]: securitySummary},
    securityEvents: {[ORG_A]: securityEvents},
    filesTotal: FILES_TOTAL,
    operations: empty ? [] : operations,
    provisioning,
    migrations: empty ? emptyMigrations : migrations,
    backups: empty ? {} : backups,
    approvals: empty ? [] : approvals,
  }));
}
