import test from "node:test";
import assert from "node:assert/strict";
import {orgSlug, orgRoute, findOrgBySlug, orgInitials, orgColor} from "../src/shared/domain/orgIdentity.js";
import {formatDate, formatDateTime, timeAgo, dayBoundary} from "../src/shared/domain/time.js";
import {roleLabel, initialsOf, FLEET_ROLES} from "../src/shared/domain/fleetRoles.js";
import {statusFromDaysLate, SUB_STATUS, LIFECYCLE} from "../src/shared/domain/subscription.js";
import {MODULES, menuFor, itemById, sectionOf} from "../src/shared/ui/shell/navigation.js";
import {toApiFilter, EMPTY_FILTER, teamKpis} from "../src/features/audit/domain/audit.rules.js";
import {resolvePreferences, PREFERENCES, ROLES, PERMISSIONS, can} from "../src/features/settings/domain/settings.rules.js";
import {stateChips, filterOrganizations, organizationTotals, actionsFor, replaceRow} from "../src/features/organizations/domain/organizations.rules.js";
import {formProblems, formReady, schemaNameFor, defaultOrganization, splitGates, buildSummary, provisioningActions, EMPTY_FORM} from "../src/features/provisioning/domain/provisioning.rules.js";
import {ringState, canRunRing, schemaState, migrationKpis} from "../src/features/releases/domain/releases.rules.js";
import {restoreTestState, bytesLabel, overviewRowTone as backupRowTone, backupKpis, canAskRestore, backupKind} from "../src/features/backups/domain/backups.rules.js";
import {approvalChips, filterApprovals, timeLeft, nextStep, approveLabel, replaceApproval, deletableOrganizations} from "../src/features/approvals/domain/approvals.rules.js";
import {roleAtLeast, canDo, ACTION_ROLE, NEEDS_FRESH_SIGN_IN} from "../src/shared/domain/fleetRoles.js";
import {reasonProblem, actionProblem, needsFreshSignIn, MIN_REASON} from "../src/shared/domain/actions.js";
import {resolveFlag, rolloutWords, flagKind, flagKeyProblem, descriptionProblem, settingFor, settingValueProblem, withUnit} from "../src/shared/domain/controls.js";
import {audienceWords, statusChips, filterAnnouncements, announcementKpis, liveStatus, STAFF_ROLES, fromLocalInput, toLocalInput, formProblems as announcementProblems, EMPTY_ANNOUNCEMENT, toAnnouncementInput, publishProblem, canWithdraw, toForm} from "../src/features/announcements/domain/announcements.rules.js";
import {requestChips, filterRequests, requestKpis, dueWords, nextStatuses, isClosed, contactProblem, emptyRequest, requestProblems, toDataRequestInput, today} from "../src/features/data-requests/domain/data-requests.rules.js";
import {minuteChoices, supportOrgChoices, recordIdProblem, sessionState, minutesLeft, isMine} from "../src/features/audit/domain/audit.rules.js";
import {liveFlagState, liveFlagChips, filterFlags, liveFlagKpis, flagChange, toFlagInput, overrideChoices} from "../src/features/flags/domain/flags.rules.js";
import {orgStatus, operationStatus, approvalStatus, approvalAction, ringLabel} from "../src/shared/domain/tenancy.js";
import {rolloutLabel, sizeLabel, shortHash, channelLabel, versionTag} from "../src/features/app-releases/domain/app-releases.rules.js";
import {num, plural} from "../src/shared/domain/numbers.js";
import {DEVICE_STATES, deviceState, deviceRowTone, syncKpis, deviceStateChips, versionChoices, versionShares, EMPTY_DEVICE_FILTER, THRESHOLDS_NOTE, deviceThresholds, hoursWords, minutesWords} from "../src/shared/domain/deviceState.js";
import {describeSchedule, formatDuration, jobState, runStatus, isUnhealthy, jobRowTone, filterJobs, jobChips, jobKpis} from "../src/features/jobs/domain/jobs.rules.js";
import {queueRowTone, queuesCaption} from "../src/features/sync/domain/sync.rules.js";
import {severityOf, eventRowTone, EMPTY_EVENT_FILTER, hasEventFilter, toEventFilter, securityKpis, typeShares} from "../src/features/security-events/domain/security-events.rules.js";
import {lookReasons, needsALook, overviewRowTone, overviewChips, filterOverview, overviewKpis} from "../src/features/overview/domain/overview.rules.js";
import {referenceTotals} from "../src/features/reference-data/domain/reference-data.rules.js";
import {statusTone, statusLabel, WIRED_TABS, orgFlags, orgFlagWhy, orgFlagCounts} from "../src/features/org-detail/domain/org-detail.rules.js";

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
const WIRED = ["overview", "orgs", "orgdetail", "provision", "sync", "jobs", "security", "releases", "backups", "audit", "approvals", "refdata", "appreleases", "settings", "flags", "configuration", "announcements", "datarequests", "subscriptions", "billing", "usage"];
const menuIds = (mode, active) => menuFor(mode, active).flatMap(g => g.items.map(it => it.id));

test("the seven deferred screens are not in the menu in either mode, and are still known pages", () => {
  for (const mode of ["sample", "api"]) for (const id of DEFERRED) assert.equal(menuIds(mode).includes(id), false, `${mode} ${id}`);
  for (const id of DEFERRED) assert.equal(itemById(id).deferred, true);
  assert.deepEqual(MODULES.flatMap(g => g.items).filter(it => it.deferred).map(it => it.id).sort(), [...DEFERRED].sort());
  assert.equal(sectionOf(menuFor("api"), "incidents").section, "Monitoring", "a deferred page opened by its address still has a section");
});

test("exactly the wired pages are marked as reading the API", () => {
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
  assert.deepEqual(WIRED_TABS, ["overview", "clinics", "sync", "subscription", "config", "flags", "usage", "audit"]);
});

// ---- Phase 2: telemetry ----

test("counts read as numbers, and anything that is not a number reads as nothing, never as zero", () => {
  assert.deepEqual([num(0), num(1234567), num(null), num(undefined), num("7"), num(NaN)], ["0", "12,34,567", "", "", "", ""]);
  assert.deepEqual([plural(1, "device", "devices"), plural(0, "device", "devices"), plural(2, "device", "devices")], ["1 device", "0 devices", "2 devices"]);
});

test("a schedule in plain words: rate expressions", () => {
  assert.equal(describeSchedule("rate(15 minutes)"), "Every 15 minutes");
  assert.equal(describeSchedule("rate(1 minute)"), "Every minute");
  assert.equal(describeSchedule("rate(1 hour)"), "Every hour");
  assert.equal(describeSchedule("rate(6 hours)"), "Every 6 hours");
  assert.equal(describeSchedule("rate(1 day)"), "Every day");
  assert.equal(describeSchedule("rate(7 days)"), "Every 7 days");
  assert.equal(describeSchedule("  RATE( 5  minutes ) "), "Every 5 minutes");
});

test("a schedule in plain words: cron expressions, always in UTC", () => {
  assert.equal(describeSchedule("cron(30 0 * * ? *)"), "Every day at 00:30 UTC");
  assert.equal(describeSchedule("cron(5 14 ? * * *)"), "Every day at 14:05 UTC");
  assert.equal(describeSchedule("cron(* * * * ? *)"), "Every minute");
  assert.equal(describeSchedule("cron(0/15 * * * ? *)"), "Every 15 minutes");
  assert.equal(describeSchedule("cron(*/5 * * * ? *)"), "Every 5 minutes");
  assert.equal(describeSchedule("cron(0 * * * ? *)"), "Every hour, on the hour UTC");
  assert.equal(describeSchedule("cron(20 * * * ? *)"), "Every hour at 20 minutes past the hour UTC");
  assert.equal(describeSchedule("cron(1 0/1 * * ? *)"), "Every hour at 1 minute past the hour UTC");
  assert.equal(describeSchedule("cron(0 */6 * * ? *)"), "Every 6 hours, from 00:00 UTC");
  assert.equal(describeSchedule("cron(0 4 ? * SUN *)"), "Every Sunday at 04:00 UTC");
  assert.equal(describeSchedule("cron(0 4 ? * 1 *)"), "Every Sunday at 04:00 UTC", "in these expressions day 1 is Sunday");
  assert.equal(describeSchedule("cron(15 3 ? * 7 *)"), "Every Saturday at 03:15 UTC");
  assert.equal(describeSchedule("cron(0 9 ? * MON-FRI *)"), "Monday to Friday at 09:00 UTC");
  assert.equal(describeSchedule("cron(0 9 ? * 2-6 *)"), "Monday to Friday at 09:00 UTC");
  assert.equal(describeSchedule("cron(0 2 1 * ? *)"), "On day 1 of every month at 02:00 UTC");
  for (const text of ["cron(30 0 * * ? *)", "cron(0 4 ? * SUN *)", "cron(0 2 1 * ? *)", "cron(0 * * * ? *)"]) assert.match(describeSchedule(text), /UTC$/, text);
});

test("a schedule Fleet cannot read gives no words, so the page shows the expression alone", () => {
  const unreadable = [
    null, undefined, "", "every day", "rate(0 minutes)", "rate(5 weeks)", "rate(minutes)", "cron(30 0 * * ?)", "cron(30 0 * * ? * *)", "cron(0 9 L * ? *)",
    "cron(0 9 ? * 2#1 *)", "cron(0 9 ? JAN *  *)", "cron(0 9 * 6 ? *)", "cron(0 9 * * ? 2027)", "cron(0,30 9 * * ? *)", "cron(0 9-17 * * ? *)", "cron(61 0 * * ? *)",
    "cron(0 24 * * ? *)", "cron(0 9 ? * FRI-MON *)", "cron(0 9 ? * 8 *)", "cron(0 9 32 * ? *)", "cron(0 9 1 * MON *)", "cron(0/0 * * * ? *)", "0 9 * * *",
  ];
  for (const text of unreadable) assert.equal(describeSchedule(text), "", String(text));
});

test("how long a run took", () => {
  assert.deepEqual([850, 11000, 59499, 60000, 1280000, 3600000, 3900000].map(formatDuration), ["850 ms", "11 s", "59 s", "1 min", "21 min 20 s", "1 hr", "1 hr 5 min"]);
  assert.deepEqual([null, undefined, "9000", NaN, -5].map(formatDuration), ["", "", "", "", ""]);
  assert.equal(formatDuration(0), "0 ms");
});

test("a job's state is shown as the API gave it; the four unhealthy states are the API's own list", () => {
  const jobs = ["OK", "RUNNING", "FAILED", "LATE", "STUCK", "NEVER_RAN"].map((state, i) => ({name: "j" + i, state, runs24h: 10, failures24h: state === "FAILED" ? 3 : 0}));
  assert.deepEqual(jobs.filter(isUnhealthy).map(j => j.state), ["FAILED", "LATE", "STUCK", "NEVER_RAN"]);
  assert.deepEqual(jobs.map(jobRowTone), [null, null, "crit", "warn", "crit", "warn"]);
  assert.deepEqual(jobs.map(j => jobState(j.state).label), ["OK", "Running", "Failed", "Late", "Stuck", "Never ran"]);
  assert.equal(jobState("LATE").meaning, "No run started in twice the job's interval.");
  assert.equal(jobState("STUCK").meaning, "Still marked running long after its time limit.");
  assert.deepEqual(jobState("PAUSED_BY_OPS"), {label: "Paused by ops", tone: "idle", meaning: ""}, "a state this build does not know keeps its own name");
  assert.deepEqual([runStatus("SUCCEEDED").label, runStatus("FAILED").tone, runStatus("TIMED_OUT").label], ["Succeeded", "crit", "Timed out"]);
  assert.deepEqual(jobChips(jobs).map(c => [c.id, c.n]), [["all", 6], ["attention", 4], ["running", 1]]);
  assert.deepEqual(filterJobs(jobs, "running").map(j => j.state), ["RUNNING"]);
  assert.equal(filterJobs(jobs, "attention").length, 4);
  assert.equal(filterJobs(jobs, "all").length, 6);
  assert.deepEqual(jobKpis(jobs).map(k => [k.label, k.value]), [["Scheduled jobs", "6"], ["Need a look", "4"], ["Running now", "1"], ["Runs in 24 hours", "60"], ["Failures in 24 hours", "3"]]);
  assert.deepEqual(jobKpis([]).map(k => k.value), ["0", "0", "0", "0", "0"]);
  assert.ok(jobKpis([]).every(k => k.tone === "idle"));
});

test("a device's state is the API's; silent and behind are worded from the two settings, never a fixed time", () => {
  assert.deepEqual(DEVICE_STATES.map(s => deviceState(s).label), ["Healthy", "Behind", "Failing", "Silent"]);
  assert.equal(deviceState("FAILING").meaning, "It holds changes it has stopped retrying.");
  assert.equal(deviceState("SILENT").meaning, "No report for longer than the silent setting.");
  assert.equal(deviceState("BEHIND").meaning, "Unsent changes and no successful push for longer than the behind setting.");
  const t = {silentAfterHours: 72, behindAfterMinutes: 60};
  assert.equal(deviceState("SILENT", t).meaning, "No report for 3 days.");
  assert.equal(deviceState("BEHIND", t).meaning, "Unsent changes and no successful push for 1 hour.");
  assert.equal(deviceState("SILENT", {silentAfterHours: 30, behindAfterMinutes: 45}).meaning, "No report for 30 hours.");
  assert.equal(deviceState("BEHIND", {silentAfterHours: 30, behindAfterMinutes: 45}).meaning, "Unsent changes and no successful push for 45 minutes.");
  assert.equal(deviceState("FAILING", t).meaning, "It holds changes it has stopped retrying.");
  assert.deepEqual(deviceState("REVOKED_BY_OWNER"), {label: "Revoked by owner", tone: "idle", meaning: ""});
  assert.deepEqual(["HEALTHY", "BEHIND", "FAILING", "SILENT", "NEW"].map(deviceRowTone), [null, "warn", "crit", "warn", null]);
  assert.match(THRESHOLDS_NOTE, /sync.silentAfterHours and sync.behindAfterMinutes settings/);
  assert.doesNotMatch(THRESHOLDS_NOTE, /three days|an hour/);
});

test("device thresholds: an organization's own value wins over the fleet value, per setting", () => {
  const setting = (key, value, overrides = []) => ({key, value, defaultValue: value, overrides});
  const settings = [setting("support.maxSessionMinutes", 60), setting("sync.silentAfterHours", 48, [{organizationId: "o-1", value: 24}]), setting("sync.behindAfterMinutes", 60)];
  assert.deepEqual(deviceThresholds(settings, "o-1"), {silentAfterHours: 24, behindAfterMinutes: 60, silentOwn: true, behindOwn: false, overrides: 1});
  assert.deepEqual(deviceThresholds(settings, "o-2"), {silentAfterHours: 48, behindAfterMinutes: 60, silentOwn: false, behindOwn: false, overrides: 1});
  assert.deepEqual(deviceThresholds(settings, null), {silentAfterHours: 48, behindAfterMinutes: 60, silentOwn: false, behindOwn: false, overrides: 1});
  assert.equal(deviceThresholds([settings[0]], "o-1"), null, "a missing setting gives no thresholds, never a guess");
  assert.equal(deviceThresholds(null), null);
  assert.deepEqual([hoursWords(1), hoursWords(23), hoursWords(48), hoursWords(50), hoursWords(720)], ["1 hour", "23 hours", "2 days", "50 hours", "30 days"]);
  assert.deepEqual([minutesWords(1), minutesWords(5), minutesWords(60), minutesWords(90), minutesWords(120)], ["1 minute", "5 minutes", "1 hour", "90 minutes", "2 hours"]);
});

test("sync numbers and chips come from the summary; chip counts go when another filter narrows the list", () => {
  const summary = {devices: 32, healthy: 18, behind: 4, failing: 5, silent: 5, pending: 293, failed: 11, versions: []};
  assert.deepEqual(syncKpis(summary).map(k => [k.label, k.value]), [["Devices", "32"], ["Failing", "5"], ["Silent", "5"], ["Behind", "4"], ["Unsent changes", "293"], ["Changes given up", "11"]]);
  assert.deepEqual(syncKpis(summary).slice(2, 4).map(k => k.sub), ["no report for longer than the silent setting", "unsent changes, no push for longer than the behind setting"]);
  assert.deepEqual(syncKpis(summary, {silentAfterHours: 24, behindAfterMinutes: 30}).slice(2, 4).map(k => k.sub), ["no report for 24 hours", "unsent changes, no push for 30 minutes"]);
  const none = syncKpis({devices: 0, healthy: 0, behind: 0, failing: 0, silent: 0, pending: 0, failed: 0, versions: []});
  assert.equal(none[0].sub, "none has reported yet");
  assert.ok(none.every(k => k.tone === "idle"));
  assert.deepEqual(deviceStateChips(summary, EMPTY_DEVICE_FILTER).map(c => [c.id, c.n]), [["", 32], ["FAILING", 5], ["SILENT", 5], ["BEHIND", 4], ["HEALTHY", 18]]);
  assert.ok(deviceStateChips(summary, {...EMPTY_DEVICE_FILTER, clinicId: "c-1"}).every(c => c.n === undefined));
  assert.ok(deviceStateChips(summary, {...EMPTY_DEVICE_FILTER, appVersion: "5.2.1"}).every(c => c.n === undefined));
  assert.ok(deviceStateChips(null, EMPTY_DEVICE_FILTER).every(c => c.n === undefined), "no summary, no counts");
  assert.equal(deviceStateChips(summary, {...EMPTY_DEVICE_FILTER, state: "FAILING"})[0].n, 32, "the state chip itself does not hide the totals");
});

test("versions in use: one choice per version, and shares of the devices listed", () => {
  const versions = [{platform: "windows", version: "5.2.1", devices: 6}, {platform: "android", version: "5.2.1", devices: 2}, {platform: "windows", version: "5.10.0", devices: 2}, {platform: "windows", version: "5.9.0", devices: 10}];
  assert.deepEqual(versionChoices(versions), ["5.10.0", "5.9.0", "5.2.1"]);
  assert.deepEqual(versionShares(versions).map(v => [v.platform, v.version, v.devices, v.share]), [["windows", "5.9.0", 10, 50], ["windows", "5.2.1", 6, 30], ["android", "5.2.1", 2, 10], ["windows", "5.10.0", 2, 10]]);
  assert.deepEqual(versionShares([]), []);
  assert.equal(versionShares([{platform: "windows", version: "1", devices: 0}])[0].share, 0);
});

test("a version devices report is tagged only on an exact match with the feed", () => {
  const channels = [
    {platform: "Windows", channel: "stable", latest: {version: "5.2.1"}, revoked: [{version: "5.1.3"}]},
    {platform: "windows", channel: "beta", latest: {version: "5.3.0-beta.2"}, revoked: []},
    {platform: "android", channel: "stable", latest: null, revoked: []},
  ];
  assert.deepEqual(versionTag(channels, {platform: "windows", version: "5.2.1"}), {label: "Latest on stable", tone: "ok"});
  assert.deepEqual(versionTag(channels, {platform: "windows", version: "5.1.3"}), {label: "Revoked on stable", tone: "crit"});
  assert.equal(versionTag(channels, {platform: "android", version: "5.2.1"}), null, "the same version on another platform is not a match");
  assert.equal(versionTag(channels, {platform: "windows", version: "5.2.0"}), null, "an older version gets no tag: Fleet does not compare versions");
  assert.equal(versionTag([], {platform: "windows", version: "5.2.1"}), null);
});

test("server queues: a dead-letter message marks the row; nothing is summed when the queues were not read", () => {
  assert.deepEqual([queueRowTone({deadLetter: 2}), queueRowTone({deadLetter: 0})], ["crit", null]);
  assert.equal(queuesCaption({available: true, queues: [{waiting: 37, deadLetter: 2}, {waiting: 3, deadLetter: 0}]}), "2 queues · 40 waiting · 2 dead letter");
  assert.equal(queuesCaption({available: true, queues: [{waiting: 0, deadLetter: 0}]}), "1 queue · 0 waiting · 0 dead letter");
  assert.equal(queuesCaption({available: false, queues: []}), "");
});

test("security events: severities, the filter in the API's terms, and counts from the summary", () => {
  assert.deepEqual(["INFO", "WARN", "ERROR"].map(s => severityOf(s).label), ["Info", "Warning", "Error"]);
  assert.deepEqual(severityOf("CRITICAL"), {label: "CRITICAL", tone: "idle"});
  assert.deepEqual([{severity: "ERROR"}, {severity: "WARN"}, {severity: "INFO"}].map(eventRowTone), ["crit", "warn", null]);
  assert.equal(hasEventFilter(EMPTY_EVENT_FILTER), false);
  assert.equal(hasEventFilter({...EMPTY_EVENT_FILTER, eventType: "  "}), false);
  assert.equal(hasEventFilter({...EMPTY_EVENT_FILTER, severity: "WARN"}), true);
  assert.deepEqual(toEventFilter("org-1", EMPTY_EVENT_FILTER), {organizationId: "org-1", eventType: "", severity: "", from: "", to: ""});
  const ranged = toEventFilter("o", {...EMPTY_EVENT_FILTER, eventType: "ROLE_CHANGED", fromDay: "2026-12-01", toDay: "2026-12-01"});
  assert.equal(ranged.eventType, "ROLE_CHANGED");
  assert.ok(Date.parse(ranged.to) - Date.parse(ranged.from) > 86399_000, "one day chosen covers the whole day");
  const summary = {last24h: 14, warnings24h: 9, byType: [{type: "B", count: 4}, {type: "A", count: 4}, {type: "C", count: 8}]};
  assert.deepEqual(securityKpis(summary).map(k => [k.label, k.value]), [["Events in 24 hours", "14"], ["Warnings in 24 hours", "9"], ["Kinds of event", "3"]]);
  assert.deepEqual(typeShares(summary.byType).map(t => [t.type, t.share]), [["C", 100], ["A", 50], ["B", 50]]);
  assert.deepEqual(typeShares([]), []);
});

test("fleet overview: which organizations need a look, from the API's counts alone", () => {
  const org = more => ({devices: 3, failing: 0, silent: 0, pending: 0, failed: 0, warnings: 0, ...more});
  assert.deepEqual(lookReasons(org({})), []);
  assert.deepEqual(lookReasons(org({failing: 1, failed: 3, silent: 2, warnings: 1})), ["1 device failing", "3 changes given up", "2 devices silent", "1 security warning in 24 hours"]);
  assert.equal(needsALook(org({pending: 500})), false, "unsent changes alone are normal work, not a reason");
  assert.deepEqual([org({failing: 1}), org({failed: 1}), org({silent: 1}), org({warnings: 2}), org({})].map(overviewRowTone), ["crit", "crit", "warn", "warn", null]);
  const orgs = [org({failing: 1}), org({}), org({devices: 0})];
  assert.deepEqual(overviewChips(orgs).map(c => [c.id, c.n]), [["all", 3], ["look", 1], ["nodevices", 1]]);
  assert.deepEqual([filterOverview(orgs, "all").length, filterOverview(orgs, "look").length, filterOverview(orgs, "nodevices").length], [3, 1, 1]);
});

test("fleet overview: dead-letter messages read as unknown when the queues could not be read, never as zero", () => {
  const totals = {organizations: 3, clinics: 5, staff: 43, devices: 32, failing: 5, silent: 5, pending: 293, failed: 11, jobs: 6, unhealthyJobs: 4, warnings: 9};
  const kpi = (page, label) => overviewKpis(page).find(k => k.label === label);
  assert.deepEqual(overviewKpis({totals, deadLetters: 2}).map(k => [k.label, k.value]), [
    ["Organizations", "3"], ["Devices", "32"], ["Unsent changes", "293"], ["Changes given up", "11"], ["Unhealthy jobs", "4"], ["Security warnings", "9"], ["Dead-letter messages", "2"],
  ]);
  assert.equal(kpi({totals, deadLetters: 2}, "Dead-letter messages").tone, "crit");
  assert.deepEqual([kpi({totals, deadLetters: 0}, "Dead-letter messages").value, kpi({totals, deadLetters: 0}, "Dead-letter messages").tone], ["0", "idle"]);
  const unknown = kpi({totals, deadLetters: null}, "Dead-letter messages");
  assert.deepEqual([unknown.value, unknown.sub, unknown.tone], ["Unknown", "the queues could not be read", "warn"]);
  assert.equal(kpi({totals, deadLetters: 2}, "Organizations").sub, "5 clinics · 43 staff");
});

test("roles: Viewer < Ops < Engineer, and an unknown role can do nothing", () => {
  assert.ok(roleAtLeast("ENGINEER", "OPS") && roleAtLeast("OPS", "OPS") && roleAtLeast("VIEWER", "VIEWER"));
  assert.ok(!roleAtLeast("VIEWER", "OPS") && !roleAtLeast("OPS", "ENGINEER") && !roleAtLeast(null, "VIEWER") && !roleAtLeast("ROOT", "VIEWER"));
  assert.ok(!roleAtLeast("ENGINEER", "NOBODY"));
});

test("roles: each change has the role the admin API's handler map gives it", () => {
  assert.deepEqual(Object.entries(ACTION_ROLE).filter(([, r]) => r === "OPS").map(([a]) => a).sort(), ["announce", "dataRequest", "inviteOwner", "invoice", "markLive", "openSupport", "provision", "resume", "retryProvisioning", "subscription", "suspend"]);
  assert.deepEqual(Object.entries(ACTION_ROLE).filter(([, r]) => r === "ENGINEER").map(([a]) => a).sort(), ["archiveFlag", "changeFlag", "createFlag", "decideApproval", "overrideFlag", "overrideSetting", "requestApproval", "runMigrations", "setRing", "setSetting", "setSwitch"]);
  assert.ok(canDo("OPS", "suspend") && !canDo("OPS", "setRing") && !canDo("VIEWER", "provision") && canDo("ENGINEER", "decideApproval"));
  assert.equal(canDo("ENGINEER", "dropEverything"), false);
  assert.ok(canDo("OPS", "announce") && canDo("OPS", "openSupport") && !canDo("OPS", "setSwitch") && !canDo("VIEWER", "dataRequest") && canDo("ENGINEER", "overrideFlag"));
  assert.deepEqual(NEEDS_FRESH_SIGN_IN, ["suspend", "resume", "runMigrations", "requestApproval", "decideApproval", "setSwitch", "openSupport"]);
});

test("a reason is at least 10 characters once trimmed", () => {
  assert.equal(MIN_REASON, 10);
  assert.match(reasonProblem("   short   "), /at least 10 characters/);
  assert.match(reasonProblem(""), /at least 10/);
  assert.equal(reasonProblem("0123456789"), null);
  assert.match(reasonProblem("x".repeat(1001)), /under 1,000/);
});

test("a refused change: an old sign-in, a second person, a role, a conflict", () => {
  const err = (code, details, message = "m") => ({code, details, message, requestId: "r"});
  assert.ok(needsFreshSignIn(err("FORBIDDEN", {reason: "REAUTH_REQUIRED"})));
  assert.ok(!needsFreshSignIn(err("FORBIDDEN", {requiredRole: "OPS"})));
  assert.equal(actionProblem(err("FORBIDDEN", {reason: "REAUTH_REQUIRED"})).title, "Sign in again to do this");
  assert.equal(actionProblem(err("FORBIDDEN", {reason: "SECOND_PERSON_REQUIRED"})).title, "A second Engineer must decide this");
  assert.equal(actionProblem(err("FORBIDDEN", {reason: "NOT_YOUR_SESSION"})).title, "Only the person who opened this session can use it");
  assert.equal(actionProblem(err("FORBIDDEN", {reason: "SESSION_ENDED"})).title, "This support session has ended");
  assert.equal(actionProblem(err("FORBIDDEN", null)).title, "Your role does not allow this");
  assert.deepEqual(actionProblem(err("CONFLICT", null, "Only a live organization can be suspended.")), {title: "Not done", text: "Only a live organization can be suspended.", code: "CONFLICT"});
  assert.equal(actionProblem(null).code, "INTERNAL");
});

test("tenancy words: statuses the API may add later are shown by their own name", () => {
  assert.deepEqual(orgStatus("DELETED"), {tone: "idle", label: "Deleted"});
  assert.equal(orgStatus("ARCHIVED").label, "ARCHIVED");
  assert.equal(operationStatus("FAILED").tone, "crit");
  assert.equal(approvalStatus("EXECUTED").label, "Carried out");
  assert.equal(approvalAction("RESTORE_ORGANIZATION"), "Restore organization");
  assert.equal(ringLabel(0), "Ring 0");
});

test("organizations: what a person may change depends on the role and the organization's status", () => {
  const as = role => action => canDo(role, action);
  const live = {status: "LIVE"}, suspended = {status: "SUSPENDED"}, deleted = {status: "DELETED"};
  assert.deepEqual(actionsFor(live, as("ENGINEER")), {setRing: true, suspend: true, resume: false, requestDelete: true, any: true, engineerOnly: false});
  assert.deepEqual(actionsFor(suspended, as("OPS")), {setRing: false, suspend: false, resume: true, requestDelete: false, any: true, engineerOnly: true});
  assert.equal(actionsFor(live, as("VIEWER")).any, false);
  assert.equal(actionsFor(deleted, as("ENGINEER")).any, false, "nothing is changed on a deleted organization");
  assert.equal(actionsFor({state: "live"}, as("ENGINEER")).any, false, "a sample row has no status and allows nothing");
  assert.deepEqual(stateChips([{state: "deleted"}]).map(c => c.id), ["all", "live", "provisioning", "suspended", "deleted"]);
  const page = {source: "api", total: 2, rows: [{id: "a", ring: 0}, {id: "b", ring: 1}]};
  assert.deepEqual(replaceRow(page, {id: "b", ring: 2}).rows, [{id: "a", ring: 0}, {id: "b", ring: 2}]);
});

test("provisioning: the new organization form checks what the API checks", () => {
  const good = {name: "Brightwater Vets", code: "brightwater", ownerName: "Sneha Iyer", ownerEmail: "sneha@brightwater.in", ring: "2"};
  assert.deepEqual(formProblems(good), {});
  assert.ok(formReady(good));
  assert.deepEqual(Object.keys(formProblems(EMPTY_FORM)).sort(), ["code", "name", "ownerEmail", "ownerName"]);
  for (const code of ["ab", "1abc", "Brightwater", "bright-water", "a".repeat(31)]) assert.ok(formProblems({...good, code}).code, code);
  assert.equal(formProblems({...good, code: "platform"}).code, "That code is reserved.");
  assert.ok(formProblems({...good, ownerEmail: "sneha@"}).ownerEmail);
  assert.equal(schemaNameFor("brightwater"), "org_brightwater");
  assert.equal(schemaNameFor("Bright"), "");
});

test("provisioning: the page opens on the first organization still being set up", () => {
  assert.equal(defaultOrganization([{id: "a", status: "LIVE"}, {id: "b", status: "PROVISIONING"}]), "b");
  assert.equal(defaultOrganization([{id: "a", status: "DELETED"}, {id: "b", status: "LIVE"}]), "b");
  assert.equal(defaultOrganization([]), "");
});

test("provisioning: the build in words, and what each role may do to it", () => {
  const org = {status: "PROVISIONING", schemaReady: false, owner: "o@x.in"};
  const failed = {organization: org, operation: {status: "FAILED", step: "Applying migration files", filesApplied: 11}, filesTotal: 52, gates: [], canGoLive: false};
  assert.deepEqual(buildSummary(failed), {tone: "crit", label: "Failed", text: "Applying migration files · 11 of 52 migration files applied"});
  assert.equal(buildSummary({...failed, operation: null, organization: {...org, schemaReady: true}}).label, "Not built by Fleet");
  assert.equal(buildSummary({...failed, operation: {status: "QUEUED", filesApplied: 0}}).text, "Waiting for the background runner.");
  const can = role => action => canDo(role, action);
  assert.deepEqual(provisioningActions(failed, can("OPS")), {retry: true, invite: false, markLive: false, readOnly: false});
  assert.deepEqual(provisioningActions(failed, can("VIEWER")), {retry: false, invite: false, markLive: false, readOnly: true});
  const ready = {organization: {...org, schemaReady: true}, operation: {status: "SUCCEEDED"}, filesTotal: 52, gates: [], canGoLive: true};
  assert.deepEqual(provisioningActions(ready, can("ENGINEER")), {retry: false, invite: true, markLive: true, readOnly: false});
  assert.equal(provisioningActions({...ready, organization: {...ready.organization, owner: ""}}, can("OPS")).invite, false, "no owner email, no invite");
  assert.equal(provisioningActions({...ready, organization: {...ready.organization, status: "LIVE"}}, can("ENGINEER")).invite, false, "a live owner resets their own password");
  const gates = splitGates([{required: true, passed: true}, {required: true, passed: false}, {required: false, passed: true}]);
  assert.deepEqual([gates.required.length, gates.requiredPassed, gates.advice.length, gates.advicePassed], [2, 1, 1, 1]);
});

test("migrations: a ring is empty, current, behind and ready, or waiting for an earlier ring", () => {
  assert.equal(ringState({organizations: 0, behind: 0, blockedReason: ""}).label, "Empty");
  assert.equal(ringState({organizations: 3, behind: 0, blockedReason: ""}).label, "Current");
  assert.deepEqual(ringState({organizations: 3, behind: 1, blockedReason: "Ring 0 is not finished"}), {tone: "warn", label: "Waiting", text: "Ring 0 is not finished"});
  assert.equal(ringState({organizations: 3, behind: 2, blockedReason: ""}).text, "2 of 3 behind. Ready to run.");
  const can = role => action => canDo(role, action);
  assert.ok(canRunRing({behind: 1, blockedReason: ""}, can("ENGINEER")));
  assert.ok(!canRunRing({behind: 1, blockedReason: ""}, can("OPS")));
  assert.ok(!canRunRing({behind: 1, blockedReason: "x"}, can("ENGINEER")));
  assert.ok(!canRunRing({behind: 0, blockedReason: ""}, can("ENGINEER")));
});

test("migrations: a schema's state follows its newest migration first, then what is pending", () => {
  assert.equal(schemaState({pending: 1, lastOperation: {status: "FAILED"}}).label, "Failed");
  assert.equal(schemaState({pending: 1, lastOperation: {status: "QUEUED"}}).label, "Queued");
  assert.equal(schemaState({pending: 2, lastOperation: {status: "SUCCEEDED"}}).label, "Behind");
  assert.equal(schemaState({pending: 0, lastOperation: null}).label, "Current");
  const kpis = migrationKpis({filesTotal: 52, newestFile: "51_x.sql", schemas: [{pending: 0, lastOperation: null}, {pending: 1, lastOperation: {status: "FAILED"}}]});
  assert.deepEqual(kpis.map(k => k.value), ["52", "1", "1", "1"]);
});

test("backups: restore tests, sizes, and which organizations are marked", () => {
  assert.equal(restoreTestState(null).label, "Not tested");
  assert.equal(restoreTestState({status: "PASSED"}).label, "Test passed");
  assert.equal(restoreTestState({status: "FAILED", mismatches: 2}).label, "Test failed · 2 mismatches");
  assert.equal(restoreTestState({status: "FAILED", mismatches: null}).label, "Test failed");
  assert.deepEqual([bytesLabel(429916160), bytesLabel(2048), bytesLabel(null), bytesLabel(2147483648)], ["410.0 MB", "2 KB", "", "2.0 GB"]);
  assert.deepEqual([backupKind("NIGHTLY"), backupKind("MANUAL"), backupKind("WEEKLY")], ["Nightly", "By hand", "WEEKLY"]);
  assert.equal(backupRowTone({lastSuccessAt: null, lastBackup: null}), "crit");
  assert.equal(backupRowTone({lastSuccessAt: "x", lastBackup: {status: "FAILED"}}), "warn");
  assert.equal(backupRowTone({lastSuccessAt: "x", lastBackup: {status: "SUCCEEDED"}}), null);
  assert.deepEqual(backupKpis([{lastSuccessAt: null, lastPassedTestAt: null, lastBackup: null}, {lastSuccessAt: "x", lastPassedTestAt: "y", lastBackup: {status: "FAILED"}}]).map(k => k.value), ["2", "1", "1", "1", "1"]);
  const can = role => action => canDo(role, action);
  assert.ok(canAskRestore({status: "SUCCEEDED"}, can("ENGINEER")));
  assert.ok(!canAskRestore({status: "FAILED"}, can("ENGINEER")));
  assert.ok(!canAskRestore({status: "SUCCEEDED"}, can("OPS")));
});

test("approvals: chips count each status, and the time left on a pending request", () => {
  const list = [{id: 1, status: "PENDING"}, {id: 2, status: "PENDING"}, {id: 3, status: "EXECUTED"}];
  assert.deepEqual(approvalChips(list).map(c => [c.id, c.n]), [["all", 3], ["PENDING", 2], ["APPROVED", 0], ["EXECUTED", 1], ["REJECTED", 0], ["EXPIRED", 0]]);
  assert.deepEqual(filterApprovals(list, "EXECUTED").map(a => a.id), [3]);
  const now = Date.parse("2026-12-10T10:00:00.000Z");
  assert.equal(timeLeft("2026-12-11T09:00:00.000Z", now), "23 hr left");
  assert.equal(timeLeft("2026-12-10T10:30:00.000Z", now), "30 min left");
  assert.equal(timeLeft("2026-12-10T09:00:00.000Z", now), "expired");
});

test("approvals: what happens next is said from the action and the status", () => {
  const del = {action: "DELETE_ORGANIZATION", organization: "Lakeside", requestedBy: "me@x"};
  assert.match(nextStep({...del, status: "PENDING", canDecide: false}, "me@x"), /The person who asked can never decide/);
  assert.match(nextStep({...del, status: "PENDING", canDecide: true}, "you@x"), /Waiting for you/);
  assert.match(nextStep({...del, status: "EXECUTED"}), /the schema and its data are kept/);
  assert.match(nextStep({action: "RESTORE_ORGANIZATION", status: "APPROVED"}), /npm run org:restore/);
  assert.equal(approveLabel(del), "Approve and delete now");
  assert.deepEqual(replaceApproval([{id: 1, s: "a"}], {id: 2, s: "b"}).map(a => a.id), [2, 1]);
  assert.deepEqual(replaceApproval([{id: 1, s: "a"}], {id: 1, s: "b"}), [{id: 1, s: "b"}]);
  assert.deepEqual(deletableOrganizations([{status: "LIVE"}, {status: "DELETED"}]), [{status: "LIVE"}]);
});

// ---- Phase 4 ----
test("a flag for one organization: an override wins, then the rollout ring, then the default", () => {
  const flag = {defaultEnabled: false, rolloutRing: 1, overrides: [{organizationId: "o-c", enabled: false}]};
  assert.deepEqual(resolveFlag(flag, {id: "o-a", ring: 0}), {on: true, source: "ring", override: null});
  assert.deepEqual(resolveFlag(flag, {id: "o-b", ring: 1}).source, "ring");
  assert.deepEqual(resolveFlag(flag, {id: "o-d", ring: 2}), {on: false, source: "default", override: null});
  assert.deepEqual(resolveFlag(flag, {id: "o-c", ring: 0}), {on: false, source: "override", override: flag.overrides[0]}, "an override beats the ring");
  assert.equal(resolveFlag({...flag, rolloutRing: null, defaultEnabled: true}, {id: "o-a", ring: 0}).source, "default", "rings do not decide a flag without a rollout ring");
  assert.equal(resolveFlag({...flag, defaultEnabled: true}, {id: "o-d", ring: 2}).on, true, "outside the rollout the default still applies");
  assert.equal(resolveFlag(flag, {id: "o-x", ring: null}).source, "default", "an organization with no ring follows the default");
  assert.deepEqual([null, 0, 1, 2].map(rolloutWords), ["Rings do not decide", "Ring 0", "Rings 0 and 1", "Rings 0 to 2"]);
  assert.deepEqual(flagKind("KILL_SWITCH"), {label: "Kill switch", tone: "warn"});
  assert.equal(flagKind("NEW_KIND").label, "NEW_KIND");
});

test("a flag key and description are checked as the admin API checks them", () => {
  assert.equal(flagKeyProblem("visit_v2_flow"), null);
  for (const bad of ["", "ab", "Visit", "2fast", "has-dash", "x".repeat(81)]) assert.ok(flagKeyProblem(bad), bad);
  assert.equal(descriptionProblem("Six-stage visit flow"), null);
  assert.ok(descriptionProblem("   abc  ") && descriptionProblem("x".repeat(301)));
});

test("a setting for one organization: its own value, else the fleet value; values stay inside the limits", () => {
  const s = {key: "sync.silentAfterHours", value: 48, defaultValue: 72, min: 1, max: 720, unit: "hours", overrides: [{organizationId: "o-a", value: 24}]};
  assert.deepEqual(settingFor(s, "o-a"), {value: 24, source: "own", override: s.overrides[0]});
  assert.deepEqual(settingFor(s, "o-b"), {value: 48, source: "fleet", override: null});
  assert.equal(settingFor({...s, value: 72}, "o-b").source, "default");
  assert.equal(settingValueProblem(s, "24"), null);
  assert.equal(settingValueProblem(s, " 720 "), null);
  assert.equal(settingValueProblem(s, "0"), "Choose a value from 1 to 720 hours.");
  assert.equal(settingValueProblem(s, "721"), "Choose a value from 1 to 720 hours.");
  assert.equal(settingValueProblem(s, "1.5"), "Enter a whole number.");
  assert.equal(settingValueProblem(s, ""), "Enter a whole number.");
  assert.equal(withUnit(1440, "minutes"), "1,440 minutes");
});

test("flags page: states, chips and headline numbers from the API's counts; an edit sends only what changed", () => {
  const f = (key, enabledCount, more = {}) => ({key, kind: "RELEASE", enabledCount, organizationCount: 3, rolloutRing: null, defaultEnabled: false, overrides: [], archived: false, description: "Something", ...more});
  const flags = [f("a", 0), f("b", 3), f("c", 1, {overrides: [{organizationId: "o"}]}), f("d", 2, {rolloutRing: 0, kind: "KILL_SWITCH"}), f("e", 3, {archived: true})];
  assert.deepEqual(flags.map(x => liveFlagState(x).id), ["off", "on", "some", "some", "archived"]);
  assert.equal(liveFlagState(f("z", 0, {organizationCount: 0})).id, "none");
  assert.deepEqual(liveFlagChips(flags).map(c => [c.id, c.n]), [["all", 5], ["some", 2], ["overrides", 1], ["archived", 1]]);
  assert.deepEqual(liveFlagChips(flags.slice(0, 4)).map(c => c.id), ["all", "some", "overrides"], "no archived chip when none are shown");
  assert.deepEqual(filterFlags(flags, "some").map(x => x.key), ["c", "d"]);
  assert.deepEqual(filterFlags(flags, "archived").map(x => x.key), ["e"]);
  assert.equal(filterFlags(flags, "all").length, 5);
  assert.deepEqual(liveFlagKpis(flags).map(k => [k.label, k.value, k.sub]), [
    ["Flags", "4", "1 kill switches"], ["On for some", "2", "by ring or override"], ["Rolled out by ring", "1", "rings decide them"], ["Overrides", "1", "on 1 flags"],
  ]);
  const flag = {description: "Old words", defaultEnabled: false, rolloutRing: 1};
  assert.equal(flagChange(flag, {description: "Old words", defaultEnabled: "off", rolloutRing: "1"}), null);
  assert.deepEqual(flagChange(flag, {description: " New words ", defaultEnabled: "on", rolloutRing: ""}), {description: "New words", defaultEnabled: true, rolloutRing: -1});
  assert.deepEqual(flagChange({...flag, rolloutRing: null}, {description: "Old words", defaultEnabled: "off", rolloutRing: "2"}), {rolloutRing: 2});
  assert.deepEqual(toFlagInput({key: " k_one ", description: " d ", kind: "OPS", defaultEnabled: "on", rolloutRing: ""}), {key: "k_one", description: "d", kind: "OPS", defaultEnabled: true, rolloutRing: null});
  const orgs = [{id: "o", status: "LIVE"}, {id: "p", status: "DELETED"}, {id: "q", status: "PROVISIONING"}];
  assert.deepEqual(overrideChoices(orgs, flags[2]).map(o => o.id), ["q"], "not deleted, and not one that already has an override");
});

test("announcements: who one reaches in words, and the status chips and numbers", () => {
  const orgs = [{id: "o-a", name: "Lakeside"}, {id: "o-b", name: "North Gate"}];
  const a = {organizationIds: [], ring: null, roles: []};
  assert.equal(audienceWords(a, orgs).line, "Every organization · every ring · every staff role");
  assert.equal(audienceWords({organizationIds: ["o-a", "o-b"], ring: 0, roles: ["VET", "PLATFORM_ADMIN"]}, orgs).line, "Lakeside, North Gate · ring 0 · Vet, Organization owner");
  assert.equal(audienceWords({organizationIds: ["o-a", "o-x"], ring: 2, roles: ["NEW_ROLE"]}, orgs).line, "2 organizations · ring 2 · NEW_ROLE", "an unknown id is counted, never guessed");
  assert.equal(audienceWords({organizationIds: ["o-a"], ring: null, roles: []}, null).who, "1 organization");
  const list = ["DRAFT", "LIVE", "LIVE", "ENDED", "WITHDRAWN", "SCHEDULED"].map((status, i) => ({id: String(i), status}));
  assert.deepEqual(statusChips(list).map(c => [c.id, c.n]), [["all", 6], ["LIVE", 2], ["SCHEDULED", 1], ["DRAFT", 1], ["ENDED", 1], ["WITHDRAWN", 1]]);
  assert.deepEqual(filterAnnouncements(list, "LIVE").map(x => x.id), ["1", "2"]);
  assert.deepEqual(announcementKpis(list).map(k => k.value), ["2", "1", "1", "2"]);
  assert.equal(liveStatus("PAUSED").label, "PAUSED");
  assert.equal(STAFF_ROLES.length, 10);
  assert.ok(!STAFF_ROLES.some(r => r.value === "CLIENT"), "clients never see an announcement");
});

test("announcements: the form's times are the viewer's own, its limits are the API's, and publishing needs both times ahead", () => {
  const iso = fromLocalInput("2098-02-01T09:30");
  assert.equal(toLocalInput(iso), "2098-02-01T09:30", "a time goes out and comes back the same");
  assert.equal(new Date(iso).getHours(), 9, "read in the viewer's own time zone");
  assert.deepEqual([fromLocalInput(""), fromLocalInput("2098-02-01"), toLocalInput(null), toLocalInput("nonsense")], [null, null, "", ""]);
  assert.deepEqual(announcementProblems(EMPTY_ANNOUNCEMENT), {title: "A title of 3 to 150 characters.", body: "A message of 3 to 2,000 characters."});
  const ok = {...EMPTY_ANNOUNCEMENT, title: "Maintenance", body: "Back soon", startsAt: "2098-02-01T09:00", endsAt: "2098-02-01T08:00"};
  assert.deepEqual(announcementProblems(ok), {endsAt: "The end must be after the start."});
  assert.deepEqual(announcementProblems({...ok, endsAt: "2098-02-01T10:00"}), {});
  assert.deepEqual(announcementProblems({...ok, startsAt: "", endsAt: ""}), {}, "a draft may have no times");
  assert.deepEqual(toAnnouncementInput({...ok, title: " Maintenance ", ring: "1", organizationIds: ["o-a"], roles: ["VET"], endsAt: "2098-02-01T10:00"}), {
    kind: "NOTICE", title: "Maintenance", body: "Back soon", organizationIds: ["o-a"], ring: 1, roles: ["VET"], startsAt: fromLocalInput("2098-02-01T09:00"), endsAt: fromLocalInput("2098-02-01T10:00"),
  });
  assert.deepEqual(toAnnouncementInput({...ok, startsAt: "", endsAt: ""}).startsAt, null);
  const now = Date.parse("2026-12-17T00:00:00.000Z");
  assert.equal(publishProblem({status: "DRAFT", startsAt: null, endsAt: null}, now), "Set a start and an end before publishing.");
  assert.equal(publishProblem({status: "DRAFT", startsAt: "2026-01-01T00:00:00Z", endsAt: "2026-02-01T00:00:00Z"}, now), "Its end has passed. Change the end first.");
  assert.equal(publishProblem({status: "DRAFT", startsAt: "2026-01-01T00:00:00Z", endsAt: "2027-02-01T00:00:00Z"}, now), null, "a start in the past is fine: it goes live at once");
  assert.equal(publishProblem({status: "LIVE"}, now), "Only a draft can be published.");
  assert.deepEqual(["DRAFT", "LIVE", "WITHDRAWN"].map(status => canWithdraw({status})), [true, true, false]);
  assert.deepEqual(toForm({kind: "NOTICE", title: "t", body: "b", organizationIds: ["o"], ring: 0, roles: [], startsAt: null, endsAt: iso}).ring, "0");
});

test("data requests: chips, numbers, due words, where a request can go next, and closing", () => {
  const r = (id, status, overdue, more = {}) => ({id, status, overdue, closedAt: ["DONE", "REFUSED"].includes(status) ? "2026-12-01T00:00:00Z" : null, dueAt: "2026-12-20T18:29:59Z", ...more});
  const list = [r("a", "RECEIVED", false), r("b", "VERIFYING", true), r("c", "WORKING", false), r("d", "DONE", false), r("e", "REFUSED", false)];
  assert.deepEqual(requestChips(list).map(c => [c.id, c.n]), [["open", 3], ["overdue", 1], ["DONE", 1], ["REFUSED", 1], ["all", 5]]);
  assert.deepEqual(filterRequests(list, "open").map(x => x.id), ["a", "b", "c"]);
  assert.deepEqual(filterRequests(list, "overdue").map(x => x.id), ["b"]);
  assert.deepEqual(requestKpis(list).map(k => [k.value, k.tone]), [["3", "info"], ["1", "crit"], ["1", "idle"], ["1", "idle"]]);
  assert.equal(requestKpis(list)[0].sub, "1 received · 1 verifying · 1 in progress");
  const now = Date.parse("2026-12-17T00:00:00Z");
  assert.equal(dueWords(r("x", "WORKING", false), now), "due in 3 days");
  assert.equal(dueWords(r("x", "WORKING", false, {dueAt: "2026-12-17T10:00:00Z"}), now), "due within a day");
  assert.equal(dueWords(r("x", "WORKING", true, {dueAt: "2026-12-10T00:00:00Z"}), now), "7 days overdue");
  assert.equal(dueWords(r("x", "DONE", false), now), "closed");
  assert.deepEqual(nextStatuses(r("x", "VERIFYING", false)), ["RECEIVED", "WORKING", "DONE", "REFUSED"]);
  assert.deepEqual(nextStatuses(r("x", "DONE", false)), [], "a closed request goes nowhere");
  assert.equal(isClosed({status: "WORKING", closedAt: null}), false);
});

test("data requests: the form keeps contact details out, checks the dates, and sends whole days in the viewer's time zone", () => {
  assert.match(contactProblem("Owner at anita@example.in"), /email address/);
  assert.match(contactProblem("Owner on +91 98450 12345"), /phone number/);
  assert.equal(contactProblem("Pet owner, client 4f2a…"), null);
  assert.equal(contactProblem("Visit 2026-12-01"), null, "a date is not a phone number");
  const form = {...emptyRequest(), receivedDay: "2026-12-10"};
  assert.deepEqual(Object.keys(requestProblems(form)).sort(), ["dueDay", "organizationId", "requestedBy", "subject"]);
  const good = {...form, organizationId: "o-a", subject: "Pet owner, client 4f2a…", requestedBy: "Clinic admin", dueDay: "2026-12-24", note: " Came by phone "};
  assert.deepEqual(requestProblems(good), {});
  assert.equal(requestProblems({...good, dueDay: "2026-12-09"}).dueDay, "The due day cannot be before the day it was received.");
  assert.match(requestProblems({...good, requestedBy: "anita@example.in"}).requestedBy, /email address/);
  const input = toDataRequestInput(good);
  assert.deepEqual(Object.keys(input), ["organizationId", "kind", "subject", "requestedBy", "receivedAt", "dueAt", "note"]);
  assert.equal(new Date(input.receivedAt).getHours(), 0);
  assert.deepEqual([new Date(input.dueAt).getHours(), new Date(input.dueAt).getMinutes()], [23, 59], "due at the end of its day");
  assert.equal(input.note, "Came by phone");
  assert.equal("note" in toDataRequestInput({...good, note: "  "}), false);
  assert.match(today(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test("support sessions: lengths up to the setting, organizations with data, record ids, and the state in words", () => {
  assert.deepEqual(minuteChoices(60), [15, 30, 60]);
  assert.deepEqual(minuteChoices(240), [15, 30, 60, 90, 120, 180, 240]);
  assert.deepEqual(minuteChoices(45), [15, 30, 45], "the setting itself is always offered");
  assert.deepEqual(minuteChoices(null), [15, 30, 60], "unknown: the built-in default");
  assert.deepEqual(supportOrgChoices([{id: "a", schemaReady: true, status: "LIVE"}, {id: "b", schemaReady: false, status: "PROVISIONING"}, {id: "c", schemaReady: true, status: "DELETED"}, {id: "d", schemaReady: true, status: "SUSPENDED"}]).map(o => o.id), ["a", "d"]);
  assert.equal(recordIdProblem(" 0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d "), null);
  assert.match(recordIdProblem("4f2a"), /looks like/);
  assert.deepEqual([{active: true}, {active: false, closedAt: "x"}, {active: false, closedAt: null}].map(s => sessionState(s).label), ["Active", "Closed", "Ended by itself"]);
  const now = Date.parse("2026-12-17T10:00:00Z");
  assert.deepEqual(["2026-12-17T10:14:10Z", "2026-12-17T11:30:00Z", "2026-12-17T09:00:00Z"].map(iso => minutesLeft(iso, now)), ["15 min left", "1 hr 30 min left", "ending now"]);
  assert.ok(isMine({staff: "a@x"}, "a@x") && !isMine({staff: "a@x"}, "b@x") && !isMine({staff: "a@x"}, null));
});

test("an organization's flags: what each gives it and why, archived flags left out", () => {
  const org = {id: "o-a", ring: 1};
  const flags = [
    {key: "a", archived: false, defaultEnabled: false, rolloutRing: 1, overrides: []},
    {key: "b", archived: false, defaultEnabled: true, rolloutRing: 0, overrides: []},
    {key: "c", archived: false, defaultEnabled: false, rolloutRing: null, overrides: [{organizationId: "o-a", enabled: true}]},
    {key: "d", archived: false, defaultEnabled: false, rolloutRing: null, overrides: []},
    {key: "e", archived: true, defaultEnabled: true, rolloutRing: null, overrides: []},
  ];
  const rows = orgFlags(flags, org);
  assert.deepEqual(rows.map(r => [r.flag.key, r.on, r.source]), [["a", true, "ring"], ["b", true, "default"], ["c", true, "override"], ["d", false, "default"]]);
  assert.deepEqual(rows.map(r => orgFlagWhy(r, org)), ["Ring 1 is in the flag's rollout.", "Ring 1 is outside the rollout, so the default applies.", "An override for this organization.", "The flag's default."]);
  assert.deepEqual(orgFlagCounts(rows), {on: 3, overrides: 1, total: 4});
});

// ---- Phase 5: money, subscriptions, invoices and the restriction ----
import {money, paiseFrom, rupeeText, subscriptionState, standingState, invoiceStatus, invoiceTone, overdueWords, restrictionDay, restricts,
  subscriptionProblems, toSubscriptionInput, emptySubscription, invoiceProblems, toInvoiceInput, emptyInvoice, paidProblems, dueDateProblem, storageLabel} from "../src/shared/domain/commercial.js";
import {formatDay, addDays, daysBetween, isDay, todayDay} from "../src/shared/domain/time.js";

test("money: paise as rupees with two decimals and Indian grouping; typed rupees back to whole paise", () => {
  assert.equal(money(47200000), "₹4,72,000.00");
  assert.equal(money(150050), "₹1,500.50");
  assert.equal(money(5), "₹0.05");
  assert.equal(money(0), "₹0.00");
  assert.equal(money(12345, "USD"), "USD 123.45");
  assert.equal(money(null), "");
  assert.equal(paiseFrom("1,500"), 150000);
  assert.equal(paiseFrom(" ₹ 4,72,000.5 "), 47200050);
  assert.equal(paiseFrom("0"), 0);
  for (const bad of ["", "abc", "-5", "1.234", "1e3", "1,50.0.0"]) assert.equal(paiseFrom(bad), null, bad);
  assert.equal(rupeeText(150000), "1500.00");
});

test("calendar days: shown as written, with no time zone to shift them", () => {
  assert.equal(formatDay("2026-12-01"), "01 Dec 2026");
  assert.equal(formatDay("2026-02-30"), "", "not a real day");
  assert.equal(addDays("2026-12-17", 30), "2027-01-16");
  assert.equal(daysBetween("2026-12-01", "2026-12-17"), 16);
  assert.ok(isDay(todayDay()) && !isDay("17/12/2026"));
});

test("a subscription's state: none, cancelled, a trial still running, active", () => {
  assert.equal(subscriptionState(null, "2026-12-17").label, "No subscription");
  assert.equal(subscriptionState({status: "CANCELLED"}, "2026-12-17").label, "Cancelled");
  assert.equal(subscriptionState({status: "ACTIVE", trialEndsOn: "2026-12-17"}, "2026-12-17").label, "Trial");
  assert.equal(subscriptionState({status: "ACTIVE", trialEndsOn: "2026-12-16"}, "2026-12-17").label, "Active");
});

test("where an organization stands: suspended, then restricted, then overdue, then open", () => {
  const base = {organizationStatus: "LIVE", suspendedAt: null, restrictedSince: null, overdueInvoices: 0, openInvoices: 0};
  assert.equal(standingState(base).label, "Nothing open");
  assert.equal(standingState({...base, openInvoices: 1}).label, "Invoice open");
  assert.equal(standingState({...base, openInvoices: 1, overdueInvoices: 1}).label, "Overdue");
  assert.equal(standingState({...base, restrictedSince: "2026-12-01"}).label, "Restricted");
  assert.equal(standingState({...base, restrictedSince: "2026-12-01", organizationStatus: "SUSPENDED", suspendedAt: "x"}).label, "Suspended");
});

test("an overdue invoice says when it restricts its organization, and that paying, voiding or moving it prevents that", () => {
  const inv = {status: "ISSUED", dueOn: "2026-12-05", overdueDays: 12};
  assert.equal(restrictionDay(inv, 30), "2027-01-04");
  assert.equal(invoiceTone(inv, 30), "warn");
  assert.equal(overdueWords(inv, 30), "12 days overdue. Unless it is paid, voided or its due date moves, the organization is restricted from 04 Jan 2027.");
  const late = {status: "ISSUED", dueOn: "2026-10-03", overdueDays: 75};
  assert.ok(restricts(late, 30) && invoiceTone(late, 30) === "crit");
  assert.equal(overdueWords(late, 30), "75 days overdue. Restricted since 02 Nov 2026: no new staff invites, no new clinics, no SMS.");
  assert.equal(overdueWords({status: "PAID", dueOn: "2026-10-03", overdueDays: null}, 30), "");
  assert.equal(overdueWords(inv, null), "12 days overdue", "no setting known: only the days");
  assert.equal(invoiceStatus("VOID").label, "Void");
  assert.equal(invoiceStatus("LOST").label, "LOST");
});

test("subscription form: a typed price, a start, a trial not before the start; nothing is filled in for a new one", () => {
  assert.deepEqual(emptySubscription(null), {price: "", startsOn: "", trialEndsOn: "", notes: ""});
  assert.deepEqual(Object.keys(subscriptionProblems(emptySubscription(null))).sort(), ["price", "startsOn"]);
  const form = {price: "1,500", startsOn: "2027-01-01", trialEndsOn: "2026-12-01", notes: ""};
  assert.equal(subscriptionProblems(form).trialEndsOn, "The trial cannot end before the subscription starts.");
  assert.match(subscriptionProblems({...form, price: "20,00,000"}).price, /At most ₹10,00,000.00/);
  assert.deepEqual(toSubscriptionInput({...form, trialEndsOn: "", notes: "  agreed  "}), {pricePerClinicPaise: 150000, startsOn: "2027-01-01", trialEndsOn: null, notes: "agreed"});
  assert.deepEqual(emptySubscription({pricePerClinicPaise: 150000, startsOn: "2025-04-01", trialEndsOn: null, notes: ""}).price, "1500.00", "a change starts from the price it has");
});

test("invoice form: every field the API needs, dates in order, amounts in paise", () => {
  assert.equal(Object.keys(invoiceProblems(emptyInvoice())).length, 9);
  const form = {organizationId: "o", number: " VX/1 ", periodStart: "2026-12-01", periodEnd: "2026-11-30", clinicCount: "3", amount: "4,500", tax: "810", issuedOn: "2026-12-10", dueOn: "2026-12-09"};
  assert.deepEqual(invoiceProblems(form), {periodEnd: "The period cannot end before it starts.", dueOn: "The due date cannot be before the invoice was issued."});
  const ok = {...form, periodEnd: "2026-12-31", dueOn: "2026-12-25"};
  assert.deepEqual(invoiceProblems(ok), {});
  assert.deepEqual(toInvoiceInput(ok), {organizationId: "o", number: "VX/1", periodStart: "2026-12-01", periodEnd: "2026-12-31", clinicCount: 3, amountPaise: 450000, taxPaise: 81000, issuedOn: "2026-12-10", dueOn: "2026-12-25"});
  assert.ok(invoiceProblems({...ok, clinicCount: "2.5"}).clinicCount && invoiceProblems({...ok, tax: ""}).tax);
});

test("paying and moving an invoice: a date, a reference, and never before it was issued", () => {
  const inv = {issuedOn: "2026-12-01", dueOn: "2026-12-15"};
  assert.deepEqual(paidProblems({paidOn: "2026-12-10", reference: "UTR 1"}, inv), {});
  assert.ok(paidProblems({paidOn: "2026-11-30", reference: "UT"}, inv).paidOn && paidProblems({paidOn: "2026-12-10", reference: "UT"}, inv).reference);
  assert.equal(dueDateProblem(inv, "2026-11-30"), "The due date cannot be before the invoice was issued.");
  assert.equal(dueDateProblem(inv, "2026-12-15"), "That is the due date it has now.");
  assert.equal(dueDateProblem(inv, "2027-01-15"), null);
  assert.equal(storageLabel(2684354560), "2.5 GB");
  assert.equal(storageLabel(0), "0 B");
});

test("billing changes are Ops and up, with no fresh sign-in", () => {
  assert.ok(canDo("OPS", "subscription") && canDo("OPS", "invoice") && canDo("ENGINEER", "invoice"));
  assert.ok(!canDo("VIEWER", "subscription") && !canDo("VIEWER", "invoice"));
  assert.ok(!NEEDS_FRESH_SIGN_IN.includes("subscription") && !NEEDS_FRESH_SIGN_IN.includes("invoice"));
});
