// data-requests.repository.js — requests to export, correct or delete personal data, or to offboard an organization:
// the record of each and its steps. An engineer does the work. The admin API in api mode; data-requests.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleDataRequests} from "./data-requests.sample.js";

const FIELDS = "id reference organizationId organizationName kind subject requestedBy receivedAt dueAt status closedAt overdue events { status note staffEmail createdAt }";
export const DATA_REQUESTS_QUERY = `query FleetDataRequests($status: FleetDataRequestStatus) { dataRequests(status: $status) { ${FIELDS} } }`;
export const CREATE_DATA_REQUEST = `mutation FleetCreateDataRequest($input: FleetDataRequestInput!) { createDataRequest(input: $input) { ${FIELDS} } }`;
export const UPDATE_DATA_REQUEST = `mutation FleetUpdateDataRequest($id: ID!, $status: FleetDataRequestStatus!, $note: String) { updateDataRequest(id: $id, status: $status, note: $note) { ${FIELDS} } }`;

export const mapDataRequest = r => ({
  id: r.id, reference: r.reference, organizationId: r.organizationId, organization: r.organizationName, kind: r.kind, subject: r.subject, requestedBy: r.requestedBy,
  receivedAt: r.receivedAt, dueAt: r.dueAt, status: r.status, closedAt: r.closedAt || null, overdue: r.overdue === true,
  events: r.events.map(e => ({status: e.status, note: e.note || "", staff: e.staffEmail, at: e.createdAt})),
});

export const dataRequestsRepository = {
  // Every request, newest first, at most 200. The page filters by status itself so its chips can count.
  load: async () => (isSampleMode() ? sampleDataRequests() : {source: "api", requests: (await adminApi.query(DATA_REQUESTS_QUERY, {})).dataRequests.map(mapDataRequest)}),
  organizations: () => loadOrganizationChoices(),
  create: async input => mapDataRequest((await adminApi.query(CREATE_DATA_REQUEST, {input})).createDataRequest),
  // An empty note is not sent.
  move: async (id, status, note) => {
    const variables = {id, status};
    if (note && note.trim()) variables.note = note.trim();
    return mapDataRequest((await adminApi.query(UPDATE_DATA_REQUEST, variables)).updateDataRequest);
  },
};
