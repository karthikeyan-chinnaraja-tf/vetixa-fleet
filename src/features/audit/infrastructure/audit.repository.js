// audit.repository.js — who did what: an organization's audit and data-access logs, Fleet's own activity, and the team.
// The admin API in api mode; audit.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadAuditEvents, loadDataAccessEvents} from "../../../shared/infrastructure/auditEvents.js";
import {ORGANIZATION_CLINICS_QUERY, loadOrganizationClinics} from "../../../shared/infrastructure/organizationsDirectory.js";
import {TEAM_FIELDS, mapTeamMember, SAMPLE_TEAM} from "../../../shared/infrastructure/fleetTeam.js";
import {roleLabel} from "../../../shared/domain/fleetRoles.js";
import {SESSION_FIELDS, mapSession, loadSupportSessions} from "../../../shared/infrastructure/supportSessions.js";
import {loadSettings} from "../../../shared/infrastructure/fleetSettings.js";
import {SAMPLE_ACTIVITY, SAMPLE_ORGS, SAMPLE_CLINICS, SAMPLE_SESSIONS} from "./audit.sample.js";

export const DIRECTORY_QUERY = `query FleetAuditDirectory { organizations { id code name } team { ${TEAM_FIELDS} } }`;
export const CLINICS_QUERY = ORGANIZATION_CLINICS_QUERY;
export const ACTIVITY_QUERY = `query FleetActivity($page: FleetPageInput) {
  activity(page: $page) { items { id occurredAt actorEmail actorRole action target organizationId reason success } nextCursor }
}`;

export const SUPPORT_ORGS_QUERY = "query FleetSupportOrganizations { organizations { id name status schemaReady } }";
export const OPEN_SUPPORT_SESSION = `mutation FleetOpenSupportSession($organizationId: ID!, $reason: String!, $minutes: Int!) {
  openSupportSession(organizationId: $organizationId, reason: $reason, minutes: $minutes) { ${SESSION_FIELDS} }
}`;
export const CLOSE_SUPPORT_SESSION = `mutation FleetCloseSupportSession($id: ID!) { closeSupportSession(id: $id) { ${SESSION_FIELDS} } }`;
export const SUPPORT_LOOKUP = `mutation FleetSupportLookup($sessionId: ID!, $entity: FleetSupportEntity!, $id: ID!) {
  supportLookup(sessionId: $sessionId, entity: $entity, id: $id) { entity id found fields { label value } changes { occurredAt action actorName changedFieldNames } }
}`;

export const mapSupportRecord = r => ({
  entity: r.entity, id: r.id, found: r.found === true,
  fields: r.fields.map(f => ({label: f.label, value: f.value == null ? null : f.value})),
  changes: r.changes.map(c => ({at: c.occurredAt, action: c.action, actor: c.actorName || "", fields: [...c.changedFieldNames]})),
});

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
  // Sample mode only: the design's sessions.
  sampleSessions: () => SAMPLE_SESSIONS,
  // Api mode: read-only, time-boxed support sessions, every organization unless one is given.
  sessions: organizationId => loadSupportSessions(organizationId || null),
  supportOrganizations: async () => (await adminApi.query(SUPPORT_ORGS_QUERY)).organizations.map(o => ({id: o.id, name: o.name, status: o.status, schemaReady: o.schemaReady !== false})),
  // The longest session allowed, from the support.maxSessionMinutes setting.
  maxSessionMinutes: async () => {
    const setting = (await loadSettings()).find(s => s.key === "support.maxSessionMinutes");
    return setting ? setting.value : null;
  },
  open: async (organizationId, reason, minutes) =>
    mapSession((await adminApi.query(OPEN_SUPPORT_SESSION, {organizationId, reason: String(reason || "").trim(), minutes})).openSupportSession),
  close: async id => mapSession((await adminApi.query(CLOSE_SUPPORT_SESSION, {id})).closeSupportSession),
  lookup: async (sessionId, entity, id) => mapSupportRecord((await adminApi.query(SUPPORT_LOOKUP, {sessionId, entity, id: String(id || "").trim()})).supportLookup),
};
