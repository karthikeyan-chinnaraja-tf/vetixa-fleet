// useBackups.js — dumps with their freshness worked out.
import {backupsRepository} from "../infrastructure/backups.repository.js";
import {dumpTone, dumpLabel} from "../domain/backups.rules.js";

export function useBackups() {
  const {dumps, RESTORES, LEVELS, BACKUP_KPIS} = backupsRepository.load();
  return {
    dumps: dumps.map(d => ({...d, tone: dumpTone(d), label: dumpLabel(d)})),
    restores: RESTORES, levels: LEVELS, kpis: BACKUP_KPIS,
  };
}
