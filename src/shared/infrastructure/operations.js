// operations.js — the queued work the admin API's background runner carries out: building a new organization's
// schema, and migrating one. Used by Provisioning and Migrations.
import {adminApi} from "./adminApi.js";
import {cleanFilter, pageInput, toPage} from "./paging.js";

export const OPERATION_FIELDS = "id kind status organizationId organizationName ring step filesApplied errorMessage requestedByEmail requestedAt startedAt finishedAt";
export const OPERATIONS_QUERY = `query FleetOperations($filter: FleetOperationFilter, $page: FleetPageInput) {
  operations(filter: $filter, page: $page) { items { ${OPERATION_FIELDS} } nextCursor }
}`;

export const mapOperation = op => ({
  id: op.id, kind: op.kind, status: op.status, organizationId: op.organizationId || null, organization: op.organizationName || "",
  ring: typeof op.ring === "number" ? op.ring : null, step: op.step || "", filesApplied: op.filesApplied, error: op.errorMessage || "",
  requestedBy: op.requestedByEmail || "", requestedAt: op.requestedAt, startedAt: op.startedAt || null, finishedAt: op.finishedAt || null,
});

// filter: {organizationId, kind, status}. An empty filter is not sent.
export async function loadOperations(filter, cursor, limit = 25) {
  const clean = cleanFilter(filter || {}, ["organizationId", "kind", "status"]);
  const variables = {page: pageInput(cursor, limit)};
  if (Object.keys(clean).length) variables.filter = clean;
  return toPage((await adminApi.query(OPERATIONS_QUERY, variables)).operations, mapOperation);
}
