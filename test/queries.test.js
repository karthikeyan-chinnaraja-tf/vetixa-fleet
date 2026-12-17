// Every document the app sends, checked against the SDL copy in test/fixtures/fleet.schema.gql.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseSchema, parseOperation, validateOperation} from "./support/miniGraphql.js";
import {ME_QUERY, SAVE_PREFERENCES} from "../src/shared/infrastructure/me.repository.js";
import {ORGANIZATIONS_QUERY, ORGANIZATION_CHOICES_QUERY, ORGANIZATION_CLINICS_QUERY} from "../src/shared/infrastructure/organizationsDirectory.js";
import {SYNC_SUMMARY_QUERY, DEVICES_QUERY, SYNC_FAILURES_QUERY} from "../src/shared/infrastructure/deviceSync.js";
import {AUDIT_EVENTS_QUERY, DATA_ACCESS_QUERY} from "../src/shared/infrastructure/auditEvents.js";
import {ORGANIZATION_QUERY} from "../src/features/org-detail/infrastructure/org-detail.repository.js";
import {DIRECTORY_QUERY, CLINICS_QUERY, ACTIVITY_QUERY, SUPPORT_ORGS_QUERY, OPEN_SUPPORT_SESSION, CLOSE_SUPPORT_SESSION, SUPPORT_LOOKUP} from "../src/features/audit/infrastructure/audit.repository.js";
import {ORGS_QUERY, REFERENCE_DATA_QUERY} from "../src/features/reference-data/infrastructure/reference-data.repository.js";
import {APP_RELEASES_QUERY, DEVICE_VERSIONS_QUERY} from "../src/features/app-releases/infrastructure/app-releases.repository.js";
import {OVERVIEW_QUERY} from "../src/features/overview/infrastructure/overview.repository.js";
import {QUEUES_QUERY} from "../src/features/sync/infrastructure/sync.repository.js";
import {JOBS_QUERY, JOB_RUNS_QUERY} from "../src/features/jobs/infrastructure/jobs.repository.js";
import {SECURITY_SUMMARY_QUERY, SECURITY_EVENTS_QUERY} from "../src/features/security-events/infrastructure/security-events.repository.js";
import {SET_RING, SUSPEND, RESUME} from "../src/features/organizations/infrastructure/organizations.repository.js";
import {PROVISIONING_QUERY, PROVISION, RETRY_PROVISIONING, INVITE_OWNER, MARK_LIVE} from "../src/features/provisioning/infrastructure/provisioning.repository.js";
import {MIGRATIONS_QUERY, RUN_MIGRATIONS} from "../src/features/releases/infrastructure/releases.repository.js";
import {BACKUP_OVERVIEW_QUERY, BACKUPS_QUERY} from "../src/features/backups/infrastructure/backups.repository.js";
import {APPROVALS_QUERY, DECIDE_APPROVAL} from "../src/features/approvals/infrastructure/approvals.repository.js";
import {REQUEST_APPROVAL} from "../src/shared/infrastructure/approvals.js";
import {OPERATIONS_QUERY} from "../src/shared/infrastructure/operations.js";
import {SETTINGS_QUERY, SAVE_PREFERENCES as SETTINGS_SAVE} from "../src/features/settings/infrastructure/settings.repository.js";
import {FLAGS_QUERY, SET_FLAG_OVERRIDE} from "../src/shared/infrastructure/featureFlags.js";
import {FLEET_SETTINGS_QUERY, SET_SETTING, SET_SETTING_OVERRIDE} from "../src/shared/infrastructure/fleetSettings.js";
import {SUPPORT_SESSIONS_QUERY} from "../src/shared/infrastructure/supportSessions.js";
import {CREATE_FLAG, UPDATE_FLAG, ARCHIVE_FLAG} from "../src/features/flags/infrastructure/flags.repository.js";
import {ANNOUNCEMENTS_QUERY, CREATE_ANNOUNCEMENT, UPDATE_ANNOUNCEMENT, PUBLISH_ANNOUNCEMENT, WITHDRAW_ANNOUNCEMENT} from "../src/features/announcements/infrastructure/announcements.repository.js";
import {DATA_REQUESTS_QUERY, CREATE_DATA_REQUEST, UPDATE_DATA_REQUEST} from "../src/features/data-requests/infrastructure/data-requests.repository.js";
import {SWITCHES_QUERY, SET_SWITCH} from "../src/features/configuration/infrastructure/configuration.repository.js";
import {BILLING_QUERY, SET_SUBSCRIPTION, CANCEL_SUBSCRIPTION, INVOICES_QUERY, RECORD_INVOICE, MARK_INVOICE_PAID, VOID_INVOICE, CHANGE_INVOICE_DUE_DATE, USAGE_QUERY, USAGE_OVERVIEW_QUERY} from "../src/shared/infrastructure/billing.js";

const schema = parseSchema(readFileSync(new URL("./fixtures/fleet.schema.gql", import.meta.url), "utf8"));
const check = document => validateOperation(schema, parseOperation(document));

const DOCUMENTS = {
  ME_QUERY, SAVE_PREFERENCES, ORGANIZATIONS_QUERY, AUDIT_EVENTS_QUERY, DATA_ACCESS_QUERY, ORGANIZATION_QUERY,
  DIRECTORY_QUERY, CLINICS_QUERY, ACTIVITY_QUERY, ORGS_QUERY, REFERENCE_DATA_QUERY, APP_RELEASES_QUERY, SETTINGS_QUERY, SETTINGS_SAVE,
  ORGANIZATION_CHOICES_QUERY, ORGANIZATION_CLINICS_QUERY, OVERVIEW_QUERY, DEVICE_VERSIONS_QUERY, SYNC_SUMMARY_QUERY, DEVICES_QUERY, SYNC_FAILURES_QUERY, QUEUES_QUERY,
  JOBS_QUERY, JOB_RUNS_QUERY, SECURITY_SUMMARY_QUERY, SECURITY_EVENTS_QUERY,
  SET_RING, SUSPEND, RESUME, REQUEST_APPROVAL, OPERATIONS_QUERY,
  PROVISIONING_QUERY, PROVISION, RETRY_PROVISIONING, INVITE_OWNER, MARK_LIVE, MIGRATIONS_QUERY, RUN_MIGRATIONS, BACKUP_OVERVIEW_QUERY, BACKUPS_QUERY, APPROVALS_QUERY, DECIDE_APPROVAL,
  FLAGS_QUERY, SET_FLAG_OVERRIDE, CREATE_FLAG, UPDATE_FLAG, ARCHIVE_FLAG,
  FLEET_SETTINGS_QUERY, SET_SETTING, SET_SETTING_OVERRIDE, SUPPORT_SESSIONS_QUERY, SWITCHES_QUERY, SET_SWITCH,
  ANNOUNCEMENTS_QUERY, CREATE_ANNOUNCEMENT, UPDATE_ANNOUNCEMENT, PUBLISH_ANNOUNCEMENT, WITHDRAW_ANNOUNCEMENT,
  DATA_REQUESTS_QUERY, CREATE_DATA_REQUEST, UPDATE_DATA_REQUEST, SUPPORT_ORGS_QUERY, OPEN_SUPPORT_SESSION, CLOSE_SUPPORT_SESSION, SUPPORT_LOOKUP,
  BILLING_QUERY, SET_SUBSCRIPTION, CANCEL_SUBSCRIPTION, INVOICES_QUERY, RECORD_INVOICE, MARK_INVOICE_PAID, VOID_INVOICE, CHANGE_INVOICE_DUE_DATE, USAGE_QUERY, USAGE_OVERVIEW_QUERY,
};

for (const [name, document] of Object.entries(DOCUMENTS)) {
  test(`${name} is valid against the SDL`, () => { assert.deepEqual(check(document), []); });
}

const sdlRoots = kind => Object.keys(schema.types[kind].fields);

test("the app only uses fields the SDL has, and every root field it calls is listed here", () => {
  const roots = new Set();
  for (const document of Object.values(DOCUMENTS)) for (const s of parseOperation(document).selections) roots.add(s.name);
  for (const name of roots) assert.ok([...sdlRoots("Query"), ...sdlRoots("Mutation")].includes(name), name);
  assert.deepEqual([...roots].sort(), [
    "activity", "announcements", "appReleases", "approvals", "archiveFeatureFlag", "auditEvents", "backupOverview", "backups", "billing", "cancelSubscription", "changeInvoiceDueDate", "closeSupportSession", "createAnnouncement", "createDataRequest", "createFeatureFlag", "dataAccessEvents", "dataRequests", "decideApproval", "devices", "featureFlags", "fleetSwitches",
    "inviteOrganizationOwner", "invoices", "jobRuns", "jobs", "markInvoicePaid", "markOrganizationLive", "me", "migrations", "openSupportSession", "operations",
    "organization", "organizations", "overview", "provisionOrganization", "provisioning", "publishAnnouncement", "queues",
    "recordInvoice", "referenceData", "requestApproval", "resumeOrganization", "retryProvisioning", "runMigrations", "savePreferences", "securityEvents", "securitySummary",
    "setFlagOverride", "setFleetSwitch", "setOrganizationRing", "setSetting", "setSettingOverride", "setSubscription", "settings", "supportLookup", "supportSessions", "suspendOrganization",
    "syncFailures", "syncSummary", "team", "updateAnnouncement", "updateDataRequest", "updateFeatureFlag", "usage", "usageOverview", "voidInvoice", "withdrawAnnouncement",
  ]);
});

test("every query and mutation of the admin API is used by some screen", () => {
  const roots = new Set();
  for (const document of Object.values(DOCUMENTS)) for (const s of parseOperation(document).selections) roots.add(s.name);
  assert.deepEqual([...sdlRoots("Query"), ...sdlRoots("Mutation")].filter(name => !roots.has(name)), []);
});

test("the checker refuses a phase 2 query the real API would refuse", () => {
  const refused = (document, pattern) => assert.match(check(document).join("\n"), pattern);
  refused("query Q($f: FleetDeviceFilter) { devices(filter: $f) { nextCursor } }", /\$f is FleetDeviceFilter but filter is FleetDeviceFilter!/);
  refused("query { syncFailures { nextCursor } }", /argument organizationId is required/);
  refused("query Q($id: ID!) { syncFailures(organizationId: $id) { items { id recordId } } }", /no field recordId on FleetSyncFailure/);
  refused("query { queues { queues { name oldestMessageAge } } }", /no field oldestMessageAge on FleetQueue/);
  refused("query { jobs { name nextRunAt } }", /no field nextRunAt on FleetJob/);
  refused("query { overview { uptime } }", /no field uptime on FleetOverview/);
});

test("the checker refuses what the real API would refuse", () => {
  const refused = (document, pattern) => assert.match(check(document).join("\n"), pattern);
  refused("query { organizations { id plan } }", /no field plan on FleetOrganization/);
  refused("query { organizations }", /needs a selection/);
  refused("query { me { id { nope } } }", /has no fields to select/);
  refused("query { organization { organization { id } } }", /argument id is required/);
  refused("query Q($id: String!) { organization(id: $id) { organization { id } } }", /\$id is String! but id is ID!/);
  refused("query { nothingHere }", /no field nothingHere on Query/);
  refused("query Q($f: FleetAuditFilter) { auditEvents(filter: $f) { nextCursor } }", /\$f is FleetAuditFilter but filter is FleetAuditFilter!/);
  refused("query Q($id: ID!) { organizations { id } }", /\$id is declared and never used/);
});

test("the checker refuses a phase 5 request the real API would refuse", () => {
  const refused = (document, pattern) => assert.match(check(document).join("\n"), pattern);
  refused("query { invoices { id plan } }", /no field plan on FleetInvoice/);
  refused("query { usage { seats } }", /argument organizationId is required/);
  refused("mutation Q($d: String!) { markInvoicePaid(id: \"x\", paidOn: $d, reference: \"r\") { id } }", /\$d is String! but paidOn is AWSDate!/);
  refused("query { billing { subscription } }", /needs a selection/);
});
