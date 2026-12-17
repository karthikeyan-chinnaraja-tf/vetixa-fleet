// org-detail.repository.js — one organization: its header, clinic groups and clinics, its devices, flags, settings,
// subscription, invoices, usage and its audit log.
// The admin API in api mode. In sample mode the same shapes come from org-detail.sample.js.
import {adminApi, isSampleMode, AdminApiError} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizations, mapOrganization, ORGANIZATION_FIELDS} from "../../../shared/infrastructure/organizationsDirectory.js";
import {loadAuditEvents} from "../../../shared/infrastructure/auditEvents.js";
import {loadSyncSummary, loadDevices, loadSyncFailures} from "../../../shared/infrastructure/deviceSync.js";
import {loadSettings, setSettingOverride} from "../../../shared/infrastructure/fleetSettings.js";
import {loadFlags, setFlagOverride} from "../../../shared/infrastructure/featureFlags.js";
import {loadSupportSessions} from "../../../shared/infrastructure/supportSessions.js";
import {loadBilling, loadInvoices, loadUsage, setSubscription, cancelSubscription, recordInvoice, changeInvoice} from "../../../shared/infrastructure/billing.js";
import {findOrgBySlug} from "../../../shared/domain/orgIdentity.js";
import {SAMPLE_DETAIL, SAMPLE_BUNDLE} from "./org-detail.sample.js";

export const ORGANIZATION_QUERY = `query FleetOrganization($id: ID!) {
  organization(id: $id) {
    organization { ${ORGANIZATION_FIELDS} }
    clinicGroups { id name code status clinicCount }
    clinics { id name code groupId groupName status city state timeZone memberCount pendingInviteCount createdAt }
  }
}`;

const mapClinic = c => ({
  id: c.id, name: c.name, code: c.code || "", groupId: c.groupId || null, status: c.status,
  place: [c.city, c.state].filter(Boolean).join(", "), timeZone: c.timeZone || "",
  members: c.memberCount, pendingInvites: c.pendingInviteCount, createdAt: c.createdAt,
});

// Clinics are listed under their group. A clinic whose group is missing from the list is kept, under no group.
export function mapOrganizationDetail(detail, source = "api") {
  const clinics = detail.clinics.map(mapClinic);
  const groups = detail.clinicGroups.map(g => ({
    id: g.id, name: g.name, code: g.code || "", status: g.status, clinicCount: g.clinicCount,
    clinics: clinics.filter(c => c.groupId === g.id),
  }));
  const known = new Set(groups.map(g => g.id));
  return {
    source,
    org: mapOrganization(detail.organization),
    groups,
    ungrouped: clinics.filter(c => !c.groupId || !known.has(c.groupId)),
    clinics,
    pendingInvites: clinics.reduce((a, c) => a + c.pendingInvites, 0),
  };
}

export const orgDetailRepository = {
  // orgKey is the word after #org-: the organization's code as a slug.
  load: async orgKey => {
    if (isSampleMode()) return mapOrganizationDetail(SAMPLE_DETAIL, "sample");
    const org = findOrgBySlug(await loadOrganizations(), orgKey);
    if (!org) throw new AdminApiError({kind: "api", code: "NOT_FOUND", message: `There is no organization at #org-${orgKey}.`});
    return mapOrganizationDetail((await adminApi.query(ORGANIZATION_QUERY, {id: org.id})).organization);
  },
  auditEvents: (organizationId, cursor) => loadAuditEvents({organizationId}, cursor, 25),
  // Devices and sync: api mode only. In sample mode the tab shows the design's sample instead.
  syncSummary: organizationId => loadSyncSummary(organizationId),
  devices: (organizationId, filter, cursor) => loadDevices({organizationId, ...filter}, cursor),
  syncFailures: (organizationId, cursor) => loadSyncFailures(organizationId, cursor),
  settings: () => loadSettings(),
  supportSessions: organizationId => loadSupportSessions(organizationId),
  // Flags and settings, and this organization's own values for them.
  flags: () => loadFlags(false),
  flagOverride: (key, organizationId, enabled, reason) => setFlagOverride(key, organizationId, enabled, reason),
  settingOverride: (key, organizationId, value, reason) => setSettingOverride(key, organizationId, value, reason),
  // Subscription and usage. A deleted organization has no standing, so that answers null.
  standing: async organizationId => (await loadBilling()).find(s => s.organizationId === organizationId) || null,
  invoices: organizationId => loadInvoices({organizationId}),
  usage: organizationId => loadUsage(organizationId),
  setSubscription: (organizationId, input) => setSubscription(organizationId, input),
  cancelSubscription: (organizationId, reason) => cancelSubscription(organizationId, reason),
  recordInvoice: input => recordInvoice(input),
  changeInvoice: (kind, id, a, b) => changeInvoice(kind, id, a, b),
  // The tabs the API cannot fill read this in sample mode. It is never shown in api mode.
  sample: () => SAMPLE_BUNDLE,
};
