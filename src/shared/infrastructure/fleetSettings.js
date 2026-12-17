// fleetSettings.js — the settings some code reads, each with its fleet value and per-organization values.
// Used by Configuration, an organization's Configuration tab, and the pages that word the device thresholds.
import {adminApi} from "./adminApi.js";

const OVERRIDE_FIELDS = "organizationId organizationName value reason changedByEmail changedAt";
export const SETTING_FIELDS = `key label unit min max defaultValue value usedBy overridable reason changedByEmail changedAt overrides { ${OVERRIDE_FIELDS} }`;
export const FLEET_SETTINGS_QUERY = `query FleetSettings { settings { ${SETTING_FIELDS} } }`;
export const SET_SETTING = `mutation FleetSetSetting($key: String!, $value: Int!, $reason: String!) {
  setSetting(key: $key, value: $value, reason: $reason) { ${SETTING_FIELDS} }
}`;
export const SET_SETTING_OVERRIDE = `mutation FleetSetSettingOverride($key: String!, $organizationId: ID!, $value: Int, $reason: String!) {
  setSettingOverride(key: $key, organizationId: $organizationId, value: $value, reason: $reason) { ${SETTING_FIELDS} }
}`;

export const mapSetting = s => ({
  key: s.key, label: s.label, unit: s.unit, min: s.min, max: s.max, defaultValue: s.defaultValue, value: s.value,
  usedBy: s.usedBy, overridable: s.overridable === true, reason: s.reason || "", changedBy: s.changedByEmail || "", changedAt: s.changedAt || null,
  overrides: s.overrides.map(o => ({organizationId: o.organizationId, organization: o.organizationName, value: o.value, reason: o.reason, changedBy: o.changedByEmail, changedAt: o.changedAt})),
});

export const loadSettings = async () => (await adminApi.query(FLEET_SETTINGS_QUERY)).settings.map(mapSetting);
export const setSetting = async (key, value, reason) =>
  mapSetting((await adminApi.query(SET_SETTING, {key, value, reason: String(reason || "").trim()})).setSetting);
// value null removes the organization's own value.
export const setSettingOverride = async (key, organizationId, value, reason) =>
  mapSetting((await adminApi.query(SET_SETTING_OVERRIDE, {key, organizationId, value: value == null ? null : value, reason: String(reason || "").trim()})).setSettingOverride);
