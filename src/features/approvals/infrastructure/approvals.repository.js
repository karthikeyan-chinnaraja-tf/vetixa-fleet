// approvals.repository.js — requests that need a second Engineer: the list, a decision, and asking to delete.
// The admin API in api mode; approvals.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {APPROVAL_FIELDS, mapApproval, requestApproval} from "../../../shared/infrastructure/approvals.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleApprovals} from "./approvals.sample.js";

export const APPROVALS_QUERY = `query FleetApprovals($status: FleetApprovalStatus) { approvals(status: $status) { ${APPROVAL_FIELDS} } }`;
export const DECIDE_APPROVAL = `mutation FleetDecideApproval($id: ID!, $approve: Boolean!, $note: String) { decideApproval(id: $id, approve: $approve, note: $note) { ${APPROVAL_FIELDS} } }`;

export const approvalsRepository = {
  // Every request, newest first, at most 100. The page filters by status itself so its chips can count.
  load: async () => (isSampleMode() ? sampleApprovals() : {source: "api", approvals: (await adminApi.query(APPROVALS_QUERY, {})).approvals.map(mapApproval)}),
  organizations: () => loadOrganizationChoices(),
  decide: async (id, approve, note) => {
    const variables = {id, approve};
    if (note && note.trim()) variables.note = note.trim();
    return mapApproval((await adminApi.query(DECIDE_APPROVAL, variables)).decideApproval);
  },
  requestDelete: (organizationId, reason) => requestApproval({action: "DELETE_ORGANIZATION", organizationId, reason}),
};
