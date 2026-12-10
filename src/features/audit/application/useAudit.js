// useAudit.js — the page's use cases: the directory (organizations to pick from, the team), and one hook per log.
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {auditRepository} from "../infrastructure/audit.repository.js";
import {toApiFilter} from "../domain/audit.rules.js";

export const useAudit = () => useRemote(() => auditRepository.load(), []);
export const useOrgClinics = organizationId => useRemote(() => auditRepository.clinics(organizationId), [organizationId]);

export function useAuditEvents(organizationId, filter) {
  return usePaged(cursor => auditRepository.auditEvents(toApiFilter(organizationId, filter), cursor), [organizationId, JSON.stringify(filter)]);
}
export function useDataAccess(organizationId, filter) {
  return usePaged(cursor => auditRepository.dataAccessEvents(toApiFilter(organizationId, filter), cursor), [organizationId, JSON.stringify(filter)]);
}
export const useActivity = () => usePaged(cursor => auditRepository.activity(cursor), []);
export const useSupportSessions = () => auditRepository.sampleSessions();
