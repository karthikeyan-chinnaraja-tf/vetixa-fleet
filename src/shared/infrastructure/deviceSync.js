// deviceSync.js — what devices last reported: an organization's summary, its devices, and the changes a device
// gave up on. Read through the admin API. Used by Sync and queues and by Organization detail.
// A sync failure says what kind of change failed and why. The API never returns which record or its values.
import {adminApi} from "./adminApi.js";
import {cleanFilter, pageInput, toPage} from "./paging.js";

export const VERSION_FIELDS = "platform appVersion deviceCount";
export const mapVersionCount = v => ({platform: v.platform, version: v.appVersion, devices: v.deviceCount});

export const SYNC_SUMMARY_QUERY = `query FleetSyncSummary($id: ID!) {
  syncSummary(organizationId: $id) {
    organizationId deviceCount healthyCount behindCount failingCount silentCount pendingChanges failedChanges lastHeartbeatAt
    versions { ${VERSION_FIELDS} }
  }
}`;

export const DEVICES_QUERY = `query FleetDevices($filter: FleetDeviceFilter!, $page: FleetPageInput) {
  devices(filter: $filter, page: $page) {
    items { id deviceName platform osVersion appVersion userName clinicId clinicName state pendingChanges failedChanges lastPullAt lastPushAt lastErrorCode lastErrorAt firstSeenAt lastSeenAt }
    nextCursor
  }
}`;

export const SYNC_FAILURES_QUERY = `query FleetSyncFailures($id: ID!, $page: FleetPageInput) {
  syncFailures(organizationId: $id, page: $page) {
    items { id deviceId deviceName clinicName userName entityType operation errorCode attempts firstFailedAt lastFailedAt }
    nextCursor
  }
}`;

export const mapSyncSummary = s => ({
  organizationId: s.organizationId, devices: s.deviceCount, healthy: s.healthyCount, behind: s.behindCount, failing: s.failingCount, silent: s.silentCount,
  pending: s.pendingChanges, failed: s.failedChanges, lastHeartbeatAt: s.lastHeartbeatAt || null, versions: s.versions.map(mapVersionCount),
});

export const mapDevice = d => ({
  id: d.id, name: d.deviceName || "", platform: d.platform, os: d.osVersion || "", version: d.appVersion, user: d.userName || "",
  clinicId: d.clinicId || null, clinic: d.clinicName || "", state: d.state, pending: d.pendingChanges, failed: d.failedChanges,
  lastPullAt: d.lastPullAt || null, lastPushAt: d.lastPushAt || null, errorCode: d.lastErrorCode || "", errorAt: d.lastErrorAt || null,
  firstSeenAt: d.firstSeenAt, lastSeenAt: d.lastSeenAt,
});

export const mapSyncFailure = f => ({
  id: f.id, deviceId: f.deviceId, device: f.deviceName || "", clinic: f.clinicName || "", user: f.userName || "",
  entity: f.entityType, operation: f.operation, errorCode: f.errorCode, attempts: f.attempts, firstFailedAt: f.firstFailedAt, lastFailedAt: f.lastFailedAt,
});

const DEVICE_KEYS = ["organizationId", "clinicId", "state", "appVersion"];

export const loadSyncSummary = async organizationId => mapSyncSummary((await adminApi.query(SYNC_SUMMARY_QUERY, {id: organizationId})).syncSummary);

export async function loadDevices(filter, cursor, limit = 25) {
  const data = await adminApi.query(DEVICES_QUERY, {filter: cleanFilter(filter, DEVICE_KEYS), page: pageInput(cursor, limit)});
  return toPage(data.devices, mapDevice);
}

export async function loadSyncFailures(organizationId, cursor, limit = 25) {
  const data = await adminApi.query(SYNC_FAILURES_QUERY, {id: organizationId, page: pageInput(cursor, limit)});
  return toPage(data.syncFailures, mapSyncFailure);
}
