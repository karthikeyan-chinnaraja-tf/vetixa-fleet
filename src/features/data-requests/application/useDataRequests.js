// useDataRequests.js — the page's use case.
import {dataRequestsRepository} from "../infrastructure/data-requests.repository.js";
import {requestFilters} from "../domain/data-requests.rules.js";

export function useDataRequests() {
  const {REQUESTS, DETAIL, RETENTION, DR_KPIS} = dataRequestsRepository.load();
  return {sets: requestFilters(REQUESTS), detail: {...DETAIL, request: REQUESTS.find(r => r.id === DETAIL.id)}, retention: RETENTION, kpis: DR_KPIS};
}
