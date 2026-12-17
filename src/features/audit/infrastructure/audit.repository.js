// audit.repository.js — who did what: an organization's audit and data-access logs, Fleet's own activity, and the team.
// The admin API in api mode; audit.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadAuditEvents, loadDataAccessEvents} from "../../../shared/infrastructure/auditEvents.js";
import {ORGANIZATION_CLINICS_QUERY, loadOrganizationClinics} from "../../../shared/infrastructure/organizationsDirectory.js";
import {TEAM_FIELDS, mapTeamMember, SAMPLE_TEAM} from "../../../shared/infrastructure/fleetTeam.js";
import {roleLabel} from "../../../shared/domain/fleetRoles.js";
import {SAMPLE_ACTIVITY, SAMPLE_ORGS, SAMPLE_CLINICS, SAMPLE_SESSIONS} from "./audit.sample.js";

export const DIRECTORY_QUERY = `query FleetAuditDirectory { organizations { id code name } team { ${TEAM_FIELDS} } }`;
export const CLINICS_QUERY = ORGANIZATION_CLINICS_QUERY;
export const ACTIVITY_QUERY = `query FleetActivity($page: FleetPageInput) {
  activity(page: $page) { items { id occurredAt actorEmail actorRole action target organizationId reason success } nextCursor }
}`;

export const mapDirectory = (data, source = "api") => ({
  source,
  orgs: data.organizations.map(o => ({id: o.id, name: o.name})),
  team: data.team.map(mapTeamMember),
});

export const mapActivity = e => ({
  id: e.id, occurredAt: e.occurredAt, actor: e.actorEmail, role: roleLabel(e.actorRole), action: e.action,
  target: e.target || "", organizationId: e.organizationId || null, reason: e.reason || "", ok: e.success,
});

export const auditRepository = {
  load: async () => (isSampleMode()
    ? mapDirectory({organizations: SAMPLE_ORGS, team: SAMPLE_TEAM}, "sample")
    : mapDirectory(await adminApi.query(DIRECTORY_QUERY))),
  clinics: async organizationId => {
    if (isSampleMode()) return SAMPLE_CLINICS;
    return loadOrganizationClinics(organizationId);
  },
  auditEvents: (filter, cursor, limit) => loadAuditEvents(filter, cursor, limit),
  dataAccessEvents: (filter, cursor, limit) => loadDataAccessEvents(filter, cursor, limit),
  activity: async (cursor, limit = 50) => {
    const page = isSampleMode()
      ? {items: SAMPLE_ACTIVITY, nextCursor: null}
      : (await adminApi.query(ACTIVITY_QUERY, {page: cursor ? {limit, cursor} : {limit}})).activity;
    return {items: page.items.map(mapActivity), nextCursor: page.nextCursor || null};
  },
  // No API yet: sample rows in every mode.
  sampleSessions: () => SAMPLE_SESSIONS,
};
