// organizationsDirectory.js — the list of organizations, as the admin API returns it. One row per schema.
// Used by every feature that lists organizations or lets the viewer pick one.
import {adminApi} from "./adminApi.js";
import {orgSlug, orgInitials, orgColor} from "../domain/orgIdentity.js";

export const ORGANIZATION_FIELDS = "id code name schemaName status createdAt clinicGroupCount clinicCount activeClinicCount staffCount clientCount patientCount lastActivityAt";
export const ORGANIZATIONS_QUERY = `query FleetOrganizations { organizations { ${ORGANIZATION_FIELDS} } }`;

const STATE = {LIVE: "live", PROVISIONING: "provisioning", SUSPENDED: "suspended"};

export function mapOrganization(o) {
  return {
    id: o.id, code: o.code, name: o.name, schema: o.schemaName,
    state: STATE[o.status] || "unknown",
    slug: orgSlug(o), mark: orgInitials(o.name), color: orgColor(o.code || o.id),
    createdAt: o.createdAt, lastActivityAt: o.lastActivityAt || null,
    groups: o.clinicGroupCount, clinics: o.clinicCount, activeClinics: o.activeClinicCount,
    staff: o.staffCount, clients: o.clientCount, patients: o.patientCount,
  };
}

export const loadOrganizations = async () => (await adminApi.query(ORGANIZATIONS_QUERY)).organizations.map(mapOrganization);
