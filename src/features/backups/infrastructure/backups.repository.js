// backups.repository.js — the backups each organization has, their restore tests, and asking to restore one.
// The admin API in api mode; backups.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {requestApproval} from "../../../shared/infrastructure/approvals.js";
import {sampleBackups} from "./backups.sample.js";

const BACKUP_FIELDS = "id kind status location sizeBytes sha256 tableCount rowCount errorMessage startedAt finishedAt restoreTest { id status tablesCompared rowsCompared mismatches errorMessage startedAt finishedAt }";
export const BACKUP_OVERVIEW_QUERY = `query FleetBackupOverview {
  backupOverview { organizationId organizationName status lastBackup { ${BACKUP_FIELDS} } lastSuccessAt lastPassedRestoreTestAt }
}`;
export const BACKUPS_QUERY = `query FleetBackups($organizationId: ID!) { backups(organizationId: $organizationId) { ${BACKUP_FIELDS} } }`;

const count = n => (typeof n === "number" ? n : null);

export const mapRestoreTest = t => ({
  id: t.id, status: t.status, tables: count(t.tablesCompared), rows: count(t.rowsCompared), mismatches: count(t.mismatches),
  error: t.errorMessage || "", startedAt: t.startedAt, finishedAt: t.finishedAt || null,
});

export const mapBackup = b => ({
  id: b.id, kind: b.kind, status: b.status, location: b.location || "", sizeBytes: count(b.sizeBytes), sha256: b.sha256 || "",
  tables: count(b.tableCount), rows: count(b.rowCount), error: b.errorMessage || "", startedAt: b.startedAt, finishedAt: b.finishedAt || null,
  restoreTest: b.restoreTest ? mapRestoreTest(b.restoreTest) : null,
});

export const mapBackupOverview = o => ({
  organizationId: o.organizationId, organization: o.organizationName, status: o.status,
  lastBackup: o.lastBackup ? mapBackup(o.lastBackup) : null, lastSuccessAt: o.lastSuccessAt || null, lastPassedTestAt: o.lastPassedRestoreTestAt || null,
});

export const backupsRepository = {
  load: async () => (isSampleMode() ? sampleBackups() : {source: "api", orgs: (await adminApi.query(BACKUP_OVERVIEW_QUERY)).backupOverview.map(mapBackupOverview)}),
  backups: async organizationId => (await adminApi.query(BACKUPS_QUERY, {organizationId})).backups.map(mapBackup),
  requestRestore: (organizationId, backupId, reason) => requestApproval({action: "RESTORE_ORGANIZATION", organizationId, backupId, reason}),
};
