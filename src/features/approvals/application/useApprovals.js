// useApprovals.js — the page's use cases: the requests, the organizations to ask about, deciding and asking.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {approvalsRepository} from "../infrastructure/approvals.repository.js";
import {replaceApproval} from "../domain/approvals.rules.js";

export const useApprovals = () => useRemote(() => approvalsRepository.load(), []);
export const useDeletableOrganizations = enabled => useRemote(() => (enabled ? approvalsRepository.organizations() : []), [enabled]);
export const useApprovalPermissions = usePermissions;

// The answer replaces the request on screen, or adds it at the top.
const shown = remote => a => remote.update(page => ({...page, approvals: replaceApproval(page.approvals, a)}));
export const useDecision = remote => useAction((id, approve, note) => approvalsRepository.decide(id, approve, note), shown(remote));
export const useDeleteRequest = remote => useAction((organizationId, reason) => approvalsRepository.requestDelete(organizationId, reason), shown(remote));
