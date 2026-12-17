// releases.repository.js — migrations: each organization's schema version, the rings, running a ring, and the
// migrations queued. The admin API in api mode; releases.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOperations, mapOperation, OPERATION_FIELDS} from "../../../shared/infrastructure/operations.js";
import {sampleReleases} from "./releases.sample.js";

export const MIGRATIONS_QUERY = `query FleetMigrations {
  migrations {
    filesTotal newestFile
    rings { ring organizationCount behindCount blockedReason }
    organizations { organizationId organizationName schemaName ring status filesApplied filesPending baseline lastAppliedAt lastOperation { ${OPERATION_FIELDS} } }
  }
}`;
export const RUN_MIGRATIONS = `mutation FleetRunMigrations($ring: Int!, $reason: String!) { runMigrations(ring: $ring, reason: $reason) { ${OPERATION_FIELDS} } }`;

export const mapSchemaVersion = s => ({
  organizationId: s.organizationId, organization: s.organizationName, schema: s.schemaName, ring: s.ring, status: s.status,
  applied: s.filesApplied, pending: s.filesPending, baseline: s.baseline === true, lastAppliedAt: s.lastAppliedAt || null,
  lastOperation: s.lastOperation ? mapOperation(s.lastOperation) : null,
});

export const mapMigrations = m => ({
  source: "api",
  filesTotal: m.filesTotal, newestFile: m.newestFile || "",
  rings: m.rings.map(r => ({ring: r.ring, organizations: r.organizationCount, behind: r.behindCount, blockedReason: r.blockedReason || ""})),
  schemas: m.organizations.map(mapSchemaVersion),
});

export const releasesRepository = {
  load: async () => (isSampleMode() ? sampleReleases() : mapMigrations((await adminApi.query(MIGRATIONS_QUERY)).migrations)),
  operations: cursor => loadOperations({kind: "MIGRATE"}, cursor),
  runRing: async (ring, reason) => (await adminApi.query(RUN_MIGRATIONS, {ring, reason})).runMigrations.map(mapOperation),
};
