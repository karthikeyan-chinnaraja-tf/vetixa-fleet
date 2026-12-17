// useAudit.js — the page's use cases: the directory (organizations to pick from, the team), and one hook per log.
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {auditRepository} from "../infrastructure/audit.repository.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {toApiFilter, replaceSession, countLookup} from "../domain/audit.rules.js";

export const useAudit = () => useRemote(() => auditRepository.load(), []);
export const useOrgClinics = organizationId => useRemote(() => auditRepository.clinics(organizationId), [organizationId]);

export function useAuditEvents(organizationId, filter) {
  return usePaged(cursor => auditRepository.auditEvents(toApiFilter(organizationId, filter), cursor), [organizationId, JSON.stringify(filter)]);
}
export function useDataAccess(organizationId, filter) {
  return usePaged(cursor => auditRepository.dataAccessEvents(toApiFilter(organizationId, filter), cursor), [organizationId, JSON.stringify(filter)]);
}
export const useActivity = () => usePaged(cursor => auditRepository.activity(cursor), []);
export const useSampleSessions = () => auditRepository.sampleSessions();

// Support sessions, api mode.
export const useSupportSessions = organizationId => useRemote(() => auditRepository.sessions(organizationId), [organizationId]);
export const useSupportOrganizations = enabled => useRemote(() => (enabled ? auditRepository.supportOrganizations() : []), [enabled]);
export const useMaxSessionMinutes = enabled => useRemote(() => (enabled ? auditRepository.maxSessionMinutes() : null), [enabled]);
export const useAuditPermissions = usePermissions;
const sessionShown = sessions => s => sessions.update(list => replaceSession(list, s));
export const useOpenSession = sessions => useAction((organizationId, reason, minutes) => auditRepository.open(organizationId, reason, minutes), sessionShown(sessions));
export const useCloseSession = sessions => useAction(id => auditRepository.close(id), sessionShown(sessions));
export const useLookup = (sessions, sessionId) => useAction((entity, id) => auditRepository.lookup(sessionId, entity, id), () => sessions.update(list => countLookup(list, sessionId)));
