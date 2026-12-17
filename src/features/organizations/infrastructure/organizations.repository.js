// organizations.repository.js — the organizations list, and the changes made from it: ring, suspend, resume,
// and asking to delete. The admin API in api mode, sample rows in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizations, mapOrganization, ORGANIZATION_FIELDS} from "../../../shared/infrastructure/organizationsDirectory.js";
import {requestApproval} from "../../../shared/infrastructure/approvals.js";
import {sampleOrganizations} from "./organizations.sample.js";

export const SET_RING = `mutation FleetSetRing($organizationId: ID!, $ring: Int!) { setOrganizationRing(organizationId: $organizationId, ring: $ring) { ${ORGANIZATION_FIELDS} } }`;
export const SUSPEND = `mutation FleetSuspend($organizationId: ID!, $reason: String!) { suspendOrganization(organizationId: $organizationId, reason: $reason) { ${ORGANIZATION_FIELDS} } }`;
export const RESUME = `mutation FleetResume($organizationId: ID!, $reason: String!) { resumeOrganization(organizationId: $organizationId, reason: $reason) { ${ORGANIZATION_FIELDS} } }`;

// One row per organization. Health, backlog, storage, version and plan are not in the API yet, so they are not in the model.
export const toOrganizationRow = o => ({
  id: o.id, name: o.name, mark: o.mark, color: o.color, schema: o.schema, state: o.state, route: `org-${o.slug}`,
  groups: o.groups, clinics: o.clinics, activeClinics: o.activeClinics, staff: o.staff, clients: o.clients, patients: o.patients,
  createdAt: o.createdAt, lastActivityAt: o.lastActivityAt,
  status: o.status, ring: o.ring, owner: o.owner, schemaReady: o.schemaReady, liveAt: o.liveAt, suspendedAt: o.suspendedAt, suspendedReason: o.suspendedReason,
});

export function toOrganizationsPage(orgs) {
  return {source: "api", total: orgs.length, rows: orgs.map(toOrganizationRow)};
}

const changed = answer => toOrganizationRow(mapOrganization(answer));

export const organizationsRepository = {
  load: async () => (isSampleMode() ? sampleOrganizations() : toOrganizationsPage(await loadOrganizations())),
  setRing: async (organizationId, ring) => changed((await adminApi.query(SET_RING, {organizationId, ring})).setOrganizationRing),
  suspend: async (organizationId, reason) => changed((await adminApi.query(SUSPEND, {organizationId, reason})).suspendOrganization),
  resume: async (organizationId, reason) => changed((await adminApi.query(RESUME, {organizationId, reason})).resumeOrganization),
  requestDelete: (organizationId, reason) => requestApproval({action: "DELETE_ORGANIZATION", organizationId, reason}),
};
