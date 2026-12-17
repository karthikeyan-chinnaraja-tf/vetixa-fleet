// featureFlags.js — engineering's on/off switches for features, separate from the subscription, and their
// per-organization overrides. Used by Feature flags and an organization's Flags tab.
import {adminApi} from "./adminApi.js";

const OVERRIDE_FIELDS = "organizationId organizationName enabled reason setByEmail setAt";
export const FLAG_FIELDS = `key description kind defaultEnabled rolloutRing enabledCount organizationCount overrides { ${OVERRIDE_FIELDS} } createdByEmail createdAt updatedAt`;
export const FLAGS_QUERY = `query FleetFeatureFlags($includeArchived: Boolean) { featureFlags(includeArchived: $includeArchived) { ${FLAG_FIELDS} } }`;
// The contract has no archived field, so the active keys are read beside the full list to tell the two apart.
export const ACTIVE_FLAG_KEYS_QUERY = "query FleetActiveFlagKeys { featureFlags { key } }";
export const SET_FLAG_OVERRIDE = `mutation FleetSetFlagOverride($key: String!, $organizationId: ID!, $enabled: Boolean, $reason: String!) {
  setFlagOverride(key: $key, organizationId: $organizationId, enabled: $enabled, reason: $reason) { ${FLAG_FIELDS} }
}`;

export const mapFlag = (f, archived = false) => ({
  key: f.key, description: f.description, kind: f.kind, defaultEnabled: f.defaultEnabled === true,
  rolloutRing: typeof f.rolloutRing === "number" ? f.rolloutRing : null,
  enabledCount: f.enabledCount, organizationCount: f.organizationCount, archived,
  overrides: f.overrides.map(o => ({organizationId: o.organizationId, organization: o.organizationName, enabled: o.enabled, reason: o.reason, setBy: o.setByEmail, setAt: o.setAt})),
  createdBy: f.createdByEmail, createdAt: f.createdAt, updatedAt: f.updatedAt,
});

// The flags still sent to the clinic app; with includeArchived, the archived ones too, marked.
export async function loadFlags(includeArchived = false) {
  if (!includeArchived) return (await adminApi.query(FLAGS_QUERY, {includeArchived: false})).featureFlags.map(f => mapFlag(f));
  const [all, active] = await Promise.all([adminApi.query(FLAGS_QUERY, {includeArchived: true}), adminApi.query(ACTIVE_FLAG_KEYS_QUERY)]);
  const live = new Set(active.featureFlags.map(f => f.key));
  return all.featureFlags.map(f => mapFlag(f, !live.has(f.key)));
}

// enabled null removes the override.
export const setFlagOverride = async (key, organizationId, enabled, reason) =>
  mapFlag((await adminApi.query(SET_FLAG_OVERRIDE, {key, organizationId, enabled: enabled == null ? null : enabled, reason: String(reason || "").trim()})).setFlagOverride);
