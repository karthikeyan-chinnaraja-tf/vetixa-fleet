// useSecurityEvents.js — the page's use case.
import {securityEventsRepository} from "../infrastructure/security-events.repository.js";
import {eventFilters, needsReview} from "../domain/security-events.rules.js";

export function useSecurityEvents() {
  const {EVENTS, BY_ORG, THRESHOLDS, SE_KPIS} = securityEventsRepository.load();
  const events = EVENTS.map(e => ({...e, review: needsReview(e)}));
  return {sets: eventFilters(events), byOrg: BY_ORG, thresholds: THRESHOLDS, kpis: SE_KPIS};
}
