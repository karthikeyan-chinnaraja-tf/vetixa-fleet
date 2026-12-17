// useBackups.js — the page's use cases: the backup overview, one organization's backups, and asking to restore one.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {backupsRepository} from "../infrastructure/backups.repository.js";
import {dumpTone, dumpLabel} from "../domain/backups.rules.js";

export const useBackups = () => useRemote(() => backupsRepository.load(), []);
export const useOrganizationBackups = organizationId => useRemote(() => (organizationId ? backupsRepository.backups(organizationId) : []), [organizationId]);
export const useBackupPermissions = () => usePermissions().can;
export const useRequestRestore = onDone => useAction((organizationId, backupId, reason) => backupsRepository.requestRestore(organizationId, backupId, reason), onDone);

// Sample mode only: dumps with their freshness worked out.
export function sampleBackupsView({dumps, RESTORES, LEVELS, BACKUP_KPIS}) {
  return {dumps: dumps.map(d => ({...d, tone: dumpTone(d), label: dumpLabel(d)})), restores: RESTORES, levels: LEVELS, kpis: BACKUP_KPIS};
}
