// useSecurityEvents.js — the page's use cases: where it starts, one organization's summary and its paged events.
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {securityEventsRepository} from "../infrastructure/security-events.repository.js";
import {eventFilters, needsReview, toEventFilter} from "../domain/security-events.rules.js";

export const useSecurityEvents = () => useRemote(() => securityEventsRepository.load(), []);
export const useSecuritySummary = organizationId => useRemote(() => securityEventsRepository.summary(organizationId), [organizationId]);
export function useSecurityEventList(organizationId, filter) {
  return usePaged(cursor => securityEventsRepository.events(toEventFilter(organizationId, filter), cursor), [organizationId, JSON.stringify(filter)]);
}

// Sample mode only: the design's filter sets.
export function sampleSecurityView({EVENTS, BY_ORG, THRESHOLDS, SE_KPIS}) {
  const events = EVENTS.map(e => ({...e, review: needsReview(e)}));
  return {sets: eventFilters(events), byOrg: BY_ORG, thresholds: THRESHOLDS, kpis: SE_KPIS};
}
