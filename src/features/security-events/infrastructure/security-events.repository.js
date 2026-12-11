// security-events.repository.js — what the clinic API refused or flagged in one organization.
// The admin API in api mode; security-events.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {cleanFilter, pageInput, toPage} from "../../../shared/infrastructure/paging.js";
import {sampleSecurityEvents} from "./security-events.sample.js";

export const SECURITY_SUMMARY_QUERY = `query FleetSecuritySummary($id: ID!) {
  securitySummary(organizationId: $id) { organizationId last24h warningsLast24h byType { eventType count } }
}`;
export const SECURITY_EVENTS_QUERY = `query FleetSecurityEvents($filter: FleetSecurityEventFilter!, $page: FleetPageInput) {
  securityEvents(filter: $filter, page: $page) {
    items { id occurredAt eventType severity userName clinicId clinicName summary }
    nextCursor
  }
}`;

export const mapSecuritySummary = s => ({
  organizationId: s.organizationId, last24h: s.last24h, warnings24h: s.warningsLast24h,
  byType: s.byType.map(t => ({type: t.eventType, count: t.count})),
});

export const mapSecurityEvent = e => ({
  id: e.id, occurredAt: e.occurredAt, type: e.eventType, severity: e.severity, user: e.userName || "", clinic: e.clinicName || "", summary: e.summary,
});

const EVENT_KEYS = ["organizationId", "eventType", "severity", "from", "to"];

export const securityEventsRepository = {
  // In api mode the page starts from the organizations to pick from; the events are per organization.
  load: async () => (isSampleMode() ? sampleSecurityEvents() : {source: "api", orgs: await loadOrganizationChoices()}),
  summary: async organizationId => mapSecuritySummary((await adminApi.query(SECURITY_SUMMARY_QUERY, {id: organizationId})).securitySummary),
  events: async (filter, cursor, limit = 25) => {
    const data = await adminApi.query(SECURITY_EVENTS_QUERY, {filter: cleanFilter(filter, EVENT_KEYS), page: pageInput(cursor, limit)});
    return toPage(data.securityEvents, mapSecurityEvent);
  },
};
