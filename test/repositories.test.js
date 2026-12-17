// Each wired repository: an SDL-shaped answer in, the page model out. The fixture API validates every request.
import test from "node:test";
import assert from "node:assert/strict";
import {useFixtureApi, useSampleMode} from "./support/withFixtureApi.js";
import {FIXTURE_ORG} from "./fixtures/fleetFixtures.js";
import {organizationsRepository} from "../src/features/organizations/infrastructure/organizations.repository.js";
import {actionProblem} from "../src/shared/domain/actions.js";
import {approvalsRepository} from "../src/features/approvals/infrastructure/approvals.repository.js";
import {backupsRepository} from "../src/features/backups/infrastructure/backups.repository.js";
import {releasesRepository} from "../src/features/releases/infrastructure/releases.repository.js";
import {provisioningRepository, toProvisionInput} from "../src/features/provisioning/infrastructure/provisioning.repository.js";
import {orgDetailRepository} from "../src/features/org-detail/infrastructure/org-detail.repository.js";
import {auditRepository} from "../src/features/audit/infrastructure/audit.repository.js";
import {referenceDataRepository} from "../src/features/reference-data/infrastructure/reference-data.repository.js";
import {appReleasesRepository} from "../src/features/app-releases/infrastructure/app-releases.repository.js";
import {settingsRepository} from "../src/features/settings/infrastructure/settings.repository.js";
import {meRepository} from "../src/shared/infrastructure/me.repository.js";
import {overviewRepository} from "../src/features/overview/infrastructure/overview.repository.js";
import {syncRepository} from "../src/features/sync/infrastructure/sync.repository.js";
import {jobsRepository} from "../src/features/jobs/infrastructure/jobs.repository.js";
import {securityEventsRepository} from "../src/features/security-events/infrastructure/security-events.repository.js";
import {toEventFilter, EMPTY_EVENT_FILTER} from "../src/features/security-events/domain/security-events.rules.js";
import {EMPTY_DEVICE_FILTER} from "../src/shared/domain/deviceState.js";
import {toApiFilter, EMPTY_FILTER} from "../src/features/audit/domain/audit.rules.js";
import {flagsRepository} from "../src/features/flags/infrastructure/flags.repository.js";
import {announcementsRepository} from "../src/features/announcements/infrastructure/announcements.repository.js";
import {dataRequestsRepository} from "../src/features/data-requests/infrastructure/data-requests.repository.js";
import {configurationRepository} from "../src/features/configuration/infrastructure/configuration.repository.js";
import {deviceThresholds} from "../src/shared/domain/deviceState.js";
import {subscriptionsRepository} from "../src/features/subscriptions/infrastructure/subscriptions.repository.js";
import {billingRepository} from "../src/features/billing/infrastructure/billing.repository.js";
import {usageRepository} from "../src/features/usage/infrastructure/usage.repository.js";

test("organizations: one row per organization, with only what the API returns", async () => {
  useFixtureApi();
  const page = await organizationsRepository.load();
  assert.equal(page.source, "api");
  assert.equal(page.total, 3);
  assert.deepEqual(page.rows[0], {
    id: FIXTURE_ORG.id, name: "Lakeside Veterinary Group", mark: "LV", color: page.rows[0].color, schema: "org_lakeside", state: "live", route: "org-lakeside",
    groups: 2, clinics: 4, activeClinics: 3, staff: 37, clients: 5120, patients: 7344,
    createdAt: "2025-03-14T06:30:00.000Z", lastActivityAt: "2026-12-10T09:41:07.000Z",
    status: "LIVE", ring: 0, owner: "owner@lakeside.test", schemaReady: true, liveAt: "2025-03-20T05:00:00.000Z", suspendedAt: null, suspendedReason: "",
  });
  assert.deepEqual([page.rows[2].status, page.rows[2].ring, page.rows[2].owner, page.rows[2].suspendedReason], ["SUSPENDED", 1, "", "Unpaid since August; the owner asked for time to settle"]);
  assert.equal(page.rows[1].schemaReady, false);
  assert.match(page.rows[0].color, /^#[0-9a-f]{6}$/);
  assert.deepEqual(page.rows.map(r => r.state), ["live", "provisioning", "suspended"]);
  assert.deepEqual(page.rows.map(r => r.route), ["org-lakeside", "org-northgate", "org-peepaltree"]);
  assert.equal(page.rows[1].lastActivityAt, null);
  for (const key of ["plan", "health", "uptime", "p95", "backlog", "storage", "version", "spark"]) assert.equal(key in page.rows[0], false, key);
});

test("organizations: none is an empty list, not an error", async () => {
  useFixtureApi({empty: true});
  assert.deepEqual(await organizationsRepository.load(), {source: "api", total: 0, rows: []});
});

test("organization detail: found by its route word, clinics under their groups", async () => {
  const api = useFixtureApi();
  const detail = await orgDetailRepository.load("lakeside");
  assert.equal(detail.source, "api");
  assert.equal(detail.org.id, FIXTURE_ORG.id);
  assert.equal(detail.org.schema, "org_lakeside");
  assert.deepEqual(detail.groups.map(g => [g.name, g.code, g.clinics.map(c => c.name)]), [
    ["Lakeside Vets", "LKV", ["Lakeside Indiranagar", "Lakeside Whitefield"]],
    ["Lakeside Exotics", "", ["Lakeside Exotics Kochi"]],
  ]);
  assert.deepEqual(detail.ungrouped.map(c => c.name), ["Lakeside Mobile Unit"]);
  assert.deepEqual(detail.clinics[0], {
    id: "c-a1", name: "Lakeside Indiranagar", code: "LKV-01", groupId: "g-a1", status: "ACTIVE", place: "Bengaluru, Karnataka",
    timeZone: "Asia/Kolkata", members: 14, pendingInvites: 2, createdAt: "2025-03-14T06:30:00.000Z",
  });
  assert.equal(detail.clinics[2].place, "Kochi");
  assert.deepEqual([detail.clinics[3].place, detail.clinics[3].timeZone, detail.clinics[3].code], ["", "", "LKV-M1"]);
  assert.equal(detail.pendingInvites, 3);
  assert.deepEqual(api.calls[1].variables, {id: FIXTURE_ORG.id});
});

test("organization detail: a code with punctuation is still one route word", async () => {
  useFixtureApi();
  assert.equal((await orgDetailRepository.load("northgate")).org.name, "North Gate Animal Hospital");
  assert.equal((await orgDetailRepository.load("peepaltree")).org.state, "suspended");
});

test("organization detail: an unknown route word is NOT_FOUND without asking for a detail", async () => {
  const api = useFixtureApi();
  await assert.rejects(orgDetailRepository.load("nosuchorg"), e => e.code === "NOT_FOUND" && /#org-nosuchorg/.test(e.message));
  assert.equal(api.calls.length, 1);
});

test("organization audit: pages of 25, following the cursor to the end", async () => {
  const api = useFixtureApi();
  const first = await orgDetailRepository.auditEvents(FIXTURE_ORG.id);
  assert.equal(first.items.length, 25);
  assert.deepEqual(api.calls[0].variables, {filter: {organizationId: FIXTURE_ORG.id}, page: {limit: 25}});
  const second = await orgDetailRepository.auditEvents(FIXTURE_ORG.id, first.nextCursor);
  const third = await orgDetailRepository.auditEvents(FIXTURE_ORG.id, second.nextCursor);
  assert.deepEqual([second.items.length, third.items.length, third.nextCursor], [25, 10, null]);
  assert.deepEqual(api.calls[1].variables.page, {limit: 25, cursor: first.nextCursor});
  assert.deepEqual(first.items[0], {
    id: "ae-00", occurredAt: "2026-12-10T18:59:00.000Z", clinic: "", actor: "", roles: [], action: "UPDATE", table: "visits",
    fields: ["status", "discharge_notes"], api: "", ok: false, requestId: "",
  });
  assert.deepEqual(first.items[1].roles, ["VET"]);
  assert.equal(first.items[1].requestId, "req_01a7c1");
});

test("audit and access: the organization picker and the team", async () => {
  useFixtureApi();
  const page = await auditRepository.load();
  assert.deepEqual(page.orgs[0], {id: FIXTURE_ORG.id, name: "Lakeside Veterinary Group"});
  assert.deepEqual(page.team.map(p => [p.name, p.roleLabel, p.active]), [
    ["Local Fleet Engineer", "Engineer", true], ["Nandini Rao", "Ops", true], ["Tarun Sethi", "Viewer", true], ["Former Colleague", "Ops", false],
  ]);
  assert.equal(page.team[2].lastSeenAt, null);
  assert.deepEqual(await auditRepository.clinics(FIXTURE_ORG.id), [
    {id: "c-a1", name: "Lakeside Indiranagar"}, {id: "c-a2", name: "Lakeside Whitefield"}, {id: "c-a3", name: "Lakeside Exotics Kochi"}, {id: "c-a4", name: "Lakeside Mobile Unit"},
  ]);
});

test("audit and access: only the filters the viewer set reach the API, in the API's own types", async () => {
  const api = useFixtureApi();
  const filter = toApiFilter(FIXTURE_ORG.id, {...EMPTY_FILTER, clinicId: "c-a1", action: "UPDATE", entityTable: " visits ", result: "failed", fromDay: "2026-12-01", toDay: "2026-12-31"});
  const page = await auditRepository.auditEvents(filter, null, 50);
  const sent = api.calls[0].variables.filter;
  assert.deepEqual(Object.keys(sent).sort(), ["action", "clinicId", "entityTable", "from", "organizationId", "success", "to"]);
  assert.equal(sent.entityTable, "visits");
  assert.equal(sent.success, false);
  assert.ok(Date.parse(sent.from) < Date.parse(sent.to));
  assert.ok(page.items.every(e => e.action === "UPDATE" && e.table === "visits" && e.ok === false && e.clinic === "Lakeside Indiranagar"));

  await auditRepository.auditEvents(toApiFilter(FIXTURE_ORG.id, EMPTY_FILTER), null, 50);
  assert.deepEqual(api.calls[1].variables.filter, {organizationId: FIXTURE_ORG.id});
});

test("audit and access: the data-access log maps what the API returns and sends only its own filters", async () => {
  const api = useFixtureApi();
  const page = await auditRepository.dataAccessEvents(toApiFilter(FIXTURE_ORG.id, {...EMPTY_FILTER, action: "UPDATE", entityType: "patient", result: "ok"}), null, 50);
  assert.deepEqual(api.calls[0].variables.filter, {organizationId: FIXTURE_ORG.id, entityType: "patient"});
  assert.deepEqual(page.items.map(e => e.entity), ["patient", "patient"]);
  assert.deepEqual(page.items[0], {id: "da-1", occurredAt: "2026-12-09T11:05:00.000Z", clinic: "Lakeside Indiranagar", actor: "Dr. Meera Pillai", entity: "patient", access: "VIEW", purpose: "Treatment", ok: true, requestId: "req_da1"});
  assert.equal(page.items[1].actor, "");
});

test("audit and access: Fleet activity, with the role as a label", async () => {
  useFixtureApi();
  const page = await auditRepository.activity(null, 2);
  assert.equal(page.items.length, 2);
  assert.deepEqual(page.items[0], {id: "act-1", occurredAt: "2026-12-10T08:00:00.000Z", actor: "engineer@fleet.test", role: "Engineer", action: "preferences.save", target: "own console settings", organizationId: null, reason: "", ok: true});
  const rest = await auditRepository.activity(page.nextCursor, 2);
  assert.deepEqual([rest.items.length, rest.nextCursor, rest.items[0].ok], [1, null, false]);
});

test("reference data: datasets with their counts, and pending requests as suggestions", async () => {
  const api = useFixtureApi();
  const page = await referenceDataRepository.load();
  assert.equal(page.organizationId, FIXTURE_ORG.id, "defaults to the first organization");
  assert.equal(api.calls.length, 2);
  assert.deepEqual(page.datasets[0], {id: "breeds", name: "Breeds", rows: 412, clinicAdded: 9, changedAt: "2026-12-07T05:00:00.000Z"});
  assert.equal(page.datasets[2].changedAt, null);
  assert.equal(page.pendingCount, 3);
  assert.deepEqual(page.suggestions.map(s => [s.kind, s.name, s.code, s.from]), [
    ["BREED", "Rajapalayam", "", "Lakeside Indiranagar · Dr. Meera Pillai"],
    ["MEDICINE", "Maropitant 16 mg", "MRP-16", "Lakeside Whitefield"],
    ["ALLERGEN", "Chicken protein", "", "Arjun Nambiar"],
  ]);
  assert.deepEqual(page.draft, [], "no draft or version is invented");
  assert.equal(page.orgs.length, 3);
});

test("reference data: a chosen organization is asked for by id; no organizations is an empty page", async () => {
  const api = useFixtureApi();
  const other = api.fixtures.organizations[1].id;
  const page = await referenceDataRepository.load(other);
  assert.deepEqual(api.calls[0].variables, {id: other});
  assert.deepEqual([page.organizationId, page.datasets.length, page.pendingCount], [other, 0, 0]);
  useFixtureApi({empty: true});
  const none = await referenceDataRepository.load();
  assert.deepEqual([none.orgs.length, none.organizationId, none.datasets.length], [0, "", 0]);
});

test("app releases: per channel the latest build and the revoked versions", async () => {
  useFixtureApi();
  const page = await appReleasesRepository.load();
  assert.equal(page.available, true);
  assert.deepEqual(page.channels.map(c => c.key), ["windows/stable", "windows/beta", "android/stable"]);
  assert.deepEqual(page.channels[0].latest, {
    version: "5.2.1", releasedAt: "2026-12-07T05:00:00.000Z", mandatory: false, minSupported: "5.1.0", rollout: 100, notes: "Fixes prescription print margins",
    notesUrl: "https://example.test/notes/5.2.1", fileName: "Vetixa-5.2.1-win-x64.msix", sizeBytes: 88080384,
    sha256: "41be0f5a9c2d7e8813a6b4c5d6e7f80912a3b4c5d6e7f8091a2b3c4d5e6f07c2", signed: true, gitCommit: "9f2c1e41a7b3c5d6e7f8091a2b3c4d5e6f708192",
  });
  assert.deepEqual(page.channels[0].revoked, [{version: "5.1.3", revokedAt: "2026-10-22T05:00:00.000Z", reason: "Crash when printing a prescription"}, {version: "5.0.9", revokedAt: null, reason: ""}]);
  const beta = page.channels[1].latest;
  assert.deepEqual([beta.mandatory, beta.rollout, beta.minSupported, beta.sizeBytes, beta.signed, beta.releasedAt], [true, 10, "", null, null, null]);
  assert.equal(page.channels[2].latest, null);
});

test("app releases: an unavailable feed carries its reason and no channels", async () => {
  useFixtureApi({empty: true});
  assert.deepEqual(await appReleasesRepository.load(), {source: "api", available: false, unavailableReason: "The release bucket is not readable from the local API.", channels: []});
});

test("console settings: the person, their parsed preferences and the team", async () => {
  useFixtureApi();
  const page = await settingsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.me, {id: "t-1", email: "engineer@fleet.test", displayName: "Local Fleet Engineer", role: "ENGINEER", stage: "dev", preferences: {rows: "100", futureKey: "kept"}});
  assert.equal(page.team.length, 4);
});

test("console settings: preferences are sent as one JSON string and read back parsed", async () => {
  const api = useFixtureApi();
  const me = await settingsRepository.savePreferences({rows: "25", futureKey: "kept"});
  assert.equal(api.calls[0].variables.preferences, "{\"rows\":\"25\",\"futureKey\":\"kept\"}");
  assert.deepEqual(me.preferences, {rows: "25", futureKey: "kept"});
  assert.deepEqual((await meRepository.load()).preferences, {rows: "25", futureKey: "kept"});
});

test("me: preferences that are missing or not an object read as none", async () => {
  const api = useFixtureApi();
  for (const stored of [null, "", "[1,2]", "\"text\"", "{broken"]) {
    api.fixtures.me.preferences = stored;
    assert.deepEqual((await meRepository.load()).preferences, {}, String(stored));
  }
});

test("an API refusal reaches the caller as it is", async () => {
  useFixtureApi({fail: "graphql"});
  const id = FIXTURE_ORG.id;
  const loads = [
    organizationsRepository.load, auditRepository.load, appReleasesRepository.load, settingsRepository.load, () => referenceDataRepository.load(), () => orgDetailRepository.load("lakeside"),
    overviewRepository.load, appReleasesRepository.deviceVersions, syncRepository.load, jobsRepository.load, securityEventsRepository.load,
    () => syncRepository.summary(id), () => syncRepository.clinics(id), () => syncRepository.devices(id, EMPTY_DEVICE_FILTER, null), () => syncRepository.failures(id, null), syncRepository.queues,
    () => jobsRepository.runs({}, null), () => securityEventsRepository.summary(id), () => securityEventsRepository.events({organizationId: id}, null),
    () => orgDetailRepository.syncSummary(id), () => orgDetailRepository.devices(id, EMPTY_DEVICE_FILTER, null), () => orgDetailRepository.syncFailures(id, null),
  ];
  for (const load of loads) {
    await assert.rejects(load(), e => e.kind === "api" && e.code === "INTERNAL" && e.requestId === "req_fixture");
  }
  useFixtureApi({fail: "network"});
  await assert.rejects(organizationsRepository.load(), e => e.kind === "network");
  for (const load of [overviewRepository.load, syncRepository.queues, jobsRepository.load, () => securityEventsRepository.summary(id)]) await assert.rejects(load(), e => e.kind === "network");
});

test("sample mode: every wired repository answers from sample data and makes no request", async () => {
  useSampleMode();
  const orgs = await organizationsRepository.load();
  assert.equal(orgs.source, "sample");
  assert.ok(orgs.rows.length > 0);
  const detail = await orgDetailRepository.load("harborview");
  assert.equal(detail.source, "sample");
  assert.equal(detail.org.name, "Harborview Pet Care");
  assert.equal((await auditRepository.load()).source, "sample");
  assert.ok((await auditRepository.auditEvents({organizationId: "x"}, null, 50)).items.length > 0);
  assert.ok((await auditRepository.dataAccessEvents({organizationId: "x"}, null, 50)).items.length > 0);
  assert.ok((await auditRepository.activity()).items.length > 0);
  assert.equal((await referenceDataRepository.load()).source, "sample");
  assert.equal((await appReleasesRepository.load()).source, "sample");
  const settings = await settingsRepository.load();
  assert.equal(settings.source, "sample");
  assert.deepEqual((await settingsRepository.savePreferences({rows: "25"})).preferences, {rows: "25"});
  const overview = await overviewRepository.load();
  assert.equal(overview.source, "sample");
  assert.ok(overview.ORGS.length > 0 && overview.KPIS.length > 0);
  const sync = await syncRepository.load();
  assert.equal(sync.source, "sample");
  assert.ok(sync.DEVICES.length > 0);
  const jobs = await jobsRepository.load();
  assert.equal(jobs.source, "sample");
  assert.ok(jobs.JOBS.length > 0 && jobs.NEXT.length > 0);
  const security = await securityEventsRepository.load();
  assert.equal(security.source, "sample");
  assert.ok(security.EVENTS.length > 0 && security.THRESHOLDS.length > 0);
});

test("sample mode makes no request at all", async () => {
  const api = useFixtureApi();
  useSampleMode();
  await Promise.all([overviewRepository.load(), syncRepository.load(), jobsRepository.load(), securityEventsRepository.load()]);
  assert.equal(api.calls.length, 0);
});

// ---- Phase 2: telemetry ----

test("fleet overview: the fleet's counts, one row per organization, versions in use", async () => {
  const api = useFixtureApi();
  const page = await overviewRepository.load();
  assert.equal(api.calls.length, 1, "one request for the whole page");
  assert.equal(page.source, "api");
  assert.equal(page.generatedAt, "2026-12-10T09:46:00.000Z");
  assert.deepEqual(page.totals, {organizations: 3, clinics: 5, staff: 43, devices: 32, failing: 5, silent: 5, pending: 293, failed: 11, jobs: 6, unhealthyJobs: 4, warnings: 9});
  assert.equal(page.deadLetters, 2);
  assert.deepEqual(page.versions, [
    {platform: "windows", version: "5.2.1", devices: 19}, {platform: "android", version: "5.0.9", devices: 1}, {platform: "windows", version: "5.1.4", devices: 6}, {platform: "android", version: "5.2.0", devices: 6},
  ]);
  assert.deepEqual(page.orgs[0], {
    id: FIXTURE_ORG.id, name: "Lakeside Veterinary Group", code: "lakeside", route: "org-lakeside", mark: "LV", color: page.orgs[0].color,
    clinics: 4, staff: 37, devices: 32, failing: 5, silent: 5, pending: 293, failed: 11, warnings: 9, lastActivityAt: "2026-12-10T09:41:07.000Z",
  });
  assert.deepEqual(page.orgs.map(o => o.route), ["org-lakeside", "org-northgate", "org-peepaltree"]);
  assert.deepEqual([page.orgs[1].devices, page.orgs[1].lastActivityAt], [0, null]);
  for (const key of ["plan", "uptime", "p95", "storage", "incidents", "health", "spark", "version"]) assert.equal(key in page.orgs[0], false, key);
});

test("fleet overview: no organizations is an empty page, and unread queues leave the dead-letter count unknown", async () => {
  useFixtureApi({empty: true});
  const page = await overviewRepository.load();
  assert.deepEqual([page.orgs, page.versions, page.totals.organizations, page.totals.devices, page.totals.jobs], [[], [], 0, 0, 0]);
  assert.equal(page.deadLetters, null, "null from the API stays unknown; it is never turned into zero");
  const api = useFixtureApi();
  api.fixtures.overview.deadLetterMessages = 0;
  assert.equal((await overviewRepository.load()).deadLetters, 0, "a real zero stays a zero");
});

test("app releases: devices on each version come from the fleet overview", async () => {
  const api = useFixtureApi();
  const page = await appReleasesRepository.deviceVersions();
  assert.deepEqual([page.generatedAt, page.devices, page.versions.length], ["2026-12-10T09:46:00.000Z", 32, 4]);
  assert.deepEqual(page.versions[0], {platform: "windows", version: "5.2.1", devices: 19});
  assert.match(api.calls[0].query, /overview/);
  useFixtureApi({empty: true});
  assert.deepEqual(await appReleasesRepository.deviceVersions(), {generatedAt: "2026-12-10T09:46:00.000Z", devices: 0, versions: []});
});

test("sync: the page starts from the organizations to pick from", async () => {
  useFixtureApi();
  const page = await syncRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.orgs.map(o => [o.name, o.slug]), [["Lakeside Veterinary Group", "lakeside"], ["North Gate Animal Hospital", "northgate"], ["Peepal Tree Pet Clinic", "peepaltree"]]);
  assert.equal(page.orgs[0].id, FIXTURE_ORG.id);
  assert.deepEqual((await syncRepository.clinics(FIXTURE_ORG.id)).slice(0, 2), [{id: "c-a1", name: "Lakeside Indiranagar"}, {id: "c-a2", name: "Lakeside Whitefield"}]);
  useFixtureApi({empty: true});
  assert.deepEqual(await syncRepository.load(), {source: "api", orgs: []});
});

test("sync: one organization's summary, as the API counted it", async () => {
  const api = useFixtureApi();
  const s = await syncRepository.summary(FIXTURE_ORG.id);
  assert.deepEqual(api.calls[0].variables, {id: FIXTURE_ORG.id});
  assert.deepEqual(s, {
    organizationId: FIXTURE_ORG.id, devices: 32, healthy: 18, behind: 4, failing: 5, silent: 5, pending: 293, failed: 11, lastHeartbeatAt: "2026-12-10T09:40:00.000Z",
    versions: [{platform: "windows", version: "5.2.1", devices: 19}, {platform: "android", version: "5.0.9", devices: 1}, {platform: "windows", version: "5.1.4", devices: 6}, {platform: "android", version: "5.2.0", devices: 6}],
  });
});

test("sync: an organization with no devices has a summary of zeros, no heartbeat, and empty lists", async () => {
  useFixtureApi();
  const other = (await syncRepository.load()).orgs[1].id;
  assert.deepEqual(await syncRepository.summary(other), {organizationId: other, devices: 0, healthy: 0, behind: 0, failing: 0, silent: 0, pending: 0, failed: 0, lastHeartbeatAt: null, versions: []});
  assert.deepEqual(await syncRepository.devices(other, EMPTY_DEVICE_FILTER, null), {items: [], nextCursor: null});
  assert.deepEqual(await syncRepository.failures(other, null), {items: [], nextCursor: null});
  assert.deepEqual(await orgDetailRepository.syncSummary(other), await syncRepository.summary(other));
  assert.deepEqual(await orgDetailRepository.devices(other, EMPTY_DEVICE_FILTER, null), {items: [], nextCursor: null});
  assert.deepEqual(await orgDetailRepository.syncFailures(other, null), {items: [], nextCursor: null});
});

test("sync: devices, pages of 25 following the cursor, with what a device did not report left empty", async () => {
  const api = useFixtureApi();
  const first = await syncRepository.devices(FIXTURE_ORG.id, EMPTY_DEVICE_FILTER, null);
  assert.deepEqual(api.calls[0].variables, {filter: {organizationId: FIXTURE_ORG.id}, page: {limit: 25}}, "an empty filter is not sent");
  assert.equal(first.items.length, 25);
  assert.deepEqual(first.items[0], {
    id: "dev-00", name: "Reception PC", platform: "windows", os: "Windows 11", version: "5.2.1", user: "Arjun Nambiar", clinicId: "c-a1", clinic: "Lakeside Indiranagar",
    state: "FAILING", pending: 41, failed: 3, lastPullAt: "2026-12-10T09:38:00.000Z", lastPushAt: "2026-12-10T06:02:00.000Z", errorCode: "ROW_VERSION_STALE", errorAt: "2026-12-10T09:38:00.000Z",
    firstSeenAt: "2025-03-20T05:00:00.000Z", lastSeenAt: "2026-12-10T09:40:00.000Z",
  });
  assert.deepEqual(first.items[1], {
    id: "dev-01", name: "", platform: "android", os: "", version: "5.0.9", user: "", clinicId: null, clinic: "", state: "SILENT", pending: 0, failed: 0,
    lastPullAt: null, lastPushAt: null, errorCode: "", errorAt: null, firstSeenAt: "2026-11-02T05:00:00.000Z", lastSeenAt: "2026-12-04T05:00:00.000Z",
  });
  const second = await syncRepository.devices(FIXTURE_ORG.id, EMPTY_DEVICE_FILTER, first.nextCursor);
  assert.deepEqual(api.calls[1].variables.page, {limit: 25, cursor: first.nextCursor});
  assert.deepEqual([second.items.length, second.nextCursor], [7, null]);
});

test("sync: the state, clinic and app version filters reach the API as the viewer set them", async () => {
  const api = useFixtureApi();
  const failing = await syncRepository.devices(FIXTURE_ORG.id, {...EMPTY_DEVICE_FILTER, state: "FAILING"}, null);
  assert.deepEqual(api.calls[0].variables.filter, {organizationId: FIXTURE_ORG.id, state: "FAILING"});
  assert.deepEqual(failing.items.map(d => d.id), ["dev-00", "dev-06", "dev-14", "dev-22", "dev-30"]);
  assert.ok(failing.items.every(d => d.state === "FAILING"), "the state is the API's, as sent");
  const narrowed = await orgDetailRepository.devices(FIXTURE_ORG.id, {state: "FAILING", clinicId: "c-a2", appVersion: ""}, null);
  assert.deepEqual(api.calls[1].variables.filter, {organizationId: FIXTURE_ORG.id, clinicId: "c-a2", state: "FAILING"});
  assert.deepEqual(narrowed.items.map(d => d.id), ["dev-22"]);
  assert.equal((await syncRepository.devices(FIXTURE_ORG.id, {state: "", clinicId: "", appVersion: "5.1.4"}, null)).items.length, 6);
  assert.deepEqual(await syncRepository.devices(FIXTURE_ORG.id, {state: "HEALTHY", clinicId: "", appVersion: "5.0.9"}, null), {items: [], nextCursor: null}, "a filter that matches nothing is an empty page");
});

test("sync: a change a device gave up on says the kind of change and why, never which record or its values", async () => {
  const api = useFixtureApi();
  const first = await syncRepository.failures(FIXTURE_ORG.id, null);
  assert.deepEqual(api.calls[0].variables, {id: FIXTURE_ORG.id, page: {limit: 25}});
  assert.deepEqual(first.items[0], {
    id: "sf-00", deviceId: "dev-00", device: "Reception PC", clinic: "Lakeside Indiranagar", user: "Arjun Nambiar", entity: "visit", operation: "UPDATE", errorCode: "ROW_VERSION_STALE", attempts: 8,
    firstFailedAt: "2026-12-10T06:02:00.000Z", lastFailedAt: "2026-12-10T09:38:00.000Z",
  });
  assert.deepEqual([first.items[1].device, first.items[1].clinic, first.items[1].user], ["", "", ""]);
  for (const row of first.items) for (const key of ["recordId", "entityId", "publicId", "payload", "values", "changes", "before", "after"]) assert.equal(key in row, false, key);
  assert.doesNotMatch(api.calls[0].query, /recordId|entityId|payload|values/);
  const rest = await orgDetailRepository.syncFailures(FIXTURE_ORG.id, first.nextCursor);
  assert.deepEqual([first.items.length, rest.items.length, rest.nextCursor], [25, 5, null]);
});

test("queues: one row per queue when they were read", async () => {
  useFixtureApi();
  const reading = await syncRepository.queues();
  assert.deepEqual([reading.available, reading.unavailableReason, reading.checkedAt], [true, "", "2026-12-10T09:45:00.000Z"]);
  assert.deepEqual(reading.queues, [
    {name: "notification-jobs", waiting: 37, inFlight: 4, delayed: 1, deadLetter: 2}, {name: "reminder-due", waiting: 0, inFlight: 0, delayed: 0, deadLetter: 0}, {name: "file-processing", waiting: 3, inFlight: 1, delayed: 0, deadLetter: 0},
  ]);
});

test("queues: an unavailable reading carries its reason and no rows, so no zero can be shown for a queue", async () => {
  const api = useFixtureApi({empty: true});
  assert.deepEqual(await syncRepository.queues(), {available: false, unavailableReason: "The local API has no queues to read.", checkedAt: null, queues: []});
  api.fixtures.queues = {available: false, unavailableReason: null, checkedAt: "2026-12-10T09:45:00.000Z", queues: [{name: "notification-jobs", waiting: 0, inFlight: 0, delayed: 0, deadLetter: 0}]};
  assert.deepEqual(await syncRepository.queues(), {available: false, unavailableReason: "", checkedAt: "2026-12-10T09:45:00.000Z", queues: []}, "rows sent with an unavailable reading are not kept");
  api.fixtures.queues = {available: true, unavailableReason: null, checkedAt: "2026-12-10T09:45:00.000Z", queues: []};
  assert.deepEqual((await syncRepository.queues()).queues, [], "read, and there are none");
});

test("jobs: each job with the API's state, its schedule as written, and its last run", async () => {
  const api = useFixtureApi();
  const page = await jobsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.jobs.map(j => [j.name, j.schedule, j.state]), [
    ["reminder-due-scan", "rate(15 minutes)", "OK"], ["outbox-dispatcher", "rate(1 minute)", "RUNNING"], ["nightly-schema-dump", "cron(30 0 * * ? *)", "FAILED"],
    ["tombstone-purge", "cron(0 4 ? * SUN *)", "LATE"], ["usage-rollup", "rate(1 hour)", "STUCK"], ["trial-expiry-check", "cron(0 9 L * ? *)", "NEVER_RAN"],
  ]);
  assert.deepEqual(page.jobs[0], {
    name: "reminder-due-scan", schedule: "rate(15 minutes)", state: "OK", lastSuccessAt: "2026-12-10T09:30:11.000Z", runs24h: 96, failures24h: 0,
    lastRun: {id: "jr-00", job: "reminder-due-scan", status: "SUCCEEDED", startedAt: "2026-12-10T09:30:00.000Z", finishedAt: "2026-12-10T09:30:11.000Z", durationMs: 11000, processed: 42, failed: 0, error: ""},
  });
  assert.equal(page.jobs[2].lastRun.error, "QueryCanceled: canceling statement due to statement timeout");
  assert.deepEqual(page.jobs[1].lastRun, {id: "jr-01", job: "outbox-dispatcher", status: "RUNNING", startedAt: "2026-12-10T09:44:00.000Z", finishedAt: null, durationMs: null, processed: null, failed: null, error: ""}, "a run still going has no end, no duration and no counts: unknown, not zero");
  assert.doesNotMatch(api.calls[0].query, /intervalSeconds/, "the state is the API's; Fleet does not ask for what it would need to work it out again");
});

test("jobs: a job that never ran has no last run and no last success", async () => {
  useFixtureApi();
  const never = (await jobsRepository.load()).jobs.find(j => j.state === "NEVER_RAN");
  assert.deepEqual(never, {name: "trial-expiry-check", schedule: "cron(0 9 L * ? *)", state: "NEVER_RAN", lastRun: null, lastSuccessAt: null, runs24h: 0, failures24h: 0});
});

test("jobs: no jobs is an empty list; no runs is an empty page", async () => {
  useFixtureApi({empty: true});
  assert.deepEqual(await jobsRepository.load(), {source: "api", jobs: []});
  assert.deepEqual(await jobsRepository.runs({jobName: "", status: ""}, null), {items: [], nextCursor: null});
});

test("job runs: pages of 25, and only the filters the viewer set reach the API", async () => {
  const api = useFixtureApi();
  const first = await jobsRepository.runs({jobName: "", status: ""}, null);
  assert.deepEqual(api.calls[0].variables, {page: {limit: 25}}, "with nothing chosen, no filter is sent at all");
  assert.deepEqual([first.items.length, first.items[0].id, first.nextCursor !== null], [25, "jr-01", true]);
  assert.deepEqual(first.items.map(r => r.startedAt), first.items.map(r => r.startedAt).sort().reverse(), "newest first, as the API sends them");
  const second = await jobsRepository.runs({jobName: "", status: ""}, first.nextCursor);
  const third = await jobsRepository.runs({jobName: "", status: ""}, second.nextCursor);
  assert.deepEqual([second.items.length, third.items.length, third.nextCursor], [25, 10, null]);
  const failed = await jobsRepository.runs({jobName: "outbox-dispatcher", status: "FAILED"}, null);
  assert.deepEqual(api.calls[3].variables, {filter: {jobName: "outbox-dispatcher", status: "FAILED"}, page: {limit: 25}});
  assert.equal(failed.items.length, 7);
  assert.ok(failed.items.every(r => r.job === "outbox-dispatcher" && r.status === "FAILED" && r.error));
  assert.equal((await jobsRepository.runs({jobName: "", status: "FAILED"}, null)).items.length, 8);
  assert.deepEqual(api.calls[4].variables.filter, {status: "FAILED"});
  assert.deepEqual(await jobsRepository.runs({jobName: "trial-expiry-check", status: ""}, null), {items: [], nextCursor: null});
});

test("security events: the page starts from the organizations; the summary is the API's counts", async () => {
  const api = useFixtureApi();
  const page = await securityEventsRepository.load();
  assert.equal(page.source, "api");
  assert.equal(page.orgs.length, 3);
  for (const key of ["EVENTS", "BY_ORG", "THRESHOLDS", "SE_KPIS"]) assert.equal(key in page, false, key);
  const summary = await securityEventsRepository.summary(FIXTURE_ORG.id);
  assert.deepEqual(api.calls[1].variables, {id: FIXTURE_ORG.id});
  assert.deepEqual(summary, {
    organizationId: FIXTURE_ORG.id, last24h: 14, warnings24h: 9,
    byType: [{type: "CLINIC_ACCESS_DENIED", count: 5}, {type: "PERMISSION_DENIED", count: 4}, {type: "NEW_DEVICE", count: 3}, {type: "ACCOUNT_INACTIVE", count: 1}, {type: "ROLE_CHANGED", count: 1}],
  });
  assert.deepEqual(await securityEventsRepository.summary(page.orgs[1].id), {organizationId: page.orgs[1].id, last24h: 0, warnings24h: 0, byType: []});
});

test("security events: paged, with the type, severity and time range the viewer chose", async () => {
  const api = useFixtureApi();
  const first = await securityEventsRepository.events(toEventFilter(FIXTURE_ORG.id, EMPTY_EVENT_FILTER), null);
  assert.deepEqual(api.calls[0].variables, {filter: {organizationId: FIXTURE_ORG.id}, page: {limit: 25}});
  assert.deepEqual(first.items[0], {id: "se-00", occurredAt: "2026-12-10T09:12:00.000Z", type: "ROLE_CHANGED", severity: "WARN", user: "Arjun Nambiar", clinic: "Lakeside Indiranagar", summary: "Role changed from MANAGER to CLINIC_ADMIN."});
  assert.deepEqual([first.items[1].user, first.items[1].clinic], ["", ""]);
  const rest = await securityEventsRepository.events(toEventFilter(FIXTURE_ORG.id, EMPTY_EVENT_FILTER), first.nextCursor);
  assert.deepEqual([first.items.length, rest.items.length, rest.nextCursor], [25, 15, null]);
  const errors = await securityEventsRepository.events(toEventFilter(FIXTURE_ORG.id, {...EMPTY_EVENT_FILTER, severity: "ERROR"}), null);
  assert.deepEqual(api.calls[2].variables.filter, {organizationId: FIXTURE_ORG.id, severity: "ERROR"});
  assert.equal(errors.items.length, 11);
  const typed = await securityEventsRepository.events(toEventFilter(FIXTURE_ORG.id, {...EMPTY_EVENT_FILTER, eventType: " ROLE_CHANGED "}), null);
  assert.deepEqual(api.calls[3].variables.filter, {organizationId: FIXTURE_ORG.id, eventType: "ROLE_CHANGED"});
  assert.deepEqual(typed.items.map(e => e.id), ["se-00"]);
  const ranged = await securityEventsRepository.events({organizationId: FIXTURE_ORG.id, eventType: "", severity: "", from: "2026-12-10T00:00:00.000Z", to: "2026-12-10T23:59:59.999Z"}, null);
  assert.deepEqual(api.calls[4].variables.filter, {organizationId: FIXTURE_ORG.id, from: "2026-12-10T00:00:00.000Z", to: "2026-12-10T23:59:59.999Z"});
  assert.equal(ranged.items.length, 9);
  assert.deepEqual(await securityEventsRepository.events({organizationId: FIXTURE_ORG.id, eventType: "NOTHING_LIKE_THIS"}, null), {items: [], nextCursor: null});
});

test("security events: an organization with none answers an empty page, not an error", async () => {
  useFixtureApi();
  const other = (await securityEventsRepository.load()).orgs[2].id;
  assert.deepEqual(await securityEventsRepository.events(toEventFilter(other, EMPTY_EVENT_FILTER), null), {items: [], nextCursor: null});
  useFixtureApi({empty: true});
  assert.deepEqual(await securityEventsRepository.load(), {source: "api", orgs: []});
});

test("an organization the API does not know is refused with NOT_FOUND, for every per-organization read", async () => {
  useFixtureApi();
  const missing = "00000000-0000-4000-8000-000000000000";
  for (const load of [() => syncRepository.summary(missing), () => syncRepository.devices(missing, EMPTY_DEVICE_FILTER, null), () => syncRepository.failures(missing, null), () => securityEventsRepository.summary(missing), () => securityEventsRepository.events({organizationId: missing}, null)]) {
    await assert.rejects(load(), e => e.kind === "api" && e.code === "NOT_FOUND");
  }
});

test("organizations: setting the ring answers with the organization's new row", async () => {
  const api = useFixtureApi();
  const row = await organizationsRepository.setRing(FIXTURE_ORG.id, 2);
  assert.equal(row.ring, 2);
  assert.equal(row.id, FIXTURE_ORG.id);
  assert.equal(row.route, "org-lakeside");
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: FIXTURE_ORG.id, ring: 2});
});

test("organizations: suspend and resume carry the reason and come back as the new row", async () => {
  useFixtureApi();
  const suspended = await organizationsRepository.suspend(FIXTURE_ORG.id, "Owner asked to pause the account");
  assert.deepEqual([suspended.status, suspended.state, suspended.suspendedReason], ["SUSPENDED", "suspended", "Owner asked to pause the account"]);
  const resumed = await organizationsRepository.resume(FIXTURE_ORG.id, "Owner paid the overdue invoice");
  assert.deepEqual([resumed.status, resumed.suspendedAt, resumed.suspendedReason], ["LIVE", null, ""]);
});

test("organizations: an old sign-in is refused with REAUTH_REQUIRED, which reads as sign in again", async () => {
  useFixtureApi({reauth: true});
  const error = await organizationsRepository.suspend(FIXTURE_ORG.id, "Owner asked to pause the account").then(() => null, e => e);
  assert.equal(error.code, "FORBIDDEN");
  assert.deepEqual(error.details, {reason: "REAUTH_REQUIRED"});
  assert.equal(actionProblem(error).title, "Sign in again to do this");
  assert.equal((await organizationsRepository.setRing(FIXTURE_ORG.id, 1)).ring, 1, "setting the ring does not need a fresh sign-in");
});

test("organizations: a role below the bar is refused, as the API does", async () => {
  useFixtureApi({role: "OPS"});
  const error = await organizationsRepository.setRing(FIXTURE_ORG.id, 1).then(() => null, e => e);
  assert.equal(error.code, "FORBIDDEN");
  assert.equal(actionProblem(error).title, "Your role does not allow this");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await organizationsRepository.suspend(FIXTURE_ORG.id, "a long enough reason").then(() => null, e => e)).code, "FORBIDDEN");
});

test("organizations: asking to delete makes a pending approval and leaves the organization as it is", async () => {
  useFixtureApi();
  const approval = await organizationsRepository.requestDelete(FIXTURE_ORG.id, "  The owner closed the practice  ");
  assert.deepEqual([approval.action, approval.status, approval.organizationId, approval.reason, approval.canDecide], ["DELETE_ORGANIZATION", "PENDING", FIXTURE_ORG.id, "The owner closed the practice", false]);
  assert.equal((await organizationsRepository.load()).rows[0].status, "LIVE");
  const again = await organizationsRepository.requestDelete(FIXTURE_ORG.id, "The owner closed the practice").then(() => null, e => e);
  assert.equal(again.code, "CONFLICT");
});

const ORG_B = "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c";

test("provisioning: the organizations to pick from, with their status and owner", async () => {
  useFixtureApi();
  const page = await provisioningRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.orgs.map(o => [o.name, o.status, o.owner]), [
    ["Lakeside Veterinary Group", "LIVE", "owner@lakeside.test"], ["North Gate Animal Hospital", "PROVISIONING", "dr.rao@northgate.test"], ["Peepal Tree Pet Clinic", "SUSPENDED", ""],
  ]);
  useSampleMode();
  assert.equal((await provisioningRepository.load()).source, "sample");
});

test("provisioning: a failed build, the database's message, and seven gates of which four are required", async () => {
  useFixtureApi();
  const p = await provisioningRepository.provisioning(ORG_B);
  assert.equal(p.organization.name, "North Gate Animal Hospital");
  assert.equal(p.organization.schemaReady, false);
  assert.deepEqual(p.operation, {
    id: "op-00", kind: "PROVISION", status: "FAILED", organizationId: ORG_B, organization: "North Gate Animal Hospital", ring: 2, step: "Applying migration files", filesApplied: 11,
    error: "12_clinics.sql, statement 4: relation \"clinic_groups\" does not exist", requestedBy: "ops@fleet.test", requestedAt: "2026-12-10T08:00:00.000Z",
    startedAt: "2026-12-10T08:04:00.000Z", finishedAt: "2026-12-10T08:04:09.000Z",
  });
  assert.equal(p.filesTotal, 52);
  assert.deepEqual(p.gates.filter(g => g.required).map(g => g.id), ["schema-built", "owner-invited", "owner-signed-in", "first-clinic"]);
  assert.deepEqual(p.gates.filter(g => !g.required).map(g => g.id), ["device-reported", "backup-taken", "medicines-loaded"]);
  assert.equal(p.gates[1].detail, "dr.rao@northgate.test");
  assert.equal(p.canGoLive, false);
  const lakeside = await provisioningRepository.provisioning(FIXTURE_ORG.id);
  assert.equal(lakeside.operation, null, "an organization Fleet did not build has no build");
});

test("provisioning: the form goes to the API trimmed, with the email in lower case and the ring as a number", async () => {
  const api = useFixtureApi();
  assert.deepEqual(toProvisionInput({name: " Brightwater Vets ", code: "brightwater", ownerName: " Sneha Iyer", ownerEmail: " Sneha@Brightwater.IN ", ring: "1"}),
    {name: "Brightwater Vets", code: "brightwater", ownerName: "Sneha Iyer", ownerEmail: "sneha@brightwater.in", ring: 1});
  const p = await provisioningRepository.provision({name: "Brightwater Vets", code: "brightwater", ownerName: "Sneha Iyer", ownerEmail: "sneha@brightwater.in", ring: "2"});
  assert.deepEqual([p.organization.name, p.organization.status, p.organization.schema, p.organization.ring, p.organization.schemaReady], ["Brightwater Vets", "PROVISIONING", "org_brightwater", 2, false]);
  assert.equal(p.operation.status, "QUEUED");
  assert.equal(p.canGoLive, false);
  const again = await provisioningRepository.provision({name: "Brightwater Again", code: "brightwater", ownerName: "Sneha Iyer", ownerEmail: "x@y.in", ring: "2"}).then(() => null, e => e);
  assert.equal(again.code, "CONFLICT");
  assert.ok(api.calls.every(c => !/schemaName/.test(JSON.stringify(c.variables))), "the schema name is the API's to choose");
});

test("provisioning: retry queues a new build; an Ops person may, a Viewer may not", async () => {
  useFixtureApi({role: "OPS"});
  const p = await provisioningRepository.retry(ORG_B);
  assert.equal(p.operation.status, "QUEUED");
  assert.equal((await provisioningRepository.retry(ORG_B).then(() => null, e => e)).code, "CONFLICT", "a second retry while one is queued is refused");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await provisioningRepository.retry(ORG_B).then(() => null, e => e)).code, "FORBIDDEN");
});

test("provisioning: inviting the owner answers the temporary password once; going live needs the required gates", async () => {
  const api = useFixtureApi();
  assert.equal((await provisioningRepository.inviteOwner(FIXTURE_ORG.id).then(() => null, e => e)).code, "CONFLICT", "a live owner resets their own password");
  assert.equal((await provisioningRepository.inviteOwner(ORG_B).then(() => null, e => e)).code, "CONFLICT", "no owner before the schema is built");
  const refused = await provisioningRepository.markLive(ORG_B).then(() => null, e => e);
  assert.equal(refused.code, "CONFLICT");
  assert.match(refused.message, /Not ready to go live: Schema built; Owner invited; Owner has signed in; First clinic created/);
  api.fixtures.organizations.find(o => o.id === ORG_B).schemaReady = true;
  assert.deepEqual(await provisioningRepository.inviteOwner(ORG_B), {organizationId: ORG_B, email: "dr.rao@northgate.test", password: "Fx7!tempPass-2026"});
});

test("operations: most recent first, 25 at a time, filtered by kind", async () => {
  const api = useFixtureApi();
  const first = await provisioningRepository.operations({kind: "MIGRATE"}, null);
  assert.equal(first.items.length, 25);
  assert.ok(first.items.every(o => o.kind === "MIGRATE"));
  assert.deepEqual(api.calls[0].variables, {filter: {kind: "MIGRATE"}, page: {limit: 25}});
  const second = await provisioningRepository.operations({kind: "MIGRATE"}, first.nextCursor);
  assert.equal(second.items.length, 6);
  assert.equal(second.nextCursor, null);
  await provisioningRepository.operations({kind: ""}, null);
  assert.deepEqual(api.calls[2].variables, {page: {limit: 25}}, "an empty filter is not sent");
});

test("migrations: the files, three rings, and one row per built schema with its newest migration", async () => {
  useFixtureApi();
  const m = await releasesRepository.load();
  assert.equal(m.source, "api");
  assert.deepEqual([m.filesTotal, m.newestFile], [52, "51_reminder_snooze.sql"]);
  assert.deepEqual(m.rings, [
    {ring: 0, organizations: 1, behind: 1, blockedReason: ""},
    {ring: 1, organizations: 1, behind: 1, blockedReason: "Ring 0 is not finished: Lakeside Veterinary Group still behind."},
    {ring: 2, organizations: 0, behind: 0, blockedReason: ""},
  ]);
  assert.deepEqual(m.schemas.map(x => [x.organization, x.schema, x.ring, x.applied, x.pending, x.baseline, x.lastOperation && x.lastOperation.status]), [
    ["Lakeside Veterinary Group", "org_lakeside", 0, 50, 2, true, "SUCCEEDED"],
    ["Peepal Tree Pet Clinic", "org_peepal_tree", 1, 51, 1, false, "FAILED"],
  ]);
  assert.match(m.schemas[1].lastOperation.error, /already exists/);
  assert.ok(!m.schemas.some(x => x.organization === "North Gate Animal Hospital"), "a schema that is not built is not listed");
  useSampleMode();
  assert.equal((await releasesRepository.load()).source, "sample");
});

test("migrations: running a ring queues one migration per organization behind; a ring behind an earlier one is refused", async () => {
  const api = useFixtureApi();
  const blocked = await releasesRepository.runRing(1, "Ship the reminder snooze column").then(() => null, e => e);
  assert.deepEqual([blocked.code, blocked.message], ["CONFLICT", "Ring 0 is not finished: Lakeside Veterinary Group still behind."]);
  const queued = await releasesRepository.runRing(0, "Ship the reminder snooze column");
  assert.deepEqual(queued.map(o => [o.kind, o.status, o.organization, o.ring]), [["MIGRATE", "QUEUED", "Lakeside Veterinary Group", 0]]);
  assert.deepEqual(api.calls.at(-1).variables, {ring: 0, reason: "Ship the reminder snooze column"});
  assert.equal((await releasesRepository.runRing(0, "Ship the reminder snooze column").then(() => null, e => e)).code, "CONFLICT", "nothing left to queue");
  assert.equal((await releasesRepository.operations(null)).items[0].status, "QUEUED");
});

test("migrations: Ops may not run a ring, and an old sign-in is refused", async () => {
  useFixtureApi({role: "OPS"});
  assert.equal((await releasesRepository.runRing(0, "Ship the reminder snooze column").then(() => null, e => e)).code, "FORBIDDEN");
  useFixtureApi({reauth: true});
  const old = await releasesRepository.runRing(0, "Ship the reminder snooze column").then(() => null, e => e);
  assert.deepEqual(old.details, {reason: "REAUTH_REQUIRED"});
});

test("backups: one row per organization that holds data, with its newest backup and last passed restore test", async () => {
  useFixtureApi();
  const page = await backupsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.orgs.map(o => [o.organization, o.status, o.lastBackup && o.lastBackup.status, o.lastSuccessAt, o.lastPassedTestAt]), [
    ["Lakeside Veterinary Group", "LIVE", "SUCCEEDED", "2026-12-09T20:01:02.000Z", "2026-12-09T20:09:40.000Z"],
    ["Peepal Tree Pet Clinic", "SUSPENDED", "FAILED", "2026-09-30T20:00:40.000Z", null],
  ]);
  useFixtureApi({empty: true});
  assert.deepEqual(await backupsRepository.load(), {source: "api", orgs: []});
  useSampleMode();
  assert.equal((await backupsRepository.load()).source, "sample");
});

test("backups: an organization's backups, newest first, with sizes and counts as numbers and missing ones as null", async () => {
  useFixtureApi();
  const list = await backupsRepository.backups(FIXTURE_ORG.id);
  assert.deepEqual(list.map(b => [b.id, b.kind, b.status]), [["b-a1", "MANUAL", "SUCCEEDED"], ["b-a2", "MANUAL", "FAILED"], ["b-a3", "NIGHTLY", "SUCCEEDED"]]);
  assert.deepEqual([list[0].sizeBytes, list[0].tables, list[0].rows], [429916160, 74, 1284033]);
  assert.deepEqual(list[0].restoreTest, {id: "rt-a1", status: "PASSED", tables: 74, rows: 1284033, mismatches: 0, error: "", startedAt: "2026-12-09T20:05:00.000Z", finishedAt: "2026-12-09T20:09:40.000Z"});
  assert.deepEqual([list[1].sizeBytes, list[1].tables, list[1].location, list[1].restoreTest], [null, null, "", null]);
  assert.match(list[1].error, /statement timeout/);
  assert.equal(list[2].restoreTest.mismatches, 2);
});

test("backups: asking to restore needs a finished backup and makes a pending approval", async () => {
  const api = useFixtureApi();
  const ORG_C = "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d";
  const failed = await backupsRepository.requestRestore(ORG_C, "b-c1", "Restore the failed one please").then(() => null, e => e);
  assert.deepEqual([failed.code, failed.message], ["CONFLICT", "Only a finished backup can be restored."]);
  const approval = await backupsRepository.requestRestore(ORG_C, "b-c2", "The owner wants the September copy");
  assert.deepEqual([approval.action, approval.status, approval.backupId, approval.organization], ["RESTORE_ORGANIZATION", "PENDING", "b-c2", "Peepal Tree Pet Clinic"]);
  assert.deepEqual(api.calls.at(-1).variables.input, {action: "RESTORE_ORGANIZATION", organizationId: ORG_C, reason: "The owner wants the September copy", backupId: "b-c2"});
  const open = await backupsRepository.requestRestore(FIXTURE_ORG.id, "b-a3", "The owner wants the 25 November copy").then(() => null, e => e);
  assert.deepEqual([open.code, open.message], ["CONFLICT", "There is already an open request for this on that organization."]);
  useFixtureApi({role: "OPS"});
  assert.equal((await backupsRepository.requestRestore(ORG_C, "b-c2", "The owner wants it back").then(() => null, e => e)).code, "FORBIDDEN");
});

test("approvals: every request, newest first; only an Engineer who did not ask can decide one", async () => {
  useFixtureApi();
  const page = await approvalsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.approvals.map(a => [a.id, a.status, a.canDecide]), [
    ["ap-1", "PENDING", true], ["ap-2", "PENDING", false], ["ap-3", "APPROVED", false], ["ap-4", "EXECUTED", false], ["ap-5", "REJECTED", false], ["ap-6", "EXPIRED", false],
  ]);
  assert.deepEqual(page.approvals[1], {
    id: "ap-2", action: "RESTORE_ORGANIZATION", status: "PENDING", organizationId: FIXTURE_ORG.id, organization: "Lakeside Veterinary Group", backupId: "b-a1",
    reason: "A bulk import on 9 Dec overwrote 300 patient records.", requestedBy: "engineer@fleet.test", requestedAt: "2026-12-10T06:30:00.000Z",
    decidedBy: "", decidedAt: null, note: "", executedAt: null, expiresAt: "2026-12-11T06:30:00.000Z", canDecide: false,
  });
  useFixtureApi({role: "OPS"});
  assert.ok((await approvalsRepository.load()).approvals.every(a => !a.canDecide), "an Ops person can decide nothing");
});

test("approvals: approving a deletion carries it out at once and the organization reads Deleted", async () => {
  const api = useFixtureApi();
  const decided = await approvalsRepository.decide("ap-1", true, "  Confirmed with the owner by phone  ");
  assert.deepEqual([decided.status, decided.decidedBy, decided.note, decided.canDecide], ["EXECUTED", "engineer@fleet.test", "Confirmed with the owner by phone", false]);
  assert.ok(decided.executedAt);
  assert.deepEqual(api.calls.at(-1).variables, {id: "ap-1", approve: true, note: "Confirmed with the owner by phone"});
  const orgs = await organizationsRepository.load();
  assert.equal(orgs.rows[2].state, "deleted");
  const again = await approvalsRepository.decide("ap-1", false, "").then(() => null, e => e);
  assert.equal(again.code, "CONFLICT");
  assert.equal(Object.keys(api.calls.at(-1).variables).includes("note"), false, "an empty note is not sent");
});

test("approvals: the person who asked cannot decide, a restore is only approved, and an old sign-in is refused", async () => {
  useFixtureApi();
  const own = await approvalsRepository.decide("ap-2", true, null).then(() => null, e => e);
  assert.deepEqual([own.code, own.details], ["FORBIDDEN", {reason: "SECOND_PERSON_REQUIRED"}]);
  assert.equal(actionProblem(own).title, "A second Engineer must decide this");
  useFixtureApi({reauth: true});
  assert.equal(actionProblem(await approvalsRepository.decide("ap-1", true, null).then(() => null, e => e)).title, "Sign in again to do this");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await approvalsRepository.decide("ap-1", false, null).then(() => null, e => e)).code, "FORBIDDEN");
});

test("approvals: asking to delete from the page, and the organizations to choose from", async () => {
  useFixtureApi();
  const choices = await approvalsRepository.organizations();
  assert.deepEqual(choices.map(o => [o.name, o.status]), [["Lakeside Veterinary Group", "LIVE"], ["North Gate Animal Hospital", "PROVISIONING"], ["Peepal Tree Pet Clinic", "SUSPENDED"]]);
  const asked = await approvalsRepository.requestDelete(ORG_B, "The trial ended and the owner left");
  assert.deepEqual([asked.action, asked.status, asked.organization], ["DELETE_ORGANIZATION", "PENDING", "North Gate Animal Hospital"]);
  useSampleMode();
  assert.equal((await approvalsRepository.load()).source, "sample");
});

// ---- Phase 4 ----
const ORG_A = FIXTURE_ORG.id;

test("flags: each flag with its kind, default, rollout ring, counts and overrides; archived ones only on request, marked", async () => {
  const api = useFixtureApi();
  const page = await flagsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.flags.map(f => f.key), ["ai_form_drafts", "reminder_sms", "visit_v2_flow"]);
  assert.deepEqual(page.flags[0], {
    key: "ai_form_drafts", description: "Voice to form draft during a visit", kind: "RELEASE", defaultEnabled: false, rolloutRing: null,
    enabledCount: 1, organizationCount: 3, archived: false,
    overrides: [{organizationId: ORG_A, organization: "Lakeside Veterinary Group", enabled: true, reason: "Trial agreed with the owner in writing", setBy: "engineer@fleet.test", setAt: "2026-12-07T06:00:00.000Z"}],
    createdBy: "engineer@fleet.test", createdAt: "2026-11-02T05:00:00.000Z", updatedAt: "2026-12-08T05:00:00.000Z",
  });
  assert.deepEqual([page.flags[2].rolloutRing, page.flags[2].enabledCount], [0, 1], "ring 0 turns it on for the one organization in ring 0");
  assert.deepEqual(api.calls.at(-1).variables, {includeArchived: false});
  const all = await flagsRepository.load(true);
  assert.deepEqual(all.flags.map(f => [f.key, f.archived]), [["ai_form_drafts", false], ["reminder_sms", false], ["visit_v2_flow", false], ["legacy_rx_sheet", true]]);
  useFixtureApi({empty: true});
  assert.deepEqual((await flagsRepository.load()).flags, []);
  useSampleMode();
  assert.equal((await flagsRepository.load()).source, "sample");
});

test("flags: an Engineer creates, changes, overrides and archives; the answer is the flag as it now stands", async () => {
  const api = useFixtureApi();
  const created = await flagsRepository.create({key: "uitest_new_flow", description: "A flow for the test", kind: "OPS", defaultEnabled: false, rolloutRing: 1});
  assert.deepEqual([created.key, created.rolloutRing, created.enabledCount, created.organizationCount], ["uitest_new_flow", 1, 2, 3]);
  const taken = await flagsRepository.create({key: "uitest_new_flow", description: "Again", kind: "OPS", defaultEnabled: false, rolloutRing: null}).then(() => null, e => e);
  assert.equal(taken.code, "CONFLICT");
  const changed = await flagsRepository.update("uitest_new_flow", {defaultEnabled: true, rolloutRing: -1});
  assert.deepEqual([changed.defaultEnabled, changed.rolloutRing, changed.enabledCount], [true, null, 3]);
  assert.deepEqual(api.calls.at(-1).variables, {key: "uitest_new_flow", change: {defaultEnabled: true, rolloutRing: -1}});
  const overridden = await flagsRepository.override("uitest_new_flow", ORG_A, false, "  The owner asked to wait a month  ");
  assert.deepEqual(overridden.overrides.map(o => [o.organization, o.enabled, o.reason]), [["Lakeside Veterinary Group", false, "The owner asked to wait a month"]]);
  assert.equal(overridden.enabledCount, 2);
  const removed = await flagsRepository.override("uitest_new_flow", ORG_A, null, "Back to the default now");
  assert.equal(removed.overrides.length, 0);
  assert.equal(api.calls.at(-1).variables.enabled, null, "null removes the override");
  const short = await flagsRepository.override("uitest_new_flow", ORG_A, true, "short").then(() => null, e => e);
  assert.equal(short.code, "VALIDATION_FAILED");
  const archived = await flagsRepository.archive("uitest_new_flow");
  assert.equal(archived.archived, true);
  assert.equal((await flagsRepository.update("uitest_new_flow", {defaultEnabled: false}).then(() => null, e => e)).code, "CONFLICT");
  useFixtureApi({role: "OPS"});
  assert.equal((await flagsRepository.create({key: "uitest_ops", description: "Ops may not", kind: "OPS", defaultEnabled: false, rolloutRing: null}).then(() => null, e => e)).code, "FORBIDDEN");
});

test("configuration: the four switches as the API states them, and the five settings with limits, who changed them and why", async () => {
  useFixtureApi();
  const start = await configurationRepository.load();
  assert.equal(start.source, "api");
  assert.equal(start.orgs.length, 3);
  const switches = await configurationRepository.switches();
  assert.deepEqual(switches.map(w => [w.key, w.enabled]), [["MAINTENANCE_BANNER", false], ["MIGRATIONS", true], ["OUTBOUND_REMINDERS", false], ["PROVISIONING", true]]);
  assert.deepEqual(switches[2], {key: "OUTBOUND_REMINDERS", enabled: false, message: "", reason: "The SMS provider is failing; holding reminders until it recovers", changedBy: "engineer@fleet.test", changedAt: "2026-12-10T08:15:00.000Z"});
  assert.deepEqual(switches[0], {key: "MAINTENANCE_BANNER", enabled: false, message: "", reason: "", changedBy: "", changedAt: null}, "never changed: no one, no time");
  const settings = await configurationRepository.settings();
  assert.deepEqual(settings.map(s => [s.key, s.value, s.defaultValue, s.overridable]), [["support.maxSessionMinutes", 60, 60, false], ["sync.silentAfterHours", 48, 72, true], ["sync.behindAfterMinutes", 60, 60, true],
    ["billing.restrictAfterDays", 30, 30, true], ["drain.maxHours", 72, 72, false]]);
  assert.deepEqual(settings[1], {
    key: "sync.silentAfterHours", label: "A device counts as silent after no report for", unit: "hours", min: 1, max: 720, defaultValue: 72, value: 48,
    usedBy: "Sync and queues, Fleet overview", overridable: true, reason: "Clinics open six days a week; three days hid a dead reception PC", changedBy: "engineer@fleet.test", changedAt: "2026-12-05T07:00:00.000Z",
    overrides: [{organizationId: ORG_A, organization: "Lakeside Veterinary Group", value: 24, reason: "A 24-hour hospital; we want to hear within a day", changedBy: "engineer@fleet.test", changedAt: "2026-12-06T07:00:00.000Z"}],
  });
  useSampleMode();
  assert.equal((await configurationRepository.load()).source, "sample");
});

test("configuration: the banner needs a message to go up; a switch needs an Engineer with a fresh sign-in and a reason", async () => {
  const api = useFixtureApi();
  const none = await configurationRepository.setSwitch("MAINTENANCE_BANNER", true, "Database upgrade tonight", "  ").then(() => null, e => e);
  assert.deepEqual([none.code, none.message], ["VALIDATION_FAILED", "Write the message the clinic app will show."]);
  assert.equal("message" in api.calls.at(-1).variables, false, "an empty message is not sent");
  const up = await configurationRepository.setSwitch("MAINTENANCE_BANNER", true, "Database upgrade tonight", " Back at 02:00. ");
  assert.deepEqual([up.enabled, up.message, up.reason, up.changedBy], [true, "Back at 02:00.", "Database upgrade tonight", "engineer@fleet.test"]);
  const paused = await configurationRepository.setSwitch("PROVISIONING", false, "No new organizations this week", "ignored for this switch");
  assert.deepEqual([paused.enabled, paused.message], [false, ""]);
  assert.equal("message" in api.calls.at(-1).variables, false, "only the banner carries a message");
  useFixtureApi({reauth: true});
  assert.equal(actionProblem(await configurationRepository.setSwitch("MIGRATIONS", false, "Pause for the incident", null).then(() => null, e => e)).title, "Sign in again to do this");
  useFixtureApi({role: "OPS"});
  assert.equal((await configurationRepository.setSwitch("MIGRATIONS", false, "Pause for the incident", null).then(() => null, e => e)).code, "FORBIDDEN");
});

test("configuration: a fleet value inside its limits, an organization's own value, and a setting that allows none", async () => {
  const api = useFixtureApi();
  const set = await configurationRepository.setSetting("sync.behindAfterMinutes", 90, "Rural clinics push less often");
  assert.deepEqual([set.value, set.reason], [90, "Rural clinics push less often"]);
  assert.equal((await configurationRepository.setSetting("sync.behindAfterMinutes", 2, "Too eager a value").then(() => null, e => e)).message, "Choose a value from 5 to 1440 minutes.");
  const own = await configurationRepository.setOverride("sync.behindAfterMinutes", ORG_A, 30, "A busy hospital wants to know sooner");
  assert.deepEqual(own.overrides.map(o => [o.organization, o.value]), [["Lakeside Veterinary Group", 30]]);
  const back = await configurationRepository.setOverride("sync.behindAfterMinutes", ORG_A, null, "Back to the fleet value");
  assert.deepEqual([back.overrides.length, api.calls.at(-1).variables.value], [0, null]);
  assert.equal((await configurationRepository.setOverride("support.maxSessionMinutes", ORG_A, 30, "Shorter for this one").then(() => null, e => e)).code, "CONFLICT");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await configurationRepository.setSetting("sync.behindAfterMinutes", 90, "Rural clinics push less often").then(() => null, e => e)).code, "FORBIDDEN");
});

test("the device thresholds come from the settings, read by sync, an organization and the overview", async () => {
  useFixtureApi();
  for (const settings of [await syncRepository.settings(), await orgDetailRepository.settings(), await overviewRepository.settings()]) {
    assert.deepEqual(deviceThresholds(settings, ORG_A), {silentAfterHours: 24, behindAfterMinutes: 60, silentOwn: true, behindOwn: false, overrides: 1});
    assert.deepEqual(deviceThresholds(settings, null).silentAfterHours, 48);
  }
});

test("announcements: newest first, with the audience as ids and the status the API worked out", async () => {
  useFixtureApi();
  const page = await announcementsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.announcements.map(a => [a.id, a.status]), [["an-5", "DRAFT"], ["an-4", "SCHEDULED"], ["an-3", "LIVE"], ["an-1", "WITHDRAWN"], ["an-2", "ENDED"]]);
  assert.deepEqual(page.announcements[1], {
    id: "an-4", kind: "WHATS_NEW", title: "Snooze a reminder from the visit screen", body: "Vets can now snooze a reminder for a day or a week without leaving the visit.",
    organizationIds: [ORG_A], ring: 0, roles: ["VET", "RECEPTIONIST"], startsAt: "2098-01-01T03:30:00.000Z", endsAt: "2099-01-01T00:00:00.000Z", status: "SCHEDULED",
    createdBy: "ops@fleet.test", publishedBy: "ops@fleet.test", publishedAt: "2026-12-09T05:00:00.000Z", createdAt: "2026-12-09T04:00:00.000Z",
  });
  assert.deepEqual([page.announcements[0].startsAt, page.announcements[0].publishedBy, page.announcements[0].ring], [null, "", null]);
  useFixtureApi({empty: true});
  assert.deepEqual((await announcementsRepository.load()).announcements, []);
  useSampleMode();
  assert.equal((await announcementsRepository.load()).source, "sample");
});

test("announcements: Ops writes a draft, changes it, publishes it and withdraws it; a Viewer may not", async () => {
  const api = useFixtureApi({role: "OPS"});
  const input = {kind: "NOTICE", title: "UI test notice", body: "Hello clinics", organizationIds: [], ring: null, roles: [], startsAt: null, endsAt: null};
  const draft = await announcementsRepository.create(input);
  assert.deepEqual([draft.status, draft.createdBy, draft.organizationIds, draft.roles], ["DRAFT", "engineer@fleet.test", [], []]);
  assert.deepEqual(api.calls.at(-1).variables, {input});
  assert.equal((await announcementsRepository.publish(draft.id).then(() => null, e => e)).message, "Only a draft with a start and an end still ahead can be published.");
  const timed = await announcementsRepository.update(draft.id, {...input, ring: 1, roles: ["VET"], startsAt: "2026-01-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z"});
  assert.deepEqual([timed.ring, timed.roles, timed.status], [1, ["VET"], "DRAFT"]);
  const published = await announcementsRepository.publish(draft.id);
  assert.deepEqual([published.status, published.publishedBy], ["LIVE", "engineer@fleet.test"]);
  assert.equal((await announcementsRepository.update(draft.id, input).then(() => null, e => e)).message, "Only a draft can be changed. Withdraw it and write a new one.");
  const gone = await announcementsRepository.withdraw(draft.id);
  assert.equal(gone.status, "WITHDRAWN");
  assert.equal((await announcementsRepository.withdraw(draft.id).then(() => null, e => e)).code, "CONFLICT");
  const badEnd = await announcementsRepository.create({...input, startsAt: "2098-01-02T00:00:00.000Z", endsAt: "2098-01-01T00:00:00.000Z"}).then(() => null, e => e);
  assert.equal(badEnd.code, "VALIDATION_FAILED");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await announcementsRepository.create(input).then(() => null, e => e)).code, "FORBIDDEN");
});

test("data requests: newest first, each with its reference, due date, overdue as the API decides, and its steps", async () => {
  const api = useFixtureApi();
  const page = await dataRequestsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.requests.map(r => [r.reference, r.status, r.overdue]), [["DR-0002", "WORKING", false], ["DR-0003", "VERIFYING", true], ["DR-0001", "DONE", false]]);
  assert.deepEqual(page.requests[1], {
    id: "dr-3", reference: "DR-0003", organizationId: ORG_A, organization: "Lakeside Veterinary Group", kind: "EXPORT", subject: "Pet owner, client 0c7e…",
    requestedBy: "Clinic admin, for the owner", receivedAt: "2026-11-20T04:30:00.000Z", dueAt: "2026-12-01T18:29:59.000Z", status: "VERIFYING", closedAt: null, overdue: true,
    events: [
      {status: "RECEIVED", note: "Asked by phone; the clinic admin is checking the owner's ID.", staff: "ops@fleet.test", at: "2026-11-20T05:00:00.000Z"},
      {status: "VERIFYING", note: "", staff: "ops@fleet.test", at: "2026-11-21T05:00:00.000Z"},
    ],
  });
  assert.deepEqual(api.calls.at(-1).variables, {}, "every request is read; the page filters by status itself");
  useFixtureApi({empty: true});
  assert.deepEqual((await dataRequestsRepository.load()).requests, []);
  useSampleMode();
  assert.equal((await dataRequestsRepository.load()).source, "sample");
});

test("data requests: Ops logs one and moves it on; closing is final; a Viewer may not", async () => {
  const api = useFixtureApi({role: "OPS"});
  const input = {organizationId: ORG_A, kind: "DELETE", subject: "Pet owner, client 4f2a…", requestedBy: "Clinic admin", receivedAt: "2026-12-10T00:00:00.000Z", dueAt: "2099-01-01T00:00:00.000Z"};
  const logged = await dataRequestsRepository.create(input);
  assert.deepEqual([logged.reference, logged.status, logged.overdue, logged.events.length], ["DR-0004", "RECEIVED", false, 1]);
  assert.deepEqual(api.calls.at(-1).variables, {input});
  const working = await dataRequestsRepository.move(logged.id, "WORKING", "  ");
  assert.deepEqual([working.status, working.closedAt, working.events.at(-1).note], ["WORKING", null, ""]);
  assert.equal("note" in api.calls.at(-1).variables, false, "an empty note is not sent");
  const done = await dataRequestsRepository.move(logged.id, "DONE", " Deleted and checked ");
  assert.deepEqual([done.status, !!done.closedAt, done.events.at(-1).note], ["DONE", true, "Deleted and checked"]);
  assert.equal((await dataRequestsRepository.move(logged.id, "WORKING", null).then(() => null, e => e)).message, "That request is closed.");
  const early = await dataRequestsRepository.create({...input, dueAt: "2026-12-01T00:00:00.000Z"}).then(() => null, e => e);
  assert.equal(early.code, "VALIDATION_FAILED");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await dataRequestsRepository.create(input).then(() => null, e => e)).code, "FORBIDDEN");
});

test("support sessions: newest first across organizations, or one organization's, with whether each is active", async () => {
  const api = useFixtureApi();
  const all = await auditRepository.sessions(null);
  assert.deepEqual(all.map(s => [s.id, s.active]), [["ss-4", true], ["ss-3", true], ["ss-2", false], ["ss-1", false]]);
  assert.deepEqual(all[2], {id: "ss-2", organizationId: ORG_A, organization: "Lakeside Veterinary Group", staff: "ops@fleet.test", reason: "A receptionist cannot see a client's patients",
    openedAt: "2026-12-08T10:00:00.000Z", expiresAt: "2026-12-08T10:30:00.000Z", closedAt: "2026-12-08T10:20:00.000Z", active: false, lookups: 3});
  assert.deepEqual(api.calls.at(-1).variables, {}, "no organization: every organization");
  const one = await orgDetailRepository.supportSessions(ORG_A);
  assert.deepEqual(one.map(s => s.id), ["ss-4", "ss-2"]);
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: ORG_A});
  assert.deepEqual((await auditRepository.supportOrganizations()).map(o => [o.name, o.schemaReady, o.status]), [["Lakeside Veterinary Group", true, "LIVE"], ["North Gate Animal Hospital", false, "PROVISIONING"], ["Peepal Tree Pet Clinic", true, "SUSPENDED"]]);
  assert.equal(await auditRepository.maxSessionMinutes(), 60);
});

test("support sessions: open with a reason within the longest allowed, look up a record, close; the API's refusals read plainly", async () => {
  useFixtureApi({role: "OPS"});
  const long = await auditRepository.open(ORG_A, "The owner says a reminder never went out", 90).then(() => null, e => e);
  assert.deepEqual([long.code, long.message], ["VALIDATION_FAILED", "A support session lasts at most 60 minutes."]);
  const unbuilt = await auditRepository.open("7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c", "Looking at the new organization", 15).then(() => null, e => e);
  assert.equal(unbuilt.code, "CONFLICT");
  const opened = await auditRepository.open(ORG_A, "  The owner says a reminder never went out  ", 15);
  assert.deepEqual([opened.active, opened.staff, opened.reason, opened.lookups], [true, "engineer@fleet.test", "The owner says a reminder never went out", 0]);
  assert.ok(Date.parse(opened.expiresAt) - Date.parse(opened.openedAt) <= 15 * 60000 + 1000);
  const found = await auditRepository.lookup(opened.id, "CLIENT", " 0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d ");
  assert.equal(found.found, true);
  assert.deepEqual(found.fields.slice(0, 3), [{label: "Name", value: "Anita Menon"}, {label: "Phone", value: "…4821"}, {label: "Email", value: "…l.in"}]);
  assert.deepEqual(found.fields.at(-1), {label: "Deleted", value: null});
  assert.deepEqual(found.changes[0], {at: "2026-12-09T11:10:00.000Z", action: "UPDATE", actor: "Arjun Nambiar", fields: ["phone", "preferred_channel"]});
  assert.equal(found.changes[1].actor, "", "an unknown actor is empty, not invented");
  const missing = await auditRepository.lookup(opened.id, "PATIENT", "0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d");
  assert.deepEqual([missing.found, missing.fields, missing.changes], [false, [], []]);
  const others = await auditRepository.lookup("ss-3", "CLIENT", "0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d").then(() => null, e => e);
  assert.equal(actionProblem(others).title, "Only the person who opened this session can use it");
  assert.equal(actionProblem(await auditRepository.close("ss-3").then(() => null, e => e)).title, "Only the person who opened this session can use it");
  const ended = await auditRepository.lookup("ss-1", "CLIENT", "0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d").then(() => null, e => e);
  assert.equal(actionProblem(ended).title, "This support session has ended");
  const closed = await auditRepository.close(opened.id);
  assert.deepEqual([closed.active, !!closed.closedAt, closed.lookups], [false, true, 2]);
  useFixtureApi({reauth: true});
  assert.equal(actionProblem(await auditRepository.open(ORG_A, "The owner says a reminder never went out", 15).then(() => null, e => e)).title, "Sign in again to do this");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await auditRepository.open(ORG_A, "The owner says a reminder never went out", 15).then(() => null, e => e)).code, "FORBIDDEN");
});

test("organization tabs: the active flags and the settings, and this organization's own values set from there", async () => {
  useFixtureApi();
  const flags = await orgDetailRepository.flags();
  assert.deepEqual(flags.map(f => [f.key, f.archived]), [["ai_form_drafts", false], ["reminder_sms", false], ["visit_v2_flow", false]]);
  const flag = await orgDetailRepository.flagOverride("visit_v2_flow", ORG_A, false, "The owner wants the old flow");
  assert.deepEqual(flag.overrides.map(o => [o.organizationId, o.enabled]), [[ORG_A, false]]);
  const setting = await orgDetailRepository.settingOverride("sync.behindAfterMinutes", ORG_A, 30, "A busy hospital wants to know sooner");
  assert.deepEqual(setting.overrides.map(o => [o.organizationId, o.value]), [[ORG_A, 30]]);
  useFixtureApi({role: "OPS"});
  assert.equal((await orgDetailRepository.flagOverride("visit_v2_flow", ORG_A, true, "Ops may not do this").then(() => null, e => e)).code, "FORBIDDEN");
});

// ---- Phase 5: subscriptions, invoices, usage ----
const ORG_C = "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d";
const dayFrom = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

test("subscriptions: one standing per organization, its subscription priced at the clinics active today, and the restriction worked out from the invoices", async () => {
  useFixtureApi();
  const page = await subscriptionsRepository.load();
  assert.equal(page.source, "api");
  assert.deepEqual(page.standings.map(s => [s.organization, s.slug]), [["Lakeside Veterinary Group", "lakeside"], ["North Gate Animal Hospital", "northgate"], ["Peepal Tree Pet Clinic", "peepaltree"]]);
  const [a, b, c] = page.standings;
  assert.deepEqual(a, {
    organizationId: ORG_A, organization: "Lakeside Veterinary Group", organizationStatus: "LIVE", slug: "lakeside",
    subscription: {organizationId: ORG_A, organization: "Lakeside Veterinary Group", pricePerClinicPaise: 150000, currency: "INR", startsOn: "2025-04-01", trialEndsOn: null, status: "ACTIVE",
      notes: "Agreed on a call with the owner in March", cancelledAt: null, cancelReason: "", activeClinics: 3, monthlyAmountPaise: 450000, createdBy: "ops@fleet.test", changedBy: null, updatedAt: "2026-11-02T06:00:00.000Z"},
    openInvoices: 1, openAmountPaise: 531000, overdueInvoices: 1, restrictAfterDays: 30, restrictedSince: null, suspendedAt: null,
  });
  assert.deepEqual([b.subscription.trialEndsOn, b.subscription.activeClinics, b.subscription.monthlyAmountPaise, b.openInvoices], ["2098-01-31", 0, 0, 0], "an organization being set up has no active clinics");
  assert.deepEqual([c.organizationStatus, c.overdueInvoices, c.restrictedSince, c.suspendedAt], ["SUSPENDED", 1, dayFrom(-45), "2026-10-03T06:00:00.000Z"], "75 days overdue: restricted since day 30");
  useSampleMode();
  const sample = await subscriptionsRepository.load();
  assert.equal(sample.source, "sample");
  assert.ok(sample.subs.length > 0);
});

test("subscriptions: Ops sets one up and cancels it with a reason; the API's rules on dates and reasons; a Viewer may not", async () => {
  const api = useFixtureApi({role: "OPS"});
  const set = await subscriptionsRepository.set(ORG_C, {pricePerClinicPaise: 180000, startsOn: "2027-01-01", trialEndsOn: null, notes: "Renewed after the call"});
  assert.deepEqual([set.pricePerClinicPaise, set.status, set.activeClinics, set.monthlyAmountPaise, set.notes], [180000, "ACTIVE", 0, 0, "Renewed after the call"]);
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: ORG_C, input: {pricePerClinicPaise: 180000, startsOn: "2027-01-01", trialEndsOn: null, notes: "Renewed after the call"}});
  const trial = await subscriptionsRepository.set(ORG_A, {pricePerClinicPaise: 150000, startsOn: "2027-01-10", trialEndsOn: "2027-01-01"}).then(() => null, e => e);
  assert.deepEqual([trial.code, trial.message], ["VALIDATION_FAILED", "The trial cannot end before the subscription starts."]);
  const short = await subscriptionsRepository.cancel(ORG_A, "too short").then(() => null, e => e);
  assert.equal(short.code, "VALIDATION_FAILED");
  const cancelled = await subscriptionsRepository.cancel(ORG_A, "The owner is closing the clinic");
  assert.deepEqual([cancelled.status, cancelled.cancelReason, cancelled.monthlyAmountPaise, !!cancelled.cancelledAt], ["CANCELLED", "The owner is closing the clinic", 0, true]);
  assert.equal((await subscriptionsRepository.cancel(ORG_A, "The owner is closing the clinic").then(() => null, e => e)).code, "CONFLICT", "only an active subscription is cancelled");
  const again = await subscriptionsRepository.set(ORG_A, {pricePerClinicPaise: 150000, startsOn: "2025-04-01", trialEndsOn: null});
  assert.deepEqual([again.status, again.cancelReason], ["ACTIVE", ""], "setting a cancelled subscription makes it active again");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await subscriptionsRepository.set(ORG_A, {pricePerClinicPaise: 1, startsOn: "2027-01-01", trialEndsOn: null}).then(() => null, e => e)).code, "FORBIDDEN");
});

test("billing: invoices newest first, amounts in paise, overdue days from the API, only the filters set are sent", async () => {
  const api = useFixtureApi();
  assert.deepEqual(await billingRepository.load(), {source: "api"});
  const all = await billingRepository.invoices({organizationId: "", status: ""});
  assert.deepEqual(api.calls.at(-1).variables, {});
  assert.deepEqual(all.map(i => [i.number, i.status, i.overdueDays]), [["VX/26-27/0042", "ISSUED", 12], ["VX/26-27/0031", "PAID", null], ["VX/26-27/0019", "VOID", null], ["VX/26-27/0007", "ISSUED", 75]]);
  assert.deepEqual(all[1], {
    id: "1a7b0c11-0000-4000-8000-000000000a02", organizationId: ORG_A, organization: "Lakeside Veterinary Group", number: "VX/26-27/0031", periodStart: "2026-10-01", periodEnd: "2026-10-31",
    clinicCount: 3, amountPaise: 450000, taxPaise: 81000, totalPaise: 531000, issuedOn: "2026-10-31", dueOn: "2026-11-15", status: "PAID", overdueDays: null, paidOn: "2026-11-12",
    reference: "UTR 4471 2290 1183", voidReason: "", createdBy: "ops@fleet.test", createdAt: "2026-11-02T06:00:00.000Z",
  });
  const open = await billingRepository.invoices({organizationId: ORG_A, status: "ISSUED"});
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: ORG_A, status: "ISSUED"});
  assert.deepEqual(open.map(i => i.number), ["VX/26-27/0042"]);
  assert.equal((await billingRepository.standings()).length, 3);
  useSampleMode();
  const sample = await billingRepository.load();
  assert.equal(sample.source, "sample");
  assert.ok(sample.invoices.length > 0);
});

test("billing: Ops records an invoice once, marks one paid, moves a due date and voids one; the API's rules hold", async () => {
  const api = useFixtureApi({role: "OPS"});
  const input = {organizationId: ORG_A, number: "UI-TEST-0001", periodStart: "2026-12-01", periodEnd: "2026-12-31", clinicCount: 3, amountPaise: 450000, taxPaise: 81000, issuedOn: dayFrom(0), dueOn: dayFrom(15)};
  const made = await billingRepository.record(input);
  assert.deepEqual([made.number, made.status, made.totalPaise, made.overdueDays, made.createdBy], ["UI-TEST-0001", "ISSUED", 531000, null, "engineer@fleet.test"]);
  assert.deepEqual(api.calls.at(-1).variables, {input});
  const twice = await billingRepository.record(input).then(() => null, e => e);
  assert.deepEqual([twice.code, twice.message], ["CONFLICT", "An invoice with that number is already recorded."]);
  const backwards = await billingRepository.record({...input, number: "UI-TEST-0002", dueOn: dayFrom(-1)}).then(() => null, e => e);
  assert.deepEqual([backwards.code, backwards.message], ["VALIDATION_FAILED", "The due date cannot be before the invoice was issued."]);
  const badDay = await billingRepository.record({...input, number: "UI-TEST-0003", issuedOn: "17/12/2026"}).then(() => null, e => e);
  assert.match(badDay.message, /must be a date like 2026-12-31/, "AppSync refuses a date that is not an AWSDate");
  // Peepal Tree is restricted by its invoice due 75 days ago; moving the due date lifts it.
  const restricted = "1a7b0c11-0000-4000-8000-000000000c01";
  assert.equal((await billingRepository.standings()).find(x => x.organizationId === ORG_C).restrictedSince, dayFrom(-45));
  const moved = await billingRepository.change("due", restricted, dayFrom(5), "Owner agreed to pay by the end of the week");
  assert.deepEqual([moved.dueOn, moved.overdueDays], [dayFrom(5), null]);
  assert.equal((await billingRepository.standings()).find(x => x.organizationId === ORG_C).restrictedSince, null);
  const before = await billingRepository.change("due", restricted, "2020-01-01", "Typed the wrong year").then(() => null, e => e);
  assert.equal(before.code, "VALIDATION_FAILED", "not to before the day it was issued");
  const paid = await billingRepository.change("paid", "1a7b0c11-0000-4000-8000-000000000a03", dayFrom(0), "  UTR 9921 0043  ");
  assert.deepEqual([paid.status, paid.paidOn, paid.reference, paid.overdueDays], ["PAID", dayFrom(0), "UTR 9921 0043", null]);
  assert.equal(api.calls.at(-1).variables.reference, "UTR 9921 0043");
  const again = await billingRepository.change("paid", "1a7b0c11-0000-4000-8000-000000000a03", dayFrom(0), "UTR 9921 0043").then(() => null, e => e);
  assert.deepEqual([again.code, again.message], ["CONFLICT", "Only an issued invoice can be changed."]);
  assert.equal((await billingRepository.change("void", made.id, "short").then(() => null, e => e)).code, "VALIDATION_FAILED");
  const voided = await billingRepository.change("void", made.id, "Raised by mistake for the check");
  assert.deepEqual([voided.status, voided.voidReason], ["VOID", "Raised by mistake for the check"]);
  assert.equal((await billingRepository.change("due", made.id, dayFrom(30), "Too late to move it now").then(() => null, e => e)).code, "CONFLICT", "a void invoice does not move");
  useFixtureApi({role: "VIEWER"});
  assert.equal((await billingRepository.record({...input, number: "UI-TEST-0009"}).then(() => null, e => e)).code, "FORBIDDEN");
  assert.equal((await billingRepository.change("void", restricted, "A Viewer may not void").then(() => null, e => e)).code, "FORBIDDEN");
});

test("usage: one row per built organization that is not deleted, counted now; one organization alone; nothing to count before its schema is built", async () => {
  const api = useFixtureApi();
  const page = await usageRepository.load();
  assert.equal(page.source, "api");
  const month = `${new Date().toISOString().slice(0, 7)}-01`;
  assert.deepEqual(page.rows, [
    {organizationId: ORG_A, organization: "Lakeside Veterinary Group", activeClinics: 3, seats: 34, storageBytes: 2684354560, monthStart: month, emails: 412, sms: 0, whatsapp: 0, slug: "lakeside"},
    {organizationId: ORG_C, organization: "Peepal Tree Pet Clinic", activeClinics: 0, seats: 6, storageBytes: 52428800, monthStart: month, emails: 0, sms: 0, whatsapp: 0, slug: "peepaltree"},
  ]);
  const one = await usageRepository.organization(ORG_C);
  assert.deepEqual([one.organization, one.seats], ["Peepal Tree Pet Clinic", 6]);
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: ORG_C});
  const unbuilt = await usageRepository.organization("7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c").then(() => null, e => e);
  assert.deepEqual([unbuilt.code, unbuilt.message], ["CONFLICT", "That organization has no data to count yet."]);
  useFixtureApi({empty: true});
  assert.deepEqual((await usageRepository.load()).rows, []);
  useSampleMode();
  const sample = await usageRepository.load();
  assert.equal(sample.source, "sample");
  assert.ok(sample.rows.length > 0 && sample.TOPUPS.length > 0);
});

test("organization tabs: this organization's standing, invoices and usage; a deleted one has no standing", async () => {
  const api = useFixtureApi({role: "OPS"});
  const standing = await orgDetailRepository.standing(ORG_C);
  assert.deepEqual([standing.organization, standing.restrictedSince, standing.subscription.pricePerClinicPaise], ["Peepal Tree Pet Clinic", dayFrom(-45), 120000]);
  const invoices = await orgDetailRepository.invoices(ORG_A);
  assert.deepEqual(api.calls.at(-1).variables, {organizationId: ORG_A});
  assert.deepEqual(invoices.map(i => i.number), ["VX/26-27/0042", "VX/26-27/0031", "VX/26-27/0019"]);
  assert.equal((await orgDetailRepository.usage(ORG_A)).emails, 412);
  const sub = await orgDetailRepository.setSubscription(ORG_A, {pricePerClinicPaise: 175000, startsOn: "2027-01-01", trialEndsOn: null});
  assert.deepEqual([sub.pricePerClinicPaise, sub.monthlyAmountPaise], [175000, 525000]);
  const made = await orgDetailRepository.recordInvoice({organizationId: ORG_A, number: "UI-TEST-0100", periodStart: "2026-12-01", periodEnd: "2026-12-31", clinicCount: 3, amountPaise: 525000, taxPaise: 94500, issuedOn: dayFrom(0), dueOn: dayFrom(10)});
  assert.equal((await orgDetailRepository.changeInvoice("void", made.id, "Recorded against the wrong month")).status, "VOID");
  api.fixtures.organizations[2].status = "DELETED";
  assert.equal(await orgDetailRepository.standing(ORG_C), null);
});
