// Each wired repository: an SDL-shaped answer in, the page model out. The fixture API validates every request.
import test from "node:test";
import assert from "node:assert/strict";
import {useFixtureApi, useSampleMode} from "./support/withFixtureApi.js";
import {FIXTURE_ORG} from "./fixtures/fleetFixtures.js";
import {organizationsRepository} from "../src/features/organizations/infrastructure/organizations.repository.js";
import {orgDetailRepository} from "../src/features/org-detail/infrastructure/org-detail.repository.js";
import {auditRepository} from "../src/features/audit/infrastructure/audit.repository.js";
import {referenceDataRepository} from "../src/features/reference-data/infrastructure/reference-data.repository.js";
import {appReleasesRepository} from "../src/features/app-releases/infrastructure/app-releases.repository.js";
import {settingsRepository} from "../src/features/settings/infrastructure/settings.repository.js";
import {meRepository} from "../src/shared/infrastructure/me.repository.js";
import {toApiFilter, EMPTY_FILTER} from "../src/features/audit/domain/audit.rules.js";

test("organizations: one row per organization, with only what the API returns", async () => {
  useFixtureApi();
  const page = await organizationsRepository.load();
  assert.equal(page.source, "api");
  assert.equal(page.total, 3);
  assert.deepEqual(page.rows[0], {
    id: FIXTURE_ORG.id, name: "Lakeside Veterinary Group", mark: "LV", color: page.rows[0].color, schema: "org_lakeside", state: "live", route: "org-lakeside",
    groups: 2, clinics: 4, activeClinics: 3, staff: 37, clients: 5120, patients: 7344,
    createdAt: "2025-03-14T06:30:00.000Z", lastActivityAt: "2026-12-10T09:41:07.000Z",
  });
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
  for (const load of [organizationsRepository.load, auditRepository.load, appReleasesRepository.load, settingsRepository.load, () => referenceDataRepository.load(), () => orgDetailRepository.load("lakeside")]) {
    await assert.rejects(load(), e => e.kind === "api" && e.code === "INTERNAL" && e.requestId === "req_fixture");
  }
  useFixtureApi({fail: "network"});
  await assert.rejects(organizationsRepository.load(), e => e.kind === "network");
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
});
