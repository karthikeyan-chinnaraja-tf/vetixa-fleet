import test from "node:test";
import assert from "node:assert/strict";
import {orgSlug, orgRoute, findOrgBySlug, orgInitials, orgColor} from "../src/shared/domain/orgIdentity.js";
import {formatDate, formatDateTime, timeAgo, dayBoundary} from "../src/shared/domain/time.js";
import {roleLabel, initialsOf, FLEET_ROLES} from "../src/shared/domain/fleetRoles.js";
import {statusFromDaysLate, SUB_STATUS, LIFECYCLE} from "../src/shared/domain/subscription.js";
import {MODULES, menuFor, itemById, sectionOf} from "../src/shared/ui/shell/navigation.js";
import {toApiFilter, EMPTY_FILTER, teamKpis} from "../src/features/audit/domain/audit.rules.js";
import {resolvePreferences, PREFERENCES, ROLES, PERMISSIONS, can} from "../src/features/settings/domain/settings.rules.js";
import {stateChips, filterOrganizations, organizationTotals} from "../src/features/organizations/domain/organizations.rules.js";
import {rolloutLabel, sizeLabel, shortHash, channelLabel} from "../src/features/app-releases/domain/app-releases.rules.js";
import {referenceTotals} from "../src/features/reference-data/domain/reference-data.rules.js";
import {statusTone, statusLabel, WIRED_TABS} from "../src/features/org-detail/domain/org-detail.rules.js";

const ORGS = [
  {id: "6f1d2c3b-4a59-4e6f-8a7b-9c0d1e2f3a4b", code: "lakeside"},
  {id: "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c", code: "NORTH-GATE"},
  {id: "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d", code: "--"},
];

test("an organization's route is one plain word, with no slash or hyphen inside the word", () => {
  assert.equal(orgRoute(ORGS[0]), "org-lakeside");
  assert.equal(orgRoute(ORGS[1], "clinics"), "org-northgate-clinics");
  assert.equal(orgRoute(ORGS[1], "overview"), "org-northgate");
  assert.equal(orgSlug(ORGS[2]), "8b3f4e5d6c7b4081ac9d1e2f3a4b5c6d", "falls back to the id when the code has no usable characters");
  for (const o of ORGS) assert.match(orgSlug(o), /^[a-z0-9]+$/);
});

test("an organization is found again from its route word, by code first and then by id", () => {
  assert.equal(findOrgBySlug(ORGS, "northgate"), ORGS[1]);
  assert.equal(findOrgBySlug(ORGS, "8b3f4e5d6c7b4081ac9d1e2f3a4b5c6d"), ORGS[2]);
  assert.equal(findOrgBySlug(ORGS, "harborview"), null);
});

test("an organization's mark is two letters and its colour is stable", () => {
  assert.equal(orgInitials("Lakeside Veterinary Group"), "LV");
  assert.equal(orgInitials("peepal"), "PE");
  assert.equal(orgInitials("& Sons Vets"), "SV");
  assert.equal(orgInitials(""), "?");
  assert.equal(orgColor("lakeside"), orgColor("lakeside"));
  assert.match(orgColor("anything"), /^#[0-9a-f]{6}$/);
});

test("timestamps read as dates and times; nothing reads as an empty string, never as an invented date", () => {
  assert.equal(formatDate("2025-03-14T06:30:00.000Z", "UTC"), "14 Mar 2025");
  assert.equal(formatDateTime("2025-03-14T06:30:00.000Z", "UTC"), "14 Mar 2025, 06:30");
  assert.equal(formatDateTime("2025-03-14T06:30:00.000Z", "Asia/Kolkata"), "14 Mar 2025, 12:00");
  for (const nothing of [null, undefined, "", "not a date"]) {
    assert.equal(formatDate(nothing), "");
    assert.equal(formatDateTime(nothing), "");
    assert.equal(timeAgo(nothing), "");
  }
});

test("time ago", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  const ago = ms => timeAgo(new Date(now - ms).toISOString(), now, "UTC");
  assert.equal(ago(20_000), "just now");
  assert.equal(ago(5 * 60_000), "5 min ago");
  assert.equal(ago(3 * 3600_000), "3 hr ago");
  assert.equal(ago(30 * 3600_000), "yesterday");
  assert.equal(ago(6 * 86400_000), "6 days ago");
  assert.equal(ago(40 * 86400_000), "31 Oct 2026");
});

test("a picked day becomes the start or the end of that day", () => {
  const from = dayBoundary("2026-12-01", false);
  const to = dayBoundary("2026-12-01", true);
  assert.match(from, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(Date.parse(to) - Date.parse(from), 86400_000 - 1);
  assert.equal(new Date(from).getDate(), 1);
  for (const bad of ["", null, "01-12-2026", "2026-12"]) assert.equal(dayBoundary(bad, false), null);
});

test("Fleet has three roles: Viewer, Ops, Engineer", () => {
  assert.deepEqual(FLEET_ROLES.map(roleLabel), ["Viewer", "Ops", "Engineer"]);
  assert.deepEqual(ROLES, ["Viewer", "Ops", "Engineer"]);
  assert.equal(roleLabel("ADMIN"), "Unknown role");
  for (const p of PERMISSIONS) for (const role of p.allow) assert.ok(ROLES.includes(role), `${p.action}: ${role}`);
  assert.ok(PERMISSIONS.every(p => can(p, "Engineer")), "an Engineer can do everything an Ops or Viewer can");
  assert.deepEqual(PERMISSIONS.filter(p => can(p, "Viewer")).length, 2);
});

test("initials for the shell avatar", () => {
  assert.equal(initialsOf("Local Fleet Engineer"), "LF");
  assert.equal(initialsOf("r.kulkarni@ops"), "RK");
  assert.equal(initialsOf("Nandini"), "N");
  assert.equal(initialsOf(""), "?");
});

test("non-payment: day 30 restricts, nothing is ever read-only, and lateness alone never suspends", () => {
  assert.equal(statusFromDaysLate(0), "active");
  assert.equal(statusFromDaysLate(1), "past_due");
  assert.equal(statusFromDaysLate(29), "past_due");
  assert.equal(statusFromDaysLate(30), "restricted");
  assert.equal(statusFromDaysLate(400), "restricted");
  assert.equal("read_only" in SUB_STATUS, false);
  assert.equal(LIFECYCLE.includes("read_only"), false);
  assert.match(SUB_STATUS.restricted.access, /Records keep working/);
  for (const s of Object.values(SUB_STATUS)) assert.doesNotMatch(`${s.label} ${s.access}`, /read.only/i);
});

const DEFERRED = ["dataimport", "health", "incidents", "messages", "support", "adoption", "cost"];
const WIRED = ["orgs", "orgdetail", "audit", "refdata", "appreleases", "settings"];
const menuIds = (mode, active) => menuFor(mode, active).flatMap(g => g.items.map(it => it.id));

test("the seven deferred screens are not in the menu in either mode, and are still known pages", () => {
  for (const mode of ["sample", "api"]) for (const id of DEFERRED) assert.equal(menuIds(mode).includes(id), false, `${mode} ${id}`);
  for (const id of DEFERRED) assert.equal(itemById(id).deferred, true);
  assert.deepEqual(MODULES.flatMap(g => g.items).filter(it => it.deferred).map(it => it.id).sort(), [...DEFERRED].sort());
  assert.equal(sectionOf(menuFor("api"), "incidents").section, "Monitoring", "a deferred page opened by its address still has a section");
});

test("exactly the six wired pages are marked as reading the API", () => {
  assert.deepEqual(MODULES.flatMap(g => g.items).filter(it => it.wired).map(it => it.id).sort(), [...WIRED].sort());
});

test("api mode: no sample counts, unwired pages are tagged, and the sample organization link is gone", () => {
  const items = menuFor("api").flatMap(g => g.items);
  assert.ok(items.every(it => it.count === undefined && it.accent === undefined));
  for (const it of items) assert.equal(it.tag, WIRED.includes(it.id) ? undefined : "Sample data", it.id);
  assert.equal(menuIds("api").includes("orgdetail"), false);
  const open = menuFor("api", "orgdetail").flatMap(g => g.items).find(it => it.id === "orgdetail");
  assert.equal(open.href, null, "while an organization is open the item shows where you are and links nowhere");
  assert.ok(items.every(it => it.href !== "#org-harborview"));
});

test("sample mode keeps the prototype's menu, minus the deferred screens", () => {
  const items = menuFor("sample").flatMap(g => g.items);
  assert.equal(items.find(it => it.id === "orgdetail").href, "#org-harborview");
  assert.equal(items.find(it => it.id === "orgs").count, 42);
  assert.equal(items.length, MODULES.flatMap(g => g.items).length - DEFERRED.length);
});

test("audit filter: what the viewer chose, in the API's terms", () => {
  assert.deepEqual(toApiFilter("org-1", EMPTY_FILTER), {organizationId: "org-1", clinicId: "", action: "", entityTable: "", entityType: "", success: null, from: "", to: ""});
  assert.equal(toApiFilter("o", {...EMPTY_FILTER, result: "ok"}).success, true);
  assert.equal(toApiFilter("o", {...EMPTY_FILTER, result: "failed"}).success, false);
  const ranged = toApiFilter("o", {...EMPTY_FILTER, fromDay: "2026-12-01", toDay: "2026-12-02"});
  assert.ok(Date.parse(ranged.to) - Date.parse(ranged.from) > 86400_000);
});

test("team counts come from the list and leave disabled people out of the role counts", () => {
  const team = [{role: "ENGINEER", active: true}, {role: "OPS", active: true}, {role: "OPS", active: false}, {role: "VIEWER", active: true}];
  assert.deepEqual(teamKpis(team).map(k => [k.label, k.value]), [["Fleet team", "3"], ["Engineers", "1"], ["Ops", "1"], ["Viewers", "1"]]);
  assert.equal(teamKpis(team)[0].sub, "1 disabled");
});

test("preferences: stored values over defaults, unknown values dropped, unknown keys kept", () => {
  const defaults = Object.fromEntries(PREFERENCES.map(p => [p.id, p.value]));
  assert.deepEqual(resolvePreferences(null), defaults);
  assert.deepEqual(resolvePreferences("text"), defaults);
  assert.deepEqual(resolvePreferences({rows: "100", dates: "31/12/99", futureKey: {a: 1}}), {...defaults, rows: "100", futureKey: {a: 1}});
  for (const p of PREFERENCES) assert.ok(p.options.includes(p.value), p.id);
});

test("organizations: chips, text filter and totals use only what the rows carry", () => {
  const rows = [
    {name: "Lakeside", mark: "LV", schema: "org_lakeside", state: "live", clinics: 4, activeClinics: 3, staff: 37, clients: 10, patients: 20},
    {name: "North Gate", mark: "NG", schema: "org_north_gate", state: "provisioning", clinics: 0, activeClinics: 0, staff: 0, clients: 0, patients: 0},
    {name: "Odd", mark: "OD", schema: "org_odd", state: "unknown", clinics: 1, activeClinics: 1, staff: 2, clients: 1, patients: 1},
  ];
  assert.deepEqual(stateChips(rows).map(c => [c.id, c.n]), [["all", 3], ["live", 1], ["provisioning", 1], ["suspended", 0], ["unknown", 1]]);
  assert.deepEqual(filterOrganizations(rows, "all", "north_gate").map(r => r.name), ["North Gate"]);
  assert.deepEqual(filterOrganizations(rows, "live", "").map(r => r.name), ["Lakeside"]);
  assert.deepEqual(filterOrganizations(rows, "live", "odd"), []);
  assert.deepEqual(organizationTotals(rows), {organizations: 3, live: 1, clinics: 5, activeClinics: 4, staff: 39, clients: 11, patients: 21});
  const sample = organizationTotals([{state: "live", clinics: 2, staff: 5}]);
  assert.deepEqual([sample.activeClinics, sample.clients, sample.patients], [null, null, null], "a count the rows do not carry is unknown, not zero");
});

test("release labels say when a value is not set", () => {
  assert.deepEqual([rolloutLabel(null), rolloutLabel(10), rolloutLabel(100)], ["Not set", "10% of devices", "Everyone"]);
  assert.deepEqual([sizeLabel(null), sizeLabel(88080384), sizeLabel(2048)], ["", "84.0 MB", "2 KB"]);
  assert.equal(shortHash("41be0f5a9c2d7e8813a6b4c5d6e7f80912a3b4c5d6e7f8091a2b3c4d5e6f07c2"), "41be0f5a…6f07c2");
  assert.equal(shortHash(""), "");
  assert.equal(channelLabel({platform: "windows", channel: "beta"}), "windows · beta");
});

test("reference totals and clinic status pills", () => {
  assert.deepEqual(referenceTotals({datasets: [{rows: 5, clinicAdded: 1}, {rows: 7, clinicAdded: 0}], pendingCount: 2}), {datasets: 2, rows: 12, clinicAdded: 1, pending: 2});
  assert.deepEqual([statusTone("ACTIVE"), statusTone("PENDING"), statusTone("INACTIVE"), statusTone("SOMETHING_NEW")], ["ok", "info", "idle", "idle"]);
  assert.deepEqual([statusLabel("PENDING_SETUP"), statusLabel(null)], ["pending setup", "unknown"]);
  assert.deepEqual(WIRED_TABS, ["overview", "clinics", "audit"]);
});
