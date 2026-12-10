// organizations.repository.js — the organizations list. The admin API in api mode, sample rows in sample mode.
import {isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizations} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleOrganizations} from "./organizations.sample.js";

// One row per organization. Health, backlog, storage, version and plan are not in the API yet, so they are not in the model.
export function toOrganizationsPage(orgs) {
  return {
    source: "api",
    total: orgs.length,
    rows: orgs.map(o => ({
      id: o.id, name: o.name, mark: o.mark, color: o.color, schema: o.schema, state: o.state, route: `org-${o.slug}`,
      groups: o.groups, clinics: o.clinics, activeClinics: o.activeClinics, staff: o.staff, clients: o.clients, patients: o.patients,
      createdAt: o.createdAt, lastActivityAt: o.lastActivityAt,
    })),
  };
}

export const organizationsRepository = {
  load: async () => (isSampleMode() ? sampleOrganizations() : toOrganizationsPage(await loadOrganizations())),
};
