// supportSessions.js — read-only, time-boxed support sessions into one organization. Listed on Audit and access
// and on an organization's Audit tab; opened, used and closed on Audit and access.
import {adminApi} from "./adminApi.js";

export const SESSION_FIELDS = "id organizationId organizationName staffEmail reason openedAt expiresAt closedAt active lookupCount";
export const SUPPORT_SESSIONS_QUERY = `query FleetSupportSessions($organizationId: ID) { supportSessions(organizationId: $organizationId) { ${SESSION_FIELDS} } }`;

export const mapSession = s => ({
  id: s.id, organizationId: s.organizationId, organization: s.organizationName, staff: s.staffEmail, reason: s.reason,
  openedAt: s.openedAt, expiresAt: s.expiresAt, closedAt: s.closedAt || null, active: s.active === true, lookups: s.lookupCount,
});

// Newest first. Every organization unless one is given.
export async function loadSupportSessions(organizationId) {
  const variables = organizationId ? {organizationId} : {};
  return (await adminApi.query(SUPPORT_SESSIONS_QUERY, variables)).supportSessions.map(mapSession);
}
