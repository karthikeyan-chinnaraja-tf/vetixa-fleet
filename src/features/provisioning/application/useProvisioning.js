// useProvisioning.js — the page's use cases: the organizations, one organization's build and gates, the queued
// work, and the changes (provision, retry, invite the owner, go live).
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {provisioningRepository} from "../infrastructure/provisioning.repository.js";

export const useProvisioning = () => useRemote(() => provisioningRepository.load(), []);
export const useOrganizationBuild = organizationId =>
  useRemote(() => (organizationId ? provisioningRepository.provisioning(organizationId) : null), [organizationId]);
export const useBuildOperations = filter => usePaged(cursor => provisioningRepository.operations(filter, cursor), [JSON.stringify(filter)]);
export const useProvisioningPermissions = () => usePermissions().can;

const PERFORM = {
  provision: form => provisioningRepository.provision(form),
  retry: id => provisioningRepository.retry(id),
  invite: id => provisioningRepository.inviteOwner(id),
  markLive: id => provisioningRepository.markLive(id),
};
export const useProvisioningChange = (kind, onDone) => useAction(PERFORM[kind], onDone);
