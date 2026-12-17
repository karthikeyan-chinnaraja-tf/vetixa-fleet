// organizationsDirectory.js — the list of organizations, as the admin API returns it. One row per schema.
// Used by every feature that lists organizations or lets the viewer pick one.
import {adminApi} from "./adminApi.js";
import {orgSlug, orgInitials, orgColor} from "../domain/orgIdentity.js";

export const ORGANIZATION_FIELDS = "id code name schemaName status createdAt clinicGroupCount clinicCount activeClinicCount staffCount clientCount patientCount lastActivityAt ring ownerEmail schemaReady liveAt suspendedAt suspendedReason";
export const ORGANIZATIONS_QUERY = `query FleetOrganizations { organizations { ${ORGANIZATION_FIELDS} } }`;

const STATE = {LIVE: "live", PROVISIONING: "provisioning", SUSPENDED: "suspended", DELETED: "deleted"};

export function mapOrganization(o) {
  return {
    id: o.id, code: o.code, name: o.name, schema: o.schemaName,
    state: STATE[o.status] || "unknown",
    slug: orgSlug(o), mark: orgInitials(o.name), color: orgColor(o.code || o.id),
    createdAt: o.createdAt, lastActivityAt: o.lastActivityAt || null,
    groups: o.clinicGroupCount, clinics: o.clinicCount, activeClinics: o.activeClinicCount,
    staff: o.staffCount, clients: o.clientCount, patients: o.patientCount,
    status: o.status, ring: typeof o.ring === "number" ? o.ring : null, owner: o.ownerEmail || "", schemaReady: o.schemaReady !== false,
    liveAt: o.liveAt || null, suspendedAt: o.suspendedAt || null, suspendedReason: o.suspendedReason || "",
  };
}

export const loadOrganizations = async () => (await adminApi.query(ORGANIZATIONS_QUERY)).organizations.map(mapOrganization);

// The short list for an organization picker, and one organization's clinics for a clinic picker.
export const ORGANIZATION_CHOICES_QUERY = "query FleetOrganizationChoices { organizations { id code name status } }";
export const ORGANIZATION_CLINICS_QUERY = "query FleetOrganizationClinics($id: ID!) { organization(id: $id) { clinics { id name } } }";

export const mapOrganizationChoice = o => ({id: o.id, name: o.name, code: o.code, slug: orgSlug(o), status: o.status || null});
export const loadOrganizationChoices = async () => (await adminApi.query(ORGANIZATION_CHOICES_QUERY)).organizations.map(mapOrganizationChoice);
export const loadOrganizationClinics = async organizationId =>
  (await adminApi.query(ORGANIZATION_CLINICS_QUERY, {id: organizationId})).organization.clinics.map(c => ({id: c.id, name: c.name}));
