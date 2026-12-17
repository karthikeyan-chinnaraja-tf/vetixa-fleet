// configuration.repository.js — the fleet-wide switches and the settings some code reads, with per-organization
// values. The admin API in api mode; configuration.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {loadSettings, setSetting, setSettingOverride} from "../../../shared/infrastructure/fleetSettings.js";
import {sampleConfiguration} from "./configuration.sample.js";

const SWITCH_FIELDS = "key enabled message reason changedByEmail changedAt";
export const SWITCHES_QUERY = `query FleetSwitches { fleetSwitches { ${SWITCH_FIELDS} } }`;
export const SET_SWITCH = `mutation FleetSetSwitch($key: FleetSwitchKey!, $enabled: Boolean!, $reason: String!, $message: String) {
  setFleetSwitch(key: $key, enabled: $enabled, reason: $reason, message: $message) { ${SWITCH_FIELDS} }
}`;

export const mapSwitch = w => ({key: w.key, enabled: w.enabled === true, message: w.message || "", reason: w.reason || "", changedBy: w.changedByEmail || "", changedAt: w.changedAt || null});

export const configurationRepository = {
  // In api mode the page starts from the organizations an override can be for; switches and settings load on their own.
  load: async () => (isSampleMode() ? sampleConfiguration() : {source: "api", orgs: await loadOrganizationChoices()}),
  switches: async () => (await adminApi.query(SWITCHES_QUERY)).fleetSwitches.map(mapSwitch),
  settings: () => loadSettings(),
  // A message is sent only for the maintenance banner.
  setSwitch: async (key, enabled, reason, message) => {
    const variables = {key, enabled, reason: String(reason || "").trim()};
    if (key === "MAINTENANCE_BANNER" && message && message.trim()) variables.message = message.trim();
    return mapSwitch((await adminApi.query(SET_SWITCH, variables)).setFleetSwitch);
  },
  setSetting: (key, value, reason) => setSetting(key, value, reason),
  setOverride: (key, organizationId, value, reason) => setSettingOverride(key, organizationId, value, reason),
};
