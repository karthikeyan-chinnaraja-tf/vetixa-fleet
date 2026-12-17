// flags.repository.js — feature flags: the list with each one's overrides, and the changes an Engineer makes.
// The admin API in api mode; flags.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {FLAG_FIELDS, loadFlags, mapFlag, setFlagOverride} from "../../../shared/infrastructure/featureFlags.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleFlags} from "./flags.sample.js";

export const CREATE_FLAG = `mutation FleetCreateFlag($input: FleetFlagInput!) { createFeatureFlag(input: $input) { ${FLAG_FIELDS} } }`;
export const UPDATE_FLAG = `mutation FleetUpdateFlag($key: String!, $change: FleetFlagChange!) { updateFeatureFlag(key: $key, change: $change) { ${FLAG_FIELDS} } }`;
export const ARCHIVE_FLAG = `mutation FleetArchiveFlag($key: String!) { archiveFeatureFlag(key: $key) { ${FLAG_FIELDS} } }`;

export const flagsRepository = {
  load: async (includeArchived = false) => (isSampleMode() ? sampleFlags() : {source: "api", includeArchived, flags: await loadFlags(includeArchived)}),
  organizations: () => loadOrganizationChoices(),
  create: async input => mapFlag((await adminApi.query(CREATE_FLAG, {input})).createFeatureFlag),
  // change: any of description, defaultEnabled, rolloutRing (-1 stops rings deciding it).
  update: async (key, change) => mapFlag((await adminApi.query(UPDATE_FLAG, {key, change})).updateFeatureFlag),
  archive: async key => mapFlag((await adminApi.query(ARCHIVE_FLAG, {key})).archiveFeatureFlag, true),
  override: (key, organizationId, enabled, reason) => setFlagOverride(key, organizationId, enabled, reason),
};
