// sync.repository.js — what devices last reported, per organization, and the server queues, fleet-wide.
// The admin API in api mode; sync.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizationChoices, loadOrganizationClinics} from "../../../shared/infrastructure/organizationsDirectory.js";
import {loadSyncSummary, loadDevices, loadSyncFailures} from "../../../shared/infrastructure/deviceSync.js";
import {loadSettings} from "../../../shared/infrastructure/fleetSettings.js";
import {sampleSync} from "./sync.sample.js";

export const QUEUES_QUERY = `query FleetQueues {
  queues { available unavailableReason checkedAt queues { name waiting inFlight delayed deadLetter } }
}`;

// When the queues could not be read there are no rows at all, so a count of zero can never be shown for them.
export function mapQueues(q) {
  return {
    available: q.available,
    unavailableReason: q.unavailableReason || "",
    checkedAt: q.checkedAt || null,
    queues: q.available ? q.queues.map(x => ({name: x.name, waiting: x.waiting, inFlight: x.inFlight, delayed: x.delayed, deadLetter: x.deadLetter})) : [],
  };
}

export const syncRepository = {
  // In api mode the page starts from the organizations to pick from; devices are per organization.
  load: async () => (isSampleMode() ? sampleSync() : {source: "api", orgs: await loadOrganizationChoices()}),
  summary: organizationId => loadSyncSummary(organizationId),
  clinics: organizationId => loadOrganizationClinics(organizationId),
  devices: (organizationId, filter, cursor) => loadDevices({organizationId, ...filter}, cursor, 25),
  failures: (organizationId, cursor) => loadSyncFailures(organizationId, cursor, 25),
  queues: async () => mapQueues((await adminApi.query(QUEUES_QUERY)).queues),
  // The silent and behind thresholds are settings, per organization when it has its own value.
  settings: () => loadSettings(),
};
