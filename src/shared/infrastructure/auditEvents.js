// auditEvents.js — an organization's own audit log and data-access log, read through the admin API.
// The API returns what happened without the values: field names only, no client or patient identifiers.
// Used by Organization detail and by Audit and access.
import {adminApi, isSampleMode} from "./adminApi.js";
import {SAMPLE_AUDIT_EVENTS, SAMPLE_DATA_ACCESS} from "./sampleAudit.js";

export const AUDIT_EVENTS_QUERY = `query FleetAuditEvents($filter: FleetAuditFilter!, $page: FleetPageInput) {
  auditEvents(filter: $filter, page: $page) {
    items { id occurredAt clinicId clinicName actorName actorRoles action entityTable changedFieldNames apiName success requestId }
    nextCursor
  }
}`;

export const DATA_ACCESS_QUERY = `query FleetDataAccessEvents($filter: FleetDataAccessFilter!, $page: FleetPageInput) {
  dataAccessEvents(filter: $filter, page: $page) {
    items { id occurredAt clinicId clinicName actorName entityType accessType purpose success requestId }
    nextCursor
  }
}`;

// Only the keys the viewer set go to the API: an empty string is not a filter.
export function cleanFilter(filter, allowed) {
  const out = {};
  for (const key of allowed) {
    const v = filter[key];
    if (v === true || v === false || (typeof v === "string" && v.trim() !== "")) out[key] = typeof v === "string" ? v.trim() : v;
  }
  return out;
}
const AUDIT_KEYS = ["organizationId", "clinicId", "action", "entityTable", "success", "from", "to"];
const ACCESS_KEYS = ["organizationId", "clinicId", "entityType", "from", "to"];

export const mapAuditEvent = e => ({
  id: e.id, occurredAt: e.occurredAt, clinic: e.clinicName || "", actor: e.actorName || "", roles: e.actorRoles || [],
  action: e.action, table: e.entityTable, fields: e.changedFieldNames || [], api: e.apiName || "", ok: e.success, requestId: e.requestId || "",
});

export const mapDataAccessEvent = e => ({
  id: e.id, occurredAt: e.occurredAt, clinic: e.clinicName || "", actor: e.actorName || "",
  entity: e.entityType, access: e.accessType || "", purpose: e.purpose || "", ok: e.success, requestId: e.requestId || "",
});

const toPage = (page, map) => ({items: page.items.map(map), nextCursor: page.nextCursor || null});
const pageInput = (cursor, limit) => (cursor ? {limit, cursor} : {limit});

export async function loadAuditEvents(filter, cursor, limit = 50) {
  if (isSampleMode()) return toPage({items: SAMPLE_AUDIT_EVENTS, nextCursor: null}, mapAuditEvent);
  const data = await adminApi.query(AUDIT_EVENTS_QUERY, {filter: cleanFilter(filter, AUDIT_KEYS), page: pageInput(cursor, limit)});
  return toPage(data.auditEvents, mapAuditEvent);
}

export async function loadDataAccessEvents(filter, cursor, limit = 50) {
  if (isSampleMode()) return toPage({items: SAMPLE_DATA_ACCESS, nextCursor: null}, mapDataAccessEvent);
  const data = await adminApi.query(DATA_ACCESS_QUERY, {filter: cleanFilter(filter, ACCESS_KEYS), page: pageInput(cursor, limit)});
  return toPage(data.dataAccessEvents, mapDataAccessEvent);
}
