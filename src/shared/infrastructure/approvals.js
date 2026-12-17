// approvals.js — requests that need a second Engineer: deleting an organization and restoring one from a backup.
// Asked for from Organizations, Backups and Approvals; decided on Approvals.
import {adminApi} from "./adminApi.js";

export const APPROVAL_FIELDS = "id action status organizationId organizationName backupId reason requestedByEmail requestedAt decidedByEmail decidedAt decisionNote executedAt expiresAt canDecide";
export const REQUEST_APPROVAL = `mutation FleetRequestApproval($input: FleetApprovalInput!) {
  requestApproval(input: $input) { ${APPROVAL_FIELDS} }
}`;

export const mapApproval = a => ({
  id: a.id, action: a.action, status: a.status, organizationId: a.organizationId, organization: a.organizationName,
  backupId: a.backupId || null, reason: a.reason, requestedBy: a.requestedByEmail, requestedAt: a.requestedAt,
  decidedBy: a.decidedByEmail || "", decidedAt: a.decidedAt || null, note: a.decisionNote || "", executedAt: a.executedAt || null,
  expiresAt: a.expiresAt, canDecide: a.canDecide === true,
});

// action: DELETE_ORGANIZATION, or RESTORE_ORGANIZATION with the backup to restore.
export async function requestApproval({action, organizationId, reason, backupId}) {
  const input = {action, organizationId, reason: String(reason || "").trim()};
  if (backupId) input.backupId = backupId;
  return mapApproval((await adminApi.query(REQUEST_APPROVAL, {input})).requestApproval);
}
