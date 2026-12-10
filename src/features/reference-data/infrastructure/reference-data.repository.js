// reference-data.repository.js — the catalogs an organization reads, with row counts, and what its clinics have asked for.
// The admin API in api mode; reference-data.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {sampleReferenceData} from "./reference-data.sample.js";

const BODY = `referenceData(organizationId: $id) {
    datasets { id name rowCount clinicAddedCount lastChangedAt }
    pendingRequestCount
    pendingRequests { id kind requestedName requestedCode clinicName requestedByName status createdAt }
  }`;
export const ORGS_QUERY = "query FleetReferenceOrganizations { organizations { id code name } }";
export const REFERENCE_DATA_QUERY = `query FleetReferenceData($id: ID!) {
  organizations { id code name }
  ${BODY}
}`;

export function mapReferenceData(data, organizationId) {
  const ref = data.referenceData;
  return {
    source: "api",
    orgs: data.organizations.map(o => ({id: o.id, name: o.name})),
    organizationId,
    datasets: ref ? ref.datasets.map(d => ({id: d.id, name: d.name, rows: d.rowCount, clinicAdded: d.clinicAddedCount, changedAt: d.lastChangedAt || null})) : [],
    pendingCount: ref ? ref.pendingRequestCount : 0,
    suggestions: ref ? ref.pendingRequests.map(r => ({
      id: r.id, kind: r.kind, name: r.requestedName, code: r.requestedCode || "",
      from: [r.clinicName, r.requestedByName].filter(Boolean).join(" · "), createdAt: r.createdAt, status: r.status,
    })) : [],
    draft: [],
  };
}

export const referenceDataRepository = {
  // Row counts are per organization. With no organization chosen, the first one is used.
  load: async organizationId => {
    if (isSampleMode()) return sampleReferenceData();
    let id = organizationId;
    if (!id) {
      const orgs = (await adminApi.query(ORGS_QUERY)).organizations;
      if (!orgs.length) return mapReferenceData({organizations: [], referenceData: null}, "");
      id = orgs[0].id;
    }
    return mapReferenceData(await adminApi.query(REFERENCE_DATA_QUERY, {id}), id);
  },
};
