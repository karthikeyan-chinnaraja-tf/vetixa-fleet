// Every document the app sends, checked against the SDL copy in test/fixtures/fleet.schema.gql.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseSchema, parseOperation, validateOperation} from "./support/miniGraphql.js";
import {ME_QUERY, SAVE_PREFERENCES} from "../src/shared/infrastructure/me.repository.js";
import {ORGANIZATIONS_QUERY} from "../src/shared/infrastructure/organizationsDirectory.js";
import {AUDIT_EVENTS_QUERY, DATA_ACCESS_QUERY} from "../src/shared/infrastructure/auditEvents.js";
import {ORGANIZATION_QUERY} from "../src/features/org-detail/infrastructure/org-detail.repository.js";
import {DIRECTORY_QUERY, CLINICS_QUERY, ACTIVITY_QUERY} from "../src/features/audit/infrastructure/audit.repository.js";
import {ORGS_QUERY, REFERENCE_DATA_QUERY} from "../src/features/reference-data/infrastructure/reference-data.repository.js";
import {APP_RELEASES_QUERY} from "../src/features/app-releases/infrastructure/app-releases.repository.js";
import {SETTINGS_QUERY, SAVE_PREFERENCES as SETTINGS_SAVE} from "../src/features/settings/infrastructure/settings.repository.js";

const schema = parseSchema(readFileSync(new URL("./fixtures/fleet.schema.gql", import.meta.url), "utf8"));
const check = document => validateOperation(schema, parseOperation(document));

const DOCUMENTS = {
  ME_QUERY, SAVE_PREFERENCES, ORGANIZATIONS_QUERY, AUDIT_EVENTS_QUERY, DATA_ACCESS_QUERY, ORGANIZATION_QUERY,
  DIRECTORY_QUERY, CLINICS_QUERY, ACTIVITY_QUERY, ORGS_QUERY, REFERENCE_DATA_QUERY, APP_RELEASES_QUERY, SETTINGS_QUERY, SETTINGS_SAVE,
};

for (const [name, document] of Object.entries(DOCUMENTS)) {
  test(`${name} is valid against the SDL`, () => { assert.deepEqual(check(document), []); });
}

test("the app only uses fields the SDL has: every root field it calls is one of the nine queries or the one mutation", () => {
  const roots = new Set();
  for (const document of Object.values(DOCUMENTS)) for (const s of parseOperation(document).selections) roots.add(s.name);
  assert.deepEqual([...roots].sort(), ["activity", "appReleases", "auditEvents", "dataAccessEvents", "me", "organization", "organizations", "referenceData", "savePreferences", "team"]);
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
